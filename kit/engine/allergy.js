'use strict';

/**
 * kit/engine/allergy.js — the foods someone said they are allergic to, and whether a recipe has one
 * (kit/CONTRACT.md, section 8: a tool gets it as ctx.allergy()). Node built-ins only.
 *
 * The rule: any food named in an allergy note stays off the menu, however it is worded. It comes back only when they
 * say plainly that it is safe (CLEARS), or that nobody has an allergy (NOBODY). In doubt it stays out and Avo asks: a
 * note that names someone else, or takes a word back ("eggs are fine, but not for Leo"), lets nothing back in.
 *
 *   read(facts, recipes)  facts: every fact the memory keeps, oldest first; recipes: the cookbook's, to know a food by
 *     .foods          the words to leave out: the nine allergens by the names the cookbook uses, and any other word said
 *     .told           their own words, one per note that still counts
 *     .ask            '' or the question for the person: the foods left out because their words were not plain
 *     .to(food)       true when they said they are allergic to it
 *     .in(recipe)     the food of theirs this cookbook recipe has, or ''
 *     .among(recipes) the foods of theirs that any of these recipes has
 *
 * The notes of one subject are read in order, so "no longer allergic to eggs" after "allergic to peanuts and eggs" lets
 * the eggs back in and keeps the peanuts. A note under another subject lets nothing back in: it makes a question.
 */

const ALLERGY = /allerg|anaphyla|epi-?pen/i;
// What people say, by the name the cookbook uses. A named fish, shellfish or tree nut leaves out its whole group.
const NAMES = {
  milk: 'milk dairy casein whey lactose', egg: 'egg', fish: 'fish salmon tuna cod tilapia halibut catfish trout',
  shellfish: 'shellfish shrimp prawn crab lobster crawfish', 'tree nuts': 'treenut almond walnut cashew pecan pistachio hazelnut macadamia',
  nuts: 'nut', peanuts: 'peanut groundnut', wheat: 'wheat', gluten: 'gluten', soy: 'soy soya soybean', sesame: 'sesame tahini',
};
const NAME = new Map(Object.entries(NAMES).flatMap(([name, words]) => words.split(' ').map((w) => [w, name])));
const LISTED = { nuts: ['tree nuts', 'peanuts'], gluten: ['wheat'] };
// Words that describe a food or a person and name neither, so they never hide a recipe.
const PLAIN = new Set(('about added after all also and any anymore are aren back bad bag best black blend block blood brown but came can cans carries carry '
  + 'challenge clear cleared clinic cold color confirmed container cooked crushed cube cup dark diced doctor doesn don dried dry each '
  + 'eat eats everyone everything extra family firm food for free fresh frozen from golden gone great green ground had half has have her higher his home '
  + 'hot house ice inch isn jar just large lean leftover light lite longer low medium mild minute mixed more natural never none not nothing now old one only optional '
  + 'other package part passed piece plain quick raw red reduced regular result results ripe said say says serious severe she short small spray stick still style '
  + 'summer sweet test tests that the there they this total tree type was water white whole with work wrong yellow').split(' '));

