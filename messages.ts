// The In flight texts people read: the pane's title, status words, empty state and summary chip.

import { inflightPlugin } from "./plugin.ts";

export const messages = inflightPlugin.messages({
	en: {
		title: "In flight",
		loading: "Loading…",
		noAccess: "Not available",
		emptyTitle: "Nothing in flight yet",
		emptyHint: "Agents publish their checklist here as they work.",
		statusWorking: "working",
		statusWaiting: "needs you",
		statusDone: "done",
		mainAgent: "Main agent",
		agentUnknown: "Agent",
		updatedNow: "Updated just now",
		updatedMinutes: (minutes: number) => `Updated ${minutes} min ago`,
		updatedHours: (hours: number) => `Updated ${hours} h ago`,
		updatedDays: (days: number) => `Updated ${days} d ago`,
		noWord: "no word for a while",
		chip: (count: number) => `In flight · ${count}`,
		chipWaiting: "In flight · needs you",
	},
});
