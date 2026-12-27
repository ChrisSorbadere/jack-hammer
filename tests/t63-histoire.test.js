// T63 — histoire : intro, briefings, notes à lire, mini-boss à phases
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { introPose, INTRO, BRIEFINGS, NOTES, PHASES, bossPhase } from '../js/story.js';
import { LEVELS, CAMPAIGN } from '../js/levels/index.js';
import { Enemy } from '../js/enemies.js';
import { hidesDecal } from '../js/furnish.js';

test('intro : légendes dans l\'ordre, toutes avant la fin', () => {
  const t = INTRO.captions.map(c => c.t);
  assert.deepEqual(t, [...t].sort((a, b) => a - b));
  assert.ok(t.at(-1) < INTRO.duration - 2);
});
test('chaque niveau de la campagne a son briefing', () => {
  for (const id of CAMPAIGN) assert.ok(BRIEFINGS[id]?.title && BRIEFINGS[id]?.text, id);
});
test('notes : toutes posées sur une surface libre, lisibles, jamais devant un décalque', () => {
  for (const id of ['centre-ville', 'metro']) {
    const l = LEVELS.find(x => x.id === id);
    const notes = l.props.filter(p => p[7]?.use?.note != null);
    assert.equal(notes.length, NOTES[id].length, id);
    assert.deepEqual(notes.map(p => p[7].use.note).sort(), NOTES[id].map((_, k) => k));
    for (const p of notes) {
      assert.ok(p[7].fly > 0.3, 'posée sur un meuble : ' + p[0]);
      assert.ok(!hidesDecal(l.decals, p[3], p[4], p[2] + p[7].fly), 'devant un décalque : ' + p[0]);
    }
    for (let a = 0; a < notes.length; a++) for (let b = a + 1; b < notes.length; b++)
      assert.ok(Math.hypot(notes[a][3] - notes[b][3], notes[a][4] - notes[b][4]) > 6, 'notes trop proches');
  }
});
test('mini-boss : phase 2 à 2/3, phase 3 à 1/3, plus rapide, bouclier bref ; les robots ordinaires ne changent pas', () => {
  assert.equal(bossPhase(100, 100), 1); assert.equal(bossPhase(60, 100), 2); assert.equal(bossPhase(30, 100), 3);
  const b = { type: { boss: 'Chef', speed: 2, reaction: 1, fireRate: 2 }, health: 60, maxHealth: 100 };
  Enemy.prototype.nextPhase.call(b);
  assert.equal(b.phase, 2); assert.equal(b.justPhased, 2); assert.ok(b.type.speed > 2 && b.type.fireRate < 2);
  b.health = 20; Enemy.prototype.nextPhase.call(b);
  assert.equal(b.phase, 3); assert.equal(b.phaseShield, PHASES[3].shield);
  const r = { type: { speed: 2 }, health: 10, maxHealth: 100 };
  Enemy.prototype.nextPhase.call(r);
  assert.equal(r.phase, undefined);
});

import { rainy, flashAt, nextLightning, Rain, RAIN } from '../js/weather.js';
import * as THREE from 'three';
test('pluie : seulement à ciel ouvert dans une zone pluvieuse ; éclairs espacés et brefs', () => {
  const def = { zones: { rue: { weather: 'rain' }, parking: {} } };
  assert.ok(rainy(def, { zone: 'rue', baseCeil: Infinity }));
  assert.ok(!rainy(def, { zone: 'rue', baseCeil: 3 }), 'pas sous un toit');
  assert.ok(!rainy(def, { zone: 'parking', baseCeil: Infinity }));
  for (const r of [0, 0.5, 1]) { const t = nextLightning(r); assert.ok(t >= 12 && t <= 35); }
  assert.equal(flashAt(-0.1), 0); assert.equal(flashAt(0.06), 1); assert.equal(flashAt(0.5), 0);
  const L = LEVELS.find(l => l.id === 'centre-ville');
  assert.equal(L.zones.rue.weather, 'rain');
  assert.ok(L.flats.filter(f => f.tex === 'so_flaque.webp').length >= 10, 'des flaques dans la rue');
});
test('pluie : les gouttes restent dans la boîte autour de Jack et tombent', () => {
  const g = new THREE.Group(), r = new Rain(g);
  r.update(1, true, 103.3, 0, -57.8);
  const p = r.pos;
  for (let k = 0; k < RAIN.drops; k++) {
    assert.ok(Math.abs(p[k * 6]) <= RAIN.box / 2 + 0.01 && Math.abs(p[k * 6 + 2]) <= RAIN.box / 2 + 0.01);
    assert.ok(p[k * 6 + 1] >= 0 && p[k * 6 + 1] <= RAIN.height);
    assert.ok(p[k * 6 + 4] < p[k * 6 + 1], 'trait vers le bas');
  }
  assert.equal(g.children.length, 1, 'un seul objet (un appel de dessin)');
});
test('T75 : l\'intro finit exactement aux yeux de Jack, dans son regard', () => {
  const s = { x: 7, y: 0, z: 89, yaw: -Math.PI / 2 }, f = introPose(1, s), d = introPose(0, s);
  assert.ok(Math.abs(f.x - s.x) + Math.abs(f.z - s.z) + Math.abs(f.y - 1.62) + Math.abs(f.pitch) < 1e-9);
  assert.ok(d.x > s.x + 30 && Math.abs(d.z - s.z) < 1e-6, 'elle part de la rue, devant lui'); assert.ok(d.y > 8 && d.pitch > 0.3);
});
