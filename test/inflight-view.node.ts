// For test/inflight-view.test.tsx: publishes two agents' checklists on the case's server, as a session's worker
// would. A person's page may not write checklists, so this runs in the test's process, as the server.

import { BACKGROUND_CONTEXT as context, type SessionId } from "@earendil-works/pi-roam/v1";
import type { ConversationKey } from "@earendil-works/pi-roam/v1/harness";
import { caseServer } from "@earendil-works/pi-roam/v1/testing";
import { Inflight } from "../own.ts";

/** Publishes a working checklist (main) and a waiting one (helper) on `session`. */
export async function publishChecklists(session: SessionId): Promise<void> {
	const server = caseServer();
	await server.host.root(async (ctx) => {
		const ref = await ctx.get(Inflight, { session });
		try {
			await ref.set(
				{
					conversation: "1" as ConversationKey,
					agent: "main",
					title: "Fix the parser",
					summary: "Halfway through",
					status: "working",
					steps: [
						{ text: "Read the grammar", state: "done" },
						{ text: "Patch the rule", state: "active" },
					],
				},
				ctx,
			);
			await ref.set(
				{
					conversation: "2" as ConversationKey,
					agent: "helper",
					title: "Check the edge cases",
					summary: "Needs a test fixture",
					status: "waiting",
					steps: [{ text: "Add the fixture", state: "waiting" }],
				},
				ctx,
			);
		} finally {
			ref.release();
		}
	}, context);
}
