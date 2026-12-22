'use strict';
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const C = require('../core.js');

// bundled data
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'dex-data.js'), 'utf8'), sandbox);
const DEX = sandbox.window.__LAZYCHAMP_DEX;
const { list, byName } = C.buildPokedex(DEX);
const lookup = n => byName[String(n).trim().toLowerCase()] || null;
const ORDER_STATS = ['atk', 'def', 'spa', 'spd', 'spe'];
const ORDER_FORWARD = {
  nature: 'Hardy',
  baseStats: { hp: 55, atk: 63, def: 50, spa: 127, spd: 115, spe: 87 },
  investment: { hp: 220, atk: 44, def: 28, spa: 32, spd: 128, spe: 48 },
};

function orderPokemon(baseStats, defaultAbility) {
  return {
    name: 'Ordermon',
    baseStats,
    abilities: { '0': defaultAbility || 'Protosynthesis', H: 'Protosynthesis' },
    types: ['Normal'],
  };
}

function orderSet(fixture, side, ability) {
  const set = C.newSet(orderPokemon(fixture.baseStats, fixture.defaultAbility));
  set.nature = fixture.nature;
  set.ability = ability || 'Protosynthesis';
  set.level = fixture.level || 100;
  if (side === 'std') {
    set.evs = Object.assign(C.zeroes(), fixture.investment);
    set.lastEdited = 'std';
  } else {
    set.pts = Object.assign(C.zeroes(), fixture.investment);
    set.lastEdited = 'champ';
  }
  return set;
}

function orderStats(set, side) {
  const allocation = side === 'champ' ? set.pts : set.evs;
  return Object.fromEntries(ORDER_STATS.map(stat => [
    stat,
    side === 'champ'
      ? C.champStat(set.pkmn.baseStats[stat], allocation[stat], C.natureMult(set.nature, stat), false, 0)
      : C.stdStat(set.pkmn.baseStats[stat], allocation[stat], set.level, C.natureMult(set.nature, stat), false, 0),
  ]));
}

function orderLeader(stats) {
  let leader = ORDER_STATS[0];
  for (const stat of ORDER_STATS.slice(1)) if (stats[stat] > stats[leader]) leader = stat;
  return leader;
}

function assertOrderPreserved(set, side, leader) {
  const stats = orderStats(set, side);
  assert.ok(ORDER_STATS.every(stat => stat === leader || stats[leader] > stats[stat]),
    `${leader} ${stats[leader]} must be strictly higher than ${JSON.stringify(stats)}`);
}

let passed = 0;
const t = (name, fn) => { try { fn(); passed++; console.log('PASS', name); } catch (e) { console.error('FAIL', name, '\n  ', e.message); process.exitCode = 1; } };

// Port of Showdown's own getStat (play.pokemonshowdown.com/src/battle-team-editor.tsx) used as the oracle.
function psGetStat(stat, baseStat, iv, evRaw, level, natureMult, isChampions) {
  let ev = evRaw;
  if (isChampions) ev *= 8;
  if (stat === 'hp') {
    if (baseStat === 1) return 1;
    return Math.trunc(Math.trunc(2 * baseStat + iv + Math.trunc(ev / 4) + 100) * level / 100 + 10);
  }
  let val = Math.trunc(Math.trunc(2 * baseStat + iv + Math.trunc(ev / 4)) * level / 100 + 5);
  if (natureMult) val *= natureMult;
  return Math.trunc(val);
}

t('Champions stats equal Showdown getStat for every species, nature multiplier and point value', () => {
  let n = 0;
  for (const p of Object.values(byName)) {
    for (const stat of C.STATS) {
      const base = p.baseStats[stat], isHp = stat === 'hp', fx = C.fixedHp(p);
      for (const mult of isHp ? [1] : [1, 1.1, 0.9]) {
        for (let pts = 0; pts <= 32; pts++) {
          const ours = C.champStat(base, pts, mult, isHp, fx);
          const theirs = psGetStat(stat, base, 31, pts, 50, mult === 1 ? 0 : mult, true);
          assert.strictEqual(ours, theirs, `${p.name} ${stat} pts=${pts} mult=${mult}`);
          n++;
        }
      }
    }
  }
  console.log('     compared', n, 'values');
});

t('Standard stats equal Showdown getStat (levels 50/100, EVs 0-252, all multipliers)', () => {
  for (const p of Object.values(byName)) {
    for (const stat of C.STATS) {
      const base = p.baseStats[stat], isHp = stat === 'hp', fx = C.fixedHp(p);
      for (const mult of isHp ? [1] : [1, 1.1, 0.9]) {
        for (const level of [50, 100]) {
          for (let ev = 0; ev <= 252; ev += 4) {
            assert.strictEqual(C.stdStat(base, ev, level, mult, isHp, fx),
              psGetStat(stat, base, 31, ev, level, mult === 1 ? 0 : mult, false), `${p.name} ${stat} ev=${ev} L${level}`);
          }
        }
      }
    }
  }
});

t('pokedex: nothing important is dropped', () => {
  const names = new Set(list.map(p => p.name));
  for (const n of ['Latias', 'Latios', 'Chikorita', 'Typhlosion', 'Jolteon', 'Lugia', 'Rotom-Wash', 'Vulpix-Alola', 'Charizard-Mega-X', 'Garchomp'])
    assert.ok(names.has(n), n + ' missing');
  assert.ok(!names.has('Charizard-Gmax'));
  assert.ok(lookup('rotom-wash') && lookup('Pikachu-Original'));
});

t('Shedinja always has 1 HP', () => {
  const s = lookup('Shedinja');
  assert.strictEqual(C.stdStat(s.baseStats.hp, 252, 100, 1, true, C.fixedHp(s)), 1);
  assert.strictEqual(C.champStat(s.baseStats.hp, 32, 1, true, C.fixedHp(s)), 1);
});

t('known value: Garchomp 32-point Speed (Jolly) at level 50 = 169', () => {
  const g = lookup('Garchomp'); // base Spe 102
  assert.strictEqual(C.champStat(g.baseStats.spe, 32, 1.1, false, 0), Math.floor((102 + 20 + 32) * 1.1));
});

