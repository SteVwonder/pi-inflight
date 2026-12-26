// The In flight plugin's own web names, shared by its page facet's files only: the side pane's token.

import { plugin } from "@earendil-works/pi-roam/v1/web";

const inflightWeb = plugin("node.inflight");

/** The In flight pane, a side entry of `SessionParts`: every agent's checklist, live. */
export const InflightPane = inflightWeb.sidePart<undefined>("pane");
