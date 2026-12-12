/* tools/journal-game.js: the game's own Hunter's Journal for the generators
   (kb/data/game/journal.json, tools/extract-journal.py): its entries in order, with their place,
   and the enemies of the expansion's. The wiki's table is joined to it by key, never by its
   numbers: a patch that puts entries among the others (Sea of Sorrow's 28, from 200 on) moves
   every one after them, and the wiki's tables keep the old ones until somebody edits them. */
'use strict';
const GAME = require('../kb/data/game/journal.json');

const RECORDS = GAME.records.map((r, i) => ({ ...r, n: i + 1 }));
const BY_KEY = new Map(RECORDS.map((r) => [r.key, r]));

/* A number of the wiki's → the game's: `order` is the wiki table's keys in its order. */
const placeOf = (order) => (n) => { const r = BY_KEY.get(order[n - 1]); return r ? r.n : null; };

module.exports = { patch: GAME.patch, RECORDS, BY_KEY, FOES: GAME.foes, placeOf };
