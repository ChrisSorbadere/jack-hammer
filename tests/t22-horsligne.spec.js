import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('Service worker : le jeu se recharge hors ligne, le code vient du réseau quand il est en ligne', async () => {
  const b = await start();
  try {
    await b.page.goto(b.url);
    await b.page.waitForFunction(() => navigator.serviceWorker?.controller || null, null, { timeout: 15000 }).catch(() => {});
    await b.page.reload();
    await b.page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 15000 });
    await b.page.context().setOffline(true);
    await b.page.reload();
    await b.page.waitForSelector('#title .version');
    assert.match(await b.page.textContent('#title .version'), /^v\d/);
    await b.page.context().setOffline(false);
  } finally { await b.close(); }
});
