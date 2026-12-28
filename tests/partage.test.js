// T85 : parties à emporter, choix de la mise à jour, cohérence des numéros de version et du paquet de l'APK
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { exporter, lireExport, importer, aDesParties, plusRecente, choisirMaj } from '../js/partage.js';
const lire = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
class Memoire { m = new Map(); max = Infinity; get length() { return this.m.size; } key(i) { return [...this.m.keys()][i]; } getItem(k) { return this.m.get(k) ?? null; } removeItem(k) { this.m.delete(k); }
  setItem(k, v) { if (v.length > this.max) throw new Error('plein'); this.m.set(k, v); } }

test('exporter puis importer rend les mêmes parties, sans toucher au reste', () => {
  const a = new Memoire(), b = new Memoire();
  a.setItem('jh-save-1', '{"x":1}'); a.setItem('jh-volume', '{}'); a.setItem('autre-appli', 'secret'); a.setItem('jh-maj-essai', '1.0.0');
  b.setItem('jh-save-2', 'vieux'); b.setItem('autre-appli', 'gardé');
  const t = exporter(a, '0.101.0'); assert.ok(!t.includes('secret') && !t.includes('maj-essai'));
  assert.ok(importer(b, lireExport(t)));
  assert.equal(b.getItem('jh-save-1'), '{"x":1}'); assert.equal(b.getItem('jh-save-2'), null); assert.equal(b.getItem('autre-appli'), 'gardé');
  assert.ok(aDesParties(b)); assert.ok(!aDesParties(new Memoire()));
});
test('un fichier étranger ou abîmé est refusé', () => {
  for (const t of ['', '{', 'null', '[]', '{"jeu":"autre","format":1,"data":{"jh-a":"b"}}', '{"jeu":"jack-hammer","format":1,"data":{"autre":"x","jh-a":5}}']) assert.equal(lireExport(t), null);
});
test('mémoire pleine : les anciennes parties reviennent', () => {
  const b = new Memoire(); b.setItem('jh-save-1', 'ancienne'); b.max = 10;
  assert.equal(importer(b, { data: { 'jh-save-1': 'x'.repeat(50) } }), false); assert.equal(b.getItem('jh-save-1'), 'ancienne');
});
test('choix de la mise à jour', () => {
  assert.ok(plusRecente('0.101.0', '0.100.9')); assert.ok(!plusRecente('0.99.9', '0.100.0')); assert.ok(!plusRecente('1.0.0', '1.0.0'));
  assert.equal(choisirMaj({ version: '0.102.0', natif: 1 }, '0.101.0', 3), 'paquet');
  assert.equal(choisirMaj({ version: '0.101.0', natif: 1 }, '0.101.0', 3), 'aucune');
  assert.equal(choisirMaj({ version: '0.102.0', natif: 4 }, '0.101.0', 3), 'apk');
  assert.throws(() => choisirMaj({ version: '../x' }, '0.1.0', 3));
});
test('version.json, js/main.js et sw.js portent le même numéro', () => {
  const v = JSON.parse(lire('version.json'));
  assert.ok(lire('js/main.js').includes(`VERSION = '${v.version}'`), 'js/main.js'); assert.ok(lire('sw.js').includes(`'jh-${v.version}'`), 'sw.js'); assert.ok(v.natif >= 1);
});
test("les empreintes de l'APK (apk/base-assets.json) sont complètes", () => {
  const b = JSON.parse(lire('apk/base-assets.json'));
  assert.ok(Object.keys(b).length > 1000); for (const [k, h] of Object.entries(b)) assert.ok(k.startsWith('assets/') && /^[0-9a-f]{64}$/.test(h), k);
});
