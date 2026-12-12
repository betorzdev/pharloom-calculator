/* js/engine.js — Hornet's figures for a build: what the Crest screen shows. Pure: no DOM, and
   the maths never depends on the language (compute(state, lang) only picks the names).

   The damage model is the wiki's ("Damage Values and Enemy Health (Silksong)", design/00-study.md
   §2.1): weapon[level] × enemy_modifier[level] × (1 + Σ player modifiers), rounded half to the
   even integer, per hit. The enemy's modifier comes with Combat (phase 5): here it's 1. Two
   ladders: the Needle's level for the Needle, its Strike and the Silk Skills; the Crafting Kit's
   for the Tools (already per level in js/data.js). Player modifiers ADD inside the bracket
   (Hunter's focus, Beast's fury, Barbed Bracelet, Flintslate, Challenge; Shaman and Volt
   Filament for Skills); the Wanderer's critical hit multiplies after it. The wiki's exceptions
   to the rounding: the follow-up hits of Threefold Pin and Silkshot round down (roundDown).

   A build (normalize() fills what's missing):
     crest       a Crest id (js/data.js CRESTS)       hunterStage  1, 2 or 3 (Eva's evolutions)
     needle      0–4        kit, pouch   0–4         masks 0–5, spools 0–9, hearts 0–3 (gained)
     tools       Tool ids equipped                    skills       the Silk Skills equipped, one per Skill
                                                      slot the Crest has (the Shaman's three)
                                                      skill        the first of them, or null
     vest        the Vesticrest's extra slots open: { yellow, blue } (Eva's, at 12 and 20 slots)
     cursed      a save made while cursed (the Witch's curse, worn for a while in the story): the
                 Cursed Crest, no slots, no Tools or Skills, Bind fails and silk stops at 3 (the wiki's
                 Cursed Crest page); its slashes are the Witch's (the same page), so crest is 'witch'
     silkshot    which Silkshot the game holds: 'original', 'architect' or 'forge' (a game has one;
                 js/data.js, its attacks' variant), the Original by default
     focus       the Hunter's focus is up (its full stage: +0.3, or +0.5 evolved)
     fury        the Beast's fury is up                flint        Flintslate's buff is up
     challenge   the next hit after a Challenge (+0.5)
   compute() → { needle, strike, skills, tools, silk, health, slots, mods } (see each below).

   How fast: js/hero.js, each Crest's timings from the game's files. A slash waits max(cooldown,
   duration) after the one before (the game's HeroController.DidAttack); the Beast in fury has
   its own; Flea Brew's cooldown is shorter, but never below the slash itself. needle.speed. */