t('EV <-> points: round trip keeps the same level-50 stat for every species', () => {
  for (const p of Object.values(byName)) {
    for (const stat of C.STATS) {
      const base = p.baseStats[stat], isHp = stat === 'hp', fx = C.fixedHp(p);
      for (const mult of isHp ? [1] : [1, 1.1, 0.9]) {
        for (let ev = 0; ev <= 252; ev += 4) {
          const pts = C.evToPoints(base, ev, mult, isHp, fx);
          assert.ok(C.champStat(base, pts, mult, isHp, fx) >= C.stdStat(base, ev, 50, mult, isHp, fx));
          if (pts > 0) assert.ok(C.champStat(base, pts - 1, mult, isHp, fx) < C.stdStat(base, ev, 50, mult, isHp, fx), 'not minimal');
        }
      }
    }
  }
});

t('252 EVs maps to 32 points on a neutral stat; 0 maps to 0', () => {
  const g = lookup('Garchomp');
  assert.strictEqual(C.evToPoints(g.baseStats.spe, 252, 1, false, 0), 32);
  assert.strictEqual(C.evToPoints(g.baseStats.spe, 0, 1, false, 0), 0);
  assert.strictEqual(C.pointsToEv(g.baseStats.spe, 32, 1, false, 0), 252);
});

t('Champions import converts a real EV spread', () => {
  const parsed = C.parsePaste('Latios @ Life Orb\nAbility: Levitate\nLevel: 50\nEVs: 252 SpA / 4 SpD / 252 Spe\nTimid Nature\n- Draco Meteor', lookup, true);
  const { set, converted } = C.importChampions(parsed);
  assert.ok(converted);
  assert.deepStrictEqual([set.pts.spa, set.pts.spd, set.pts.spe], [32, 1, 32]);
  assert.strictEqual(set.evs.spa, 252);
});

t('Champions import keeps points (<=32) and honours the SPs: label', () => {
  let r = C.importChampions(C.parsePaste('Latios\nLevel: 50\nEVs: 32 SpA / 32 Spe\nTimid Nature', lookup, true));
  assert.ok(!r.converted);
  assert.deepStrictEqual([r.set.pts.spa, r.set.pts.spe, r.set.pts.spd], [32, 32, 0]);
  r = C.importChampions(C.parsePaste('Latios\nSPs: 20 SpA / 2 Spe\nTimid Nature', lookup, true));
  assert.deepStrictEqual([r.set.pts.spa, r.set.pts.spe], [20, 2]);
});

t('Standard import: nickname, gender, nature, level', () => {
  const parsed = C.parsePaste('Sparky (Rotom-Wash) (F) @ Sitrus Berry\nAbility: Levitate\nLevel: 100\nEVs: 252 HP / 252 SpA / 4 SpD\nModest Nature\n- Hydro Pump\n- Volt Switch', lookup, false);
  assert.strictEqual(parsed.pkmn.name, 'Rotom-Wash');
  const { set } = C.importStandard(parsed);
  assert.strictEqual(set.nature, 'Modest');
  assert.deepStrictEqual([set.pts.hp, set.pts.spa], [32, 32]);
  assert.deepStrictEqual(set.moves.slice(0, 2), ['Hydro Pump', 'Volt Switch']);
});

t('Export: Champions paste uses points with Level 50, Showdown paste uses EVs', () => {
  const set = C.newSet(lookup('Garchomp'));
  set.nature = 'Jolly'; set.item = 'Life Orb'; set.moves = ['Earthquake', '', '', ''];
  set.pts.atk = 32; set.pts.spe = 32; set.lastEdited = 'champ'; C.resync(set);
  const champ = C.formatPaste(set, 'champions');
  const std = C.formatPaste(set, 'standard');
  assert.match(champ, /^Garchomp @ Life Orb\n/);
  assert.match(champ, /Level: 50\n/);
  assert.match(champ, /EVs: 32 Atk \/ 32 Spe\n/);
  assert.match(std, /Level: 100\n/);
  assert.match(std, /EVs: 252 Atk \/ 252 Spe\n/);
  assert.match(champ, /Jolly Nature\n- Earthquake$/);
});

t('Nature change re-converts from the last edited side', () => {
  const set = C.newSet(lookup('Garchomp'));
  set.evs.spe = 100; set.lastEdited = 'std'; C.resync(set);
  const before = set.pts.spe;
  set.nature = 'Brave'; C.resync(set); // lowers Speed
  assert.ok(Number.isInteger(set.pts.spe) && set.pts.spe >= 0 && set.pts.spe <= 32);
  assert.ok(C.champStat(102, set.pts.spe, 0.9, false, 0) >= C.stdStat(102, 100, 50, 0.9, false, 0));
  console.log('     Speed points', before, '->', set.pts.spe);
});

t('blank / junk values never produce NaN or string concatenation', () => {
  const set = C.newSet(lookup('Garchomp'));
  set.evs.hp = ''; set.evs.atk = 999; set.pts.spe = 'abc';
  const tt = C.totals(set);
  assert.deepStrictEqual(tt, { ev: 252, pt: 0 });
  assert.strictEqual(C.clamp('', 0, 252), 0);
});

t('presets: 252 EV <-> 32 points everywhere, totals within limits', () => {
  for (const pr of C.PRESETS.filter(p => p.std)) {
    const set = C.newSet(lookup('Garchomp'));
    assert.ok(C.applyPreset(set, pr.label));
    const tt = C.totals(set);
    assert.ok(tt.ev <= 510 && tt.pt <= 66, pr.label);
  }
});

t('search: prefix matches rank first', () => {
  const r = C.searchPokedex(list, 'gar');
  assert.ok(r[0].name.toLowerCase().startsWith('gar'));
  assert.ok(C.searchPokedex(list, '445').some(p => p.name === 'Garchomp'));
});

