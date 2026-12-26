// The In flight store (`InflightStore`): one row per agent conversation per session, keyed by session and
// conversation. It checks no caller: the remote object admits its callers and the server refuses people's writes.

import {
	EpochMs,
	epochNow,
	eq,
	type FacetHost,
	json,
	method,
	obj,
	type PiRoamPrincipal,
	queries,
	query,
	SessionId,
	str,
} from "@earendil-works/pi-roam/v1";
import { ConversationKey } from "@earendil-works/pi-roam/v1/harness";
import {
	Checklist,
	ChecklistCleared,
	ChecklistDraft,
	ChecklistSaved,
	ChecklistStatus,
	ChecklistSteps,
} from "./contract.ts";
import { inflightPlugin } from "./plugin.ts";

/** Every agent's checklist: one row per session and conversation. */
const Checklists = inflightPlugin.table("checklists", {
	version: 1,
	columns: {
		session: SessionId,
		conversation: str<ConversationKey>(),
		agent: str(),
		title: str(),
		summary: str(),
		status: json(ChecklistStatus, { version: 1 }),
		steps: json(ChecklistSteps, { version: 1 }),
		updatedAt: EpochMs,
	},
	key: ["session", "conversation"],
});

/** The store's own contract, for this plugin's server code only. */
export const InflightStore = inflightPlugin.local("store", {
	version: 1,
	params: {},
	members: {
		/** Session `session`'s checklists, one per conversation. */
		checklists: queries(Checklist, { ofSession: obj({ session: SessionId }) }),
		/** Sets one conversation's checklist, stamping it with the server's time. */
		set: method(obj({ session: SessionId, draft: ChecklistDraft }), ChecklistSaved),
		/** Removes one conversation's checklist. Safe to repeat. */
		clear: method(obj({ session: SessionId, conversation: ConversationKey }), ChecklistCleared),
		/** Removes every checklist of session `session` (the session was removed for good). Safe to repeat. */
		forget: method(obj({ session: SessionId })),
	},
});

/** Serves `InflightStore` on `host`. */
export function serveStore(host: FacetHost<PiRoamPrincipal>): void {
	host.serve(InflightStore, (_params, self) => {
		const checklists = self.table(Checklists);
		return {
			checklists: self.queries(
				checklists,
				{
					map: ({ conversation, agent, title, summary, status, steps, updatedAt }) => ({
						conversation,
						agent,
						title,
						summary,
						status,
						steps,
						updatedAt,
					}),
					reads: ["conversation", "agent", "title", "summary", "status", "steps", "updatedAt"],
				},
				{
					ofSession: ({ session }: { session: SessionId }) =>
						query(Checklists).where((row) => eq(row.session, session)),
				},
			),
			set: ({ session, draft }, ctx) =>
				self.tx(async (tx) => {
					const updatedAt = epochNow();
					tx.put(checklists, { session, ...draft, updatedAt });
					return { ok: true as const, status: draft.status, updatedAt };
				}, ctx) as Promise<ChecklistSaved>,
			clear: ({ session, conversation }, ctx) =>
				self.tx(async (tx) => {
					tx.delete(checklists, { session, conversation });
					return { ok: true as const };
				}, ctx),
			forget: ({ session }, ctx) =>
				self.tx(async (tx) => {
					tx.deleteWhere(checklists, (row) => eq(row.session, session));
					return null;
				}, ctx),
		};
	});
}
