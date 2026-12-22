# laterallus-progress

A Claude Code mod that shows what your session is doing: a side panel next to the chat and a summary band above the prompt. `/cockpit` reopens the panel, `/cockpit demo` plays every state with sample data, and `/cockpit stop` ends the demo. [TESTING.md](TESTING.md) walks through a full check.

## Install

In a Claude Code session:

```
/plugin install laterallus-progress --marketplace TicoVillas/laterallus-progress
```

Or from a shell:

```bash
claude plugin install laterallus-progress --marketplace TicoVillas/laterallus-progress
```

It works in the desktop app (Code tab) and in the terminal.

## Upgrading from 0.5

The Timeline pane and `/timeline` are gone. The cockpit panel (`/cockpit`) replaces them: this round's agents are in Agents, and earlier work is in Task history and Agent history.

## The panel

- **Header:** working, waiting for you or idle, with the model, its effort and the current action.
- **Usage:** context and the 5-hour and 7-day limits. The mark on a ring is where even use would be by now; ⚠ means the limit runs out before it resets, at the window's average rate.
- **Tasks:** always in sight. The last list stays until another replaces it, with the time each task took and the agents working under it. With no list, it shows the latest actions.
- **Agents:** this round's agents and Codex runs, working or done. A round starts with each request of yours.
- **Background:** commands, monitors and workflows.
- **Task history:** past lists and finished background commands.
- **Agent history:** agents and Codex runs from earlier rounds.

**Marks:** `●` running, `✓` worked, `✗` failed, `–` stopped, `?` ended without reporting a result.

**Agent bars** fill from left to right. An agent that keeps its own task list shows its exact progress. For the others it is an estimate, based on how long earlier agents of that kind took in this session; only a finished agent fills the bar.

## The band

A row for the task list and one for each agent or Codex run at work, laid out as in the panel: name and task, time, a thin progress bar, state, model and tokens. When none of a kind is working, the last one of this round stays. It gives rows to three at most; the others show as `+2 working`, and the panel lists them all. Below, the session's totals, as running / ended / total, with their tokens: new input, cache writes and output, not cache reads. Next to the tasks are the tokens Claude itself spent.

## Options

`showCost` (off): shows Claude Code's dollar estimate.

## What it accesses

It only watches: it changes and blocks no tool, uses no network and calls no model. It runs `ls` and `grep` to read the Codex plugin's records and, on Linux, `/proc` to learn whether a background command ended. Of a command it shows the description or the program's name, never the arguments.

## Known limits

- On a Team or Enterprise account, notices that land mid-turn do not reach mods you installed. A command that ends that way shows `?` until its result arrives; a workflow may look active until it is stopped or the conversation is cleared.
- The `/proc` check works on Linux only.
- What ran before the mod loaded is not counted.
- Like any mod that watches tools, it keeps web searches from moving to the background.
