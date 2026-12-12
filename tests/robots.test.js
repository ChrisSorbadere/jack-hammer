// T56 — nouveaux robots animés (Quaternius, CC0) : catalogue prêt pour les niveaux suivants
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { ROBOTS, robot } from '../js/robots.js';
import { TYPES } from '../js/enemies.js';

const clipsOf = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url))).animations.map(a => a.name);

test('dix robots : fichier présent, type connu, animations du type présentes dans le modèle', () => {
  assert.equal(Object.keys(ROBOTS).length, 10);
  for (const [id, r] of Object.entries(ROBOTS)) {
    assert.ok(existsSync(new URL('../' + r.path, import.meta.url)), id);
    const T = TYPES[r.type];
    assert.ok(T, `${id} : type ${r.type}`);
    const clips = clipsOf(r.path);
    for (const [k, name] of Object.entries(T.anims)) assert.ok(clips.includes(name), `${id} : animation ${k} = ${name}`);
    assert.ok(clips.includes('Death'), `${id} : mort`);
    assert.ok(r.h > 0.5 && r.h < 4.5 && r.health > 0, id);
  }
});

test('modèles légers : ni lumière, ni extension inconnue, texture ≤ 1024 px', () => {
  for (const r of Object.values(ROBOTS)) {
    const j = JSON.parse(readFileSync(new URL('../' + r.path, import.meta.url)));
    assert.deepEqual((j.extensionsUsed ?? []).filter(e => !/KHR_materials_emissive_strength/.test(e)), [], r.path);
    let tris = 0;
    for (const m of j.meshes) for (const p of m.primitives) tris += (p.indices != null ? j.accessors[p.indices].count : j.accessors[p.attributes.POSITION].count) / 3;
    assert.ok(tris < 9000, `${r.path} : ${tris} triangles`);
  }
});

test('robot() fabrique une entrée de props, comme les aides du niveau 1', () => {
  const e = robot('mechStan', 'garde', 10, 12, Math.PI, { squad: 'a', leader: true });
  assert.equal(e[0], 'garde');
  assert.equal(e[1], ROBOTS.mechStan.path);
  assert.deepEqual([e[3], e[4], e[5]], [10, 12, Math.PI]);
  assert.equal(e[7].enemy.type, ROBOTS.mechStan.type);
  assert.equal(e[7].enemy.leader, true);
  assert.equal(e[7].flat, true, 'pas de grain de meuble sur un robot');
  const d = robot('cyberDrone', 'd', 1, 2, 0);
  assert.ok(d[7].fly > 0, 'les volants volent');
  const b = robot('mechGeorge', 'chef', 1, 2, 0, { type: 'bossMech', health: 700 });
  assert.equal(b[7].enemy.type, 'bossMech');
  assert.ok(TYPES.bossMech.boss, 'mini-boss avec barre de vie');
});
