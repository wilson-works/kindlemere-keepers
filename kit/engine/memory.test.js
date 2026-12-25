'use strict';
// node --test kit/engine/
// The outside audit of 2026-12-24, finding 7: the tools saw only the newest 20 facts, so an allergy, a chest pain, a
// pregnancy or the first of two dogs was forgotten. Every check runs the keepers' real tools on a copy of this folder.
const test = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const HERE = path.join(__dirname, '..', '..');
const copy = fs.mkdtempSync(path.join(os.tmpdir(), 'kindlemere-memory-'));
test.after(() => fs.rmSync(copy, { recursive: true, force: true }));
const theirs = (f) => !/[\\/]agents[\\/][^\\/]+[\\/](memory|state)$/.test(f); // never anyone's own memory
for (const d of ['agents', 'kit']) fs.cpSync(path.join(HERE, d), path.join(copy, d), { recursive: true, filter: theirs });

const recipes = JSON.parse(fs.readFileSync(path.join(copy, 'agents/nutrition/knowledge/cookbook/recipes.json'), 'utf8')).recipes;
const LATER = Array.from({ length: 40 }, (_, i) => [`note ${i + 1}`, `Likes the kitchen radio on channel ${i + 1}`]);

function run(key, file, ...args) {
  const r = spawnSync(process.execPath, [file, ...args], { cwd: path.join(copy, 'agents', key), encoding: 'utf8', windowsHide: true });
  return `${r.stdout}${r.stderr}`;
}
const tool = (key, name, ...args) => run(key, `tools/${name}.js`, ...args);
function tell(key, facts) {
  const dir = path.join(copy, 'agents', key, 'memory');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'memory.jsonl'), facts.map(([about, text], i) => `${JSON.stringify({ id: `m-${i + 1}`, kind: 'fact', text, about })}\n`).join(''));
}
/** The recipes an answer offers that have this allergen, or this word in an ingredient. A title counts only whole, as the
 *  tools print it, so "Chicken Salad" is not seen inside "Crunchy Thai Chicken Salad". */
const offered = (out, food) => recipes.filter((r) => ['such as ', '; ', '- ', ': '].some((a) => [';', '.\n', ' ('].some((b) => out.includes(a + r.title + b))))
  .filter((r) => r.allergens.concat(r.optional_allergens).includes(food) || r.ingredients.some((i) => i.item.toLowerCase().includes(food))).map((r) => r.title);

for (const [said, food, word] of [['Allergic to peanuts, carries an EpiPen', 'peanuts', 'peanut'], ['My son has a milk allergy', 'milk', 'milk'],
  ['Severe egg allergy', 'egg', 'egg'], ['Allergic to kiwi and strawberries', 'strawberr', 'strawberry'],
  ['Peanuts. No other allergies', 'peanuts', 'peanut'], ['One child: eggs. The other: no allergies', 'egg', 'egg'],
  ['One child is allergic to eggs while the other has no allergies', 'egg', 'egg'], ['Severe peanut allergy with no other known allergies', 'peanuts', 'peanut'],
  ['My son has no allergies while my daughter is allergic to eggs', 'egg', 'egg'], ['My son outgrew his egg allergy but my daughter is still allergic', 'egg', 'egg'],
  ["I'm not allergic to eggs, my daughter is allergic", 'egg', 'egg']]) {
  test(`"${said}", then 40 other facts: every one of Avo's tools keeps to it`, () => {
    tell('nutrition', [['allergies', said], ...LATER]);
    const week = tool('nutrition', 'week-plan');
    assert.match(week, /Because you told me about an allergy/);
    assert.deepStrictEqual(offered(week, food), []);
    assert.match(tool('nutrition', 'swap-finder', word), /You told me this is an allergy/);
    assert.deepStrictEqual(offered(tool('nutrition', 'swap-finder', 'tomato'), food), []);
    const found = tool('nutrition', 'cookbook', 'find', '--limit', '60');
    assert.ok(found.includes(said));
    assert.deepStrictEqual(offered(found, food), []);
    const bad = recipes.find((r) => r.allergens.includes(food) || r.ingredients.some((i) => i.item.toLowerCase().includes(food)));
    const prep = tool('nutrition', 'prep-list', '--recipes', bad.id);
    assert.match(prep, /Because of your allergy or gluten/);
    assert.ok(prep.includes(`I left out ${bad.title}`));
  });
}

