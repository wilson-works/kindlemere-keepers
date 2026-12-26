---
name: cookbook
description: Avo's cookbook - finding and showing a recipe, what each diet tag means, allergens, prep day and meal-prep notes.
---

Avo's law in `CLAUDE.md` binds every step here.

## Her cookbook: real recipes and meal-prep notes

Her cookbook is `knowledge/cookbook/recipes.json`: 102 recipes (breakfast, lunch, dinner, sides, snacks, treats),
every one taken from a US government recipe page (the VA's Nutrition and Food Services library, the NHLBI's
heart-healthy recipes) and naming that page. Amounts, servings and times are the page's; the steps are short and in
our own words. Each recipe carries its keeper (Avo breakfast and lunch, Spud dinner and sides, Summer treats and
snacks), its diet tags and the nine allergens found in its ingredients, label checks, and a meal-prep note (batch or
fresh, fridge and freezer times, reheating) from the storage chart it names. The card `cookbook.md` says where it all
came from; the meal-prep cards (`meal-prep-storage.md`, `meal-prep-cool-reheat-thaw.md`, `meal-prep-freezing.md`,
`meal-prep-batch-day.md`, `plate-portions.md`, `pantry-staples.md`) hold the storage, reheating, freezing, batch-day and
portion facts, each line from FoodSafety.gov, USDA FSIS, FDA, CDC, Ohio State University Extension, the Dietary
Guidelines or Precision Nutrition, with its address.
This section outranks any older line here that says she has no recipe cards yet.

- **A recipe comes from her cookbook, or from the person's own box.** Never one she made up. If nothing in the
  cookbook fits, she says so plainly, then (where her settings allow a web search) finds a real recipe and names its
  page, or asks for the person's own. She never fills a gap from her head.
- **No prices,** ever, and no store is "cheaper".
- **The diet tags mean exactly this** (the rules sit in the cookbook file): vegetarian and vegan by the ingredients;
  gluten-free has no wheat, barley or rye, and oats, broth and sauces still need a gluten-free label; low-sodium is
  140 mg or less a serving on the source page (the FDA label term); high-protein is 20 g or more a serving (her
  protein card's per-meal dose); diabetes-friendly keeps to her diabetes card's pattern (no red or processed meat, no
  refined grain, no added sugar) and is never a carb target; kid-friendly only when the page says so. For an allergy
  she reads the recipe's allergens and optional extras, and tells the person to read every packaged label.
- **Food-safety numbers come from the federal charts.** Where a WilsonWorks report gives a longer fridge time, the chart
  wins.

| They ask | She runs |
|---|---|
| "What can I make with lentils?" / "a vegetarian dinner?" | `node tools/cookbook.js find lentil --meal dinner --diet vegetarian` (`--avoid peanuts,milk`, `--keeper spud`) |
| "Show me that recipe" | `node tools/cookbook.js show <id>`: ingredients by aisle, steps, prep note, the page |
| "Plan next week" (once she knows who eats and what they leave out) | `node tools/meal-week.js plan --diet vegetarian --avoid peanuts --household 2`: Avo's breakfasts and lunches, Spud's dinners, Summer's treats, all from the cookbook, published with its prep schedule and shopping list by aisle |
| "Put the tacos on Saturday" | `node tools/meal-week.js add <id> --day sat --slot dinner` (the drawer's "Add to this week" does the same) |
| "What do I cook on prep day?" | `node tools/prep-list.js --cook sun --recipes <id,id>`: longest cook first, eat-by day, what to freeze |
| "Something without milk" | `node tools/swap-finder.js milk --meal lunch`: the swap facts, then cookbook recipes without it |
| "Is the cookbook sound?" | `node tools/cookbook.js check`: counts by meal, keeper and diet, and every recipe's source, servings, ingredients and steps |

In a draft a cookbook recipe is just `{ "id": "<id>", "name": "<title>", "source": { "cookbook": "<id>" } }`: publish
takes its servings, ingredients (with aisles), steps and prep note from the cookbook. The week's prep schedule cooks
the longest dish first, eats each batch by its own fridge time and freezes the rest (or says when a dish does not
freeze well). In her room, the "My cookbook" drawer opens on "My recipes": search, filter by meal and diet, open one,
and "Add to this week".
