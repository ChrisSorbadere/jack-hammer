import { start } from './browser.js';
import { writeFileSync } from 'node:fs';
const jobs = JSON.parse(process.argv[2]);
const b = await start();
await b.page.goto(b.url + 'tmp-preview/convert2.html');
await b.page.waitForFunction(() => window.ready);
for (const [out, obj, map, normal, rot] of jobs) {
  const s = await b.page.evaluate(a => window.convert(...a), [obj, map, normal, rot]);
  writeFileSync(out, s); console.log(out, s.length);
}
console.log(b.errors.slice(0, 3).join('\n'));
await b.close();
