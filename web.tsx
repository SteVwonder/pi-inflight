// The In flight plugin's web facet: the In flight pane in each session area's "+" menu, the composer chip that opens
// it when checklists exist, and the plugin's texts.

import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { TaskAltIcon } from "@earendil-works/pi-roam/v1/web";
import { composerPart, SessionParts, sidePart } from "@earendil-works/pi-roam/v1/web/transcript";
import { messages } from "./messages.ts";
import { InflightPane } from "./own.web.ts";
import { InflightPaneView, InflightSummary } from "./pane.tsx";
import { inflightPlugin } from "./plugin.ts";

export default defineFacet((_host, self) => {
	self.contribute(SessionParts, [
		sidePart({
			token: InflightPane,
			title: messages.message("title"),
			icon: TaskAltIcon,
			component: InflightPaneView,
		}),
	]);
	composerPart(self, {
		slot: "below",
		part: inflightPlugin.id("summary"),
		component: InflightSummary,
	});
	self.contribute(Translations, messages.translations);
});