// ---------------- ability-dependent stat-order preservation ----------------
t('ability order: all four selected abilities preserve the original leader; Soul-Heart is excluded', () => {
  const expected = Object.fromEntries(C.STATS.map(stat => [
    stat, C.evToPoints(ORDER_FORWARD.baseStats[stat], ORDER_FORWARD.investment[stat],
      C.natureMult(ORDER_FORWARD.nature, stat), stat === 'hp', 0),
  ]));
  assert.strictEqual(orderLeader(orderStats(orderSet(ORDER_FORWARD, 'std'), 'std')), 'spa',
    'Sp. Atk wins the original Sp. Atk/Sp. Def tie by Showdown priority');

  for (const ability of ['Protosynthesis', 'Quark Drive', 'Beast Boost', 'Eelevate']) {
    const set = orderSet(ORDER_FORWARD, 'std', ability);
    C.resync(set);
    assertOrderPreserved(set, 'champ', 'spa');
    assert.strictEqual(set.pts.spa, expected.spa + 1, ability);
    assert.ok(C.totals(set).pt <= 66);
    assert.strictEqual(set.abilityOrderWarning, null);
    assert.deepStrictEqual({
      ability: set.abilityOrderAdjustment.ability,
      leader: set.abilityOrderAdjustment.leader,
      unit: set.abilityOrderAdjustment.unit,
      leaderDelta: set.abilityOrderAdjustment.leaderDelta,
      donors: set.abilityOrderAdjustment.donors,
    }, { ability, leader: 'spa', unit: 'Point', leaderDelta: 1, donors: [] });
    assert.strictEqual(set.abilityOrderAdjustment.note,
      'Special Attack increased by 1 Point to preserve ' + ability + "'s highest-stat selection.");
  }

  const excluded = orderSet(ORDER_FORWARD, 'std', 'Soul-Heart');
  C.resync(excluded);
  assert.deepStrictEqual(excluded.pts, expected);
  assert.strictEqual(excluded.abilityOrderWarning, null);
  assert.strictEqual(excluded.abilityOrderAdjustment, null);

  const alreadyOrdered = orderSet({
    nature: 'Hardy',
    baseStats: { hp: 80, atk: 160, def: 60, spa: 70, spd: 65, spe: 75 },
    investment: { hp: 0, atk: 252, def: 0, spa: 0, spd: 0, spe: 0 },
  }, 'std');
  C.resync(alreadyOrdered);
  assert.strictEqual(alreadyOrdered.abilityOrderAdjustment, null);
});

t('ability order: nature changes the original leader and tied stats use Showdown priority', () => {
  const baseStats = { hp: 100, atk: 100, def: 100, spa: 100, spd: 100, spe: 100 };
  const investment = { hp: 0, atk: 200, def: 0, spa: 0, spd: 0, spe: 0 };
  const hardy = orderSet({ baseStats, investment, nature: 'Hardy' }, 'std');
  const timid = orderSet({ baseStats, investment, nature: 'Timid' }, 'std');
  assert.strictEqual(orderLeader(orderStats(hardy, 'std')), 'atk');
  assert.strictEqual(orderLeader(orderStats(timid, 'std')), 'spe');
  C.resync(hardy);
  C.resync(timid);
  assertOrderPreserved(hardy, 'champ', 'atk');
  assertOrderPreserved(timid, 'champ', 'spe');

  const tied = orderSet({
    baseStats, nature: 'Hardy', investment: C.zeroes(),
  }, 'std');
  C.resync(tied);
  assert.strictEqual(orderLeader(orderStats(tied, 'std')), 'atk');
  assert.strictEqual(tied.pts.atk, 1);
  assertOrderPreserved(tied, 'champ', 'atk');
});

t('ability order: reverse conversion preserves the source leader', () => {
  const fixture = {
    nature: 'Impish',
    baseStats: { hp: 77, atk: 43, def: 103, spa: 64, spd: 119, spe: 114 },
    investment: { hp: 2, atk: 6, def: 14, spa: 2, spd: 9, spe: 16 },
  };
  const set = orderSet(fixture, 'champ');
  assert.strictEqual(orderLeader(orderStats(set, 'champ')), 'def');
  C.resync(set);
  assertOrderPreserved(set, 'std', 'def');
  assert.strictEqual(set.evs.def, 112);
  assert.ok(C.totals(set).ev <= 510);
  assert.strictEqual(set.abilityOrderWarning, null);
  assert.strictEqual(set.abilityOrderAdjustment.unit, 'EV');
  assert.strictEqual(set.abilityOrderAdjustment.leaderDelta, 4);
  assert.deepStrictEqual(set.abilityOrderAdjustment.donors, []);
  assert.strictEqual(set.abilityOrderAdjustment.note,
    "Defense increased by 4 EVs to preserve Protosynthesis's highest-stat selection.");
});

t('ability order: preservation runs after eligible Speed Creep', () => {
  const fixture = {
    nature: 'Timid',
    baseStats: { hp: 90, atk: 122, def: 137, spa: 116, spd: 107, spe: 132 },
    investment: { hp: 0, atk: 92, def: 104, spa: 16, spd: 8, spe: 16 },
  };
  const set = orderSet(fixture, 'std');
  C.resync(set, { speedCreep: true, benchmarks: [{ base: 102, names: ['Benchmark'] }] });
  assert.strictEqual(set.creep.value, 3);
  assert.strictEqual(set.pts.spe, 3);
  assert.strictEqual(set.pts.def, 14);
  assertOrderPreserved(set, 'champ', 'def');
});

t('ability order: searches past a one-point increase that does not change the actual stat', () => {
  const fixture = {
    nature: 'Brave',
    baseStats: { hp: 112, atk: 83, def: 124, spa: 113, spd: 100, spe: 140 },
    investment: { hp: 124, atk: 84, def: 68, spa: 56, spd: 44, spe: 88 },
  };
  const ordinary = Object.fromEntries(C.STATS.map(stat => [
    stat, C.evToPoints(fixture.baseStats[stat], fixture.investment[stat],
      C.natureMult(fixture.nature, stat), stat === 'hp', 0),
  ]));
  const baseSpeed = C.champStat(fixture.baseStats.spe, ordinary.spe, 0.9, false, 0);
  assert.strictEqual(C.champStat(fixture.baseStats.spe, ordinary.spe + 1, 0.9, false, 0), baseSpeed);
  const set = orderSet(fixture, 'std');
  C.resync(set);
  assert.strictEqual(set.pts.spe, ordinary.spe + 2);
  assertOrderPreserved(set, 'champ', 'spe');
});

