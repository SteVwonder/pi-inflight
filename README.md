# In flight

[![CI](https://github.com/SteVwonder/pi-inflight/actions/workflows/ci.yml/badge.svg)](https://github.com/SteVwonder/pi-inflight/actions/workflows/ci.yml)

Each agent's own live checklist of work in progress, shown to the person in a session's In flight pane.

Every conversation in a session (the main agent and each subagent) publishes its own checklist with the `inflight__set` tool; the person sees one card per agent, marked **working**, **needs you** or **done**, with the current step, a progress bar, and when it last updated. When a session has checklists, the pane is placed beside the chat on its own (without taking focus).

![The In flight pane beside the chat: one agent's card, working, with its steps and progress bar](docs/inflight-pane.jpeg)

## Install

A Pi Roam plugin, for Pi Roam 1.12 or later. In a running Pi:

```sh
pi-roam plugin install git:github.com/SteVwonder/pi-inflight
```

Or add `git:github.com/SteVwonder/pi-inflight` with **Add plugin** on the Plugins page. Append `@<tag or commit>` to the source to pin a version. The plugin is not published on npm yet.

## What it adds

- **In flight pane** — a side entry of `SessionParts`, with all of the session's checklists live from the server. It can be opened from the session area's **+** menu or the **In flight · N** chip under the composer; closing it keeps it closed until the session is opened again.
- **Composer chip** — under the composer while the session has checklists; opens the pane. It reads **In flight · needs you** while any card needs the person.
- **Agent tools** — `inflight__set` and `inflight__clear`, installed in every conversation of the session behind code mode. A prompt section tells the agent to keep its checklist current.
- **Prompt section** — only where the calling conversation can call `inflight__set`; it names the tool, the statuses and the step states.

### On the page

- Cards are ordered **needs you**, then **working**, then **done**, newest update first within each.
- A card with a `waiting` step reads **needs you** even while its status is `working` (a `done` card stays **done**).
- A **working** card that hasn't updated for 30 minutes notes "no word for a while"; cards that need the person or are done don't.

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

Only `title` is required: `status` defaults to `working`, `summary` to empty and `steps` to none. Limits: at most 40 steps per checklist; `title` up to 200 characters, `summary` up to 500, a step's text up to 200.

## Data and access

The checklists live on the server in the plugin's own table, one row per session and conversation. A session's page holds the live `node.inflight.session` object; the session's own worker writes it. People let in on the session's agent thing may read it (at most 200 checklists are sent to a page); only the session's worker writes, and rows are removed when the session is removed for good.

## Develop

Node.js 26.15.1 or later.

```sh
npm install --ignore-scripts
npm run format
npm run check
npm test
npm run test:page
```

`npm run test:page` runs the pane in a page of a real browser and needs Chrome or Chromium (`CHROMIUM_BIN` names one it
doesn't find by itself).

**Note.** Published Pi Roam 1.12.0's plugin build refuses the plugin's imports of built-in contracts (`/v1/harness`,
`/v1/server/sessions`, `/v1/worker/harness`) while `node_modules` is a real folder inside the repository: the tests
fail at start with "outside the plugin's root". Until a Pi Roam release fixes that, keep `node_modules` outside the
checkout (a symlink to a real `node_modules` folder elsewhere works; CI moves the folder beside the checkout).

## License

MIT — see [LICENSE](LICENSE). Copyright (c) 2026 Stephen Herbein.
