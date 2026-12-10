// Butin des robots détruits et cachettes à fouiller (poubelles, cartons, bennes), conservés par la sauvegarde.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T23 — la brute lâche du butin ; la benne se fouille une fois ; sauvegarde et rechargement', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const drops = () => J(() => window.__jh.pickups.filter(p => p.dropped && !p.taken).map(p => p.type));
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await J(() => { window.__types = window.__jh.enemies.map(e => e.type); for (const e of window.__jh.enemies) e.type = null; });
    await pg.click('#btn-new');
    await pg.waitForTimeout(400);
    // la brute (butin garanti), presque détruite, en face du joueur
    await J(() => { const j = window.__jh, k = j.enemies.findIndex(e => e.name === 'brute'); j.enemies[k].type = window.__types[k]; j.enemies[k].health = 1;
      const p = j.player; p.x = 36; p.z = 18.5; p.y = 0; p.yaw = -Math.PI / 2; p.pitch = 0; j.weapons.cool = 0; j.weapons.switchT = 0; });
    await pg.waitForTimeout(200);
    await pg.mouse.move(640, 360); await pg.mouse.down(); await pg.waitForTimeout(60); await pg.mouse.up();
    await pg.waitForFunction(() => window.__jh.enemies.find(e => e.name === 'brute').dead, null, { timeout: 3000 });
    await pg.waitForFunction(() => window.__jh.pickups.some(p => p.dropped), null, { timeout: 3000 });
    const loot = await drops();
    assert.equal(loot.length, 1);
    assert.ok(['rockets', 'armor', 'medkit', 'grenades'].includes(loot[0]), loot[0]);
    // la benne : tirage forcé (quelque chose, et le 1er objet de la table : une trousse, qui reste au sol, santé pleine)
    await J(() => { const p = window.__jh.player; p.x = 8; p.z = 17.2; p.y = 0.2; p.yaw = 0; p.pitch = -0.3; window.__rnd = Math.random; Math.random = () => 0; });
    await pg.waitForTimeout(200);
    await pg.keyboard.press('KeyE');
    await J(() => { Math.random = window.__rnd; });
    await pg.waitForTimeout(500);
    assert.match(await pg.textContent('#msg'), /Trouvé : trousse/);
    assert.ok((await drops()).includes('health'));
    await pg.waitForTimeout(1100);
    await pg.keyboard.press('KeyE');
    await pg.waitForTimeout(200);
    assert.match(await pg.textContent('#msg'), /Déjà fouillé/);
    await pg.screenshot({ path: 'tests/out-t23-benne.png' });
    // sauvegarde rapide, puis rechargement : le butin au sol et la benne fouillée sont toujours là
    const before = (await drops()).sort();
    await pg.keyboard.press('F5');
    await pg.waitForTimeout(300);
    await pg.keyboard.press('F9');
    await pg.waitForFunction(() => window.__jh.pickups.filter(p => p.dropped).length >= 2, null, { timeout: 8000 });
    await pg.waitForTimeout(500);
    assert.deepEqual((await drops()).sort(), before);
    await J(() => { const p = window.__jh.player; p.x = 8; p.z = 17.2; p.y = 0.2; p.yaw = 0; p.pitch = -0.3; });
    await pg.waitForTimeout(1200);
    await pg.keyboard.press('KeyE');
    await pg.waitForTimeout(200);
    assert.match(await pg.textContent('#msg'), /Déjà fouillé/);
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