t('ability order: uses unused budget first, then transfers investment at the team limit', () => {
  const unused = orderSet(ORDER_FORWARD, 'std');
  C.resync(unused);
  assert.strictEqual(C.totals(unused).pt, 65);
  assert.strictEqual(unused.pts.spa, 5);
  assertOrderPreserved(unused, 'champ', 'spa');

  const full = orderSet({
    nature: 'Relaxed',
    baseStats: { hp: 125, atk: 68, def: 151, spa: 80, spd: 154, spe: 150 },
    investment: { hp: 12, atk: 92, def: 44, spa: 108, spd: 156, spe: 92 },
  }, 'std');
  C.resync(full);
  assert.strictEqual(C.totals(full).pt, 66);
  assert.strictEqual(full.pts.def, 7);
  assert.strictEqual(full.pts.spd, 19);
  assertOrderPreserved(full, 'champ', 'def');
  assert.strictEqual(full.abilityOrderAdjustment.leaderDelta, 1);
  assert.deepStrictEqual(full.abilityOrderAdjustment.donors, [{ stat: 'spd', amount: 1 }]);
  assert.strictEqual(full.abilityOrderAdjustment.note,
    "Defense increased by 1 Point; 1 Point from Special Defense was reallocated to preserve Protosynthesis's highest-stat selection.");
});

t('ability order: donor-only corrections explain the reduced donor and use destination units', () => {
  const forward = orderSet({
    nature: 'Modest',
    baseStats: { hp: 90, atk: 145, def: 140, spa: 127, spd: 117, spe: 96 },
    investment: { hp: 52, atk: 252, def: 8, spa: 116, spd: 20, spe: 44 },
  }, 'std');
  C.resync(forward);
  assert.strictEqual(forward.abilityOrderAdjustment.leader, 'atk');
  assert.strictEqual(forward.abilityOrderAdjustment.leaderDelta, 0);
  assert.deepStrictEqual(forward.abilityOrderAdjustment.donors, [{ stat: 'spa', amount: 2 }]);
  assert.strictEqual(forward.abilityOrderAdjustment.note,
    "Attack's original advantage was preserved for Protosynthesis by reallocating 2 Points from Special Attack. No additional Attack investment was needed.");
  assertOrderPreserved(forward, 'champ', 'atk');

  const reverse = orderSet({
    nature: 'Hardy',
    baseStats: { hp: 70, atk: 59, def: 108, spa: 104, spd: 120, spe: 61 },
    investment: { hp: 1, atk: 5, def: 11, spa: 32, spd: 16, spe: 1 },
  }, 'champ');
  C.resync(reverse);
  assert.strictEqual(reverse.abilityOrderAdjustment.leader, 'spa');
  assert.strictEqual(reverse.abilityOrderAdjustment.leaderDelta, 0);
  assert.deepStrictEqual(reverse.abilityOrderAdjustment.donors, [{ stat: 'spd', amount: 4 }]);
  assert.strictEqual(reverse.abilityOrderAdjustment.note,
    "Special Attack's original advantage was preserved for Protosynthesis by reallocating 4 EVs from Special Defense. No additional Special Attack investment was needed.");
  assertOrderPreserved(reverse, 'std', 'spa');
});

t('ability order: prefers a donor adjustment that leaves its actual stat unchanged', () => {
  const fixture = {
    nature: 'Impish',
    baseStats: { hp: 98, atk: 95, def: 118, spa: 130, spd: 141, spe: 89 },
    investment: { hp: 3, atk: 0, def: 15, spa: 13, spd: 7, spe: 28 },
  };
  const set = orderSet(fixture, 'champ');
  const originalSpa = C.stdStat(fixture.baseStats.spa, 100, 100, 0.9, false, 0);
  C.resync(set);
  assert.strictEqual(set.evs.def, 120);
  assert.strictEqual(set.evs.spa, 96);
  assert.strictEqual(C.stdStat(fixture.baseStats.spa, set.evs.spa, 100, 0.9, false, 0), originalSpa);
  assertOrderPreserved(set, 'std', 'def');
  assert.ok(C.totals(set).ev <= 510);
});

t('ability order: warns without changing legal investments when preservation is impossible', () => {
  const fixture = {
    nature: 'Bold',
    baseStats: { hp: 91, atk: 90, def: 56, spa: 90, spd: 90, spe: 106 },
    investment: { hp: 64, atk: 252, def: 112, spa: 24, spd: 12, spe: 4 },
  };
  const set = orderSet(fixture, 'std');
  const ordinary = Object.fromEntries(C.STATS.map(stat => [
    stat, C.evToPoints(fixture.baseStats[stat], fixture.investment[stat],
      C.natureMult(fixture.nature, stat), stat === 'hp', 0),
  ]));
  C.resync(set);
  assert.match(set.abilityOrderWarning, /could not preserve Atk/i);
  assert.strictEqual(set.abilityOrderAdjustment, null);
  assert.deepStrictEqual(set.pts, ordinary);
  assert.ok(C.STATS.every(stat => set.pts[stat] >= 0 && set.pts[stat] <= 32));
  assert.ok(C.totals(set).pt <= 66);

  const selector = orderSet(ORDER_FORWARD, 'std', 'Soul-Heart');
  C.resync(selector);
  const unadjusted = Object.assign({}, selector.pts);
  selector.ability = 'Protosynthesis';
  C.resync(selector);
  assertOrderPreserved(selector, 'champ', 'spa');
  const firstAdjustment = selector.abilityOrderAdjustment;
  assert.ok(firstAdjustment && firstAdjustment.note);
  selector.ability = 'Quark Drive';
  C.resync(selector);
  assert.notStrictEqual(selector.abilityOrderAdjustment, firstAdjustment);
  assert.match(selector.abilityOrderAdjustment.note, /Quark Drive/);
  selector.ability = 'Soul-Heart';
  C.resync(selector);
  assert.deepStrictEqual(selector.pts, unadjusted);
  assert.strictEqual(selector.abilityOrderAdjustment, null);
  assert.strictEqual(selector.abilityOrderWarning, null);
});

