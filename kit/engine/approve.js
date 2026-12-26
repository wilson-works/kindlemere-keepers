'use strict';

/**
 * kit/engine/approve.js — a person approves a card a keeper made from the web (kit/CONTRACT.md, section 7b). Node
 * built-ins only.
 *
 *   approve(key, file)   writes `reviewed: <today>` into the card's front matter. Returns { card, reviewed }.
 *
 * CLI: approve.js <agent> <card file>
 *        Shows the card, asks, and approves it only when the person types yes. It runs only in a terminal a person is
 *        typing in: a keeper's own commands have no keyboard behind them, so a keeper cannot approve what it found, and
 *        no room lists this script among the commands its keeper may run.
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');
const common = require('./common');
const shelf = require('./shelf');

function webCard(key, file) {
  const card = shelf.show(key, file);
  if (card.refused) throw common.refuse(`${card.file} is refused: ${card.refused}`);
  if (card.origin !== 'web') throw common.refuse(`${card.file} is not a card from the web, so there is nothing to approve.`);
  if (card.reviewed) throw common.refuse(`${card.file} was already approved on ${card.reviewed}.`);
  return card;
}

function approve(key, file) {
  const card = webCard(key, file);
  const at = path.join(shelf.knowledgeDir(key), card.file);
  const reviewed = common.today();
  const text = fs.readFileSync(at, 'utf8').replace(/^(\uFEFF?---\r?\n)([\s\S]*?)(\r?\n---)/, (_, open, head, close) => {
    const lines = head.split(/\r?\n/).filter((l) => !/^\s*reviewed\s*:/i.test(l));
    return `${open}${lines.concat(`reviewed: ${reviewed}`).join('\n')}${close}`;
  });
  fs.writeFileSync(at, text, 'utf8');
  if (shelf.show(key, file).reviewed !== reviewed) throw common.refuse(`${card.file} did not read back as approved.`);
  return { card: card.file, reviewed };
}

module.exports = { approve };

if (require.main === module) {
  common.cli(async (args) => {
    const [key, file] = args._;
    if (!key || !file) throw common.refuse('Use: approve.js <agent> <card file>');
    if (!process.stdin.isTTY || !process.stdout.isTTY) {
      throw common.refuse('Only a person can approve a card. Open a terminal, run this command there yourself, and type yes.');
    }
    const card = webCard(key, file);
    process.stdout.write(`${card.title}\nFetched ${card.fetched} from: ${card.sources.join(', ')}\n\n${card.body.trim()}\n\n`);
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const said = await new Promise((resolve) => {
      rl.on('close', () => resolve(''));
      rl.question('Have you read these facts against their pages, and do you approve them? Type yes: ', resolve);
    });
    rl.close();
    if (said.trim().toLowerCase() !== 'yes') return { text: 'Not approved. Nothing was changed.', code: 1 };
    const r = approve(key, file);
    return { text: `Approved knowledge/${r.card} on ${r.reviewed}. Answers from it no longer say it is not reviewed.`, data: r };
  });
}
