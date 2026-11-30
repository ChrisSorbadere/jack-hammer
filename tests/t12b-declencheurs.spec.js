import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T12b — interrupteurs combinés, éboulement, porte temporisée, embuscade, caisses explosives', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const tp = (x, z, yaw, y = 0.2) => J(([x, z, yaw, y]) => { const p = window.__jh.player; p.x = x; p.z = z; p.y = y; p.vy = 0; p.yaw = yaw; p.pitch = 0; }, [x, z, yaw, y]);
  const door = id => J(id => { const d = window.__jh.world.doors.find(d => d.id === id); return { open: d.open, target: d.target, locked: d.locked }; }, id);
  const solid = (i, j) => J(([i, j]) => window.__jh.level.cells[j * window.__jh.level.width + i].solid, [i, j]);
  const walk = async ms => { await pg.keyboard.down('KeyW'); await pg.waitForTimeout(ms); await pg.keyboard.up('KeyW'); };
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.click('#btn-new');
    await pg.waitForTimeout(300);
    // deux interrupteurs dans la cour : le premier seul ne suffit pas
    await tp(54, 5, Math.PI / 2);
    await pg.waitForTimeout(200);
    await pg.keyboard.press('KeyE');
    await pg.waitForTimeout(800);
    assert.equal((await door('annexe')).open, 0, 'un seul interrupteur : fermé');
    await tp(60.2, 22, -Math.PI / 2);
    await pg.waitForTimeout(200);
    await pg.keyboard.press('KeyE');
    await pg.waitForTimeout(1200);
    assert.equal((await door('annexe')).open, 1, 'les deux : ouvert');
    // couloir : l'éboulement se referme derrière
    await tp(60, 19, -Math.PI / 2);
    await walk(2200);
    await pg.waitForTimeout(400);
    assert.ok(await J(() => window.__jh.player.x) > 70, 'au fond du couloir');
    assert.equal(await solid(32, 9), true, 'éboulement');
    assert.equal(await solid(33, 9), true);
    await pg.screenshot({ path: 'tests/out-t12b-eboulement.png' });
    // porte temporisée : interrupteur au bout du cul-de-sac, puis course
    await tp(75, 24, Math.PI);
    await pg.waitForTimeout(200);
    await pg.keyboard.press('KeyE');
    await pg.waitForTimeout(900);
    assert.equal((await door('chrono')).open, 1, 'porte chrono ouverte');
    await tp(75, 15, 0);
    await walk(900);
    await pg.waitForTimeout(500);
    assert.ok(await J(() => window.__jh.player.z) < 11.5, 'dans l\'arène');
    const shown = await J(() => window.__jh.enemies.filter(e => e.group === 'arene').map(e => !e.hidden && e.obj.visible));
    assert.deepEqual(shown, [true, true, true], 'embuscade : les robots surgissent');
    await pg.waitForTimeout(600);
    assert.equal((await door('chrono')).target, 0, 'la porte chrono se referme');
    assert.equal((await door('chrono')).locked, true);
    await pg.screenshot({ path: 'tests/out-t12b-arene.png' });
    assert.equal((await door('sortie')).open, 0, 'sortie fermée tant qu\'ils vivent');
    await J(() => { for (const e of window.__jh.enemies) if (e.group === 'arene') e.hit(999); });
    await pg.waitForTimeout(2000);
    assert.equal((await door('sortie')).open, 1, 'sortie ouverte');
    // caisses explosives dans la cour : un coup de fusil, réaction en chaîne
    await tp(52.5, 14.6, -Math.PI / 2);
    await J(() => { window.__jh.player.pitch = -0.22; const w = window.__jh.weapons; w.cool = 0; w.switchT = 0; });
    await pg.waitForTimeout(300);
    await pg.mouse.move(640, 360); await pg.mouse.down(); await pg.waitForTimeout(60); await pg.mouse.up();
    await pg.waitForTimeout(1200);
    const dead = await J(() => window.__jh.barrels.slice(0, 3).map(b => b.dead));
    assert.deepEqual(dead, [true, true, true], 'les trois caisses ont sauté');
    // carte rouge sur le toit : deux araignées surgissent
    await tp(29, 25, 0, 3.2);
    await pg.waitForTimeout(1200);
    assert.deepEqual(await J(() => window.__jh.enemies.filter(e => e.group === 'toit').map(e => e.hidden)), [false, false]);
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
