// T32 — décor vivant : logique pure
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { glassKind, glassAt, fixtureTarget, lightTarget, inBlast, FIXTURES } from '../js/breakables.js';
import { defaultUse, useProp } from '../js/usables.js';
import { LightPool } from '../js/sectors.js';
import { LINES, VoicePicker } from '../js/voice.js';
import { newStats } from '../js/stats.js';
import { hitscan } from '../js/combat.js';
import { parseLevel } from '../js/level.js';

test('vitres et néons : fenêtres, vitrines, devantures, hublots ; pas les affiches ni les fenêtres condamnées', () => {
  for (const t of ['w_lit.webp', 'w2_dark1.webp', 'vitrine_cafe.webp', 'front_epicerie.webp', 'shop_bar.webp', 'int_hublot.webp', 'miroir.webp']) assert.equal(glassKind(t), 'glass', t);
  assert.equal(glassKind('ens_cafe.webp'), 'neon');
  for (const t of ['aff_chat.webp', 'w_boarded.webp', 'w_broken.webp', 'tab_pont.webp', 'graf_jack.webp']) assert.equal(glassKind(t), null, t);
});

test('vitre touchée : sur la bonne face du mur, dans le cadre', () => {
  const decals = [{ x: 10, z: 5, y: 1.5, w: 2, h: 1.2, rot: 0, tex: 'aff_chat.webp' }, { x: 10, z: 5, y: 1.5, w: 2, h: 1.2, rot: 0, tex: 'w_lit.webp' }];
  assert.equal(glassAt(decals, { x: 10.5, y: 1.8, z: 5.01 }), 1);
  assert.equal(glassAt(decals, { x: 11.2, y: 1.8, z: 5.01 }), -1, 'à côté');
  assert.equal(glassAt(decals, { x: 10.5, y: 2.3, z: 5.01 }), -1, 'au-dessus');
  assert.equal(glassAt(decals, { x: 10.5, y: 1.8, z: 6 }), -1, 'ailleurs');
  const turned = [{ x: 4, z: 8, y: 1, w: 1, h: 1, rot: Math.PI / 2, tex: 'w_sash.webp' }];   // mur tourné vers +X
  assert.equal(glassAt(turned, { x: 4.02, y: 3.2, z: 8.3 }, () => 2), 0, 'sol à 2 m');
});

test('bouche d\'incendie : cède sous les coups ; fontaine incassable ; lumières : une balle suffit', () => {
  const h = fixtureTarget({ kind: 'hydrant', x: 3, z: 4 }, 0, 0.2);
  assert.equal(h.y, 0.2);
  assert.equal(h.hit(10), null);
  assert.equal(h.hit(FIXTURES.hydrant.health), 'break');
  assert.equal(h.hit(50), null, 'déjà cassée');
  const f = fixtureTarget({ kind: 'fountain', x: 3, z: 4 }, 1);
  assert.equal(f.hit(1000), null);
  const l = lightTarget({ x: 1, y: 4, z: 1 }, 'bulb', 0);
  assert.equal(l.hit(1), 'break');
  assert.equal(lightTarget({ x: 1, y: 3, z: 1 }, 'none', 0), null, 'pas de lampe visible : rien à casser');
  const c = lightTarget({ x: 1, y: 3, z: 1 }, 'ceiling', 0, 3.2);
  assert.ok(c.y > 3 && c.y + c.height <= 3.2);
});

test('les tirs touchent une lampe (cylindre) comme un robot', () => {
  const lvl = parseLevel({ cell: 2, rows: ['#######', '#.....#', '#.....#', '#######'] });
  const lamp = lightTarget({ x: 8, y: 2.2, z: 3 }, 'bulb', 0);
  const h = hitscan(lvl, [lamp], { x: 3, y: 2.1, z: 3 }, { x: 1, y: 0, z: 0 }, 30);
  assert.equal(h.enemy, lamp);
});