// One food, or a list that ends in "and" or "or". Of a list with commas only, the first food counts: the rest stays out.
const W = '(?!(?:it|them|that|this|any|anything|all|the|an?|his|her|my|our|their|no|not|other|known|foods?|more|longer|further|additional)\\b)[a-z][a-z-]*';
const LIST = `${W}(?:(?:, ${W})*,? (?:and|or|nor) ${W}|/${W})*`;
const EITHER = LIST.replace('(?:and|or|nor)', '(?:or|nor)'); // "no milk or egg allergy"; "no dairy and egg allergy" may mean the eggs are one
// A statement has to stand on its own: "not allergic to eggs", never "not allergic to eggs in cake".
const START = '(?<=^ *|[.,;:!?()–—-] *|\\b(?:and|but|so|while|whereas|though|although|now) )';
const END = '(?= *(?:$|[.,;:!?()/–—]|-+ |\\b(?:but|though|although|while|whereas|yet|however|any ?more|now|after all|at all|either)\\b))';
const NOT = "(?:\\b(?:am|is|are|was|were) )?\\b(?:not|never|no longer|isn't|aren't|wasn't)(?: really| actually| even)?";
const NO = '(?:\\b(?:has|have|is|are) )?\\bno';
const HAS_NO = "\\b(?:no longer|doesn't|don't|does not|do not) (?:has|have)(?: an?| any| the| his| her)?";
const OUTGREW = "(?<!\\b(?:never|not|to|will|may|might|could|would|yet) |n't )\\b(?:outgrew|(?:has|have) (?:now )?outgrown|grew out of)";
const FINE = '(?:is|are) (?:all |now |completely )*(?:fine|ok|okay|safe)(?: now| again| any ?more| for (?:everyone|us all|all of us)(?! but| except))*';
const CLEARS = [
  `\\b(?:nobody|no one|none of us) is (?:still )?allergic to (${LIST})${END}`,
  `${NOT} allergic to (${LIST})${END}`, `${NO} (?:known |food )*allerg(?:y|ies) to (${LIST})${END}`,
  `(?:${NO}|${HAS_NO}) (${EITHER})(?<=[^s\\W]) allerg(?:y|ies)${END}`, // "no egg allergy"; "no nuts, allergy" is not one
  `${OUTGREW} (?:(?:the|his|her|my|our|their|an?) )?(${LIST})(?: allerg(?:y|ies)| one)?${END}`,
  `${START}(?:now |all |the )?(${LIST}) ${FINE}${END}`, `${START}(?:the )?(${LIST}) (?:is|are) no longer (?:a problem|an issue|an allergy|allergens?)${END}`,
  `\\bcan (?:now )?(?:eat|have) (${LIST}) (?:again|now)${END}`, `(?<=\\ballergic to ${LIST},? (?:but )?)not (?:to )?(${LIST})${END}`,
  `${START}(?:(?:the|his|her|my) )?(${LIST}) allerg(?:y|ies) (?:is|are|has|have) (?:now |been )?(?:gone|outgrown|over)${END}`,
].map((s) => new RegExp(s, 'g'));
// "No allergies", "no longer allergic", "outgrew it". It counts only when the note says nothing else.
const NOBODY = new RegExp([`${NOT} allergic to (?:anything|any foods?|it|them)\\b`, `${NOT} allergic\\b(?! to\\b)`, `${NO} (?:known |food |more )*allerg(?:y|ies)\\b`,
  `${HAS_NO} (?:known |food )*allerg(?:y|ies)\\b`, '\\b(?:nobody|no one|none of us) (?:has|have|is) (?:any |an )?(?:food )?allerg(?:y|ies|ic)\\b(?: to anything\\b)?',
  `${OUTGREW} (?:it|them|that|all of (?:it|them)|(?:the|his|her) allerg(?:y|ies))\\b`, "^ *(?:it(?:'s| is| has)? )?(?:gone|outgrown|none|no longer an (?:allergy|issue))\\b"].join('|'), 'g');
const LIKES = new RegExp(`\\b(?:loves?|likes?|enjoys?|eats?|can (?:eat|have)) (${LIST})${END}`, 'g');
// "No other allergies", "not allergic to anything else": nothing is let back in, and nothing is in doubt.
const THAT = '(?:(?:apart|aside) from|besides|beyond|other than|except(?: for)?) (?:that|this|it|them|those|these)';
const NEUTRAL = new RegExp([`\\bno (?:known |food |drug )*(?:other|further|additional) (?:known |food |drug )*allerg(?:y|ies)\\b`, `${NOT} allergic to (?:anything|any foods?) (?:else|${THAT})\\b`,
  `${NOT} allergic to any other \\w+`, `\\bno (?:known |food )*allerg(?:y|ies) (?:to anything else|otherwise|${THAT})\\b`, '\\botherwise,? no (?:known |food )*allerg(?:y|ies)\\b',
  '\\b(?:no|none) others?\\b', '\\blactose[- ]intoleran\\w*'].join('|'), 'g');
