// The In flight data shapes (`node.inflight`): each agent's own checklist of work in progress. Data only: every
// facet imports it.

import { arr, type EpochMs, int, lit, obj, oneOf, type Static, str } from "@earendil-works/pi-roam/v1";
import { ConversationKey } from "@earendil-works/pi-roam/v1/harness";

// The plugin's message catalog, for translations and for other facets.
export { messages } from "./messages.ts";

/** A step's state: not started, in progress, finished, or waiting on the person. */
export const ChecklistStepState = oneOf("todo", "active", "done", "waiting");

/** A step's state (see `ChecklistStepState`). */
export type ChecklistStepState = Static<typeof ChecklistStepState>;

/** One step of an In flight checklist. */
export const ChecklistStep = obj({
	text: str({ min: 1, max: 200 }),
	state: ChecklistStepState,
});

/** One step of an In flight checklist (see `ChecklistStep`). */
export type ChecklistStep = Static<typeof ChecklistStep>;

/** A checklist's own state, as the card on the page shows it. */
export const ChecklistStatus = oneOf("working", "waiting", "done");

/** A checklist's state (see `ChecklistStatus`). */
export type ChecklistStatus = Static<typeof ChecklistStatus>;

/** The steps of a checklist, at most 40. */
export const ChecklistSteps = arr(ChecklistStep, { max: 40 });

/** An agent's In flight checklist: its title, one-line summary, status, steps and when it last spoke. */
export const Checklist = obj({
	conversation: ConversationKey,
	agent: str({ min: 1, max: 200 }),
	title: str({ min: 1, max: 200 }),
	summary: str({ max: 500 }),
	status: ChecklistStatus,
	steps: ChecklistSteps,
	updatedAt: int<EpochMs>({ min: 0 }),
});

/** An agent's In flight checklist (see `Checklist`). */
export type Checklist = Static<typeof Checklist>;

/** What an agent writes to set its checklist: the conversation it belongs to, and the content. */
export const ChecklistDraft = obj({
	conversation: ConversationKey,
	agent: str({ min: 1, max: 200 }),
	title: str({ min: 1, max: 200 }),
	summary: str({ max: 500 }),
	status: ChecklistStatus,
	steps: ChecklistSteps,
});

/** What an agent writes to set its checklist (see `ChecklistDraft`). */
export type ChecklistDraft = Static<typeof ChecklistDraft>;

/** What `Inflight.set` answers: saved, with the server's time and the status stored. */
export const ChecklistSaved = obj({
	ok: lit(true),
	status: ChecklistStatus,
	updatedAt: int<EpochMs>({ min: 0 }),
});

/** What `Inflight.set` answers (see `ChecklistSaved`). */
export type ChecklistSaved = Static<typeof ChecklistSaved>;

/** What `Inflight.clear` answers. */
export const ChecklistCleared = obj({ ok: lit(true) });

/** What `Inflight.clear` answers (see `ChecklistCleared`). */
export type ChecklistCleared = Static<typeof ChecklistCleared>;
