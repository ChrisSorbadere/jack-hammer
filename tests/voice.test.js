import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LINES, VoicePicker, Nudge, NUDGE, startEvent, endEvent, killEvents } from '../js/voice.js';

test('répliques : identifiants uniques, en anglais, rangées par événement', () => {
  const ids = Object.values(LINES).flat().map(l => l.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const ev of ['start', 'kill', 'secret', 'weapon', 'lowHealth', 'exit', 'death', 'ambush']) assert.ok(LINES[ev]?.length >= 2, ev);
  for (const l of Object.values(LINES).flat()) assert.match(l.id, /^[a-z]+-(\d+|[sd])$/);
});

test('pas de répliques en rafale, pas de répétition immédiate', () => {
  const v = new VoicePicker({ rng: () => 0, cooldown: 6 });
  const a = v.pick('kill', 0);
  assert.ok(a);
  assert.equal(v.pick('kill', 3), null, 'pause entre deux répliques');
  const b = v.pick('kill', 7);
  assert.ok(b && b.id !== a.id, 'pas deux fois la même');
  let seed = 7;
  v.rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const seen = new Set();
  for (let t = 20; t < 2000; t += 10) { const l = v.pick('kill', t); if (l) seen.add(l.id); }
  assert.equal(seen.size, LINES.kill.length, 'toutes finissent par sortir');
});

test('certains événements passent toujours (mort, sortie), d\'autres seulement parfois', () => {
  const v = new VoicePicker({ rng: () => 0.99 });
  assert.equal(v.pick('kill', 0), null, 'tirage raté');
  assert.ok(v.pick('death', 1), 'mort : toujours, même juste après');
  assert.equal(v.pick('inconnu', 100), null);
});

// T52 — répliques enregistrées par Chris : chaque fichier listé existe et correspond à une réplique, et inversement
test('index.json des voix : 118 fichiers, un par réplique', async () => {
  const fs = await import('node:fs');
  const ids = JSON.parse(fs.readFileSync(new URL('../assets/voice/index.json', import.meta.url)));
  const all = Object.values(LINES).flat().map(l => l.id).sort();
  assert.equal(ids.length, 118);
  assert.deepEqual([...ids].sort(), all);
  for (const id of ids) assert.ok(fs.statSync(new URL(`../assets/voice/${id}.mp3`, import.meta.url)).size > 1000, id);
});

// T67
test('T67 : chaque événement a sa règle et est déclenché quelque part dans le jeu', async () => {
  const fs = await import('node:fs');
  const src = ['main', 'usables', 'voice'].map(f => fs.readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8').replace(/export const LINES[\s\S]*?\n};/, '').replace(/const RULES[\s\S]*?\n};/, '')).join('\n');
  for (const ev of Object.keys(LINES)) {
    const v = new VoicePicker({ rng: () => 0 });
    assert.ok(v.pick(ev, 0), 'règle : ' + ev);
    if (ev !== 'bossStart') assert.ok(src.includes(`'${ev}'`), 'jamais déclenché : ' + ev);   // bossStart : startVoice du niveau du boss (T20)
  }
});
test('T67 : départ, fin et robots détruits prennent la réplique la plus précise', () => {
  assert.equal(startEvent({ id: 'centre-ville' }), 'start');
  assert.equal(startEvent({ id: 'spatioport' }), 'spaceStart');
  assert.equal(startEvent({ id: 'x', startVoice: 'bossStart' }), 'bossStart');
  assert.deepEqual(['S', 'A', 'D'].map(endEvent), ['rankS', 'exit', 'rankD']);
  assert.deepEqual(killEvents({ boss: 'x' }, { by: 'mine' }), ['bossDown']);
  assert.deepEqual(killEvents({ boss: 'x', final: true }), ['finalDown']);
  assert.deepEqual(killEvents({}, { by: 'mine' }), ['mineKill', 'kill']);
  assert.deepEqual(killEvents({ kind: 'brute' }, { head: true }), ['headKill', 'big']);
  assert.deepEqual(killEvents({}, { by: 'execution' }), []);
});
test('T67 : un geste répété ne répète pas la réplique (gap)', () => {
  const v = new VoicePicker({ rng: () => 0 });
  assert.ok(v.pick('grenade', 0));
  assert.equal(v.pick('grenade', 10), null);
  assert.ok(v.pick('grenade', 25));
});
test('T67 : Jack s\'impatiente immobile, se croit perdu en tournant en rond', () => {
  const n = new Nudge(), at = { x: 1, z: 1 }; let t = 0, r = null;
  while (!(r = n.update(0.5, at))) t += 0.5;
  assert.equal(r, 'idle'); assert.ok(Math.abs(t - NUDGE.idle) < 1.1);
  const m = new Nudge(); t = 0;
  while (!(r = m.update(0.5, { x: 1 + (t % 2), z: 1 })) && t < 999) t += 0.5;
  assert.equal(r, 'lost'); assert.ok(Math.abs(t - NUDGE.lost) < 2);
  const e = new Nudge();                                 // il explore : jamais perdu
  for (let k = 0; k < 2000; k++) assert.equal(e.update(0.5, { x: k * 0.5, z: 0 }), null);
});
