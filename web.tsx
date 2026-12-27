// The In flight plugin's web facet: the In flight pane in each session area's "+" menu, the composer part that opens
// it beside the chat when checklists exist (drawing nothing), and the plugin's texts.

import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { TaskAltIcon } from "@earendil-works/pi-roam/v1/web";
import { composerPart, SessionParts, sidePart } from "@earendil-works/pi-roam/v1/web/transcript";
import { messages } from "./messages.ts";
import { InflightPane } from "./own.web.ts";
import { InflightAutoOpen, InflightPaneView } from "./pane.tsx";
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
		part: inflightPlugin.id("auto-open"),
		component: InflightAutoOpen,
	});
	self.contribute(Translations, messages.translations);
});