(() => {
  'use strict';
  const SS = globalThis.SS || (globalThis.SS = {});
  const D = SS.data || require('./data.js');
  const HERO = SS.hero || require('./hero.js');
  const CO = SS.collectibles || require('./collectibles.js');
  /* The Bind's times, from the Hero's Bind FSM (fsmtemplates_assets_shared, read on 28-Sep-2026):
     Multi Bind's Bind Time, Quick Bind?'s multiplier (the Injector Band) and Bind Burst's time;
     the Seafarer Bind's own Bind Time (12-Dec-2026; its burst is the same). */
  const BIND = { multi: 0.8, quick: 0.6, burst: 0.17, sea: 0.5 };

  /* Half to the even integer, as the game rounds (0.5 → 0, 1.5 → 2, 2.5 → 2). The products are
     floats: a value within 1e-9 of .5 counts as .5 (29 × 2.75 = 79.75 is exact; 5 × 1.3 isn't). */
  function roundHalfEven(x) {
    const f = Math.floor(x), d = x - f;
    if (Math.abs(d - 0.5) < 1e-9) return f % 2 === 0 ? f : f + 1;
    return Math.round(x);
  }
  const clamp = (v, lo, hi, def) => (Number.isFinite(Number(v)) ? Math.max(lo, Math.min(hi, Math.round(Number(v)))) : def);

  const CREST = new Map(D.CRESTS.map((c) => [c.id, c]));
  const TOOL = new Map(D.TOOLS.map((t) => [t.id, t]));
  const SKILL = new Map(D.SKILLS.map((s) => [s.id, s]));
  const CURSE_SILK = 3;
  // A Tool's variants (Silkshot's), the first its own: the build says which one the game holds.
  const SILKSHOT = (TOOL.get('silkshot').attacks || []).filter((a) => a.variant).map((a) => a.id);
  const variantOf = (t, st) => (t.attacks || []).find((a) => a.variant && a.id === st[t.id]) || null;
  /* A Tool as the game shows the one held: its picture (assets/icons/tools/<art>.webp: a variant
     past the first has its own, <id>-<variant>) and its description (a variant's, when the Tool
     has none of its own). st needs only the variant: { silkshot }. */
  function toolArt(id, st) {
    const t = TOOL.get(id), v = variantOf(t, normalize(st));
    const first = (t.attacks || []).find((a) => a.variant);
    return { art: v && v !== first ? `${id}-${v.id}` : id, desc: t.desc || (v && v.desc) || null };
  }

  function normalize(s) {
    const x = s && typeof s === 'object' ? s : {};
    const cursed = !!x.cursed;
    const crest = cursed ? 'witch' : CREST.has(x.crest) ? x.crest : 'hunter';
    // A Silk Skill per Skill slot of the Crest (a list, or the one skill of an older build).
    const skills = [...new Set((Array.isArray(x.skills) ? x.skills : [x.skill]).filter((id) => SKILL.has(id)))]
      .slice(0, cursed ? 0 : CREST.get(crest).slots.skill);
    const tools = Array.isArray(x.tools) && !cursed ? [...new Set(x.tools.filter((id) => TOOL.has(id)))] : [];
    return {
      crest, hunterStage: clamp(x.hunterStage, 1, 3, 1),
      needle: clamp(x.needle, 0, 4, 0), kit: clamp(x.kit, 0, 4, 0), pouch: clamp(x.pouch, 0, 4, 0),
      masks: clamp(x.masks, 0, 5, 0), spools: clamp(x.spools, 0, 9, 0), hearts: clamp(x.hearts, 0, 3, 0),
      tools, skills, skill: skills[0] || null,
      silkshot: SILKSHOT.includes(x.silkshot) ? x.silkshot : SILKSHOT[0],
      vest: { yellow: !cursed && !!(x.vest && x.vest.yellow), blue: !cursed && !!(x.vest && x.vest.blue) }, cursed,
      focus: !!x.focus, fury: !!x.fury, flint: !!x.flint, challenge: !!x.challenge,
    };
  }

  /* A Tool and its other form, which a game never holds together (js/data.js: Curveclaw and
     Curvesickle, Druid's Eye and Eyes, Claw Mirror and Mirrors are an upgrade; the Shell Satchel
     replaces the Dead Bug's Purse in Steel Soul): none of the author's 73 saves has both. */
  const TWIN = new Map();
  for (const t of D.TOOLS) for (const o of [t.upgrade, t.upgradeOf, t.replaces]) if (o && TOOL.has(o)) { TWIN.set(t.id, o); TWIN.set(o, t.id); }
  const twinOf = (id) => TWIN.get(id) || null;

  /* A build as it can be worn, for the figures of Free mode's (its loadout is kept whole: with
     the Vesticrest closed, its Tools are only hidden): of a Tool and its twin, the one put
     on last; and of each colour, the Tools in the order they were put on while the Crest has
     slots for them, open and locked, and the Vesticrest's. What a save wears is never cut:
     compute() says what doesn't fit (slots.over). */
  function fit(s) {
    const st = normalize(s);
    const crest = CREST.get(st.crest), left = {};
    for (const c of ['red', 'blue', 'yellow']) left[c] = crest.slots[c][0] + crest.slots[c][1] + (st.vest[c] ? 1 : 0);
    st.tools = st.tools.filter((id, i) => !st.tools.slice(i + 1).includes(twinOf(id))).filter((id) => left[TOOL.get(id).color]-- > 0);
    return st;
  }

  /* Free mode's build as kept (pharloom.build), as the game keeps it: each Crest with its own
     loadout (playerData.ToolEquips: the Tools and Silk Skills in its slots), and the Vesticrest's
     two slots shared by all of them (ExtraToolEquips): its Tools stay put when the Crest changes.
     The Hunter's three evolutions share one loadout (their slots are the same).
       build      the Crest worn, its Tools first and then the Vesticrest's (a build's tools, flat,
                  as compute() and a link take them)
       loadouts   every other Crest's { tools, skills } as it was left, its own slots' only
       vesti      the Vesticrest's Tools by colour, { yellow, blue }: an id or null
     A Crest never worn yet starts with what fits of the one left. A Tool is never worn twice, nor
     with its twin, across the Crest's slots and the Vesticrest's. Only the build goes into a link
     (js/codec.js); a link's Tools sit as seat() places them.
     seat(st) → { own, vest }: a build's Tools on its Crest's slots of their colour while there's
       room (open and locked), then on the Vesticrest's (one yellow, one blue, when open); what
       finds no slot is left out.
     kept(raw, start) → { st, loads, vesti }: what was stored (start fills what's missing). An older
       build moves in silently: one kept before the loadouts is the Crest worn's, and its Hunter's
       focus starts on, as start says (the switch, reset on every reload then, was never really
       set); one kept before the shared Vesticrest takes the Crest worn's, as seat() finds it, and
       the other Crests keep only what their own slots hold.
     keep(st, loads, vesti) → what's stored.
     wearCrest(st, loads, vesti, crest) → { st, loads, vesti } with that Crest worn. */
  const VEST = ['yellow', 'blue'];
  const LOAD = (x) => ({ tools: Array.isArray(x && x.tools) ? x.tools.filter((id) => TOOL.has(id)) : [],
    skills: Array.isArray(x && x.skills) ? x.skills.filter((id) => SKILL.has(id)) : [] });
  function seat(s) {
    const st = normalize(s), crest = CREST.get(st.crest), left = {}, vest = { yellow: null, blue: null }, own = [];
    for (const c of ['red', 'blue', 'yellow']) left[c] = crest.slots[c][0] + crest.slots[c][1];
    for (const id of st.tools) {
      const c = TOOL.get(id).color;
      if (left[c] > 0) { left[c]--; own.push(id); } else if (st.vest[c] && vest[c] === null) vest[c] = id;
    }
    return { own, vest };
  }
  const vestIds = (vesti) => VEST.map((c) => vesti[c]).filter(Boolean);
  // A Crest's own Tools, what its own slots hold, with the Vesticrest's: none twice, nor with its twin.
  function wear(st, own, vesti) {
    const on = vestIds(vesti), clash = new Set([...on, ...on.map(twinOf)]);
    const mine = fit({ ...st, tools: own.filter((id) => !clash.has(id)), vest: {} }).tools;
    return normalize({ ...st, tools: [...mine, ...on] });
  }
  function kept(raw, start = {}) {
    const x = raw && typeof raw === 'object' ? raw : {};
    const old = !x.loadouts || typeof x.loadouts !== 'object';
    let st = normalize({ ...start, ...x, ...(old && start.focus ? { focus: true } : {}) });
    const v = x.vesti && typeof x.vesti === 'object' ? x.vesti : null;
    const vesti = { yellow: null, blue: null };
    if (v) {
      for (const c of VEST) if (TOOL.has(v[c]) && TOOL.get(v[c]).color === c && st.tools.includes(v[c])) vesti[c] = v[c];
    } else Object.assign(vesti, seat(st).vest);
    st = wear(st, st.tools.filter((id) => !vestIds(vesti).includes(id)), vesti);
    const loads = {};
    if (!old) {
      for (const [id, l] of Object.entries(x.loadouts)) {
        if (!CREST.has(id) || id === st.crest) continue;
        const own = LOAD(l);
        // Its own slots' only (a build kept before the shared Vesticrest had the Vesticrest's in each).
        loads[id] = { tools: fit({ crest: id, tools: own.tools }).tools, skills: own.skills };
      }
    }
    return { st, loads, vesti };
  }
  const keep = (st, loads = {}, vesti = { yellow: null, blue: null }) => {
    const b = normalize(st), rest = { ...loads };
    delete rest[b.crest];
    return { ...b, loadouts: rest, vesti: { yellow: vesti.yellow || null, blue: vesti.blue || null } };
  };
  function wearCrest(st, loads, vesti, crest) {
    const b = normalize(st), v = { yellow: vesti.yellow || null, blue: vesti.blue || null };
    if (!CREST.has(crest) || crest === b.crest) return { st: b, loads: { ...loads }, vesti: v };
    const own = b.tools.filter((id) => !vestIds(v).includes(id));
    const rest = { ...loads, [b.crest]: { tools: own, skills: b.skills } };
    // A Crest never worn yet takes what its own slots have room for of the one left.
    const next = rest[crest] || { tools: fit({ ...b, crest, tools: own, vest: {} }).tools, skills: b.skills };
    delete rest[crest];
    return { st: wear({ ...b, crest, skills: next.skills }, next.tools, v), loads: rest, vesti: v };
  }

  /* The player's modifiers that apply now, to the Needle or to the Skills: { add, first, mul,
     strike, active: [ids] }. first: what only the first hit of an attack takes (the Challenge: the
     wiki's own example, a Needle Strike's two hits at 2.75 and 2.25). strike: what only a Needle
     Strike takes, in the same sum (the Salt Satchel; not in active). The Hunter's focus is its
     evolved stages' sum: stage 2 +0.3, stage 3 +0.3 +0.2. */
  function modsFor(st, to) {
    let add = 0, first = 0, mul = 1, strike = 0;
    const active = [];
    const has = (id) => st.tools.includes(id);
    for (const m of D.MODIFIERS) {
      if (m.to !== to) continue;
      let on = false;
      if (m.id === 'challenge') on = st.challenge;
      else if (m.crest === 'hunter') on = st.crest === 'hunter' && st.focus && st.hunterStage >= m.stage;
      else if (m.id === 'beast-fury') on = st.crest === 'beast' && st.fury;
      else if (m.id === 'wanderer-critical') on = false;   // a chance, told apart (needle.crit)
      else if (m.id === 'flintslate') on = has('flintslate') && st.flint;
      else if (m.crest) on = st.crest === m.crest;
      else if (m.tool) on = has(m.tool);
      if (!on) continue;
      if (m.strike) { strike += m.add; continue; }
      if (m.add && m.firstHit) first += m.add;
      else if (m.add) add += m.add;
      if (m.mul) mul *= m.mul;
      active.push(m.id);
    }
    return { add, first, mul, strike, active };
  }

  /* A list of [damage, times] hits at one level → each hit's damage, one product rounded once:
     weapon × mult (the enemy's modifier × the bracket); the attack's very first hit takes first
     instead (the Challenge's). Returns each hit, the total, and rest: the total when the first
     hit takes no more than the others (a second use, after the Challenge is spent). */
  function hitsOf(list, mult = 1, roundDown = false, first = mult) {
    const round = (v, i) => (roundDown && i > 0 ? Math.floor(v + 1e-9) : roundHalfEven(v));
    const each = [], plain = [];
    let k = 0;
    list.forEach(([d, n], i) => {
      for (let j = 0; j < n; j++, k++) {
        each.push(round(d * (k === 0 ? first : mult), i));
        plain.push(round(d * mult, i));
      }
    });
    const sum = (a) => a.reduce((x, y) => x + y, 0);
    return { each, total: sum(each), rest: sum(plain) };
  }
  // Uses of an attack to take hp: the first use as it is (with the Challenge), the rest plain.
  const usesToKill = (h, hp) => (!hp || !h.rest ? null : h.total >= hp ? 1 : 1 + Math.ceil((hp - h.total) / h.rest));

  /* Seconds between two slashes: the Crest's config by its name in the save (the Hunter's stages
     are Hunter_v2, Hunter_v3), the Beast's fury values while it rages; brew, under Flea Brew. */
  function interval(st, brew = false) {
    const name = CO.CRESTS[st.crest] + (st.crest === 'hunter' && st.hunterStage > 1 ? '_v' + st.hunterStage : '');
    const cfg = HERO.SLASH[name] || HERO.SLASH.Hunter;
    const c = st.crest === 'beast' && st.fury && cfg.rage ? cfg.rage : cfg;
    return Math.max(brew ? c.quickAttackCooldownTime : c.attackCooldownTime, c.attackDuration);
  }

  /* compute(state, { foe, black }): with an enemy (js/enemies.js FOES), every hit takes its
     modifier at the level of what hits, and each attack says how many uses kill it (black: its
     black-threaded health, Act 3). */
  function compute(state, opts = {}) {
    const st = normalize(state);
    const crest = CREST.get(st.crest);
    const has = (id) => st.tools.includes(id);
    const nm = modsFor(st, 'needle'), sm = modsFor(st, 'skill');
    const bracketN = 1 + nm.add, bracketS = 1 + sm.add;
    const foe = opts.foe || null;
    const em = (level) => (foe && Array.isArray(foe.mods) ? foe.mods[level] : 1);
    const hp = foe ? (opts.black ? foe.bt : foe.hp) : null;
    const eN = em(st.needle), eK = em(st.kit);
    // The Needle's multiplier and its first hit's (with the Challenge), the enemy's inside.
    const mN = bracketN * eN, fN = (bracketN + nm.first) * eN;
    const kill = (h) => (hp ? { ...h, uses: usesToKill(h, hp) } : h);

    /* The Needle: one slash at its level, through the bracket; the Wanderer's critical hit is ×3
       after it, 2% of hits (2.2% with Magnetite Dice, the wiki's figure). */
    const base = D.NEEDLES[st.needle].damage;
    const slash = roundHalfEven(base * fN);
    const critChance = st.crest === 'wanderer' ? (has('magnetite-dice') ? 0.022 : 0.02) : 0;
    const needle = {
      level: st.needle, base, bracket: bracketN + nm.first, slash, enemy: eN,
      crit: critChance ? { damage: roundHalfEven(base * fN) * 3, chance: critChance } : null,
    };

    /* The Crest's three slashes: one hit at 1x the Needle but for the Crests that split them
       (js/data.js, attacks: the Architect's drills, the Witch's whip); each hit is Needle ×
       multiplier × bracket, rounded on its own. charged: what holding the attack adds; onHit:
       the hit that only comes when the first ones land. */
    const ownAttacks = crest.attacks || {};
    const attack = (id) => {
      const a = ownAttacks[id] || { hits: [[1, 1]] };
      const at = (list, f = mN) => hitsOf((list || []).map(([m, n]) => [base * m, n]), mN, false, f);
      const h = kill(at(a.hits, fN));
      return { id, ...h, charged: a.charged ? at(a.charged).total : null, onHit: a.onHit ? at(a.onHit).total : null };
    };
    needle.attacks = ['slash', 'down', 'run'].map(attack);
    /* The Seafarer's rend, the follow-up from the enemy she hangs from; charged, what one that spends
       a charge deals in all (the evolved Crest's, one charge a Bind's mask). */
    if (crest.rend) {
      const at = (list) => hitsOf(list.map(([m, n]) => [base * m, n]), mN);
      needle.rend = { ...kill(at(crest.rend.hits)), charged: at(crest.rend.charged).total };
    }

    /* How fast the slash kills: its interval, damage per second (every hit landing, the enemy's
       modifier in; the Wanderer's criticals left out), under Flea Brew when it's equipped (for its
       QUICKENING seconds), and against an enemy the seconds until the killing slash: the first
       lands at 0, so (uses − 1) intervals. */
    const sl = needle.attacks[0], every = interval(st), brewEvery = has('flea-brew') ? interval(st, true) : null;
    const secs = (n, t) => (n ? Math.round((n - 1) * t * 100) / 100 : null);
    needle.speed = {
      interval: every, dps: sl.total / every, seconds: secs(sl.uses, every),
      brew: brewEvery ? { interval: brewEvery, dps: sl.total / brewEvery, seconds: secs(sl.uses, brewEvery), lasts: HERO.QUICKENING } : null,
    };

    // The Needle Strike: the Crest's own, at the Needle's level, through the same bracket.
    const sHits = crest.strike ? crest.strike.hits[st.needle] : null;
    const strike = sHits ? { ...kill(hitsOf(sHits, mN + nm.strike * eN, false, fN + nm.strike * eN)), minHits: crest.strike.minHits || null } : null;

    // The Silk Skills, all six at the Needle's level, and whether one is in the Crest's slot.
    const skills = D.SKILLS.map((s) => {
      const a = s.attacks[0];
      const h = kill(hitsOf(a.hits[st.needle], bracketS * eN, a.roundDown));
      return { id: s.id, equipped: st.skills.includes(s.id), silk: has('egg-of-flealia') ? 3 : s.silk, ...h };
    });

    /* The Tools equipped that deal damage: each attack at the Kit's level (no player modifier
       reaches a Tool: they're Needle and Skill modifiers); the red ones' ammo at the Pouch's
       level, a full load's damage and its refill in shell shards. */
    const tools = st.tools.map((id) => {
      const t = TOOL.get(id);
      // A Tool with variants: only the one held, with its own ammo and refill.
      const v = variantOf(t, st);
      const attacks = (t.attacks || []).filter((a) => !a.variant || a === v).map((a) => {
        // Bonus damage (a burn, a venom) takes no modifier at all, neither the enemy's nor Hornet's.
        const lvl = a.scale === 'needle' ? st.needle : st.kit;
        const mult = a.bonus ? 1 : (a.scale === 'needle' ? bracketN : 1) * em(lvl);
        const h = kill(hitsOf(a.hits[lvl], mult, a.roundDown));
        return { scale: a.scale, bonus: !!a.bonus, ...h };
      });
      const ammo = Array.isArray((v || t).ammo) ? (v || t).ammo[st.pouch] : null;
      const refillOf = (v || t).refill;
      const main = attacks.find((a) => !a.bonus);
      return {
        id, color: t.color, attacks, ammo,
        load: ammo && main ? ammo * main.total : null,
        // A full load against the enemy: how much of its health, as a share (1 = it dies).
        loadShare: hp && ammo && main ? (ammo * main.total) / hp : null,
        refill: ammo && refillOf && refillOf.shards ? Math.round(ammo * refillOf.shards) : null,
      };
    });

    // Silk: the spool (9 + whole spools, +3 with the Spool Extender), a Bind's cost, Skill casts.
    const H = D.HORNET;
    // The curse stops silk at 3 (the wiki's Cursed Crest page), short of a Bind's 9: Bind fails.
    const spool = st.cursed ? CURSE_SILK : H.silk.base + st.spools + (has('spool-extender') ? H.silk.extender : 0);
    const skillCost = has('egg-of-flealia') ? 3 : H.silk.skill;
    const silk = { spool, bind: H.silk.bind, skill: skillCost, casts: Math.floor(spool / skillCost), hearts: st.hearts };

    /* Health and the Bind: masks, what a Bind heals (Multibinder: two of 2) and how long it takes.
       The time is the Hero's Bind FSM's (read on 28-Sep-2026): it heals when its Bind Time runs
       out (1.2 s; Multibinder 0.8 s, twice) and a burst of 0.17 s ends it; the Injector Band
       multiplies only the Bind Time (×0.6). So 1.37, 1.94, 0.89 and, both, 1.3 s: the Bind page's
       table, not 1.37 × 0.6. */
    const multi = has('multibinder'), sea = st.crest === 'seafarer' && !st.cursed;
    // The Seafarer's Bind is three of one mask (four with the Multibinder), each 0.5 s and its burst.
    const parts = sea ? Array(multi ? 4 : 3).fill(1) : multi ? [2, 2] : [H.bind.heals];
    const bindTime = (sea ? BIND.sea : multi ? BIND.multi : H.bind.seconds - BIND.burst) * (has('injector-band') ? BIND.quick : 1);
    const health = {
      masks: H.masks.base + st.masks,
      bind: { ...(st.cursed ? { fails: true } : {}), heals: parts.reduce((a, b) => a + b, 0), parts,
        seconds: Math.round(parts.length * (bindTime + BIND.burst) * 100) / 100 },
    };

    /* The slots: the Crest's per colour, open and locked (Memory Lockets open them), the
       Vesticrest's (extra: one yellow, one blue, whatever the Crest), and how many the build
       fills. A build that doesn't fit says so; it isn't cut. */
    const used = { red: 0, blue: 0, yellow: 0 };
    for (const id of st.tools) used[TOOL.get(id).color]++;
    const slots = {};
    for (const c of ['red', 'blue', 'yellow']) {
      const [open, locked] = crest.slots[c];
      const extra = st.vest[c] ? 1 : 0;
      slots[c] = { open, locked, extra, used: used[c], over: Math.max(0, used[c] - open - locked - extra) };
    }
    slots.skill = { open: crest.slots.skill, used: st.skills.length };

    return { state: st, needle, strike, skills, tools, silk, health, slots,
      mods: { needle: nm.active, skill: sm.active }, foe: foe ? { id: foe.id, hp, black: !!opts.black, needle: eN, kit: eK } : null };
  }

  /* The fight as a whole against hp: the fewest slashes, spending first every red Tool's full load
     and every cast of the Silk Skill equipped that silk pays for. Silk: the spool full to start
     (as leaving a bench) and one strand per slash that lands; no Bind (no damage taken). The
     spool's cap (PlayerData.AddSilk: what's past it is lost) takes nothing here: a cast as soon
     as its silk is there keeps the spool below its cost, never full. When the loads alone kill
     it, only the throws needed, the Tools in their order. → { slashes, casts, throws: [{ id, n }],
     dealt } or null (no health: nothing to kill). */
  function plan(r, hp) {
    if (!hp) return null;
    const slash = r.needle.attacks[0].rest || r.needle.slash;
    const skill = r.skills.find((x) => x.equipped);
    const red = r.tools.filter((x) => x.ammo && x.attacks.length && !x.attacks[0].bonus);
    const throws = [];
    let dealt = 0;
    for (const x of red) {
      const per = x.attacks[0].rest || x.attacks[0].total;
      const n = Math.min(x.ammo, Math.ceil((hp - dealt) / per));
      if (n <= 0) break;
      throws.push({ id: x.id, n });
      dealt += n * per;
    }
    if (dealt >= hp) return { slashes: 0, casts: 0, throws, dealt };
    for (let s = 0; s <= 100000; s++) {
      const casts = skill && skill.rest ? Math.floor((r.silk.spool + s) / skill.silk) : 0;
      // Only the casts that are needed: the last slash counts first, then Skills top it up.
      const need = hp - dealt - s * slash;
      const used = skill && need > 0 ? Math.min(casts, Math.ceil(need / skill.rest)) : 0;
      if (dealt + s * slash + used * (skill ? skill.rest : 0) >= hp) {
        return { slashes: s, casts: used, throws, dealt: dealt + s * slash + used * (skill ? skill.rest : 0) };
      }
    }
    return null;
  }

  /* Silk Hearts' regeneration (js/hero.js REGEN, the game's HeroController): the cap is one strand
     per Silk Heart (Weavelight: one more), and it only regenerates below it; a strand comes after
     delay + duration seconds in which the silk doesn't change (from an empty spool, the first*
     times, 1.45 s; otherwise 3.9 s; Weavelight's ×0.65), and any change restarts it, the strand
     itself too. Over `seconds` starting at `silk`, with a slash landing (a strand, up to the
     spool) every `gap` seconds, the first at 0; no gap, no slashes. → { cap, first, next, strands } */
  function regen(r, seconds, gap, silk = 0) {
    const R = HERO.REGEN, ring = r.state.tools.includes('weavelight');
    const k = ring ? R.weavelight.time : 1;
    const cap = r.silk.hearts + (ring ? R.weavelight.cap : 0);
    const first = (R.firstDelay + R.firstDuration) * k, next = (R.delay + R.duration) * k;
    let strands = 0;
    const quiet = (len) => {   // a stretch with no slash: the strands that fit in it
      for (let t = 0; silk < cap && silk < r.silk.spool; strands++, silk++) {
        t += silk === 0 ? first : next;
        if (t > len + 1e-9) return;
      }
    };
    if (!(gap > 0)) quiet(seconds || 0);
    else {
      silk = Math.min(r.silk.spool, silk + 1);   // the first slash, at 0
      for (let left = seconds || 0; left > 1e-9; left -= gap) {
        quiet(Math.min(gap, left));
        if (left >= gap - 1e-9) silk = Math.min(r.silk.spool, silk + 1);
      }
    }
    return { cap, first: Math.round(first * 1e4) / 1e4, next: Math.round(next * 1e4) / 1e4, strands };
  }

  /* The plan's fight, for the Binds: its slashes and Skill casts in order, the spool (full to
     start) and the Reserve Bind's free one; endure() plays it. Silk Hearts regenerate over the
     seconds the slash takes to kill at the Crest's pace (needle.speed), from a full spool and
     slashing nonstop: nothing (regen), and the Bind blocks it while it lasts (the Bind FSM's
     SetSilkRegenBlocked, then a fresh delay), so they aren't in the fight; `hearts` is for the
     page. → { spool, slashes, casts, skill, reserve, hearts } */
  function binds(r, p) {
    const skill = r.skills.find((x) => x.equipped);
    const sp = r.needle.speed || {};
    const hearts = { ...regen(r, sp.seconds, sp.interval, r.silk.spool), seconds: sp.seconds == null ? null : sp.seconds };
    return { spool: r.silk.spool, slashes: p ? p.slashes : 0, casts: p && skill ? p.casts : 0, skill: skill ? skill.silk : 0,
      reserve: r.state.tools.includes('reserve-bind') ? 1 : 0, hearts };
  }

  /* One fight (b, binds()) with n hits of per masks spread evenly over it: the i-th after
     ⌊(i − ½)·slashes / n⌋ slashes, so all before the last, which kills. The spool starts full and
     holds what it holds (PlayerData.AddSilk: past it, a strand is lost); a slash that lands adds
     one, each Skill cast spends its silk as soon as it's there. After a hit she binds as soon as
     one heals in full, or when the next hit would kill her, with silk or the Reserve Bind's.
     Druid's Eye (HeroController.DoMossToolHit): a hit taken below a full spool counts, and every
     second one adds a strand (Druid's Eyes, two); a hit at full doesn't count, and the count
     starts over when the spool fills. → { dead, binds } */
  function fight(r, per, b, n) {
    const max = r.health.masks, heals = r.health.bind.heals, cost = r.silk.bind, cap = b.spool, S = b.slashes;
    const has = (id) => r.state.tools.includes(id);
    const eye = has('druids-eyes') ? 2 : has('druids-eye') ? 1 : 0;
    let h = max, silk = cap, casts = b.casts, free = b.reserve, counted = 0, used = 0, i = 0;
    const add = (k) => { silk = Math.min(cap, silk + k); if (silk === cap) counted = 0; };
    const cast = () => { while (casts > 0 && b.skill && silk >= b.skill) { silk -= b.skill; casts--; } };
    cast();
    for (let s = 0; s <= S; s++) {
      if (s) { add(1); cast(); }
      for (; i < n && Math.floor((i + 0.5) * S / n) <= s; i++) {
        h -= per;
        if (h <= 0) return { dead: true, binds: used };
        if (eye && silk < cap && ++counted === 2) { counted = 0; add(eye); }
        while (h < max && (h <= per || max - h >= heals)) {
          if (silk >= cost) silk -= cost;
          else if (free) free--;
          else break;
          h = Math.min(max, h + heals);
          used++;
        }
        cast();
      }
    }
    return { dead: false, binds: used };
  }

  /* How many hits of per masks kill Hornet in the plan's fight, with its Binds (fight()): the
     fewest, spread evenly over it, she doesn't live through. With no slash (no plan, or the red
     loads kill), they all come at once, on the spool alone. → { hits, binds } */
  function endure(r, per, b) {
    if (!(per > 0) || !b) return null;
    for (let n = Math.ceil(r.health.masks / per); n < 100000; n++) {
      const f = fight(r, per, b, n);
      if (f.dead) return { hits: n, binds: f.binds };
    }
    return null;
  }

  /* A boss's phases (js/phases.js, from the game's FSMs) against hp: each one from the second,
     with the health it starts at, the damage it takes to get there, and the slashes (h: an attack
     of compute(), its uses as usesToKill counts them). The FSM moves on when the health is at or
     below the threshold, a share of the health it started with or a number; or, for those in
     `below`, only below it, as the game compares them with a strict < (the Bell Eater's 75% of
     800 is 600, so it moves on at 599: `below` true, `left` one less). The share is the
     game's MultiplyIntByFloat: the health times a single-precision float, truncated (its
     forceRoundUp is off in every boss), so 45% of 550 is 247, not 248. `of`: the shares are of
     one of the fight's bars, not of hp (Signis's 720 of the Forebrothers' 1,240), and the damage
     is to that one. Bars: each phase with its own health, all together the fight's; with another
     health (black-threaded) they no longer add up, and aren't used. With `pieces`, a bar is made
     of so many pieces (pieces()), and the slashes are each piece's, at `every` seconds apart
     (needle.speed.interval): by damage or by the hit count, whichever comes first.
     → [{ n, left, share, below, dealt, of, uses }] */
  const share = (hp, a) => Math.trunc(Math.fround(hp * Math.fround(a)));
  function phases(P, hp, h, every) {
    if (!P || !hp) return [];
    const out = [];
    if (P.bars && P.bars.reduce((a, b) => a + b, 0) === hp) {
      const ps = P.pieces ? pieces(P, h, every) : null;
      let dealt = 0, uses = 0;
      P.bars.slice(0, -1).forEach((b, i) => {
        dealt += b;
        const each = ps && ps[i] ? ps[i].uses : null;
        uses = !h ? null : !ps ? usesToKill(h, dealt) : uses != null && each != null ? uses + ps[i].k * each : null;
        out.push({ n: i + 2, left: hp - dealt, share: null, below: false, dealt, of: null, uses });
      });
      return out;
    }
    const of = P.of || hp;
    for (const a of P.at || []) {
      const below = (P.below || []).includes(a);
      const left = (a < 1 ? share(of, a) : a) - (below ? 1 : 0);
      if (left > 0 && left < of) out.push({ n: out.length + 2, left, share: a < 1 ? a : null, below, dealt: of - left, of: P.of || null });
    }
    return out.map((x) => ({ ...x, uses: h ? usesToKill(h, x.dealt) : null }));
  }

  /* The pieces a bar is made of (P.pieces, Father of the Flame's four lanterns and then its core),
     each with its share of the bar's health: it breaks at 0, damage past it lost, or after its
     `hits` counted hits. Every hit takes its damage, but one counts only after `cooldown` seconds
     still, which run once it has recovered from the last hit (`recover` seconds; a lantern hit
     meanwhile starts it again): `gap` apart at the fastest. At `every` seconds a slash (the
     Crest's pace), each is still every − recover seconds, so one slash in `each` counts (null:
     only the first, as with every Crest's pace against a lantern, 0.55 s to recover); `uses`, the
     slashes that break it, `by` 'damage' or 'hits'; and `spaced`, the hits that break it spaced
     `gap` apart, when that's fewer than the slashes by damage. → [{ n, k, hp, hits, cooldown,
     recover, gap, each, uses, by, spaced }] */
  function pieces(P, h, every) {
    if (!P || !P.pieces) return [];
    return P.pieces.map((k, i) => {
      const hp = P.bars[i] / k, hits = (P.hits || [])[i], cool = (P.cooldown || [])[i], rec = (P.recover || [])[i];
      const timed = cool != null && rec != null;
      const gap = timed ? Math.round((cool + rec) * 1e4) / 1e4 : null;
      const still = every > 0 && timed ? every - rec : 0;
      const each = still > 1e-9 ? Math.ceil(cool / still - 1e-9) : null;
      const dmg = h ? usesToKill(h, hp) : null;
      let uses = dmg, by = dmg == null ? null : 'damage';
      if (dmg != null && every > 0 && timed && hits) {
        // Slash by slash: the first counts; then the cooldown runs for what each is still.
        for (let u = 1, timer = 0, counted = 0; u < dmg; u++) {
          if (u > 1) timer -= Math.max(0, still);
          if (timer <= 1e-9) { counted++; timer = cool; }
          if (counted >= hits) { uses = u; by = 'hits'; break; }
        }
      }
      return { n: i + 1, k, hp, hits, cooldown: cool == null ? null : cool, recover: rec == null ? null : rec, gap, each,
        uses, by, spaced: dmg != null && hits < dmg ? hits : null };
    });
  }

  /* The Vesticrest for a game marked by hand (Free mode's «What I have»), from what's had, as Eva
     counts (the wiki's Eva page): every slot a Crest but the Hunter's starts with, and as many of
     their locked ones as Memory Lockets are had (a save counts each one opened: js/savefile.js
     evaSlots). Its yellow slot at 12, its blue one at 20 (D.VESTICREST.at). */
  const SLOTS = SS.crestSlots || require('./crest-slots.js');
  function evaOf(crests, lockets) {
    let open = 0, locked = 0;
    for (const id of new Set(crests || [])) {
      const s = SLOTS[id];
      if (id === 'hunter' || !Array.isArray(s)) continue;
      for (const x of s) if (x[3]) locked++; else open++;
    }
    return open + Math.min(Math.max(0, lockets || 0), locked);
  }
  const vestOf = (crests, lockets) => { const n = evaOf(crests, lockets); return { yellow: n >= D.VESTICREST.at.yellow, blue: n >= D.VESTICREST.at.blue }; };

  SS.engine = { roundHalfEven, normalize, twinOf, fit, seat, kept, keep, wearCrest, variantOf, toolArt, modsFor, hitsOf, usesToKill, interval, compute, plan, regen, binds, endure, phases, pieces, evaOf, vestOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = SS.engine;
})();
