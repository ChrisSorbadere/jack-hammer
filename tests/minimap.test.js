// T55 — mini-carte à l'écran (logique pure)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLevel } from '../js/level.js';
import { Automap } from '../js/automap.js';
import { miniXY, cellColor, MINI } from '../js/minimap.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≠ ${b}`);

test('la mini-carte tourne avec Jack : devant en haut, droite à droite, derrière en bas', () => {
  for (const yaw of [0, 0.7, Math.PI / 2, 2.5, -1.2]) {
    const fwd = miniXY(-Math.sin(yaw), -Math.cos(yaw), yaw);
    near(fwd.x, 0); near(fwd.y, -1);
    const right = miniXY(Math.cos(yaw), -Math.sin(yaw), yaw);
    near(right.x, 1); near(right.y, 0);
    const back = miniXY(Math.sin(yaw), Math.cos(yaw), yaw);
    near(back.x, 0); near(back.y, 1);
  }
});

test('couleurs : mêmes repères que la grande carte ; rien pour une case jamais vue', () => {
  const lvl = parseLevel({ cell: 2, rows: ['#####', '#.R.#', '#~E.#', '#####'],
    legend: { R: { door: { key: 'red', id: 'r' } }, '~': { hazard: 'toxic' }, E: { exit: true } } });
  const m = new Automap(lvl);
  assert.equal(cellColor(lvl, m, 1, 1), null, 'jamais vue');
  m.reveal({ x: 3, z: 3 });
  assert.equal(cellColor(lvl, m, 0, 0), MINI.wall);
  assert.equal(cellColor(lvl, m, 2, 1), MINI.keys.red);
  assert.equal(cellColor(lvl, m, 1, 2), MINI.hazard);
  assert.equal(cellColor(lvl, m, 2, 2), MINI.exit);
  assert.match(cellColor(lvl, m, 3, 1), /^hsl/);
});

test('portée raisonnable : on voit autour de soi sans couvrir tout le niveau', () => {
  assert.ok(MINI.radius >= 10 && MINI.radius <= 24);
});
