// T83 — commandes tactiles, logique pure
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stick, STICK, lookAngle, cible, aide, roue, menu, BOUTONS, sauteImage } from '../js/tactile.js';
import { AIDES } from '../js/aides.js';
import { Weapons } from '../js/weapons.js';
import { Input } from '../js/input.js';
import { Player, PLAYER } from '../js/player.js';
import { parseLevel } from '../js/level.js';

const R = STICK.radius, near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);
test('joystick : zone morte, vitesse dosée, course au bord avec une marge', () => {
  assert.deepEqual([stick(3, 3).f, stick(3, 3).s], [0, 0]);
  const lent = stick(0, -R * 0.5); assert.ok(lent.f > 0.3 && lent.f < 0.8 && !lent.run);
  const fond = stick(0, -R * 1.5); near(fond.f, 1); assert.equal(fond.run, true); near(fond.ky, -R);
  assert.equal(stick(0, -R * 0.9, false).run, false); assert.equal(stick(0, -R * 0.9, true).run, true); assert.equal(stick(0, -R * 0.8, true).run, false);
  const dg = stick(R, R); assert.ok(dg.s > 0.7 && dg.f < -0.7 && Math.hypot(dg.f, dg.s) <= 1.0001);
});
test('visée : proportionnelle au doigt, plus rapide sur un geste vif, sensibilité réglable', () => {
  const doux = lookAngle(4, 16), vif = lookAngle(40, 16); assert.ok(vif / 40 > doux / 4); near(lookAngle(-4, 16), -doux); near(lookAngle(4, 16, 2), doux * 2);
  near(lookAngle(3, 16, 1, 0.75), doux, 1e-9);   // même geste, même angle sur un écran plus petit
});
const salle = parseLevel({ cell: 2, rows: ['#########', '#.......#', '#.......#', '#...#...#', '#.......#', '#.......#', '#########'] });
const robot = (x, z, o = {}) => ({ x, z, y: 0, height: 1.8, radius: 0.4, dead: false, hidden: false, ...o });
test('aide à la visée : robot visible près du viseur seulement, jamais derrière un mur, caché ou mort', () => {
  const eye = { x: 3, y: 1.1, z: 11 };                          // regard vers -Z
  assert.ok(cible(eye, 0.05, 0, [robot(3, 4)], salle, 1));
  assert.equal(cible(eye, 0.6, 0, [robot(3, 4)], salle, 1), null, 'trop loin du viseur');
  assert.equal(cible(eye, 0.05, 0, [robot(3, 4)], salle, 0), null, 'aide coupée');
  assert.equal(cible(eye, 0, 0, [robot(3, 4, { dead: true }), robot(3, 5, { hidden: true })], salle, 2), null);
  assert.equal(cible({ x: 9, y: 1.1, z: 11 }, 0, 0, [robot(9, 3)], salle, 2), null, 'pilier entre les deux');
});
test('aide à la visée : elle rapproche le viseur sans dépasser, et ne bouge pas la vue d\'un joueur immobile', () => {
  const c = { a: 0.05, ey: 0.05, ep: 0 }, r = aide(c, 1, 1 / 60, true);
  assert.ok(r.dy > 0 && r.dy < 0.05 && r.frein < 1); assert.equal(aide(c, 1, 1 / 60, false).dy, 0); near(aide(c, 2, 1, true).dy, 0.05); assert.deepEqual(aide(null, 1, 0.1, true), { frein: 1, dy: 0, dp: 0 });
});
test('roue et menu : seulement ce que Jack possède', () => {
  const w = new Weapons(); w.give('rocket', 3);
  assert.deepEqual(roue(w).map(o => o.action), ['weapon1', 'weapon3', 'weapon4', 'weapon0']); assert.equal(roue(w).find(o => o.current).id, 'shotgun');
  const m = o => menu({ items: { have: {} }, jetpack: { owned: false }, weapons: w, ...o }).map(x => x.action);
  assert.ok(!m().includes('jetpack') && !m().includes('holo') && !m().includes('altfire')); assert.ok(m({ jetpack: { owned: true, fuel: 50 }, items: { have: { holo: 2 } } }).join().includes('jetpack,holo'));
});
test('chaque aide à l\'écran a un nom de bouton tactile', () => { for (const [id, a] of Object.entries(AIDES)) for (const x of a.actions) assert.ok(BOUTONS[x], id + ' ' + x); });
test('écran à 120 Hz ramené à 60 images par seconde, 60 et 90 Hz inchangés', () => { assert.ok(sauteImage(8.33)); assert.ok(!sauteImage(16.7)); assert.ok(!sauteImage(11.1)); });

function entree() {
  globalThis.addEventListener ??= () => {}; globalThis.document ??= { addEventListener() {} };
  return new Input(null);
}
test('bouton à l\'écran : l\'appui déclenche l\'action une fois et reste vu par au moins un pas, même très bref', () => {
  const i = entree(), vus = []; i.onAction = a => vus.push(a);
  i.press('jump'); i.release('jump'); assert.ok(i.action('jump')); i.flush(); assert.ok(!i.action('jump')); assert.deepEqual(vus, ['jump']);
  i.press('fire'); i.flush(); assert.ok(i.action('fire'), 'doigt toujours posé'); i.releaseAll(); assert.ok(!i.action('fire'));
});
test('joystick à moitié : Jack avance moins vite ; au clavier, la vitesse ne change pas', () => {
  const pas = axis => { const i = entree(), p = new Player({ x: 9, z: 11 }); p.yaw = Math.PI / 2; i.axis = axis; if (!axis) i.press('forward'); p.update(1 / 60, i, salle); return Math.hypot(p.vx, p.vz); };
  near(pas(null), PLAYER.walk, 0.01); near(pas({ f: 1, s: 0 }), PLAYER.walk, 0.01); near(pas({ f: 0.5, s: 0 }), PLAYER.walk / 2, 0.01);
});