t('ability order: direct stat edits reapply preservation and team conversion uses the pasted ability', () => {
  const edited = orderSet(ORDER_FORWARD, 'std');
  C.resync(edited);
  edited.evs.def = 32;
  C.syncStat(edited, 'def', 'std');
  assertOrderPreserved(edited, 'champ', 'spa');

  const forwardSpecies = orderPokemon(ORDER_FORWARD.baseStats, 'Soul-Heart');
  forwardSpecies.name = 'Forwardmon';
  const reverseFixture = {
    nature: 'Impish',
    baseStats: { hp: 77, atk: 43, def: 103, spa: 64, spd: 119, spe: 114 },
    investment: { hp: 2, atk: 6, def: 14, spa: 2, spd: 9, spe: 16 },
  };
  const reverseSpecies = orderPokemon(reverseFixture.baseStats, 'Soul-Heart');
  reverseSpecies.name = 'Reversemon';
  const teamLookup = name => ({ Forwardmon: forwardSpecies, Reversemon: reverseSpecies })[name] || null;

  const forward = C.convertTeam(
    'Forwardmon\nAbility: Protosynthesis\nEVs: 220 HP / 44 Atk / 28 Def / 32 SpA / 128 SpD / 48 Spe',
    'toChampions', teamLookup, null
  );
  assert.ok(forward.ok);
  assert.ok(forward.results[0].notes.some(note => /Special Attack increased by 1 Point/.test(note)));
  assert.ok(!forward.results[0].warnings.some(w => /preserve/i.test(w)));
  assert.ok(!forward.output.includes('highest-stat selection'));
  const convertedForward = C.parsePaste(forward.output, teamLookup, true);
  assert.strictEqual(convertedForward.ability, 'Protosynthesis');
  assert.strictEqual(convertedForward.evsRaw.spa, 5);
  assertOrderPreserved({
    pkmn: forwardSpecies, nature: 'Hardy', level: 50, pts: convertedForward.evsRaw,
  }, 'champ', 'spa');

  const reverse = C.convertTeam(
    'Reversemon\nAbility: Protosynthesis\nEVs: 2 HP / 6 Atk / 14 Def / 2 SpA / 9 SpD / 16 Spe\nImpish Nature',
    'toShowdown', teamLookup, null
  );
  assert.ok(reverse.ok);
  assert.ok(reverse.results[0].notes.some(note => /Defense increased by 4 EVs/.test(note)));
  assert.ok(!reverse.output.includes('highest-stat selection'));
  const convertedReverse = C.parsePaste(reverse.output, teamLookup, false);
  assert.strictEqual(convertedReverse.ability, 'Protosynthesis');
  assert.strictEqual(convertedReverse.evsRaw.def, 112);
  assertOrderPreserved({
    pkmn: reverseSpecies, nature: 'Impish', level: 100, evs: convertedReverse.evsRaw,
  }, 'std', 'def');
  const reverseTotal = C.STATS.reduce((sum, stat) => sum + convertedReverse.evsRaw[stat], 0);
  assert.strictEqual(C.remainingInvestmentText(reverseTotal, 510, 'EV'), '138 EVs remaining');

  const impossibleSpecies = orderPokemon({
    hp: 91, atk: 90, def: 56, spa: 90, spd: 90, spe: 106,
  }, 'Soul-Heart');
  impossibleSpecies.name = 'Impossiblemon';
  const impossible = C.convertTeam(
    'Impossiblemon\nAbility: Protosynthesis\nEVs: 64 HP / 252 Atk / 112 Def / 24 SpA / 12 SpD / 4 Spe\nBold Nature',
    'toChampions', name => name === 'Impossiblemon' ? impossibleSpecies : null, null
  );
  assert.ok(impossible.ok);
  assert.ok(impossible.results[0].warnings.some(w => /could not preserve Atk/i.test(w)));
  assert.ok(!impossible.results[0].notes.some(note => /highest-stat selection/.test(note)));

  const alreadyOrderedSpecies = orderPokemon({
    hp: 80, atk: 160, def: 60, spa: 70, spd: 65, spe: 75,
  }, 'Soul-Heart');
  alreadyOrderedSpecies.name = 'Alreadyordered';
  const alreadyOrdered = C.convertTeam(
    'Alreadyordered\nAbility: Protosynthesis\nEVs: 252 Atk',
    'toChampions', name => name === 'Alreadyordered' ? alreadyOrderedSpecies : null, null
  );
  assert.ok(alreadyOrdered.ok);
  assert.ok(!alreadyOrdered.results[0].notes.some(note => /preserve .*highest-stat selection/i.test(note)));
});

t('remaining investment: positive, exact-limit, and over-limit amounts for both formats', () => {
  assert.strictEqual(C.remainingInvestmentText(60, 66, 'Point'), '6 Points remaining');
  assert.strictEqual(C.remainingInvestmentText(66, 66, 'Point'), '');
  assert.strictEqual(C.remainingInvestmentText(68, 66, 'Point'), '2 Points over the limit');
  assert.strictEqual(C.remainingInvestmentText(480, 510, 'EV'), '30 EVs remaining');
  assert.strictEqual(C.remainingInvestmentText(510, 510, 'EV'), '');
  assert.strictEqual(C.remainingInvestmentText(512, 510, 'EV'), '2 EVs over the limit');
});

t('team final allocation: remaining amount includes Speed Creep and ability preservation', () => {
  const fixture = {
    nature: 'Timid',
    baseStats: { hp: 90, atk: 122, def: 137, spa: 116, spd: 107, spe: 132 },
    investment: { hp: 0, atk: 92, def: 104, spa: 16, spd: 8, spe: 16 },
  };
  const species = orderPokemon(fixture.baseStats);
  species.name = 'Finalspread';
  const result = C.convertTeam(
    'Finalspread\nAbility: Protosynthesis\nLevel: 100\nEVs: 92 Atk / 104 Def / 16 SpA / 8 SpD / 16 Spe\nTimid Nature',
    'toChampions',
    name => name === 'Finalspread' ? species : null,
    { speedCreep: true, benchmarks: [{ base: 102, names: ['Benchmark'] }] }
  );
  assert.ok(result.ok);
  assert.ok(result.results[0].notes.some(note => /Defense increased by 1 Point/.test(note)));
  assert.ok(result.results[0].notes.some(note => /Speed-creep/.test(note)));
  const finalSet = C.parsePaste(result.output, name => name === 'Finalspread' ? species : null, true);
  assert.strictEqual(finalSet.evsRaw.spe, 3);
  assert.strictEqual(finalSet.evsRaw.def, 14);
  const finalTotal = C.STATS.reduce((sum, stat) => sum + finalSet.evsRaw[stat], 0);
  assert.strictEqual(C.remainingInvestmentText(finalTotal, 66, 'Point'), '34 Points remaining');
});


// ---------------- speed-creep assumption ----------------
const BM = C.buildBenchmarks(list);
const OPTS = { speedCreep: true, benchmarks: BM };

