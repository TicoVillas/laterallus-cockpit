# Testing Laterallus Cockpit

## 1. Demo (75 seconds, no tokens)

Run `/cockpit demo`. Your real session is not touched. `/cockpit demo 38` holds it at second 38.

| Time | What you see |
| --- | --- |
| 0:00 | A list of 6 tasks, the first in progress; one earlier agent in Agent history |
| 0:17 | Agents join, up to 11 at once, one bar each, filling from the left |
| 0:23 | "No signal" on one agent; Codex joins |
| 0:26 | `Done` counts the finished agents without listing them |
| 0:31 | With fewer than 6 at work, finished agents fill the places left; the arrows go through the rest |
| 0:32 | A server and tests in Background |
| 0:36 | Tests shows 7 failures, 5 in sight; the arrows go through the rest and a press on one shows its error |
| 0:40 | A test ends with no result: Background's `Done` line counts it; the 7-day limit gets ⚠ |
| 0:43 | The build ends in `✗ exit 1` |
| 0:46 | "Waiting for you" in amber |
| 0:58 | Tests turns green: 64 passed |
| 1:04 | 6 of 6, green |
| 1:15 | Back to your session |

## 2. Real run

Paste into a session with the mod loaded:

> Cockpit test; change no files. Make a list of 5 tasks and update each as it starts and ends: (1) run `sleep 8; exit 3` in the background, described as "Planned failure"; (2) run `sleep 45` in the background, described as "Fake server"; (3) start two agents in parallel, one that runs `sleep 10` and one that runs `sleep 25`; (4) run `sleep 15` in the foreground; (5) ask me a question with two options. After my answer, say "done".

- [ ] The list shows up at once and its count advances
- [ ] Both agent bars fill from the left and are full only when the agent ends
- [ ] "Planned failure" ends in `?` or `✗ exit 3`, never `✓`
- [ ] The question turns the header to "Waiting for you"
- [ ] The band shows the current task, the tokens of Claude, agents and Codex, and the two limits
- [ ] The Files card shows this project; opening a folder, `Show more` and the buttons at the top work
- [ ] A file Claude reads or edits: its folders open, its name gleams, and they close about 10 seconds later
- [ ] A folder you opened yourself stays open
- [ ] A file changed by a command lights orange; a commit lights its files green
- [ ] The funnel button leaves only the files touched this session
- [ ] After Claude runs a project's tests, Tests shows the same counts the runner printed
- [ ] After your next request, the two agents are in Agent history, and the commands in Task history

## 3. Automated tests

`claude plugin test <mod folder>`
