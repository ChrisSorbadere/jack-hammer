import { ACTIONS, defaultBindings, assign, keyLabel, saveBindings } from './bindings.js';
import { sfx, setVolume } from './sfx.js';
import { musicVolume } from './music.js';

// Écran « Commandes » : réassigner les touches (2 par action), sensibilité et inversion de la souris.
export function setupControlsScreen({ input, getPlayer, onBack }) {
  const root = document.getElementById('controls');
  const table = root.querySelector('tbody');
  const notice = root.querySelector('.notice');
  const sens = root.querySelector('#sens');
  const sensOut = root.querySelector('#sens-out');
  const invert = root.querySelector('#invert');
  let layout = null, capture = null;

  navigator.keyboard?.getLayoutMap?.().then(m => { layout = m; render(); }).catch(() => {});

  // Souris : sensibilité (×0,25 à ×3) et inversion, mémorisées
  const BASE = 0.0022;
  let mouse = { sens: 1, invert: false };
  try { mouse = { ...mouse, ...JSON.parse(localStorage.getItem('jh-mouse') || '{}') }; } catch {}
  const applyMouse = (player = getPlayer()) => {
    mouse.sens = Math.min(3, Math.max(0.25, +mouse.sens || 1));
    if (player) { player.sensitivity = BASE * mouse.sens; player.invertY = !!mouse.invert; }
    sens.value = mouse.sens; invert.checked = !!mouse.invert;
    sensOut.textContent = '× ' + mouse.sens.toFixed(2).replace('.', ',');
    try { localStorage.setItem('jh-mouse', JSON.stringify(mouse)); } catch {}
  };
  sens.addEventListener('input', () => { mouse.sens = +sens.value; applyMouse(); });
  invert.addEventListener('change', () => { mouse.invert = invert.checked; applyMouse(); });
  applyMouse();

  // Volumes
  const vols = [...root.querySelectorAll('input.vol')];
  const showVol = () => vols.forEach(v => {
    const val = sfx[v.dataset.kind === 'sfx' ? 'volume' : v.dataset.kind];
    v.value = val;
    root.querySelector('#' + v.id + '-out').textContent = Math.round(val * 100) + ' %';
  });
  vols.forEach(v => v.addEventListener('input', () => { setVolume(v.dataset.kind, v.value); musicVolume(); showVol(); }));
  showVol();

  function render() {
    table.replaceChildren(...ACTIONS.map(a => {
      const tr = document.createElement('tr');
      const th = document.createElement('th'); th.scope = 'row'; th.textContent = a.label;
      tr.append(th);
      for (const slot of [0, 1]) {
        const td = document.createElement('td');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bind';
        btn.dataset.action = a.id; btn.dataset.slot = slot;
        const waiting = capture && capture.action === a.id && capture.slot === slot;
        btn.textContent = waiting ? 'Appuie sur une touche…' : keyLabel(input.bindings[a.id][slot], layout);
        btn.classList.toggle('waiting', !!waiting);
        btn.setAttribute('aria-label', `${a.label}, touche ${slot + 1} : ${btn.textContent}`);
        btn.addEventListener('click', () => start(a.id, slot));
        td.append(btn); tr.append(td);
      }
      return tr;
    }));
  }

  function start(action, slot) {
    capture = { action, slot };
    input.capturing = true;
    notice.textContent = 'Appuie sur la touche ou le bouton de souris voulu. Échap : annuler · Suppr : effacer.';
    render();
  }
  function finish(code, cancelled) {
    const { action, slot } = capture;
    capture = null;
    setTimeout(() => { input.capturing = false; }, 0);
    if (cancelled) { notice.textContent = ''; render(); return; }
    const { removedFrom } = assign(input.bindings, action, slot, code);
    saveBindings(input.bindings);
    const name = a => ACTIONS.find(x => x.id === a).label;
    notice.textContent = removedFrom ? `« ${keyLabel(code, layout)} » a été retirée de « ${name(removedFrom)} ».` : '';
    render();
  }
  addEventListener('keydown', e => {
    if (!capture) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.code === 'Escape') return finish(null, true);
    if (e.code === 'Delete') return finish(null, false);
    finish(e.code, false);
  }, true);
  addEventListener('wheel', e => {
    if (!capture || !e.deltaY) return;
    e.preventDefault();
    finish(e.deltaY < 0 ? 'WheelUp' : 'WheelDown', false);
  }, { capture: true, passive: false });
  addEventListener('mousedown', e => {
    if (!capture) return;
    // clic sur un autre bouton de l'écran (Retour, autre case…) : on annule au lieu d'assigner
    const other = e.target.closest?.('button, input, label');
    if (other && !other.classList.contains('waiting')) return finish(null, true);
    e.preventDefault(); e.stopImmediatePropagation();
    finish('Mouse' + e.button, false);
  }, true);
  addEventListener('contextmenu', e => { if (capture || root.contains(e.target)) e.preventDefault(); });

  root.querySelector('#btn-keys-reset').addEventListener('click', () => {
    input.bindings = defaultBindings();
    saveBindings(input.bindings);
    mouse = { sens: 1, invert: false }; applyMouse();
    notice.textContent = 'Commandes par défaut rétablies.';
    render();
  });
  root.querySelector('#btn-keys-back').addEventListener('click', () => { if (capture) finish(null, true); onBack(); });
  render();
  return { render, applyMouse, keyName: a => keyLabel(input.bindings[a]?.find(Boolean), layout) };
}
