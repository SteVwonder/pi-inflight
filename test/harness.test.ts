// The In flight tools and prompt as an agent gets them through a real worker on a faux model: a script publishes the
// main agent's checklist, the prompt names it, and clearing removes it.
import assert from "node:assert/strict";
import { afterEach, beforeEach, it } from "node:test";
import { fileURLToPath } from "node:url";
import { BACKGROUND_CONTEXT as context, until } from "@earendil-works/pi-roam/v1";
import {
	TEST_MODEL_PROVIDER,
	type TestHarness,
	type TestServer,
	testHarness,
	testServer,
	within,
} from "@earendil-works/pi-roam/v1/testing";
import { fauxAssistantMessage, fauxText, fauxToolCall } from "@earendil-works/pi-roam/v1/worker";
import { Inflight } from "../own.ts";

const ROOT = fileURLToPath(new URL("../", import.meta.url));

let t: TestServer;
let h: TestHarness;
beforeEach(async () => {
	t = await testServer({ plugins: [ROOT, TEST_MODEL_PROVIDER] }, context);
	h = await testHarness(t, { plugins: [ROOT] }, context);
});
afterEach(async () => {
	try {
		await h?.close(context);
	} finally {
		await t?.close(context);
	}
});

/** The checklists the server's live object holds for the agent's session. */
async function checklists() {
	return t.host.root(async (ctx) => {
		const ref = await ctx.get(Inflight, { session: h.session });
		try {
			return await until(ref.checklists, () => true, within("the checklists", ctx));
		} finally {
			ref.release();
		}
	}, context);
}

it("publishes the agent's checklist from a script, tells the agent about it, and clears it", async () => {
	h.respond([
		fauxAssistantMessage(
			[
				fauxToolCall("codemode", {
					code:
						"return await tools.inflight__set({" +
						' title: "Ship the login form",' +
						' summary: "Testing the submit button",' +
						' status: "working",' +
						" steps: [" +
						'  { text: "Read the page", state: "done" },' +
						'  { text: "Test the button", state: "active" },' +
						'  { text: "Report", state: "todo" }' +
						" ]," +
						" });",
				}),
			],
			{ stopReason: "toolUse" },
		),
		fauxAssistantMessage([fauxText("Published.")]),
	]);
	assert.equal((await h.ask("Work on the login form.", context)).status, "done");
	const published = await checklists();
	assert.equal(published.length, 1);
	assert.deepEqual(
		{
			agent: published[0]?.agent,
			title: published[0]?.title,
			summary: published[0]?.summary,
			status: published[0]?.status,
			steps: published[0]?.steps,
		},
		{
			agent: "main",
			title: "Ship the login form",
			summary: "Testing the submit button",
			status: "working",
			steps: [
				{ text: "Read the page", state: "done" },
				{ text: "Test the button", state: "active" },
				{ text: "Report", state: "todo" },
			],
		},
	);
	const prompt = h.sections().get("inflight");
	assert.ok(prompt !== undefined, "the agent is told about its In flight checklist");
	assert.match(prompt, /tools\.inflight__set/);
	assert.match(prompt, /person in this session's In flight pane/);

	h.respond([
		fauxAssistantMessage([fauxToolCall("codemode", { code: "return await tools.inflight__clear({});" })], {
			stopReason: "toolUse",
		}),
		fauxAssistantMessage([fauxText("Cleared.")]),
	]);
	assert.equal((await h.ask("Clear it.", context)).status, "done");
	assert.deepEqual(await checklists(), [], "the checklist is gone");
});
