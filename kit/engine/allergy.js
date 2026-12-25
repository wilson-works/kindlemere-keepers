'use strict';

/**
 * kit/engine/allergy.js — the foods someone said they are allergic to, and whether a recipe has one
 * (kit/CONTRACT.md, section 8: a tool gets it as ctx.allergy()). Node built-ins only.
 *
 *   read(facts)   facts as memory.recall(key).facts gives them: every current one, so a corrected fact is not here
 *     .foods          the words to leave out: the nine allergens by the names the cookbook uses, and any other word said
 *     .told           their own words, one per fact
 *     .to(food)       true when they said they are allergic to it
 *     .in(recipe)     the food of theirs this cookbook recipe has, or ''
 *     .among(recipes) the foods of theirs that any of these recipes has
 *
 * In doubt it leaves a food out: only a plain "not allergic to eggs" or "outgrew the egg allergy" lets one back in.
 */

const ALLERGY = /allerg|anaphyla|epi-?pen/i;
// What people say, by the name the cookbook uses. A named fish, shellfish or tree nut leaves out its whole group.
const NAMES = {
  milk: 'milk dairy casein whey lactose', egg: 'egg', fish: 'fish salmon tuna cod tilapia halibut catfish trout',
  shellfish: 'shellfish shrimp prawn crab lobster crawfish', 'tree nuts': 'treenut almond walnut cashew pecan pistachio hazelnut macadamia',
  nuts: 'nut', peanuts: 'peanut groundnut', wheat: 'wheat', gluten: 'gluten', soy: 'soy soya soybean', sesame: 'sesame tahini',
};
const NAME = new Map(Object.entries(NAMES).flatMap(([name, said]) => said.split(' ').map((w) => [w, name])));
const LISTED = { nuts: ['tree nuts', 'peanuts'], gluten: ['wheat'] };
// Words that describe a food or a person and name neither, so they never hide a recipe.
const PLAIN = new Set(('about all also and any are baby bad best black blend block brown can cans cold color container cooked crushed cube cup dark '
  + 'diced dried dry each extra firm for free fresh frozen from golden great green ground had half has have her higher his hot ice inch large lean '
  + 'leftover light lite low medium mixed natural not old one optional other package part piece plain quick raw red reduced regular ripe short '
  + 'small spray still style summer sweet the total tree type water white whole with work yellow').split(' '));
const DENIED = new RegExp(["\\b(not|never|no longer|isn't|aren't)( really| actually| even)? allergic\\b",
  '\\bno (longer |known |food |other |more )*allerg', '\\bno (tree )?\\w*[^s\\W] allerg', "\\bno longer (has|have) (a |an |any )?(tree )?(\\w+ )?allerg",
  "\\b(do|does)(n't| not) have (a |an |any )(tree )?(\\w+ )?allerg", "(?<!never |not |n't )\\b(outgrew|has outgrown|have outgrown|grew out of)\\b"].join('|'));
// "No allergies except shrimp" and "no allergies but shrimp" say shrimp is one; "just lactose intolerant" does not.
const EXCEPT = /\b(except|besides|apart from|other than|only|still|just|(?<=allerg(y|ies) )but)\b(?![^,.;]*intoleran)/g;

const single = (w) => (/ies$/.test(w) ? w.replace(/ies$/, 'y') : /oes$/.test(w) ? w.slice(0, -2) : /[^s]s$/.test(w) ? w.slice(0, -1) : w);
const nameOf = (w) => NAME.get(single(w)) || single(w);
const wordsOf = (t) => (t.replace(/\btree nuts?\b/g, 'treenut').match(/[a-z]{3,}/g) || []).filter((w) => !PLAIN.has(w)).map(nameOf);
const said = (v) => String(v || '').toLowerCase().replace(/’/g, "'");

/** The foods one fact names, or null when all it says is that they are not allergic. */
function foodsOf(fact) {
  const about = said(fact.about);
  const firm = []; // named where they say they are allergic
  const near = []; // named beside it: "Allergic to eggs, milk", or "I can't have peanuts. Severe allergy."
  const fine = new Set(); // named where they say they are not
  let denied = false;
  let none = false; // "no allergies": nothing else in this fact is one, unless they say so
  for (const sentence of said(fact.text).replace(EXCEPT, ', allergic to ').split(/[.;!?]/)) {
    const onIt = ALLERGY.test(about) || ALLERGY.test(sentence);
    let allergic = false; // the clause before said they are allergic, so "not peanuts" after it means they can have them
    for (const clause of sentence.split(/[,:()/&]|\b(?:and|but)\b/)) {
      const words = wordsOf(clause);
      const not = DENIED.test(clause);
      if (not || (allergic && /^\s*not\b/.test(clause))) {
        words.forEach((w) => fine.add(w));
        if (not) { denied = true; allergic = false; none = none || /\bno (longer |known |food |other |more )*allerg(y|ies)/.test(clause); }
        continue;
      }
      allergic = ALLERGY.test(clause);
      if (allergic) firm.push(...words);
      else near.push(...words.filter((w) => onIt || NAMES[w]));
    }
  }
  const rest = near.filter((w) => !fine.has(w));
  if (!denied) return firm.concat(rest, ALLERGY.test(about) ? wordsOf(about) : []);
  if (firm.length) return firm.concat(rest);
  const nine = none ? [] : rest.filter((w) => NAMES[w]);
  return nine.length ? nine : null;
}

function has(food, recipe) {
  const listed = recipe.allergens.concat(recipe.optional_allergens);
  if ((LISTED[food] || [food]).some((a) => listed.includes(a))) return true;
  if (food === 'gluten' && !recipe.diet.includes('gluten-free')) return true;
  const word = new RegExp(`\\b(${single(food)}(e?s|meal|starch)?|${single(food).replace(/y$/, 'ies')})\\b`, 'i');
  return recipe.ingredients.some((i) => word.test(i.item));
}

function read(facts) {
  const theirs = facts.filter((f) => ALLERGY.test(`${f.about || ''} ${f.text}`) && foodsOf(f));
  const foods = [...new Set(theirs.flatMap(foodsOf))];
  return {
    foods,
    told: theirs.map((f) => f.text),
    to: (food) => wordsOf(said(food)).some((w) => foods.includes(w)),
    in: (recipe) => foods.find((f) => has(f, recipe)) || '',
    among: (recipes) => foods.filter((f) => recipes.some((r) => has(f, r))),
  };
}

module.exports = { read };
