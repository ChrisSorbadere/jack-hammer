// T83 — jouer au doigt : téléphone couché simulé (800 × 360, écran tactile), plusieurs doigts à la fois.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

async function telephone(query = '?test&god&level=rue-essai') {
  const b = await start({ mobile: true }), pg = b.page, cdp = await pg.context().newCDPSession(pg), J = (f, a) => pg.evaluate(f, a);
  await pg.addInitScript(() => { window.__vib = []; navigator.vibrate = ms => { window.__vib.push(ms); return true; }; });
  await pg.goto(b.url + query);
  await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 90000 });
  await J(() => { for (const e of window.__jh.enemies) e.type = null; });
  const doigts = new Map(), envoi = type => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...doigts].map(([id, p]) => ({ id, x: p[0], y: p[1] })) });
  const T = {
    pose: (id, x, y) => { doigts.set(id, [x, y]); return envoi('touchStart'); },
    glisse: async (id, x, y, n = 4) => { const [a, c] = doigts.get(id); for (let k = 1; k <= n; k++) { doigts.set(id, [a + (x - a) * k / n, c + (y - c) * k / n]); await envoi('touchMove'); } },
    leve: id => { doigts.delete(id); return envoi('touchEnd'); },
    centre: s => pg.locator(s).boundingBox().then(r => [r.x + r.width / 2, r.y + r.height / 2]),
    touche: async s => { await T.pose(9, ...await T.centre(s)); await pg.waitForTimeout(60); await T.leve(9); await pg.waitForTimeout(150); },
  };
  const jouer = async () => { await pg.tap('#btn-new'); await pg.waitForFunction(() => window.__jh.state === 'playing', null, { timeout: 60000 }); await pg.waitForTimeout(400); };
  return { ...b, J, T, jouer };
}
const pos = () => { const p = window.__jh.player; return { x: p.x, z: p.z, y: p.y, yaw: p.yaw, pitch: p.pitch, crouch: !!p.crouch }; };

test('T83 — bouger, courir, viser et tirer en même temps ; tous les boutons', async () => {
  const { page: pg, J, T, jouer, errors, close } = await telephone();
  try {
    assert.ok(await J(() => document.body.classList.contains('tactile')), 'téléphone reconnu');
    assert.match(await pg.textContent('#btn-quality'), /Basse/); assert.equal(await pg.isVisible('#tactile'), false);
    await jouer();
    assert.ok(await pg.isVisible('#tactile .t-tir')); assert.ok(await J(() => !document.pointerLockElement && window.__jh.state === 'playing'), 'pas de verrouillage de souris');
    // trois doigts : courir à gauche, viser et tirer à droite
    const a = await J(pos), munitions = await J(() => window.__jh.weapons.ammo.shotgun);
    await T.pose(1, 120, 250); await T.glisse(1, 120, 180); await T.pose(2, ...await T.centre('.t-tir')); await T.glisse(2, 640, 230);
    await pg.waitForTimeout(900);
    const b = await J(pos);
    assert.ok(Math.hypot(b.x - a.x, b.z - a.z) > 2, 'Jack avance'); assert.ok(b.yaw > a.yaw + 0.2, 'la vue tourne à gauche');
    assert.ok(await J(() => window.__jh.weapons.ammo.shotgun) < munitions, 'il tire'); assert.ok((await J(() => window.__vib)).length > 0, 'le téléphone vibre');
    await T.pose(3, 480, 100); await T.glisse(3, 480, 140); await T.leve(3);
    assert.ok((await J(pos)).pitch < b.pitch - 0.05, 'la vue baisse');
    await T.leve(2); await T.leve(1); await pg.waitForTimeout(200);
    const c = await J(pos); await pg.waitForTimeout(300); const d = await J(pos);
    assert.ok(Math.hypot(d.x - c.x, d.z - c.z) < 0.02, 'doigts levés : Jack s\'arrête');
    // boutons
    await T.touche('.t-bas'); assert.ok((await J(pos)).crouch, 'baissé'); await T.touche('.t-bas'); await pg.waitForTimeout(200); assert.ok(!(await J(pos)).crouch, 'relevé');
    await T.touche('.t-bas'); await T.pose(9, ...await T.centre('.t-saut')); await pg.waitForTimeout(150); assert.ok((await J(pos)).y > d.y + 0.05, 'saut'); await T.leve(9); await pg.waitForTimeout(700); assert.ok(!(await J(pos)).crouch, 'sauter relève');
    const g = await J(() => window.__jh.weapons.grenades); await T.touche('.t-gren'); assert.equal(await J(() => window.__jh.weapons.grenades), g - 1);
    await T.touche('.t-pied'); assert.ok(await J(() => window.__jh.weapons.kickCool > 0));
    const arme = await J(() => window.__jh.weapons.current); await T.touche('.t-arme'); assert.notEqual(await J(() => window.__jh.weapons.current), arme);
    await T.touche('.t-carte'); assert.ok(await pg.isVisible('#automap')); await T.touche('.t-carte'); assert.equal(await pg.isVisible('#automap'), false);
    const recus = await J(async () => { const { Input } = await import('./js/input.js'); window.__recus = []; const o = Input.prototype.press; Input.prototype.press = function (a) { window.__recus.push(a); return o.call(this, a); }; return 1; }); assert.equal(recus, 1);
    for (const [s, a] of [['.t-saut', 'jump'], ['.t-ouvrir', 'use'], ['.t-gren', 'grenade'], ['.t-tir', 'fire'], ['.t-pied', 'kick']]) { await J(() => { window.__recus.length = 0; }); await T.touche(s); assert.deepEqual(await J(() => window.__recus), [a], 'un appui = une seule action'); }
    // roue des armes : appui long, glisser, lâcher ; le jeu attend
    await T.pose(9, ...await T.centre('.t-arme')); await pg.waitForTimeout(500); assert.ok(await pg.isVisible('#t-roue')); await pg.screenshot({ path: 'tests/out-t83-roue.png' });
    const t0 = await J(() => window.__jh.weapons.cool); await T.glisse(9, ...await T.centre('#t-roue [data-choix="weapon1"]')); await T.leve(9); await pg.waitForTimeout(150);
    assert.equal(await J(() => window.__jh.weapons.current), 'shotgun'); assert.equal(await pg.isVisible('#t-roue'), false);
    // menu ＋, puis pause et reprise
    await T.touche('.t-plus'); assert.ok(await pg.isVisible('#t-menu')); await pg.screenshot({ path: 'tests/out-t83-menu.png' });
    await T.touche('#t-menu [data-choix="melee"]'); assert.ok(await J(() => window.__jh.weapons.meleeCool > 0)); assert.equal(await pg.isVisible('#t-menu'), false);
    await pg.screenshot({ path: 'tests/out-t83-jeu.png' });
    await T.touche('.t-pause'); assert.ok(await pg.isVisible('#pause')); await pg.screenshot({ path: 'tests/out-t83-pause.png' });
    await pg.tap('#btn-resume'); await pg.waitForTimeout(200); assert.equal(await J(() => window.__jh.state), 'playing');
    assert.deepEqual(errors, []);
  } finally { await close(); }
});

