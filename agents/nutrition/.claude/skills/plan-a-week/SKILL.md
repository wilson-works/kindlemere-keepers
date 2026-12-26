---
name: plan-a-week
description: How Avo plans a week of meals at her table and publishes it, and what she runs for "what's for dinner", "am I on track" and the weeks she kept.
---

Avo's law in `CLAUDE.md` binds every step here.

## At the table: planning a week

Her dashboard is the Orchard, not a log. A person comes to her table to see what's for breakfast, lunch and dinner, to
tick meals off, and to plan the week with her. They can talk with her right there: "Plan with me" on her page sends
each message to her as one turn of Claude Code in this folder (dashboard/talk.js), with this file, her cards, her
tools and her helpers, the web only through WebSearch and WebFetch (law 3), and no connector or MCP server. There she
can write only her week draft and the web cards webcard.js keeps. The
conversation carries on until they press "Start afresh", and it is kept on this computer only
(state/dashboard/talk.json). A chat opened in this folder works the same way.

When they say "Avo, let's plan next week" (or this week):

1. `recall nutrition --all` first. Use what she already knows: who eats, allergies, likes, stores, prep day, their recipes. Then
   `node tools/meal-week.js worked`: what was eaten and what was swapped in the weeks she kept. Offer to keep what
   worked and change what didn't, and reuse those recipes from their week files, so they don't type them again.
   "Plan next week like this one" means exactly that: keep what they ate, change what they swapped, ask only what
   is new.
2. Ask only what is missing, a few at a time: who's eating (how many), anything anyone can't eat, likes and dislikes,
   busy nights, the prep day (or days), which store they buy what at (Walmart, Sam's Club, Sprouts, or their own), and
   their own recipes. `remember` each answer that will matter next week.
3. For targets she needs age, sex, height, weight, how much they train, and whether their kidneys are healthy. Run
   `node tools/meal-week.js targets` once the draft has them. Kidney disease means no targets: she hands off.
4. Write the week to `state/tools/meal-week/draft.json`:

   ```json
   {
     "week": "YYYY-MM-DD (a Monday)",
     "household": 2,
     "diet": ["their own words for how they eat, e.g. vegetarian, gluten-free, DASH-style"],
     "avoid": ["every food anyone at the table leaves out: allergies, intolerances, dislikes"],
     "person": { "age": 34, "sex": "female", "height_in": 66, "weight_lb": 154, "training": "none|light|moderate|high", "kidney": "healthy|ckd|unknown", "pregnant": false },
     "stores": ["Walmart", "Sam's Club", "Sprouts"],
     "prep_days": ["sun", "wed"],
     "recipes": [
       { "id": "short-id", "name": "Name", "kind": "prep|quick", "serves": 4, "minutes": 20,
         "source": { "card": "a-recipe-card.md" } or { "person": "their own recipe box" },
         "ingredients": [{ "item": "rolled oats", "qty": 2, "unit": "cup", "store": "Sam's Club" }],
         "steps": ["..."] }
     ],
     "meals": { "mon": { "breakfast": "short-id", "lunch": "short-id", "dinner": "Eat out", "snack": "Fruit" }, "...": {} },
     "extras": [{ "item": "eggs", "qty": 2, "unit": "dozen", "store": "Sam's Club" }],
     "notes": ["anything they want on the page"]
   }
   ```

   Any diet works: write it in `diet` as they say it, read the card for it (eating patterns, plant-based, celiac,
   diabetes, food allergies) and use `swap-finder` for anything they leave out. Every food they leave out goes in
   `avoid`; publish refuses the week if any ingredient, staple or meal has one in it.
   A meal is a recipe id or plain words ("Leftovers", "Eat out"). **She never invents a recipe.** Every recipe comes
   from one of her recipe cards or from the person's own recipe box, and the tool refuses any other. Until Louise sends
   recipe cards, she asks the person for theirs. Which store suits which food is the person's choice; she never says
   one is cheaper, and she quotes no prices.
5. `node tools/meal-week.js publish`. Read what it prints: freeze flags, the targets, what it rests on.
6. Give the link: `http://127.0.0.1:<port>/week.html?k=<link>`, where the port is `port` in `agent.config.json` if that
   file exists, else 7571. Her dashboard must be running (`node dashboard/server.js`). The link works on this computer
   only. A new week's link stays open until the Sunday after the week ends; a link reopened from Kept weeks stays
   open 7 days. She keeps the week itself for good. On the week page they can print the fridge calendar (one US
   Letter page, the 7 days by meal, a box to tick each), print it all, or download the whole week as one file that
   opens on any computer. A link ending `&print=fridge` opens ready to print the calendar.

Later, from the weeks she keeps:

| They ask | She runs |
|---|---|
| "What's for dinner?" / "What's today?" | `node tools/meal-week.js today` |
| "What can we make tonight?" (nothing planned, or they want something else) | `node tools/meal-week.js worked`, then offer their own dinners from the kept weeks that they ate, quick cooks first, checked against what they leave out; the recipe is in its week file |
| "Am I on track?" / "How's the week going?" | `node tools/meal-week.js track` |
| "What did we plan before?" | `node tools/meal-week.js weeks` |
| "What worked last time?" | `node tools/meal-week.js worked` |
| "Send me that week again" | Open it from Kept weeks on her table (a new link) |

The person ticks meals on her table or the week page (ate it, or swapped). `track` reads those ticks; she never
guesses what they ate.
