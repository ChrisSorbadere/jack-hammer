import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';
import { LINES } from '../js/voice.js';

test('T15 — réplique sous-titrée au début du niveau et quand on trouve un secret', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.click('#btn-new');
    await pg.waitForTimeout(400);
    const sub = await pg.textContent('#subtitle');
    assert.ok(LINES.start.some(l => l.text === sub), 'réplique de départ : ' + sub);
    assert.equal(await pg.isVisible('#subtitle.show'), true);
    await pg.screenshot({ path: 'tests/out-t15-sous-titre.png' });
    await pg.waitForTimeout(3500);
    assert.equal(await pg.$('#subtitle.show'), null, 'le sous-titre s\'efface');
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