test('T83 — boutons assez grands, séparés et dans l\'écran sur plusieurs tailles de téléphone ; portrait et changement d\'appli', async () => {
  const { page: pg, J, jouer, errors, close } = await telephone();
  try {
    await jouer(); await J(() => { const j = window.__jh; j.player.jetpack.owned = true; j.player.jetpack.fuel = 100; j.weapons.give('charge', 10); j.weapons.select('charge'); }); await pg.waitForTimeout(300);
    for (const [width, height] of [[800, 360], [600, 270], [873, 393], [760, 310], [915, 412]]) {
      await pg.setViewportSize({ width, height }); await pg.waitForTimeout(200);
      const pb = await J(() => {
        const l = [...document.querySelectorAll('#tactile > button')].map(e => { const r = e.getBoundingClientRect(); return { n: e.dataset.a, x: r.x + r.width / 2, y: r.y + r.height / 2, r: r.width / 2 }; }), out = [];
        for (const a of l) { if (a.r < innerHeight * 0.055) out.push('petit ' + a.n); if (a.x - a.r < 0 || a.x + a.r > innerWidth || a.y - a.r < 0 || a.y + a.r > innerHeight) out.push('dehors ' + a.n); for (const b of l) if (a !== b && Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r - 1) out.push(a.n + ' touche ' + b.n); }
        const bar = document.getElementById('bar').getBoundingClientRect(); for (const a of l) if (a.x + a.r * 0.8 > bar.left && a.x - a.r * 0.8 < bar.right && a.y + a.r * 0.8 > bar.top) out.push(a.n + ' sur la barre');
        const fin = document.getElementById('st-inv').getBoundingClientRect(), mini = document.getElementById('minimap').getBoundingClientRect(), mr = mini.width / 2;
        if (fin.right > bar.right + 1 || bar.left < 0) out.push('barre débordée');
        for (const a of l) if (a.n !== 'map' && Math.hypot(a.x - mini.x - mr, a.y - mini.y - mr) < a.r + mr - 1) out.push(a.n + ' sur la mini-carte');
        return out;
      });
      assert.deepEqual(pb, [], width + ' × ' + height);
    }
    await pg.setViewportSize({ width: 360, height: 800 }); await pg.waitForTimeout(300);
    assert.ok(await pg.isVisible('#tourne')); assert.equal(await J(() => window.__jh.state), 'paused');
    await pg.setViewportSize({ width: 800, height: 360 }); await pg.waitForTimeout(200); assert.equal(await pg.isVisible('#tourne'), false);
    await pg.tap('#btn-resume'); await pg.waitForTimeout(200);
    await J(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
    assert.equal(await J(() => window.__jh.state), 'paused', 'appel ou autre appli : pause');
    // clavier branché : les boutons s'effacent
    await J(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); }); await pg.tap('#btn-resume'); await pg.waitForTimeout(150); await pg.keyboard.press('KeyL'); assert.equal(await pg.isVisible('#tactile'), false);
    assert.deepEqual(errors, []);
  } finally { await close(); }
});

