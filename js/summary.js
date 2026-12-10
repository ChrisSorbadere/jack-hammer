// Bilan de fin de niveau
export function formatTime(s) {
  const t = Math.floor(s);
  return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
}
export function summary({ time, kills, total, secretsFound, secretsTotal, par }) {
  return [['Temps', formatTime(time) + (par > 0 ? ` (réf. ${formatTime(par)})` : '')], ['Robots détruits', `${kills} / ${total}`], ['Secrets trouvés', `${secretsFound} / ${secretsTotal}`]];
}
