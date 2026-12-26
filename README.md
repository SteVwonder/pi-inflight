# In flight

Each agent's own live checklist of work in progress, shown to the person in a session's In flight pane.

Every conversation in a session (the main agent and each subagent) publishes its own checklist with the `inflight__set` tool; the person sees one card per agent, marked **working**, **needs you** or **done**, with the current step, a progress bar, and when it last updated. When a session has checklists, the pane is placed beside the chat on its own (without taking focus); it can also be opened from the session area's **+** menu or the **In flight · N** chip under the composer. A waiting card moves to the top and the chip reads **In flight · needs you**. Cards that go quiet for 30 minutes say so.

## What it adds

- **In flight pane** — a side entry of `SessionParts`, with all of the session's checklists live from the server.
- **Composer chip** — under the composer while the session has checklists; opens the pane.
- **Agent tools** — `inflight__set` and `inflight__clear`, installed in every conversation of the session behind code mode. A prompt section tells the agent to keep its checklist current.
- **Prompt section** — only where the calling conversation can call `inflight__set`; it names the tool, the statuses and the step states.

## How agents use it

```js
await tools.inflight__set({
  title: "Ship the login form",
  summary: "Testing the submit button",
  status: "working", // working | waiting | done
  steps: [
    { text: "Read the page", state: "done" },
    { text: "Test the button", state: "active" }, // todo | active | done | waiting
    { text: "Report", state: "todo" },
  ],
});
```

Agents call it when they start, as steps change, when they need the person (`status: "waiting"`) and when they finish (`status: "done"`). `inflight__clear()` removes their card.

## Data and access

The checklists live on the server in the plugin's own table, one row per session and conversation. A session's page holds the live `node.inflight.session` object; the session's own worker writes it. People let in on the session's agent thing may read it; only the session's worker writes, and rows are removed when the session is removed for good.

## Develop

```sh
npm install --ignore-scripts
npm run format
npm run check
npm test
npm run test:page
```

`npm run test:page` runs the pane in a page of a real browser and needs Chrome or Chromium (`CHROMIUM_BIN` names one it
doesn't find by itself).
