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
 * In doubt it leaves a food out: only a plain "not allergic to eggs", "outgrew the egg allergy" or "eggs are fine now"
 * lets one back in. "No other allergies" lets nothing back in, and "no allergies" only what no other part of the fact names.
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
const PLAIN = new Set(('about all also and any are baby back bad best black blend block brown came can cans child clear cold color container cooked '
  + 'crushed cube cup dark daughter diced doctor dried dry each extra firm food for free fresh frozen from golden gone great green ground had half has '
  + 'have her higher his hot ice inch large lean leftover light lite low medium mixed natural none not nothing now old one optional other package part '
  + 'piece plain quick raw red reduced regular result results ripe said say says she short small son spray still style summer sweet test tests the they total '
  + 'tree type was water white whole with work yellow').split(' '));
const DENIED = new RegExp(["\\b(not|never|no longer|isn't|aren't)( really| actually| even)? allergic\\b",
  '\\bno (longer |known |food |other |more )*allerg', '\\bno (tree )?\\w*[^s\\W] allerg', "\\bno longer (has|have) (a |an |any )?(tree )?(\\w+ )?allerg",
  "\\b(do|does)(n't| not) have (a |an |any )(tree )?(\\w+ )?allerg", "(?<!never |not |n't )\\b(outgrew|has outgrown|have outgrown|grew out of)\\b"].join('|'));
// "No allergies apart from that" is "no other allergies", and neither denies anything told in the same fact.
const THAT = /\b(except( for)?|besides|apart from|aside from|other than|beyond) (that|this|it|those|these|them)\b/g;
const OTHER = /\bno (known |food )*other (known |food )*allerg|\ballerg(ic|y|ies) (to any(thing|one|body)? )?(else|other)\b|\botherwise\b/;
// "No allergies except shrimp" and "no allergies but shrimp" say shrimp is one; "just lactose intolerant" does not.
const EXCEPT = /\b(except|besides|apart from|aside from|other than|beyond|only|still|just|(?<=allerg(y|ies) )but)\b(?![^,.;]*intoleran)/g;
// A denial that names a food ("no longer allergic to kiwi", "outgrew the kiwi allergy") says nothing about any other one.
const NOBODY = '(?!(no|known|food|the|his|her|my|our|their|an?|any\\w*|it|them|that|this|those|these|more|longer|real|severe|report|speak|allerg\\w*|outgr\\w+)\\b)';
const NAMED = new RegExp(`\\b(allerg(ic|y|ies) to|outgr\\w+|grew out of) ((the|his|her|my|our|their|an?) )?${NOBODY}\\w|\\b${NOBODY}\\w+ allerg(y|ies)\\b`);
const FINE_NOW = /\b(fine|ok|okay|safe) (now|again)\b/;
const LIKED = /\b(loves?|likes?|enjoys?|fine|ok|okay|safe|intoleran\w*|can (eat|have))\b|^\s*((i|he|she|we|they) )?(now )?eats?\b/;
const NOT = /\b(no|not|never|cannot|cant|dont|avoids?)\b|n't\b/;
const HURTS = /\b(react|itch|swell|swollen|rash|hives|sick|ill\b|vomit|throat|cannot|can't|avoid)/;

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
  let gone = false; // a denial that names no food ("no longer allergic") is about the food the subject names, unless it
  // is about someone else ("her brother has no allergies")
  const someoneElse = (before) => /\bother\b/.test(before) || wordsOf(before).some((w) => !wordsOf(about).includes(w));
  for (const sentence of said(fact.text).replace(THAT, 'else').replace(EXCEPT, ', allergic to ').split(/[.;!?]/)) {
    const onIt = ALLERGY.test(about) || ALLERGY.test(sentence);
    let allergic = false; // the clause before said they are allergic, so "not peanuts" after it means they can have them
    let liked = false; // "loves eggs, milk": the clause before was about food they like
    for (const clause of sentence.split(/[,:()/&–—]|\s-+\s|\b(?:and|but)\b/)) {
      const words = wordsOf(clause);
      const not = DENIED.test(clause);
      if (not && OTHER.test(clause)) continue;
      if (not || (FINE_NOW.test(clause) && !NOT.test(clause)) || (allergic && /^\s*not\b/.test(clause))) {
        words.forEach((w) => fine.add(w));
        if (!not) continue;
        denied = true;
        allergic = false;
        gone = gone || !(NAMED.test(clause) || words.some((w) => NAMES[w]) || someoneElse(clause.slice(0, clause.search(DENIED))));
        continue;
      }
      allergic = ALLERGY.test(clause);
      liked = !NOT.test(clause) && (LIKED.test(clause) || (liked && words.every((w) => NAMES[w])));
      if (allergic) firm.push(...words);
      else if (!denied) near.push(...words.filter((w) => onIt || NAMES[w]));
      else if (!liked) near.push(...words.filter((w) => NAMES[w] || (onIt && words.length === 1) || HURTS.test(clause)));
    }
  }
  const subject = ALLERGY.test(about) && !gone ? wordsOf(about.replace(/\w+'s\b/g, '')).filter((w) => !ALLERGY.test(w)) : [];
  const foods = firm.concat(near.concat(subject).filter((w) => !fine.has(w)));
  return foods.length ? foods : null;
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
    to: (food) => wordsOf(said(food)).some((w) => foods.some((f) => f === w || (LISTED[f] || []).includes(w))),
    in: (recipe) => foods.find((f) => has(f, recipe)) || '',
    among: (recipes) => foods.filter((f) => recipes.some((r) => has(f, r))),
  };
}

module.exports = { read };