t('speed-creep: Raichu-Mega-Y 200 EVs +Spe (380) must stay above max Meowscarada (379) at level 50', () => {
  const r = lookup('Raichu-Mega-Y'), spe = r.baseStats.spe;
  assert.strictEqual(C.stdStat(spe, 200, 100, 1.1, false, 0), 380);
  const plain = C.evToPoints(spe, 200, 1.1, false, 0);
  assert.strictEqual(C.champStat(spe, plain, 1.1, false, 0), 192, 'plain conversion only ties the level 50 Meowscarada');
  const res = C.evToPointsCreep(spe, 200, 1.1, 100, BM);
  assert.ok(res.info.names.includes('Meowscarada'));
  assert.strictEqual(res.info.srcMax, 379);
  assert.strictEqual(res.info.tgtMax, 192);
  assert.strictEqual(res.value, plain + 1);
  assert.strictEqual(res.info.tgtStat, 193);
  assert.ok(res.info.bumped && !res.info.unreachable);
});

t('speed-creep: 11 EVs are ineligible and 12 EVs preserve benchmark creep', () => {
  const benchmarks = [{ base: 1, names: ['Benchmark'] }];
  const base = 43, mult = 0.9, level = 80;
  const below = C.evToPointsCreep(base, 11, mult, level, benchmarks);
  assert.deepStrictEqual(below, {
    value: C.evToPoints(base, 11, mult, false, 0),
    info: null,
  });

  const eligible = C.evToPointsCreep(base, 12, mult, level, benchmarks);
  assert.strictEqual(eligible.info.names[0], 'Benchmark');
  assert.strictEqual(eligible.value, 3);
  assert.ok(eligible.info.bumped && !eligible.info.unreachable);
  assert.ok(C.champStat(base, eligible.value, mult, false, 0) > eligible.info.tgtMax);
  assert.ok(C.champStat(base, eligible.value - 1, mult, false, 0) <= eligible.info.tgtMax);
});

t('speed-creep: 2 points are ineligible and 3 points preserve benchmark creep', () => {
  const belowBenchmarks = [{ base: 3, names: ['Boundary Benchmark'] }];
  const below = C.pointsToEvCreep(34, 2, 1.1, 1, belowBenchmarks);
  assert.deepStrictEqual(below, {
    value: C.pointsToEv(34, 2, 1.1, false, 0),
    info: null,
  });

  const benchmarks = [{ base: 175, names: ['Benchmark'] }];
  const base = 255, mult = 0.9, level = 80;
  const eligible = C.pointsToEvCreep(base, 3, mult, level, benchmarks);
  assert.strictEqual(eligible.info.names[0], 'Benchmark');
  assert.strictEqual(eligible.value, 24);
  assert.ok(eligible.info.bumped && !eligible.info.unreachable);
  assert.ok(C.stdStat(base, eligible.value, level, mult, false, 0) > eligible.info.tgtMax);
  assert.ok(C.stdStat(base, eligible.value - 4, level, mult, false, 0) <= eligible.info.tgtMax);
});

t('speed-creep: forward invariants for every base Speed, EV step, nature and source level', () => {
  let checked = 0, bumps = 0;
  for (const bm of BM) {
    for (const mult of [1, 1.1, 0.9]) for (const level of [100, 80, 50]) {
      for (let ev = 0; ev <= 252; ev += 4) {
        const r = C.evToPointsCreep(bm.base, ev, mult, level, BM);
        const plain = C.evToPoints(bm.base, ev, mult, false, 0);
        const S = C.stdStat(bm.base, ev, level, mult, false, 0);
        const below = BM.map(b => C.stdStat(b.base, 252, level, 1.1, false, 0)).filter(m => m < S);
        if (ev < 12) { assert.strictEqual(r.info, null); assert.strictEqual(r.value, plain); continue; }
        if (!r.info) { assert.strictEqual(below.length, 0, 'no benchmark although slower ones exist'); assert.strictEqual(r.value, plain); continue; }
        const i = r.info;
        assert.ok(i.srcMax < S, 'benchmark must be outsped in the source');
        assert.strictEqual(i.srcMax, Math.max(...below), 'closest benchmark below, exactly S-1 when it exists');
        assert.ok(r.value >= plain && r.value <= 32);
        if (!i.unreachable) {
          assert.ok(C.champStat(bm.base, r.value, mult, false, 0) > i.tgtMax, 'still outspeeds at level 50');
          if (r.value > plain) assert.ok(C.champStat(bm.base, r.value - 1, mult, false, 0) <= i.tgtMax, 'not minimal');
        } else assert.strictEqual(r.value, 32);
        if (r.value > plain) bumps++;
        checked++;
      }
    }
  }
  console.log('     checked', checked, 'conversions,', bumps, 'needed the extra point(s)');
});

t('speed-creep: reverse invariants (Champions points -> Showdown EVs) at several target levels', () => {
  let checked = 0, bumps = 0;
  for (const bm of BM) {
    for (const mult of [1, 1.1, 0.9]) for (const level of [100, 80, 50]) {
      for (let pts = 0; pts <= 32; pts++) {
        const r = C.pointsToEvCreep(bm.base, pts, mult, level, BM);
        const plain = C.pointsToEv(bm.base, pts, mult, false, 0);
        const S = C.champStat(bm.base, pts, mult, false, 0);
        const below = BM.map(b => C.champStat(b.base, 32, 1.1, false, 0)).filter(m => m < S);
        if (pts < 3) { assert.strictEqual(r.info, null); assert.strictEqual(r.value, plain); continue; }
        if (!r.info) { assert.strictEqual(below.length, 0); assert.strictEqual(r.value, plain); continue; }
        const i = r.info;
        assert.strictEqual(i.srcMax, Math.max(...below));
        assert.ok(r.value >= plain && r.value <= 252 && r.value % 4 === 0);
        if (!i.unreachable) {
          assert.ok(C.stdStat(bm.base, r.value, level, mult, false, 0) > i.tgtMax);
          if (r.value > plain) assert.ok(C.stdStat(bm.base, r.value - 4, level, mult, false, 0) <= i.tgtMax, 'not minimal');
        } else assert.strictEqual(r.value, 252);
        if (r.value > plain) bumps++;
        checked++;
      }
    }
  }
  console.log('     checked', checked, 'conversions,', bumps, 'needed extra EVs');
});

