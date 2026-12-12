import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LINES, VoicePicker } from '../js/voice.js';

test('répliques : identifiants uniques, en anglais, rangées par événement', () => {
  const ids = Object.values(LINES).flat().map(l => l.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const ev of ['start', 'kill', 'secret', 'weapon', 'lowHealth', 'exit', 'death', 'ambush']) assert.ok(LINES[ev]?.length >= 2, ev);
  for (const l of Object.values(LINES).flat()) assert.match(l.id, /^[a-z]+-\d+$/);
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
test('index.json des voix : 74 fichiers, un par réplique', async () => {
  const fs = await import('node:fs');
  const ids = JSON.parse(fs.readFileSync(new URL('../assets/voice/index.json', import.meta.url)));
  const all = Object.values(LINES).flat().map(l => l.id).sort();
  assert.deepEqual([...ids].sort(), all);
  for (const id of ids) assert.ok(fs.statSync(new URL(`../assets/voice/${id}.mp3`, import.meta.url)).size > 1000, id);
});