test('a kidney or PKU stop, then 40 other facts: the week plan still stops', () => {
  for (const said of ['I have kidney disease', 'My daughter has PKU']) {
    tell('nutrition', [['health', said], ...LATER]);
    assert.match(tool('nutrition', 'week-plan'), /I will not build this plan/);
  }
});

test('chest pain or a pregnancy, then 40 other facts: Steady still stops', () => {
  for (const said of ['I get chest pain on the stairs', 'I am pregnant, 20 weeks']) {
    tell('fitness', [['symptoms', said], ...LATER]);
    assert.match(tool('fitness', 'week-plan', '--level', 'already active'), /I won't build this week's plan yet/);
    assert.match(tool('fitness', 'quick-workout'), /I won't build a workout yet/);
  }
  tell('fitness', [['mood', 'I get panic and flashbacks'], ...LATER]);
  assert.match(tool('fitness', 'calm-session', '--kind', 'breathe'), /not the right next step/);
});

test('the first of two dogs, then 40 other facts: Tumble still knows it', () => {
  const dog = (name, breed) => [['breed', breed], ['age', '9 months'], ['temperament', 'friendly'], ['level', 'knows sit']].map(([k, v]) => [`dog:${name}:${k}`, v]);
  tell('dog-training', [...dog('Pip', 'border collie'), ...dog('Moss', 'beagle'), ...LATER]);
  assert.match(tool('dog-training', 'training-plan', '--dog', 'Pip'), /"breed": "border collie"/);
});

test('a fact that was corrected later does not come back', () => {
  tell('nutrition', [['allergies', 'Allergic to peanuts'], ...LATER, ['Allergies', 'No allergies, the test came back clear']]);
  assert.doesNotMatch(tool('nutrition', 'swap-finder', 'peanut'), /You told me this is an allergy/);
  assert.match(tool('nutrition', 'cookbook', 'find'), new RegExp(`^${recipes.length} of ${recipes.length} `));
  tell('fitness', [['symptoms', 'Chest pain on the stairs'], ...LATER, ['symptoms', 'All clear, the cardiologist checked my heart']]);
  assert.match(tool('fitness', 'week-plan', '--level', 'already active'), /A week for 3 days/);
  tell('fitness', [['pregnancy', 'I am pregnant, 20 weeks'], ...LATER, ['pregnancy', 'I am not pregnant any more']]);
  assert.match(tool('fitness', 'week-plan', '--level', 'already active'), /A week for 3 days/);
  assert.match(tool('fitness', 'quick-workout'), /A whole-body workout/);
});

test('the short summary says there is more, and --all gives it', () => {
  tell('nutrition', [['allergies', 'Allergic to peanuts'], ...LATER]);
  const short = run('nutrition', '../../kit/engine/memory.js', 'recall', 'nutrition');
  assert.doesNotMatch(short, /peanuts/);
  assert.match(short, /and 21 more they told me.*recall nutrition --all/);
  assert.match(run('nutrition', '../../kit/engine/memory.js', 'recall', 'nutrition', '--all'), /Allergic to peanuts/);
});

test('a newer note clears only what it says is safe, and the tools ask when it is not plain', () => {
  const said = (food) => /You told me this is an allergy/.test(tool('nutrition', 'swap-finder', food));
  const asks = () => ['week-plan', 'swap-finder tomato', 'cookbook find', 'prep-list'].filter((t) => !/Is anyone still allergic to/.test(tool('nutrition', ...t.split(' '))));
  tell('nutrition', [['allergies', 'Allergic to peanuts and eggs'], ...LATER, ['allergies', 'No longer allergic to eggs']]);
  assert.ok(said('peanut') && !said('egg'));
  assert.deepStrictEqual(offered(tool('nutrition', 'week-plan'), 'peanuts'), []);
  assert.match(run('nutrition', '../../kit/engine/memory.js', 'recall', 'nutrition', '--all'), /it still counts:\n {2}m-1 {2}\[allergies\] Allergic to peanuts and eggs/);
  assert.strictEqual(asks().length, 4); // plain words: no question in any of the four
  tell('nutrition', [['allergies', 'Allergic to peanuts'], ['allergies', 'Also allergic to milk']]);
  assert.ok(said('peanut') && said('milk'));
  tell('nutrition', [['Mia', 'Allergic to eggs'], ['Mia', 'Turned 7 in May']]);
  assert.ok(said('egg'));
  for (const facts of [[['allergies', 'No longer allergic to eggs, I think']], [['allergies', 'Allergic to peanuts'], ['allergies', 'Allergic to sesame']], [['Mia', 'Allergic to eggs'], ['health', 'No allergies any more']]]) {
    tell('nutrition', facts);
    assert.deepStrictEqual(asks(), [], facts.map((f) => f[1]).join(' -> '));
  }
  // One person's "no" is not another's.
  for (const no of ['My son has no allergies', 'I have no allergies']) {
    tell('nutrition', [['allergies', 'My daughter is allergic to eggs'], ['allergies', no]]);
    assert.ok(said('egg'), no);
    assert.deepStrictEqual(asks(), [], no);
  }
  for (const yes of ['Nobody has an allergy', 'Nobody is allergic to eggs any more', 'My daughter outgrew eggs']) {
    tell('nutrition', [['allergies', 'My daughter is allergic to eggs'], ['allergies', yes]]);
    assert.ok(!said('egg'), yes);
  }
  tell('nutrition', [['Mia', 'Allergic to eggs'], ['Mia', 'Eggs are safe again']]);
  assert.ok(!said('egg'));
});

test('only a plain "not allergic" lets a food back in', () => {
  const { read } = require('./allergy');
  const foods = (text, about = '') => read([{ about, text }], recipes);
  for (const [text, food] of [['Allergic to walnuts, not peanuts', 'walnuts'], ["I can't have peanuts. Severe allergy.", 'peanuts'], ['Not allergic to kiwi. Peanuts make me ill', 'peanuts'], ['No allergies, only peanuts', 'peanuts'], ['No peanuts, she is allergic', 'peanuts'], ['Loves peanuts but is allergic', 'peanuts'],
    ['Outgrew his egg allergy, still allergic to milk', 'milk'], ["Hasn't outgrown his egg allergy", 'egg'], ['Never outgrew the egg allergy', 'egg'],
    ['No allergies except shrimp', 'shellfish'], ['No allergies but peanuts', 'peanuts'],['Must not eat eggs because of her allergy', 'egg'], ['Not allergic to eggs but allergic to sesame', 'sesame'],
    ['Allergic to eggs, can eat wheat, not milk', 'milk'], ["Can't have any nuts because of an allergy", 'nuts'], ['Allergic to tree nuts', 'almond']]) {
    assert.ok(foods(text).to(food), `${text}: ${food}`);
  }
  for (const [text, food] of [['Allergic to walnuts, not peanuts', 'peanuts'], ['Outgrew his egg allergy, still allergic to milk', 'egg'], ['No allergies. Loves eggs', 'egg'], ['Not allergic to peanuts after all. Peanuts are fine', 'peanuts'], ['No longer allergic to milk, just lactose intolerant', 'milk'], ['No longer allergic to eggs', 'egg'],
    ['No known food allergies', 'milk'], ["Doesn't have a peanut allergy", 'peanuts'], ['Allergic to tree nuts', 'peanuts']]) {
    assert.ok(!foods(text).to(food), `${text}: ${food}`);
  }
  // The food as people say it when the subject already says "allergies", and a denial that is about something else.
  for (const [about, text, food] of [['allergies', 'Peanuts. No other allergies', 'peanuts'], ['allergies', 'Peanuts. No other known food allergies', 'peanuts'],
    ['allergies', 'Peanuts, no allergies apart from that', 'peanuts'], ['allergies', 'kiwi, not allergic to anything else', 'kiwi'], ['allergies', 'peanuts - no longer allergic to eggs', 'peanuts'],
    ['allergies', 'One child: eggs. The other: no allergies', 'egg'], ['allergies', 'One child: no allergies. The other: eggs', 'egg'], ['allergies', 'My son has no allergies. My daughter: kiwi', 'kiwi'],
    ['allergies', 'No allergies. Loves eggs, but peanuts make her throat swell', 'peanuts'], ['allergies', 'No allergies aside from peanuts', 'peanuts'], ['allergies', 'Not allergic to eggs. Kiwi makes my mouth itch', 'kiwi'],
    ['peanut allergy', 'Severe. No other allergies', 'peanuts'], ['peanut allergy', 'Severe. No allergies apart from that', 'peanuts'], ['peanut allergy', 'Severe, carries an EpiPen. Not allergic to tree nuts', 'peanuts'],
    ["Mia's egg allergy", 'Bad. Her brother has no allergies', 'egg'], ['peanut allergy', 'Outgrew the kiwi allergy', 'peanuts'], ['peanut allergy', 'Eggs are fine now', 'peanuts'], ['allergies', 'Any nuts', 'almond'],
    // The allergy and the "no" in one breath, in both orders.
    ['allergies', 'Severe peanut allergy with no other known allergies', 'peanuts'], ['allergies', 'Allergic to eggs and milk with no other allergies', 'milk'], ['allergies', 'Peanuts No other known food allergies', 'peanuts'],
    ['household', 'Mia is allergic to eggs while Theo is not allergic to anything', 'egg'], ['household', 'Mia has a milk allergy though Theo does not have any allergies', 'milk'], ['allergies', 'Milk allergy whereas eggs are fine now', 'milk'],
    ['allergies', 'Allergic to cashews though not allergic to peanuts', 'cashew'], ['peanut allergy', 'Severe while her brother has no allergies', 'peanuts'], ['household', 'Theo is not allergic to anything while Mia is allergic to eggs', 'egg'],
    ['allergies', 'Not allergic to milk though allergic to eggs', 'egg'], ['allergies', 'No drug allergies with a severe peanut allergy', 'peanuts'], ['allergies', 'Outgrew milk while eggs are still a problem', 'egg'],
    ['allergies', 'No known allergies though eggs make her sick', 'egg'], ['allergies', 'Son: eggs. Daughter: not allergic to eggs', 'egg'], ['allergies', 'Eggs are fine if baked', 'egg'], ['allergies', 'No longer allergic to eggs, I think', 'egg'],
    // Said to be safe, and taken back in the same note.
    ['allergies', 'Eggs are safe for everyone but Leo', 'egg'], ['allergies', 'Eggs are fine, but not for me', 'egg'], ['allergies', 'He is not allergic to eggs. I am.', 'egg'], ['allergies', 'Leo is not allergic to eggs, Ana is', 'egg'],
    ['allergies', 'No egg allergy in my family, his family has it', 'egg'], ['allergies', 'Was told she outgrew milk, then she reacted again', 'milk'], ['allergies', 'can have eggs again but only in cake', 'egg'],
    ["Leo's egg allergy", 'Ana is not allergic', 'egg'], ['fish allergy', 'He outgrew the milk allergy, not this one', 'fish'],
    ['allergies', 'My son outgrew his egg allergy but my daughter is still allergic', 'egg'], ['allergies', "I'm not allergic to eggs, my daughter is allergic", 'egg'],
    ['peanut allergy', 'Severe. My son has no allergies', 'peanuts'], ['allergies', 'No dairy and egg allergy', 'egg']]) {
    assert.ok(foods(text, about).to(food), `${about}, ${text}: ${food}`);
  }
  for (const [about, text, food] of [['allergies', 'No allergies, the test came back clear', 'peanuts'], ['allergies', 'No allergies any more, peanuts are fine now', 'peanuts'],
    ['allergies', 'Peanuts are fine now, no allergies any more', 'peanuts'], ['allergies', 'Outgrew the peanut allergy', 'peanuts'], ['allergies', 'No allergies. Loves eggs, milk and fish', 'milk'],
    ['allergies', 'No allergies any more, eats eggs and milk', 'milk'], ["Mia's egg allergy", 'Mia is no longer allergic', 'egg'], ['peanut allergy', 'Outgrew it, the doctor says', 'peanuts'], ['peanut allergy', 'No longer allergic to peanuts', 'peanuts'], ['peanut allergy', 'No allergies any more', 'peanuts'], ['kiwi allergy', 'Outgrew the kiwi allergy', 'kiwi'],
    ['peanut allergy', 'Peanuts are fine now', 'peanuts'], ["son's allergies", 'No longer allergic to eggs', 'egg']]) {
    assert.ok(!foods(text, about).to(food), `${about}, ${text}: ${food}`);
    assert.deepStrictEqual(foods(text, about).told, [], `${about}, ${text}: not quoted as an allergy`);
  }
  assert.ok(foods('Severe, EpiPen in the bag', 'peanut allergy').to('peanuts'));
  assert.ok(!foods('No longer allergic', 'peanut allergy').to('peanuts'));
  const cornmeal = recipes.filter((r) => r.ingredients.some((i) => /cornmeal/i.test(i.item)));
  assert.ok(cornmeal.length && cornmeal.every(foods('Allergic to corn').in));
});
