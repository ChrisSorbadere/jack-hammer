import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

// Audit du 27/12 : « Recommencer le niveau » renvoyait au niveau 1, sans les armes.
const meurs = async pg => {
  await pg.evaluate(() => { const j = window.__jh, p = j.player; j.stats.health = 1; j.stats.armor = 0; j.projectiles.spawn({ x: p.x + 0.6, y: p.y + 1.2, z: p.z }, { x: -1, y: 0, z: 0 }, 20, 90); });
  await pg.waitForSelector('#dead:not([hidden])', { timeout: 15000 });
};
const joue = pg => pg.waitForFunction(() => window.__jh.state === 'playing', null, { timeout: 60000 });
const calme = pg => pg.evaluate(() => { for (const e of window.__jh.enemies) e.type = null; });
const etat = pg => pg.evaluate(() => { const j = window.__jh; return { id: j.def.id, armes: [...j.weapons.owned].sort(), mg: j.weapons.ammo.machinegun, gren: j.weapons.grenades, sante: j.stats.health, up: [...j.weapons.upgrades].length, bottes: j.player.items.have.boots ?? 0 }; });

test('T68 — mourir puis recommencer : même niveau, avec l\'équipement de l\'entrée (niveaux 2, 3, 4)', async () => {
  const b = await start(), pg = b.page;
  try {
    await pg.goto(b.url + '?test&level=centre-ville');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 60000 });
    await calme(pg);
    await pg.click('#btn-new'); await joue(pg);
    await pg.evaluate(() => { const j = window.__jh; j.weapons.give('machinegun', 77); j.weapons.grenades = 5; j.stats.health = 82; j.player.items.have.boots = 60; });
    for (const id of ['metro', 'spatioport', 'vaisseau']) {
      await pg.evaluate(() => window.__jh.finish());
      await pg.waitForSelector('#summary:not([hidden])', { timeout: 10000 });
      await pg.click('#btn-continue'); await joue(pg); await calme(pg);
      const avant = await etat(pg);
      assert.equal(avant.id, id); assert.ok(avant.armes.includes('machinegun')); assert.equal(avant.bottes, 60);
      await pg.evaluate(() => { const j = window.__jh; j.weapons.ammo.machinegun = 3; j.weapons.grenades = 0; j.weapons.give('rocket', 4); });   // dépensé et trouvé dans le niveau
      await meurs(pg);
      await pg.click('#btn-retry'); await joue(pg);
      assert.deepEqual(await etat(pg), avant, 'recommencer ' + id);
      await calme(pg);
    }
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});

test('T68 — partie rechargée, puis mort : recommencer garde l\'équipement de l\'entrée ; « Nouvelle partie » repart du début', async () => {
  const b = await start(), pg = b.page;
  try {
    await pg.goto(b.url + '?test&level=centre-ville');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 60000 });
    await calme(pg); await pg.click('#btn-new'); await joue(pg);
    await pg.evaluate(() => window.__jh.weapons.give('machinegun', 77));
    await pg.evaluate(() => window.__jh.finish('entrepot-secret'));              // par une sortie secrète
    await pg.click('#btn-continue'); await joue(pg); await calme(pg);
    const avant = await etat(pg);
    assert.equal(avant.id, 'entrepot-secret');
    await pg.keyboard.press('F5');
    await pg.reload();                                                           // le lendemain
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 60000 });
    await pg.click('#btn-load'); await pg.click('#slot-list button[data-slot="quick"]'); await joue(pg); await calme(pg);
    assert.equal(await pg.evaluate(() => window.__jh.returnAfter), 'centre-ville', 'la campagne sait où reprendre');
    await meurs(pg); await pg.click('#btn-retry'); await joue(pg); await calme(pg);
    assert.deepEqual(await etat(pg), avant);
    assert.equal(await pg.evaluate(() => window.__jh.returnAfter), 'centre-ville');
    await meurs(pg); await pg.click('#btn-dead-menu'); await pg.click('#btn-new'); await joue(pg);
    const neuf = await etat(pg);
    assert.equal(neuf.id, 'centre-ville'); assert.deepEqual(neuf.armes, ['pistol', 'shotgun']);
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});

// Signalé par Chris le 28/12 : au premier niveau, la deuxième mort suivie de « Recommencer » rendait la main à un Jack mort (santé 0, tête penchée).
test('T87 — premier niveau : mourir et recommencer trois fois de suite, toujours vivant et debout ; une sauvegarde à 0 de santé repart du début du niveau', async () => {
  const b = await start(), pg = b.page;
  try {
    await pg.goto(b.url + '?test&level=centre-ville');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 60000 });
    await calme(pg); await pg.click('#btn-new'); await joue(pg);
    const depart = await etat(pg), debout = async quoi => {
      await calme(pg);
      assert.deepEqual(await etat(pg), depart, quoi);
      await pg.waitForTimeout(300);
      assert.ok(Math.abs(await pg.evaluate(() => window.__jh.camera.rotation.z)) < 0.05, 'tête droite, ' + quoi);
    };
    for (let k = 1; k <= 3; k++) { await meurs(pg); await pg.click('#btn-retry'); await joue(pg); await debout('recommencer n° ' + k); }
    await meurs(pg); await pg.click('#btn-dead-menu'); await pg.click('#btn-new'); await joue(pg); await debout('nouvelle partie après une mort');
    await pg.evaluate(() => { const o = JSON.parse(localStorage.getItem('jh-save-auto')); o.data.stats.health = 0; o.date = Date.now() + 1000; localStorage.setItem('jh-save-auto', JSON.stringify(o)); });
    await pg.reload(); await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 60000 });
    await pg.click('#btn-last'); await joue(pg); await debout('sauvegarde abîmée');
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
