import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLevel, cellAt } from '../js/level.js';
import { World } from '../js/world.js';
import { Triggers } from '../js/triggers.js';
import { Barrel } from '../js/barrels.js';

// P : porte verrouillée (id 'p') · T : porte temporisée (id 't', 3 s) · L : ascenseur 'asc' · e : couloir
const def = {
  cell: 2,
  rows: [
    '##########',
    '#....P..L#',
    '#....#####',
    '#....T.ee#',
    '##########',
  ],
  legend: {
    P: { floor: 0, ceil: 3, door: { id: 'p', locked: true } },
    T: { floor: 0, ceil: 3, door: { id: 't', locked: true, timed: 3 } },
    L: { lift: { id: 'asc', low: 0, high: 3 }, ceil: 6 },
    e: { floor: 0, ceil: 3, wallTex: 'wall.png' },
  },
  switches: [
    { id: 'a', x: 2.5, z: 2.5 },
    { id: 'b', x: 2.5, z: 6.5 },
    { x: 8.5, z: 6.5, target: 't' },
    { x: 14.5, z: 2.5, target: 'asc', value: 0 },
  ],
};
const P = (x, z, yaw = 0) => ({ x, z, y: 0, yaw, keys: new Set() });
const run = (w, p, s, dt = 0.1) => { const ev = []; for (let t = 0; t < s; t += dt) ev.push(...w.update(dt, p)); return ev; };
const door = (w, id) => w.doors.find(d => d.id === id);

test('interrupteurs combinés : la porte ne s\'ouvre qu\'avec les deux', () => {
  const l = parseLevel(def), w = new World(l);
  const tr = new Triggers([{ when: { switches: ['a', 'b'] }, do: [{ open: 'p' }] }]);
  const p = P(3, 3);
  w.switches[0].on = true;
  assert.deepEqual(tr.update(0.1, { player: p, world: w, enemies: [] }), []);
  w.switches[1].on = true;
  const acts = tr.update(0.1, { player: p, world: w, enemies: [] });
  assert.deepEqual(acts, [{ open: 'p' }]);
  w.act(acts[0], p);
  run(w, p, 2);
  assert.equal(door(w, 'p').open, 1);
  run(w, p, 10);
  assert.equal(door(w, 'p').open, 1, 'reste ouverte');
  assert.deepEqual(tr.update(0.1, { player: p, world: w, enemies: [] }), [], 'une seule fois');
});

test('porte temporisée : l\'interrupteur l\'ouvre, elle se referme seule après 3 s', () => {
  const l = parseLevel(def), w = new World(l);
  const p = P(8.5, 5.2, Math.PI);                 // devant l'interrupteur (vers +Z)
  w.use(p);
  assert.equal(w.lastUsed, 'switch');
  const ev = run(w, p, 2);
  assert.equal(door(w, 't').open, 1);
  assert.ok(ev.some(e => e.type === 'tick'), 'tic-tac');
  run(w, p, 2);
  assert.equal(door(w, 't').target, 0);
  run(w, p, 1);
  assert.equal(door(w, 't').open, 0);
  // E sur la porte : elle s'ouvre ailleurs
  assert.match(w.use(P(9, 7, -Math.PI / 2)), /ailleurs/);
});

test('ascenseur à appeler : l\'interrupteur l\'amène à sa position', () => {
  const l = parseLevel(def), w = new World(l);
  w.lifts[0].target = 1; w.lifts[0].pos = 1; w.apply();
  const p = P(14.5, 3.6, 0);                     // vers -Z : l'interrupteur
  w.use(p); run(w, p, 3);
  assert.equal(w.lifts[0].pos, 0);
  w.use(p); run(w, p, 3);
  assert.equal(w.lifts[0].pos, 0, 'reste en bas (appel, pas bascule)');
});

test('zone d\'entrée + délai, éboulement qui attend que le joueur sorte', () => {
  const l = parseLevel(def), w = new World(l);
  const tr = new Triggers([{ when: { enter: [7, 3, 8, 3] }, delay: 0.5, do: [{ collapse: [[6, 3]], tex: 'rock.png' }, { say: 'Ça s\'effondre !' }] }]);
  const ctx = { player: P(13, 7), world: w, enemies: [] };
  assert.deepEqual(tr.update(0.1, ctx), [], 'pas encore dans la zone');
  ctx.player = P(15, 7);
  assert.deepEqual(tr.update(0.1, ctx), [], 'délai');
  assert.deepEqual(tr.update(0.3, ctx), []);
  const acts = tr.update(0.3, ctx);
  assert.equal(acts.length, 2);
  // le joueur revient dans la case : l'éboulement attend qu'il en sorte
  const p = P(13, 7);
  w.act(acts[0], p);
  assert.equal(w.update(0.1, p).filter(e => e.type === 'collapse').length, 0);
  assert.equal(cellAt(l, 6, 3).solid, false);
  p.x = 15.5;
  const ev = w.update(0.1, p).filter(e => e.type === 'collapse');
  assert.equal(ev.length, 1);
  assert.equal(cellAt(l, 6, 3).solid, true);
  assert.equal(cellAt(l, 6, 3).wallTex, 'rock.png');
  assert.equal(w.update(0.1, p).filter(e => e.type === 'collapse').length, 0, 'une fois');
});

test('tuer tous les robots d\'un groupe ; ramasser ; clé ; enchaînement', () => {
  const g = [{ group: 'salle', dead: false }, { group: 'salle', dead: false }, { group: 'autre', dead: false }];
  const tr = new Triggers([
    { id: 'k', when: { killed: 'salle' }, do: [{ open: 'p' }] },
    { when: { pickup: 'jetpack' }, do: [{ spawn: 'embuscade' }] },
    { when: { key: 'red' }, do: [{ wake: 'toit' }] },
    { when: { after: 'k' }, delay: 1, do: [{ say: 'ok' }] },
  ]);
  const p = P(3, 3), ctx = { player: p, world: null, enemies: g };
  assert.deepEqual(tr.update(0.1, ctx), []);
  g[0].dead = true;
  assert.deepEqual(tr.update(0.1, ctx), []);
  g[1].dead = true;
  assert.deepEqual(tr.update(0.1, ctx), [{ open: 'p' }]);
  tr.pickup('jetpack');
  assert.deepEqual(tr.update(0.5, ctx), [{ spawn: 'embuscade' }]);
  p.keys.add('red');
  assert.deepEqual(tr.update(0.6, ctx), [{ wake: 'toit' }, { say: 'ok' }]);
  assert.deepEqual(new Triggers([{ when: { killed: 'vide' }, do: [{ say: 'x' }] }]).update(0.1, ctx), [], 'groupe vide : jamais');
});

test('fermeture demandée : attend que le joueur ait franchi la porte, puis verrouille', () => {
  const l = parseLevel(def), w = new World(l);
  w.act({ open: 'p' }, null);
  const p = P(11, 3);                              // dans l'encadrement de P (5,1)
  run(w, p, 1);
  w.act({ close: 'p', lock: true }, p);
  run(w, p, 1);
  assert.equal(door(w, 'p').open, 1, 'pas sur le joueur');
  p.x = 14;
  run(w, p, 1.5);
  assert.equal(door(w, 'p').open, 0);
  assert.equal(door(w, 'p').locked, true);
});

test('caisse explosive : explose sous les tirs, une seule fois', () => {
  const b = new Barrel({ x: 1, z: 1 });
  assert.equal(b.hit(10), 'hit');
  assert.equal(b.hit(30), 'kill');
  assert.equal(b.dead, true);
  assert.equal(b.hit(30), null);
});
