// The In flight server object: each conversation's checklist lives separately, its live state follows writes, and
// clearing takes one away. The agent's own tools are tested end to end in harness.test.ts.
import assert from "node:assert/strict";
import { afterEach, beforeEach, it } from "node:test";
import { fileURLToPath } from "node:url";
import { BACKGROUND_CONTEXT as context, until } from "@earendil-works/pi-roam/v1";
import type { ConversationKey } from "@earendil-works/pi-roam/v1/harness";
import { ids, type TestServer, testServer, within } from "@earendil-works/pi-roam/v1/testing";
import { Inflight } from "../own.ts";

const ROOT = fileURLToPath(new URL("../", import.meta.url));

let t: TestServer;
beforeEach(async () => {
	t = await testServer({ plugins: [ROOT] }, context);
});
afterEach(async () => {
	await t?.close(context);
});

it("keeps one live checklist per conversation and clears one", async () => {
	const session = ids.session("s1");
	const one = "1" as ConversationKey;
	const two = "2" as ConversationKey;
	await t.host.root(async (ctx) => {
		const ref = await ctx.get(Inflight, { session });
		try {
			const before = await until(ref.checklists, (list) => list.length === 0, ctx);
			assert.deepEqual(before, [], "starts empty");
			const saved = await ref.set(
				{
					conversation: one,
					agent: "main",
					title: "Build the page",
					summary: "Writing the first screen",
					status: "working",
					steps: [
						{ text: "Plan", state: "done" },
						{ text: "Write", state: "active" },
					],
				},
				ctx,
			);
			assert.equal(saved.ok, true);
			assert.equal(saved.status, "working");
			assert.equal(typeof saved.updatedAt, "number");
			await until(ref.checklists, (list) => list.length === 1, within("the first checklist", ctx));
			await ref.set(
				{
					conversation: two,
					agent: "tester",
					title: "Test the page",
					summary: "Waiting for a login",
					status: "waiting",
					steps: [{ text: "Sign in", state: "waiting" }],
				},
				ctx,
			);
			const both = await until(ref.checklists, (list) => list.length === 2, within("both checklists", ctx));
			assert.deepEqual(
				both.map(({ conversation, agent, title, status }) => ({ conversation, agent, title, status })),
				[
					{ conversation: one, agent: "main", title: "Build the page", status: "working" },
					{ conversation: two, agent: "tester", title: "Test the page", status: "waiting" },
				],
				"two agents, two checklists",
			);
			await ref.clear({ conversation: one }, ctx);
			const left = await until(ref.checklists, (list) => list.length === 1, within("one checklist left", ctx));
			assert.equal(left[0]?.conversation, two, "the other agent's checklist stays");
		} finally {
			ref.release();
		}
	}, context);
});
