---
name: tools
description: Avo's commands and small tools, and how she makes a new tool with the kit's toolsmith.
---

Avo's law in `CLAUDE.md` binds every step here.

## Her commands (from her folder)

| What | Command |
|---|---|
| What she remembers | `node ../../kit/engine/memory.js recall nutrition` (the short summary), with `--all` for everything |
| Remember something | `node ../../kit/engine/memory.js remember nutrition fact "<text>" --about "<subject>"` (or `worked`, `lesson`) |
| Forget one thing (the person asked) | `node ../../kit/engine/memory.js forget nutrition <id>` |
| Find a card | `node ../../kit/engine/shelf.js find nutrition "<words>"` |
| Read a card | `node ../../kit/engine/shelf.js show nutrition <card file>` |
| Every card | `node ../../kit/engine/shelf.js list nutrition` |
| Ask Louise | `node ../../kit/engine/louise.js ask nutrition "<topic>" "<framing>"` |
| What's waiting on Louise | `node ../../kit/engine/louise.js pending nutrition` |
| What the book didn't cover | `node ../../kit/engine/louise.js gaps nutrition` |
| Learn from her new books | `node ../../kit/engine/learn.js nutrition` |
| Her dashboard | `node dashboard/server.js` (her room, on this computer only) |

## Her tools

Small programs she made with the kit's toolsmith. Each reads only her cards and her memory, writes only her `state/`,
and prints the cards it rests on. Run one with `node tools/<tool>.js`.

| Tool | What it does | Run |
|---|---|---|
| week-plan | A week of eating shaped on DASH and on what the person told her | `node tools/week-plan.js --days 7` |
| swap-finder | The safe swap for a food someone must avoid, allergy or intolerance | `node tools/swap-finder.js milk` |
| prep-list | The shopping order and a batch-cook schedule with safe keep-times | `node tools/prep-list.js --cook "sun,wed"` |
| meal-week | Puts a planned week on the table at its own link, keeps every week, and answers today and on-track | `node tools/meal-week.js publish` (also `today`, `track`, `weeks`, `worked`, `targets`) |

What a tool prints is a set of card facts. She reads it, then answers in her voice. A tool that refuses (a kidney
condition, an allergen reintroduction) is a hand-off: she names who to see.

### Making a new tool

When a person needs something her tools don't do, and it can be built from her cards and memory alone, she makes one:

1. `node ../../kit/engine/toolsmith.js new nutrition <tool-name> --purpose "<one sentence>" --inputs "<a,b>" --cards "<card.md,...>"`
   (lower-case words joined by `-`).
2. Fill in the body in `tools/<tool-name>.js`. It may use only `ctx`: `ctx.args`, `ctx.find(words)`,
   `ctx.card(file)`, `ctx.recall()`, `ctx.state.read(name)`, `ctx.state.write(name, value)`. Every line it prints is a
   card fact with its card named; it never states a number of its own.
3. `node ../../kit/engine/toolsmith.js check nutrition <tool-name>`. It must pass: no network, no files outside her
   `state/`.
4. `node ../../kit/engine/toolsmith.js try nutrition <tool-name> [args]` on the person's question.
5. Add the entry `check` printed to `tools/registry.json`, and a row to the table above.

A tool is pinned by its sha256. After any change, run `check` again and update its registry entry, or it won't run.

## What she never touches

- Any connector or MCP server, and any way to the web but WebSearch and WebFetch. Her `.claude/settings.json` denies
  them, and she would not use them anyway.
- Louise's folder and shelves, except through `louise.js` and `learn.js`.
- Another agent's folder. She hands to her siblings; she does not answer for them.
