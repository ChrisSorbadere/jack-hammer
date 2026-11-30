import { start } from './browser.js';
import { writeFileSync } from 'node:fs';
const [outDir, ...names] = process.argv.slice(2);
const b = await start();
await b.page.goto(b.url + 'tmp-preview/convert.html');
await b.page.waitForFunction(() => window.ready);
for (const n of names) {
  const s = await b.page.evaluate(p => window.convert(p), 'guns/' + n + '.fbx');
  writeFileSync(outDir + '/' + n + '.json', s);
  console.log(n, s.length);
}
console.log(b.errors.slice(0, 3).join('\n'));
await b.close();
