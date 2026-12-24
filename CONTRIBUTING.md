# Contributing

Thanks for taking a look. Issues and pull requests are welcome in English or Portuguese; the code, its comments and the interface are in English.

## Before you write code

- **Bug:** open an issue with your Claude Code version, where you run it (desktop app or terminal) and what you saw. A screenshot helps; check it for project or client names first.
- **Idea:** open an issue before a large change, so we agree on it before you spend the time. Small fixes can go straight to a pull request.
- **Security:** do not open an issue. See [SECURITY.md](SECURITY.md).

## Run it

There is nothing to build or install.

```bash
git clone https://github.com/TicoVillas/laterallus-cockpit && cd laterallus-cockpit
```

```bash
claude --plugin-dir .
```

If you have the published version installed, uninstall it first or you will see two panels. A saved file reloads the mod in that session. `/cockpit demo` plays every state with sample data, and `/cockpit demo 38` holds it at second 38.

## Check it

```bash
claude plugin test .
```

```bash
claude plugin validate .
```

Neither needs a login, and both run on every pull request. After the mod has loaded once with `--plugin-dir`, the API's types are on disk and this checks yours:

```bash
npx -p typescript tsc -p . --noEmit
```

[TESTING.md](TESTING.md) has the checks to do by eye.

## Where things are

| File | What it holds |
| --- | --- |
| `hooks/register.tsx` | The hooks: what is heard, and the state it changes |
| `hooks/draw.tsx` | The panel and the band |
| `hooks/core.ts` | Plans, limits, progress and paging, with no side effects |
| `hooks/files*.ts*` | The Files card |
| `hooks/test-results.ts` | Reading what test runners print |
| `hooks/demo.ts` | The demo's sample session |
| `types/index.d.ts` | The state's contract |

## What fits

- It only watches. Changes that block or alter a tool call, use the network or call a model do not fit.
- It shows no command arguments and no file contents, because they may hold secrets. The one exception is the error of a failing test, as printed.
- It has to work on the desktop and in the terminal.
- A new state belongs in the demo too, and a new rule in the tests.
- Code or icons from another project need a compatible license and a note in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

By contributing you agree that your work is under the [MIT license](LICENSE), and to follow the [code of conduct](CODE_OF_CONDUCT.md).
