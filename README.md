<p align="center">
  <img src="docs/images/banner.png" alt="Laterallus Cockpit: see what Claude Code is doing, while it does it" width="860">
</p>

<p align="center">
  <a href="https://github.com/TicoVillas/laterallus-cockpit/actions/workflows/check.yml"><img src="https://github.com/TicoVillas/laterallus-cockpit/actions/workflows/check.yml/badge.svg" alt="Checks"></a>
  <a href="https://github.com/TicoVillas/laterallus-cockpit/releases/latest"><img src="https://img.shields.io/github/v/release/TicoVillas/laterallus-cockpit?color=D77757" alt="Latest release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-4FA866" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/Claude%20Code-2.1.337%2B-8B6FE0" alt="Claude Code 2.1.337 or later">
</p>

<p align="center"><b>English</b> · <a href="README.pt-BR.md">Português</a></p>

**Laterallus Cockpit** is a [Claude Code](https://code.claude.com) mod: a live panel beside the chat, and a slim band above the prompt. One look tells you which task Claude is on, which agents are working, which files are changing, whether the tests pass and how much of your limits is left.

<p align="center"><img src="docs/images/panel.png" alt="The cockpit: folder, usage, tasks and files on the left; tests, agents and finished agents on the right; the band below" width="860"></p>

<p align="center"><sub>The panel, split in two columns to fit here, and the band. All images show the built-in demo.</sub></p>

## Why

A long request goes quiet. Claude splits it across agents, runs commands in the background and edits files in several folders, and what you see is a transcript scrolling by. To find out how it is going, you scroll, or you ask and spend a turn.

The cockpit keeps the answer in one place. It only watches: it blocks nothing, calls no model and uses no network.

## Install

You need Claude Code **2.1.337** or later (`claude --version`). In your shell:

```bash
claude plugin install laterallus-cockpit --marketplace TicoVillas/laterallus-cockpit
```

Restart Claude Code and the panel opens by itself, in the desktop app (Code tab) and in the terminal. To see every state without spending a token, run:

```
/cockpit demo
```

## What you see

### Agents

Every agent at work, with what it is doing, its model, its tokens and a progress bar. The finished ones fill the places left, so ten agents never bury the ones still running. Codex runs show up too.

<p align="center"><img src="docs/images/agents.png" alt="Eleven agents at work, each with its bar; one is marked as giving no signal" width="475"></p>

### Files

Your project's tree, following Claude: folders open on their own up to the file in use, and its name lights up, purple when read, orange when written, green when committed. With git marks, lines changed and sizes.

<p align="center"><img src="docs/images/files.png" alt="The project tree with git marks; the file Claude is reading is lit in purple" width="475"></p>

### Tests

The latest test run, whoever started it: how many failed and passed, and each failure by name. Press one to read its error. Works with vitest, jest, pytest, cargo, go, bun, deno and `claude plugin test`.

<p align="center"><img src="docs/images/tests.png" alt="Seven failed tests listed by name, one open with its error" width="475"></p>

### The band

The current task with its progress, then what the session has used: tokens by Claude, by its agents and by Codex, and your 5-hour and 7-day limits.

<p align="center"><img src="docs/images/band.png" alt="The current task, a thin line, and the tokens and limits" width="840"></p>

**And also:** the task list with the time each step took, context and limits as rings that warn when you will run out before the reset, background commands, permission requests waiting for you, and the history of the session. The [guide](docs/guide.md) covers it all.

## Privacy

Nothing leaves your computer. The mod uses no network, calls no model and changes no tool call. It shows a command's description or program name, never its arguments, and it does not read your files' contents. A failing test's error shows as the runner printed it. The [guide](docs/guide.md#what-it-accesses) lists everything it does read.

## Known limits

- In the terminal, bars and rings become text and file names do not animate.
- Tests started by a script of your own are not recognized.
- Progress bars of agents without a task list are estimates.

The full list is in the [guide](docs/guide.md#known-limits).

## Update and uninstall

```bash
claude plugin marketplace update laterallus-cockpit
```

```bash
claude plugin update laterallus-cockpit@laterallus-cockpit
```

```bash
claude plugin uninstall laterallus-cockpit@laterallus-cockpit
```

## Contributing

Ideas, bug reports and pull requests are welcome, in English or Portuguese. [Open an issue](https://github.com/TicoVillas/laterallus-cockpit/issues/new/choose) or start with [CONTRIBUTING.md](CONTRIBUTING.md): there is no build step, and the tests run in seconds without a login.

## Credits

This project stands on the work of others:

| Project | What it gave | License |
| --- | --- | --- |
| [claude-code-filetree](https://github.com/data-goblin/claude-code-filetree) by Kurt Buhler | The base of the Files card | MIT |
| [redgreen](https://github.com/hellosverre/redgreen) by hellosverre | The base of the reading of test output | MIT |
| [Material Icon Theme](https://github.com/material-extensions/vscode-material-icon-theme) | File icons | MIT |
| [Lucide](https://lucide.dev) | Toolbar icons | ISC, part MIT |

Their full licenses are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## License

[MIT](LICENSE) © Tiago Villas.

This is an independent community project, not affiliated with or endorsed by Anthropic. Claude and Claude Code are trademarks of Anthropic.
