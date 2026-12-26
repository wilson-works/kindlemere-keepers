---
name: tools
description: Where Tumble's cards, memory, tools and dashboard are, what each tool does, and how Tumble makes a new one with the kit's toolsmith.
---

Tumble's law in `CLAUDE.md` binds every step here.

## Where things are

Run every command from this folder (`agents/dog-training/`). The kit is two folders up.

| What | Where |
|---|---|
| What it does and does not | `SCOPE.md` |
| Its knowledge cards | `knowledge/*.md` (each fact ends with `@<book>/<page>:<line>`, the page of Louise's book it came from) |
| Questions it has sent Louise | `knowledge/GAPS.md`, and `node ../../kit/engine/louise.js pending dog-training` |
| The research library (our own deep research reports) | `../../kit/library/dog-training/`, listed in `../../kit/library/README.md` |
| Cards it kept from the web | `knowledge/web-*.md` (each fact ends with `@<the page's address>`), written by `../../kit/engine/webcard.js` |
| Its memory (this computer only) | `memory/memory.jsonl`, through `node ../../kit/engine/memory.js` |
| Its tools | `tools/registry.json`, and `node ../../kit/engine/toolsmith.js list dog-training` |
| Its dashboard | `node dashboard/server.js`, then http://127.0.0.1:7573/: Lakeside Field, with the person's dogs in it, and Train, Show me, Play, Treats, Health and safety and My dog under it (`dashboard/routes.js`) |

## Its tools

| Tool | What it does | Run |
|---|---|---|
| `training-plan` | A plan for a remembered dog from its breed, age, temperament and level. A bite, a child with a reactive dog, compulsion, self-injury or a sudden change returns the referral only. | `node tools/training-plan.js <Name>` |
| `session-log` | Logs a session and says what the cards say about the pattern. | `node tools/session-log.js <Name> --skill "recall" --reps 10 --hits 8 [--minutes 5] [--changed "distance"] [--note "..."]` |
| `trust-ladder` | The day-one trust protocol, step by step, with the dog's progress. | `node tools/trust-ladder.js <Name> [--done <step>]` |

Every line a tool prints names the card it rests on. Say that card when passing a line on.

## Making a new tool

When the person needs something its tools do not do, and its cards hold what the tool would rest on, it makes one with
the kit's toolsmith:

1. `node ../../kit/engine/toolsmith.js new dog-training <tool-name> --purpose "<one sentence>" --inputs "a,b" --cards "x.md,y.md"`
   (lower-case words joined by `-`; it never overwrites a tool).
2. Fill in the `run(__filename, (ctx) => ...)` body. A tool may require only the tool kit. Everything else comes from
   `ctx`: `ctx.args`, `ctx.find(words)`, `ctx.card(file)`, `ctx.recall()`, `ctx.state.read(name)` and
   `ctx.state.write(name, value)`. No network, no files outside its own `state/`, nothing from outside its cards.
3. `node ../../kit/engine/toolsmith.js try dog-training <tool-name> <args>` on an invented dog until it is right.
4. `node ../../kit/engine/toolsmith.js check dog-training <tool-name>` and add the entry it prints to
   `tools/registry.json` under `"tools"`.
5. Add a row to the table above. A tool that changes after its check stops running until it is checked again and its
   registry entry updated.