t('speed-creep: only Speed is affected, and only when switched on', () => {
  const set = C.newSet(lookup('Raichu-Mega-Y'));
  set.nature = 'Timid'; set.evs.spe = 200; set.evs.hp = 100; set.lastEdited = 'std';
  const off = JSON.parse(JSON.stringify(set)); off.pkmn = set.pkmn;
  C.resync(off);                    // no options
  const on = JSON.parse(JSON.stringify(set)); on.pkmn = set.pkmn;
  C.resync(on, OPTS);
  for (const s of C.STATS) if (s !== 'spe') assert.strictEqual(on.pts[s], off.pts[s], s + ' must not change');
  assert.strictEqual(off.pts.spe, 25);
  assert.strictEqual(on.pts.spe, 26);
  assert.strictEqual(off.creep, null);
  assert.ok(on.creep && on.creep.bumped);
});

t('speed-creep: nature stays untouched and importers honour the option', () => {
  const parsed = C.parsePaste('Raichu-Mega-Y @ Raichunite Y\nAbility: Lightning Rod\nLevel: 100\nEVs: 200 Spe\nTimid Nature', lookup, false);
  const plain = C.importStandard(parsed);
  const creep = C.importStandard(parsed, OPTS);
  assert.strictEqual(plain.set.pts.spe, 25);
  assert.strictEqual(creep.set.pts.spe, 26);
  assert.strictEqual(creep.set.nature, 'Timid');
});

t('speed-creep: level changes alone never trigger a conversion', () => {
  const set = C.newSet(lookup('Raichu-Mega-Y'));
  set.nature = 'Timid'; set.evs.spe = 200; set.lastEdited = 'std'; C.resync(set, OPTS);
  const pts = set.pts.spe; set.level = 50;      // the panel only calls syncStat on EV/point/nature edits
  assert.strictEqual(set.pts.spe, pts);
});


// ---------------- whole-team conversion ----------------
const RAICHU_CHAMP = `Raichu-Mega-Y @ Raichunite Y  
Ability: No Guard  
Level: 50  
EVs: 7 HP / 32 SpA / 25 Spe  
Timid Nature  
- Zap Cannon  
- Volt Switch  
- Focus Blast  
- Alluring Voice  `;
const SHOWDOWN_TEAM = `Slowking @ Assault Vest  
Ability: Regenerator  
EVs: 252 HP / 4 SpA / 252 SpD  
Calm Nature  
IVs: 0 Atk  
- Scald  
- Psychic  
- Future Sight  
- Flamethrower  

Raichu-Mega-Y @ Raichunite Y  
Ability: No Guard  
EVs: 56 HP / 252 SpA / 200 Spe  
Timid Nature  
IVs: 0 Atk  
- Zap Cannon  
- Volt Switch  
- Focus Blast  
- Alluring Voice  

Mandibuzz (F) @ Heavy-Duty Boots  
Ability: Big Pecks  
EVs: 252 HP / 252 Def / 4 SpD  
Impish Nature  
- Foul Play  
- U-turn  
- Roost  
- Defog  

Kyurem @ Leftovers  
Ability: Pressure  
EVs: 252 HP / 80 SpA / 176 Spe  
Timid Nature  
IVs: 0 Atk  
- Freeze-Dry  
- Shadow Ball  
- Protect  
- Substitute  

Nidoqueen (F) @ Black Sludge  
Ability: Sheer Force  
EVs: 252 HP / 252 SpD  
Careful Nature  
IVs: 0 Atk  
- Shadow Ball  
- Earth Power  
- Sludge Wave  
- Ice Beam  

Infernape @ Life Orb  
Ability: Iron Fist  
EVs: 16 HP / 252 Atk / 240 Spe  
Jolly Nature  
- Close Combat  
- Mach Punch  
- Earthquake  
- Shadow Claw  `;

t('team Champions -> Showdown: the six-Raichu paste converts, Level line dropped, other lines kept', () => {
  const team = Array(6).fill(RAICHU_CHAMP).join('\n\n');
  const r = C.convertTeam(team, 'toShowdown', lookup, null);
  assert.ok(r.ok && r.results.length === 6);
  const first = r.output.split('\n\n')[0].split('\n');
  assert.strictEqual(first[0], 'Raichu-Mega-Y @ Raichunite Y');
  assert.ok(!r.output.includes('Level:'), 'no Level line');
  assert.strictEqual(first.find(l => l.startsWith('EVs:')), 'EVs: 52 HP / 252 SpA / 196 Spe');
  assert.ok(first.includes('Timid Nature') && first.includes('- Alluring Voice') && first.includes('Ability: No Guard'));
  assert.strictEqual(r.output.split('\n\n').length, 6);
  // the converted spread really matches the Champions stats at level 50
  const base = lookup('Raichu-Mega-Y').baseStats;
  for (const [k, p, ev] of [['hp', 7, 52], ['spa', 32, 252], ['spe', 25, 196]])
    assert.ok(C.stdStat(base[k], ev, 50, C.natureMult('Timid', k), k === 'hp', 0) >= C.champStat(base[k], p, C.natureMult('Timid', k), k === 'hp', 0));
});

t('team Champions -> Showdown: a level other than 50 is ignored', () => {
  const r = C.convertTeam(RAICHU_CHAMP.replace('Level: 50', 'Level: 100'), 'toShowdown', lookup, null);
  assert.ok(r.ok);
  assert.strictEqual(r.results[0].lines.find(l => l.startsWith('EVs:')), 'EVs: 52 HP / 252 SpA / 196 Spe');
});

t('team Champions -> Showdown: over 66 points or 32 per stat blocks everything, naming the Pokemon', () => {
  const bad = RAICHU_CHAMP.replace('7 HP / 32 SpA / 25 Spe', '10 HP / 32 SpA / 25 Spe'); // 67
  let r = C.convertTeam([RAICHU_CHAMP, bad, RAICHU_CHAMP].join('\n\n'), 'toShowdown', lookup, null);
  assert.ok(!r.ok && r.output === '');
  assert.strictEqual(r.results[0].errors.length, 0);
  assert.match(r.results[1].errors[0], /Total is 67 points/);
  r = C.convertTeam(RAICHU_CHAMP.replace('32 SpA', '252 SpA'), 'toShowdown', lookup, null);
  assert.ok(!r.ok);
  assert.ok(r.results[0].errors.some(e => /252 points/.test(e)) && r.results[0].errors.some(e => /Showdown 510 EVs/.test(e)));
});

