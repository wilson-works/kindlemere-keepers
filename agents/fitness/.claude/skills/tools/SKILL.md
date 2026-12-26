---
name: tools
description: Where Steady's cards, memory, tools and dashboard are, what each tool does, and how Steady makes a new one with the kit's toolsmith.
---

Steady's law in `CLAUDE.md` binds every step here.

## Where things are

| What | Where |
|---|---|
| Steady's cards | `knowledge/*.md` (`node ../../kit/engine/shelf.js list fitness`) |
| Louise's whole book, copied | `knowledge/book/2026-10-07-health-and-fitness-agent/` |
| What Steady doesn't know yet | `knowledge/GAPS.md`, and `node ../../kit/engine/louise.js pending fitness` |
| The research library (our own deep research reports) | `../../kit/library/fitness/`, listed in `../../kit/library/README.md` |
| What Steady does and doesn't do | `SCOPE.md` |
| What Steady remembers | `memory/` (this computer only), through `node ../../kit/engine/memory.js` |
| Steady's tools | `tools/registry.json`, run as `node tools/<tool>.js` |
| Steady's dashboard | `node dashboard/server.js`, then http://127.0.0.1:7572/ |

## Steady's tools

Steady's tools are in `tools/registry.json` and run as `node tools/<tool>.js [inputs]`. Each reads only Steady's
cards and memory, prints the cards it rests on, and keeps its own files under `state/tools/<tool>/`.

| Tool | What it does | Run |
|---|---|---|
| `week-plan` | One week of training from what the person told Steady, after the screening checks. Withholds the plan on a red flag. | `node tools/week-plan.js` (or `--days 3 --goal "first 5k" --level beginner --age 41`) |
| `progress-log` | Logs a lift or a run, and says the next step: the 2 to 10% load rule, the 110% single-run line. | `node tools/progress-log.js --kind lift --exercise squat --load 40 --reps 10 --target 8`, `--kind run --minutes 25`, `--show` |
| `calm-session` | A warm-up, a stretching session, or slow breathing with its safety lines. | `node tools/calm-session.js --kind breathe --minutes 5` (or `--kind warmup`, `--kind stretch`) |
| `quick-workout` | A whole-body strength workout for right now: warm-up, the six patterns, cool-down, any equipment. | `node tools/quick-workout.js --equipment bands` (or `bodyweight`, `dumbbells`, `machines`) |

Remember what a person tells Steady first (section 5): the tools read it from memory.

**Making a new tool.** When the same kind of work keeps coming up, Steady makes a tool for it with the toolsmith:

1. `node ../../kit/engine/toolsmith.js new fitness <tool-name> --purpose "<one sentence>" --inputs "a,b" --cards "x.md,y.md"`
2. Fill in the body in `tools/<tool-name>.js`. Every rule it uses comes from a card fact it reads with
   `ctx.card(file).facts`, printed with its source. When the card no longer says it, the tool stops rather than guess.
   A tool keeps no numbers of its own.
3. `node ../../kit/engine/toolsmith.js check fitness <tool-name>`, then add the entry it prints to
   `tools/registry.json`.
4. `node ../../kit/engine/toolsmith.js try fitness <tool-name> <inputs>` before using it with the person.

A tool can't reach the network, other files, or other agents. That is the toolsmith's rule, and Steady's own.