test('T83 — glissade, options du téléphone, plein écran ; sur ordinateur rien ne change', async () => {
  const { page: pg, J, T, jouer, errors, close } = await telephone();
  try {
    assert.ok(await J(() => !!document.querySelector('meta[name=viewport]').content.includes('viewport-fit=cover')));
    await pg.tap('#btn-keys'); assert.ok(await pg.isVisible('#t-sens')); assert.equal(await pg.isVisible('#sens'), false); await pg.screenshot({ path: 'tests/out-t83-options.png' });
    await pg.selectOption('#t-aide', 'non'); await pg.tap('#btn-keys-back'); await pg.screenshot({ path: 'tests/out-t83-titre.png' });
    assert.equal(await J(() => JSON.parse(localStorage.getItem('jh-tactile')).aide), 'non');
    await jouer(); assert.ok(await J(() => !!document.fullscreenElement), 'plein écran');
    await T.pose(1, 120, 250); await T.glisse(1, 120, 180); await pg.waitForTimeout(120); await T.pose(2, ...await T.centre('.t-bas')); await pg.waitForFunction(() => window.__jh.player.sliding || window.__jh.player.slideCool > 0, null, { timeout: 1500, polling: 20 }); await T.leve(2); await T.leve(1);
    await pg.waitForTimeout(1000); assert.ok(!(await J(pos)).crouch, 'relevé après la glissade');
    assert.deepEqual(errors, []);
  } finally { await close(); }
  const o = await start();
  try {
    await o.page.goto(o.url + '?test&level=rue-essai'); await o.page.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 90000 }); await o.page.click('#btn-new'); await o.page.waitForTimeout(400);
    assert.deepEqual(await o.page.evaluate(() => [document.body.classList.contains('tactile'), document.getElementById('tactile').hidden, document.getElementById('bar').offsetHeight, !!document.fullscreenElement]), [false, true, 96, false]);
    assert.match(await o.page.textContent('#btn-quality'), /Moyenne/); assert.deepEqual(o.errors, []);
  } finally { await o.close(); }
});

test('T83 — regarder en haut et en bas : depuis le vide ou un bouton, même angle sur un petit écran, sans déclencher le bouton', async () => {
  const { page: pg, J, T, jouer, errors, close } = await telephone();
  try {
    await jouer(); const angles = [];
    for (const [w, h] of [[800, 360], [600, 270]]) {
      await pg.setViewportSize({ width: w, height: h }); await pg.waitForTimeout(300);
      const geste = async (x, y, dy) => { await J(() => { window.__jh.player.pitch = 0; }); await T.pose(5, x, y); for (let k = 1; k <= 10; k++) { await T.glisse(5, x, y + dy * k / 10, 1); await pg.waitForTimeout(16); } await T.leve(5); await pg.waitForTimeout(200); return J(() => window.__jh.player.pitch * 180 / Math.PI); };
      const bas = await geste(w * 0.55, h * 0.25, h / 2), haut = await geste(w * 0.55, h * 0.7, -h / 2);
      assert.ok(bas < -50 && bas > -80 && haut > 50 && haut < 80, `${w} : ${bas} ${haut}`); angles.push(haut);
      const avant = await J(() => [window.__jh.weapons.grenades, window.__jh.weapons.current, window.__jh.weapons.kickCool]);
      for (const s of ['.t-ouvrir', '.t-gren', '.t-pied', '.t-arme', '.t-bas']) { const [x, y] = await T.centre(s); assert.ok(await geste(x, y, -h * 0.3) > 25, s); }
      assert.deepEqual(await J(() => [window.__jh.weapons.grenades, window.__jh.weapons.current, window.__jh.weapons.kickCool]), avant, 'glisser ne déclenche pas le bouton');
      assert.ok(!(await J(pos)).crouch);
      await pg.screenshot({ path: `tests/out-t83-${w}.png` });
    }
    assert.ok(Math.abs(angles[0] - angles[1]) < 8, angles.join());
    assert.deepEqual(errors, []);
  } finally { await close(); }
});