const BUT_FOR = /\b(else|others?|otherwise|except|excepting|besides|apart|aside|beyond|than|only|just|still|yet|but)\b/;
const MAYBE = /\?|\b(maybe|might|(?<!in )may|perhaps|thinks?|thought|hopes?|hoping|probably|possibly|seems?|unsure|not sure|(don't|do not) know|if|unless|until|when|once|as long as|sometimes|often|now and then|a little|a bit|small|traces?|baked|cooked|raw)\b/;
// Left over beside "not allergic to eggs", these take it back: "but not for me", "Ana is", "his family has it".
const TAKEN_BACK = /\b(no|not|never|neither|nor)\b|n't\b|\b(has|have|had|got) (it|one|them|that)\b|\b(am|is|are|was|were|do|does|did|has|have)(?= *(?:[.,;:!?)]|$))/;
const ADDS = /\b(also|too|as well|another|in addition|plus)\b/;

const single = (w) => (/ies$/.test(w) ? w.replace(/ies$/, 'y') : /oes$/.test(w) ? w.slice(0, -2) : /[^s]s$/.test(w) ? w.slice(0, -1) : w);
const nameOf = (w) => NAME.get(single(w)) || single(w);
const said = (v) => String(v || '').toLowerCase().replace(/’/g, "'").replace(/\btree nut(s?)\b/g, 'treenut$1').replace(/\s+/g, ' ');
const wordsOf = (t) => (said(t).match(/[a-z]{3,}/g) || []).filter((w) => !PLAIN.has(w) && !ALLERGY.test(w)).map(nameOf);
const isNote = (f) => ALLERGY.test(`${f.about || ''} ${f.text}`);

/** One fact, once what it plainly clears is taken out: the words left are still out. */
function parse(fact) {
  const cleared = new Set();
  const maybe = MAYBE.test(said(fact.text));
  let text = said(fact.text).replace(NEUTRAL, ' ; ');
  if (!maybe) for (const re of CLEARS) text = text.replace(re, (all, list) => { wordsOf(list).forEach((w) => cleared.add(w)); return ' ; '; });
  const nobody = isNote(fact) && !maybe && text.search(NOBODY) >= 0 && !BUT_FOR.test(text);
  if (nobody) text = text.replace(NOBODY, ' ; ');
  const listed = (re) => [...text.matchAll(new RegExp(re, 'g'))].flatMap((m) => wordsOf(m[1]));
  const firm = new Set(listed(`(?<!\\b(?:not|never|longer) |n't )\\ballerg(?:ic|y|ies) to (${LIST})`).concat(maybe ? [] : listed(`(${LIST}) allerg(?:y|ies)\\b`)));
  const refused = new Set(listed(`\\b(?:no|not) (?:to )?(${LIST})`));
  const unclear = maybe || nobody || text.search(LIKES) >= 0 || /\b(fine|ok|okay|safe)\b/.test(text);
  const words = wordsOf(text);
  // "My daughter is still allergic", with no food beside it, is about the food the note just cleared.
  const bare = ALLERGY.test(text.replace(new RegExp(`\\ballerg(?:ic|y|ies) to ${LIST}|\\b${LIST} allerg(?:y|ies)\\b`, 'g'), ' '));
  const me = /\b(?:i|i'm|me|myself)\b/.test(said(fact.text));
  return {
    words, cleared, nobody, maybe, takenBack: TAKEN_BACK.test(text) || (bare && (cleared.size > 0 || nobody)), me, adds: ADDS.test(text), unliked: wordsOf(text.replace(LIKES, ' ; ')),
    doubted: words.filter((w) => !firm.has(w) && (unclear || cleared.has(w) || refused.has(w))),
  };
}

/** The facts of one subject, oldest first: the foods still out, the notes that say so, and the foods in doubt. */
function follow(facts, isFood) {
  const about = facts[0].about || '';
  const subject = ALLERGY.test(about) ? wordsOf(about.replace(/\w+['’]s\b/g, '')) : [];
  const known = new Set(wordsOf(about));
  // A word this subject has not used may be another person ("her brother has no allergies"): then it clears nothing told earlier.
  const stranger = (words) => words.some((w) => !isFood(w) && !known.has(w));
  // The people named so far: a "no" about one of them says nothing about another.
  const people = new Set();
  const one = (n) => { const who = n.words.filter((w) => !isFood(w)).concat(n.me ? ['me'] : []); return who.length > 0 && [...people].some((p) => !who.includes(p)); };
  let out = new Set();
  let notes = [];
  let ask = new Set();
  let last = -1;
  for (const f of facts) {
    const note = isNote(f);
    const n = parse(f);
    if (!note && !n.cleared.size) continue;
    last = f.at;
    if (n.nobody && !n.takenBack && !one(n) && !stranger(n.unliked) && !n.unliked.some(isFood)) { out = new Set(); notes = []; ask = new Set(); continue; }
    const sure = !n.takenBack && !one(n) && !stranger(n.words);
    const named = note ? n.words.concat(sure ? [] : [...n.cleared]) : [];
    const before = [...out, ...(note ? subject : [])];
    out = new Set(before.filter((w) => !(sure && n.cleared.has(w))).concat(named));
    const another = named.some(isFood) && !n.adds; // "allergic to sesame" after "allergic to peanuts": the peanuts too?
    for (const w of before) if ((!sure && (n.nobody || n.cleared.has(w))) || n.maybe || (another && !subject.includes(w))) ask.add(w);
    for (const w of named) if (n.doubted.includes(w) || (n.cleared.has(w) && !n.words.includes(w))) ask.add(w); else ask.delete(w);
    if (note) notes.push({ text: f.text, words: named.concat(subject), open: !n.cleared.size && !n.nobody });
    n.words.concat([...n.cleared]).forEach((w) => known.add(w));
    n.words.filter((w) => !isFood(w)).concat(n.me ? ['me'] : []).forEach((w) => people.add(w));
  }
  const told = notes.filter((n, i) => n.words.some((w) => out.has(w) && isFood(w)) || (n.open && i === notes.length - 1));
  return { about, last, out: [...out], told: told.map((n) => n.text), ask: [...ask].filter((w) => out.has(w)) };
}

function has(food, recipe) {
  const listed = recipe.allergens.concat(recipe.optional_allergens);
  if ((LISTED[food] || [food]).some((a) => listed.includes(a))) return true;
  if (food === 'gluten' && !recipe.diet.includes('gluten-free')) return true;
  const word = new RegExp(`\\b(${single(food)}(e?s|meal|starch)?|${single(food).replace(/y$/, 'ies')})\\b`, 'i');
  return recipe.ingredients.some((i) => word.test(i.item));
}

function read(facts, recipes = []) {
  const inBook = new Set(recipes.flatMap((r) => r.ingredients.flatMap((i) => wordsOf(i.item))));
  const isFood = (w) => Boolean(NAMES[w]) || inBook.has(w);
  const subjectOf = (f) => (f.about || '').toLowerCase();
  const subjects = new Map(); // a fact with no subject stands alone, as in memory.recall
  facts.forEach((f, at) => { const k = subjectOf(f) || at; subjects.set(k, (subjects.get(k) || []).concat({ about: f.about, text: f.text, at })); });
  const theirs = [...subjects.values()].filter((fs) => fs.some(isNote)).map((fs) => follow(fs, isFood));
  const foods = [...new Set(theirs.flatMap((s) => s.out))];
  const told = theirs.flatMap((s) => s.told);
  // Said later under another subject: that the food is safe, or that nobody has an allergy.
  const later = facts.map((f, at) => ({ at, subject: subjectOf(f), ...parse(f) })).filter((n) => n.cleared.size || (n.nobody && !n.unliked.length));
  const elsewhere = (s, w) => later.some((n) => n.at > s.last && (!n.subject || n.subject !== subjectOf(s)) && (n.nobody || n.cleared.has(w)));
  const ask = [...new Set(theirs.flatMap((s) => s.out.filter((w) => isFood(w) && (s.ask.includes(w) || elsewhere(s, w)))))];
  return {
    foods,
    told,
    ask: ask.length ? `I am not sure about ${ask.join(', ')}: you told me "${told.join('"; "')}". I leave that out until I know. Is anyone still allergic to ${ask.join(' or ')}?` : '',
    to: (food) => wordsOf(food).some((w) => foods.some((f) => f === w || (LISTED[f] || []).includes(w))),
    in: (recipe) => foods.find((f) => has(f, recipe)) || '',
    among: (list) => foods.filter((f) => list.some((r) => has(f, r))),
  };
}

module.exports = { read };