test('souffle d\'une explosion : lumières et bouches d\'incendie proches, pas la fontaine ni ce qui est loin', () => {
  const t = [fixtureTarget({ kind: 'hydrant', x: 2, z: 0 }, 0), fixtureTarget({ kind: 'fountain', x: 1, z: 0 }, 1), lightTarget({ x: 20, y: 3, z: 0 }, 'bulb', 0)];
  assert.deepEqual(inBlast(t, { x: 0, y: 0.5, z: 0 }, 4).map(x => x.kind), ['hydrant']);
});

test('lumière cassée : la réserve de lumières la saute', () => {
  const L = [{ x: 0, z: 0, distance: 10 }, { x: 3, z: 0, distance: 10 }];
  const pool = new LightPool(L, 2);
  assert.equal(pool.update({ x: 0, z: 0 }).filter(Boolean).length, 2);
  L[0].broken = true;
  assert.deepEqual(pool.update({ x: 0, z: 0 }).filter(Boolean), [L[1]]);
});

test('usages par défaut selon le modèle ; celui du niveau l\'emporte', () => {
  assert.equal(defaultUse('assets/furniture/toilet.json').voice, 'toilet');
  assert.equal(defaultUse('assets/furniture/bathroomSink.json').heal, 5);
  assert.equal(defaultUse('assets/arcade/vending-machine.json').max, 3);
  assert.ok(defaultUse('assets/arcade/pinball.json').screen);
  assert.equal(defaultUse('assets/furniture/sofa.json'), null);
  const s = newStats(); s.health = 50;
  const wc = { use: defaultUse('assets/furniture/toilet.json'), uses: 0, last: -99 };
  const r = useProp(wc, s, 0);
  assert.equal(r.healed, 5); assert.equal(r.voice, 'toilet');
  useProp(wc, s, 2);
  assert.equal(useProp(wc, s, 4).healed, 0, 'deux fois au plus');
  const arcade = { use: defaultUse('assets/arcade/arcade-machine.json'), uses: 0, last: -99, on: false };
  const a = useProp(arcade, s, 0);
  assert.ok(a.screen && a.voice === 'arcade' && arcade.on);
  const wash = { use: defaultUse('assets/furniture/washer.json'), uses: 0, last: -99 };
  assert.equal(useProp(wash, s, 0).voice, 'washer');
  assert.equal(useProp({ use: { hint: 'Fermée.' }, uses: 0, last: -99 }, s, 0).say, 'Fermée.');
});

test('répliques du décor : présentes, en anglais, et une réplique d\'objet utilisé passe toujours', () => {
  for (const ev of ['toilet', 'drink', 'soda', 'arcade', 'washer', 'tv', 'mirror', 'glass', 'lights', 'hydrant']) assert.ok(LINES[ev]?.length >= 1, ev);
  const v = new VoicePicker({ rng: () => 0 });
  assert.ok(v.pick('kill', 0));
  assert.ok(v.pick('toilet', 0.5), 'même juste après une autre réplique');
});

import { LEVELS } from '../js/levels/index.js';
import { cellAt } from '../js/level.js';
test('niveaux : chaque bouche d\'incendie ou fontaine sur un sol libre, loin des objets ; fontaine dos au mur', () => {
  for (const def of Object.values(LEVELS)) {
    const lvl = parseLevel(def);
    for (const f of def.fixtures || []) {
      const c = cellAt(lvl, Math.floor(f.x / lvl.cell), Math.floor(f.z / lvl.cell));
      assert.ok(!c.solid && !c.door && !c.lift && !c.fake, `${def.id} : ${f.kind} (${f.x}, ${f.z}) sur un sol libre`);
      for (const p of def.props || []) assert.ok(Math.hypot(p[3] - f.x, p[4] - f.z) > 1, `${def.id} : ${f.kind} trop près de ${p[0]}`);
      if (f.kind === 'fountain') {
        const bx = f.x - Math.sin(f.rot ?? 0) * 0.5, bz = f.z - Math.cos(f.rot ?? 0) * 0.5;
        assert.ok(cellAt(lvl, Math.floor(bx / lvl.cell), Math.floor(bz / lvl.cell)).solid, `${def.id} : fontaine dos au mur`);
      }
    }
  }
});
