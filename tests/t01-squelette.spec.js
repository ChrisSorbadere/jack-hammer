import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T1 — écran titre, version, aucune erreur', async () => {
  const b = await start();
  try {
    await b.page.goto(b.url + '?test&god');
    await b.page.waitForFunction(() => window.__jh);
    assert.equal(await b.page.title(), 'Jack Hammer');
    assert.ok(await b.page.isVisible('#title'));
    assert.match(await b.page.textContent('#title .version'), /^v\d+\.\d+\.\d+$/);
    const manifest = await (await b.page.request.get(b.url + 'manifest.json')).json();
    assert.equal(manifest.name, 'Jack Hammer');
    await b.page.screenshot({ path: 'tests/out-t01-titre.png' });
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