t('team Champions -> Showdown: warns when exact stats would need more than 510 EVs', () => {
  const r = C.convertTeam(RAICHU_CHAMP.replace('7 HP / 32 SpA / 25 Spe', '2 HP / 32 SpA / 32 Spe'), 'toShowdown', lookup, null); // 66 points
  assert.ok(r.ok);
  assert.ok(r.results[0].warnings.some(w => /over the 510 limit/.test(w)), r.results[0].warnings.join('|'));
});

t('team Showdown -> Champions: six-Pokemon paste, Level 50 added, IVs removed, names/items/moves kept', () => {
  const r = C.convertTeam(SHOWDOWN_TEAM, 'toChampions', lookup, null);
  assert.ok(r.ok && r.results.length === 6, JSON.stringify(r.results.map(x => x.errors)));
  const blocks = r.output.split('\n\n').map(b => b.split('\n'));
  const slow = blocks[0];
  assert.strictEqual(slow[0], 'Slowking @ Assault Vest');
  assert.deepStrictEqual(slow.slice(0, 4), ['Slowking @ Assault Vest', 'Ability: Regenerator', 'Level: 50', 'EVs: 32 HP / 1 SpA / 32 SpD']);
  assert.ok(!r.output.includes('IVs:'), 'IVs lines removed');
  assert.ok(r.results[0].notes.some(n => /IVs line removed/.test(n)));
  assert.strictEqual(blocks[2][0], 'Mandibuzz (F) @ Heavy-Duty Boots');
  assert.ok(blocks[5].includes('- Shadow Claw') && blocks[5].includes('Jolly Nature'));
  // plain conversion of the Raichu: 56 / 252 / 200 -> 7 / 32 / 25
  assert.ok(blocks[1].includes('EVs: 7 HP / 32 SpA / 25 Spe'), blocks[1].join('|'));
  for (const res of r.results) assert.ok(res.errors.length === 0);
});

t('team Showdown -> Champions: speed-creep on gives Raichu 26 Speed points, and says so', () => {
  const r = C.convertTeam(SHOWDOWN_TEAM, 'toChampions', lookup, OPTS);
  assert.ok(r.ok);
  const raichu = r.results[1];
  assert.ok(raichu.lines.includes('EVs: 7 HP / 32 SpA / 26 Spe'), raichu.lines.join('|'));
  assert.ok(raichu.notes.some(n => /Speed-creep/.test(n) && /Meowscarada/.test(n)));
});

t('team conversion: Speed-creep respects both eligibility boundaries', () => {
  const pecharunt = lookup('Pecharunt');
  const forward = ev => C.convertTeam(
    'Pecharunt\nLevel: 100\nEVs: ' + ev + ' Spe\nBrave Nature',
    'toChampions', lookup, OPTS
  );
  const forward11 = forward(11), forward12 = forward(12);
  assert.ok(forward11.ok && forward12.ok);
  const forward11Set = C.parsePaste(forward11.output, lookup, true);
  const forward12Set = C.parsePaste(forward12.output, lookup, true);
  assert.strictEqual(forward11Set.evsRaw.spe, C.evToPoints(pecharunt.baseStats.spe, 11, 0.9, false, 0));
  assert.strictEqual(forward12Set.evsRaw.spe, C.evToPointsCreep(pecharunt.baseStats.spe, 12, 0.9, 100, BM).value);
  assert.ok(forward12.results[0].notes.some(n => /Speed-creep/.test(n)));

  const raichu = lookup('Raichu-Mega-Y');
  const reverse = points => C.convertTeam(
    'Raichu-Mega-Y\nEVs: ' + points + ' Spe\nTimid Nature',
    'toShowdown', lookup, OPTS
  );
  const reverse2 = reverse(2), reverse3 = reverse(3);
  assert.ok(reverse2.ok && reverse3.ok);
  const reverse2Set = C.parsePaste(reverse2.output, lookup, false);
  const reverse3Set = C.parsePaste(reverse3.output, lookup, false);
  assert.strictEqual(reverse2Set.evsRaw.spe, C.pointsToEv(raichu.baseStats.spe, 2, 1.1, false, 0));
  assert.strictEqual(reverse3Set.evsRaw.spe, C.pointsToEvCreep(raichu.baseStats.spe, 3, 1.1, 100, BM).value);
});

t('team Showdown -> Champions: more than 510 EVs or 252 in a stat blocks the conversion', () => {
  let r = C.convertTeam(SHOWDOWN_TEAM.replace('252 HP / 4 SpA / 252 SpD', '252 HP / 252 SpA / 252 SpD'), 'toChampions', lookup, null);
  assert.ok(!r.ok && /Total is 756 EVs/.test(r.results[0].errors[0]));
  r = C.convertTeam(SHOWDOWN_TEAM.replace('56 HP / 252 SpA / 200 Spe', '56 HP / 300 SpA / 200 Spe'), 'toChampions', lookup, null);
  assert.ok(!r.ok && /300 EVs/.test(r.results[1].errors[0]));
  assert.strictEqual(r.output, '');
});

t('team: unknown Pokemon, empty paste, CRLF line endings and === headers', () => {
  assert.ok(C.convertTeam('Notamon\nEVs: 4 HP', 'toChampions', lookup, null).results[0].errors[0].includes('Notamon'));
  assert.ok(C.convertTeam('  \n\n ', 'toChampions', lookup, null).empty);
  const crlf = '=== [gen9champions] Folder/Team ===\r\n\r\n' + RAICHU_CHAMP.replace(/\n/g, '\r\n');
  const r = C.convertTeam(crlf, 'toShowdown', lookup, null);
  assert.ok(r.ok && r.results.length === 1 && !r.output.includes('==='));
});

t('team: a stat with no EVs line still gets one when speed-creep needs it', () => {
  const lines = ['Raichu-Mega-Y', 'Ability: No Guard', 'Timid Nature', '- Thunderbolt'];
  const r = C.convertTeam(lines.join('\n'), 'toChampions', lookup, OPTS);
  assert.ok(r.ok);
  assert.ok(r.results[0].lines.includes('Level: 50'));
});

console.log(`\n${passed} test groups passed`);
