// The In flight plugin on a session's worker: an always-installed extension giving every conversation of the
// session the `inflight` tools (`inflight__set`, `inflight__clear`), behind code mode, and a prompt section telling
// the agent to keep its own checklist current. Each call writes to the server's live `Inflight` object for this
// session, keyed by the calling conversation.

import { contribute, defineFacet, obj, opt, type SessionId, str } from "@earendil-works/pi-roam/v1";
import { type ConversationKey, conversationKey } from "@earendil-works/pi-roam/v1/harness";
import { chord, defineExtension, section, WorkerRuntime } from "@earendil-works/pi-roam/v1/worker";
import { answered, defineTool, HarnessPlugins, SessionSettings } from "@earendil-works/pi-roam/v1/worker/harness";
import {
	type ChecklistCleared,
	ChecklistSaved,
	ChecklistStatus,
	ChecklistSteps,
	ChecklistCleared as ClearedSchema,
} from "./contract.ts";
import { INFLIGHT_CLEAR, INFLIGHT_NAMESPACE, INFLIGHT_SET, Inflight } from "./own.ts";
import { inflightPlugin } from "./plugin.ts";

/** What the model is told about its checklist (English: prompts are never translated). */
export const INFLIGHT_PROMPT =
	"You have an In flight checklist, shown live to the person in this session's In flight pane. Keep it current: " +
	"call `await tools.inflight__set({ title, summary, status, steps })` as soon as you have a plan, and again " +
	'whenever a step starts or finishes, when you need the person\'s input (`status: "waiting"`), and when you ' +
	'finish (`status: "done"`). Give 2–8 short, concrete steps as `{ text, state }` with state `todo`, ' +
	"`active`, `done` or `waiting`; keep exactly one `active` step while working. `title` names the job and " +
	"`summary` is one line of current progress. Keep it concise and never put secrets in it. It is a progress display, " +
	"not a substitute for your answer.";

/** The plugin's worker facet. */
export default defineFacet((host) => {
	contribute(host, inflightPlugin.id("agent"), (part) => {
		const runtime = part.registry(WorkerRuntime);
		const session = runtime.value.session;
		const settings = part.registry(SessionSettings);
		part.contribute(HarnessPlugins, [
			defineExtension({
				name: inflightPlugin.id("agent"),
				namespace: INFLIGHT_NAMESPACE,
				tools: inflightTools(session, settings),
				sections: [inflightSection()],
			}),
		]);
	});
});

/** The agent tool that sets the calling conversation's checklist. */
function setTool(session: SessionId, settings: { readonly value: SessionSettings | undefined | null }) {
	return defineTool({
		name: INFLIGHT_SET,
		description:
			"Sets your own In flight checklist: the job you are working on, a one-line progress summary, your status, " +
			"and your steps. It is shown live to the person in the session's In flight pane. Call it when you start, " +
			'as steps start and finish, when waiting for the person (`status: "waiting"`), and when done ' +
			'(`status: "done"`). Steps are `{ text, state }`, state `todo`, `active`, `done` or `waiting`. ' +
			"Answers `{ ok: true, status, updatedAt }`.",
		parameters: obj({
			title: str({ min: 1, max: 200 }),
			summary: opt(str({ max: 500 })),
			status: opt(ChecklistStatus),
			steps: opt(ChecklistSteps),
		}),
		structuredOutputSchema: ChecklistSaved,
		replay: "safe",
		execute: async ({ title, summary, status, steps }, api, context) => {
			const conversation = conversationKey(api.conversationId);
			const draft = {
				conversation,
				agent: agentName(settings.value, conversation),
				title,
				summary: summary ?? "",
				status: status ?? "working",
				steps: steps ?? [],
			};
			const saved = await chord(async (ctx) => {
				const inflight = await ctx.get(Inflight, { session });
				try {
					return await inflight.set(draft, ctx);
				} finally {
					inflight.release();
				}
			}, context);
			return answered(saved);
		},
	});
}

/** The agent tool that clears the calling conversation's checklist. */
function clearTool(session: SessionId) {
	return defineTool({
		name: INFLIGHT_CLEAR,
		description: "Clears your own In flight checklist from the session's In flight pane. Answers `{ ok: true }`.",
		parameters: obj({}),
		structuredOutputSchema: ClearedSchema,
		replay: "safe",
		execute: async (_args, api, context) => {
			const conversation = conversationKey(api.conversationId);
			await chord(async (ctx) => {
				const inflight = await ctx.get(Inflight, { session });
				try {
					await inflight.clear({ conversation }, ctx);
				} finally {
					inflight.release();
				}
			}, context);
			return answered<ChecklistCleared>({ ok: true });
		},
	});
}

/** Both tools for session `session`, reading `settings` for the calling conversation's name. */
function inflightTools(session: SessionId, settings: { readonly value: SessionSettings | undefined | null }) {
	return [setTool(session, settings), clearTool(session)];
}

/** The prompt section: present while the calling conversation can call the set tool. */
function inflightSection() {
	return section("inflight", ({ agent }) =>
		agent.callable.some(({ name }) => name === INFLIGHT_SET) ? INFLIGHT_PROMPT : undefined,
	);
}

/** The calling conversation's name in the session's settings: `main`, a subagent's name, or `agent`. */
function agentName(settings: SessionSettings | undefined | null, conversation: ConversationKey): string {
	if (settings?.known === true) {
		if (settings.main === conversation) return "main";
		const name = settings.conversations.get(conversation)?.name;
		if (name !== undefined && name !== "") return name;
	}
	return "agent";
}
