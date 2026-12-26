// Names the plugin's own facets share, not its public API: the session's live In flight object and the agent tools'
// names and code-mode namespace.

import { arr, method, obj, Server, SessionId } from "@earendil-works/pi-roam/v1";
import { ConversationKey } from "@earendil-works/pi-roam/v1/harness";
import { Checklist, ChecklistCleared, ChecklistDraft, ChecklistSaved } from "./contract.ts";
import { inflightPlugin } from "./plugin.ts";

/** The agent tool that sets the calling agent's checklist. */
export const INFLIGHT_SET = "inflight__set";

/** The agent tool that clears the calling agent's checklist. */
export const INFLIGHT_CLEAR = "inflight__clear";

/** The code-mode namespace both tools sit in. */
export const INFLIGHT_NAMESPACE = {
	name: "inflight",
	description:
		"In flight: each agent's own checklist of work in progress, shown live to the person in the session's In flight pane.",
	instructions:
		"Call `inflight__set({ title, summary?, status?, steps })` to publish your current checklist: right after you " +
		'plan, whenever a step starts or finishes, when you need the person (`status: "waiting"`), and when you ' +
		'finish (`status: "done"`). Steps are `{ text, state }`, state `todo`, `active`, `done` or `waiting`; keep ' +
		"2-8 short concrete steps and never put secrets in them. `inflight__clear()` removes yours.",
} as const;

/**
 * Session `session`'s In flight checklists, live. Read by people let in on the session's agent thing and written by
 * the session's own worker; the server refuses writes from people.
 */
export const Inflight = inflightPlugin.remote("session", {
	version: 1,
	params: { session: SessionId },
	hostAddress: () => Server(),
	admission: obj({}),
	state: { checklists: arr(Checklist) },
	methods: {
		set: method(ChecklistDraft, ChecklistSaved),
		clear: method(obj({ conversation: ConversationKey }), ChecklistCleared),
	},
});
