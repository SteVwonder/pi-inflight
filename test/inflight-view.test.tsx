// The In flight pane in a page of a real browser on a real Pi: an empty session says so, then cards appear live from
// the server, ordered needs-you first, with steps and the updated line.
import assert from "node:assert/strict";
import { it } from "node:test";
import { BACKGROUND_CONTEXT as context, sessionOf } from "@earendil-works/pi-roam/v1";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { componentPage } from "@earendil-works/pi-roam/v1/testing/component";
import { waitFor } from "@testing-library/dom";
import { Inflight } from "../own.ts";
import { InflightPaneView } from "../pane.tsx";

it("shows each agent's checklist live, needs-you first", async () => {
	const page = await componentPage();
	const workspace = await page.things.makeWorkspace({
		kind: SessionWorkspace.name,
		workspace: page.pi,
		name: "In flight test",
		input: {},
		by: { kind: "person", person: page.person },
	});
	const session = sessionOf(workspace);
	page.render(<InflightPaneView session={session} />);
	await page.screen.findByText("Nothing in flight yet");
	await page.loaded();

	await page.host.root(
		async (ctx) => {
			const ref = await ctx.get(Inflight, { session });
			try {
				await ref.set(
					{
						conversation: "1" as never,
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
						conversation: "2" as never,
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
		},
		context,
		{ principal: { kind: "server" } },
	);
	await page.screen.findByText("Fix the parser");
	await page.screen.findByText("Check the edge cases");
	await page.screen.findByText("needs you");
	await page.screen.findByText("Halfway through");
	const cards = [...document.querySelectorAll("[data-inflight-card]")];
	assert.deepEqual(
		cards.map((card) => card.getAttribute("data-inflight-status")),
		["waiting", "working"],
		"needs you first",
	);
	assert.match(document.body.textContent ?? "", /Updated just now/);
	await waitFor(() => assert.equal(document.querySelectorAll("[data-inflight-step='done']").length, 1));
});
