import { WEAPONS } from './weapons.js';

// Objets à ramasser. apply renvoie { taken, message } ; un objet inutile reste au sol.
export const PICKUPS = {
  health: { label: 'Trousse', amount: 15 },
  medkit: { label: 'Grande trousse de soins', amount: 40 },
  armor: { label: 'Gilet pare-balles', amount: 50 },
  shard: { label: 'Éclat d\'armure', amount: 10 },                          // T42 : robot gelé puis brisé
  shells: { label: 'Cartouches', amount: 8, weapon: 'shotgun' },
  bullets: { label: 'Chargeur de mitrailleuse', amount: 50, weapon: 'machinegun' },
  rockets: { label: 'Roquettes', amount: 4, weapon: 'rocket' },
  machinegun: { label: 'Mitrailleuse', weaponPickup: 'machinegun', ammo: 60 },
  rocket: { label: 'Lance-roquettes', weaponPickup: 'rocket', ammo: 5 },
  charges: { label: 'Charges télécommandées', weaponPickup: 'charge', ammo: 3 },
  mines: { label: 'Mines laser', weaponPickup: 'mine', ammo: 2 },
  // T38
  shrinker: { label: 'Rayon réducteur', weaponPickup: 'shrinker', ammo: 10 },
  cryo: { label: 'Canon cryogénique', weaponPickup: 'cryo', ammo: 80 },
  drill: { label: 'Marteau-piqueur', weaponPickup: 'drill', ammo: 0 },
  shrinkcells: { label: 'Cellules du réducteur', amount: 8, weapon: 'shrinker' },
  cryotank: { label: 'Bonbonne cryogénique', amount: 60, weapon: 'cryo' },
  grenades: { label: 'Grenades', amount: 2 },
  // T37 : ustensiles (inventaire)
  nightvision: { label: 'Vision nocturne', item: 'nightvision' },
  boots: { label: 'Bottes étanches', item: 'boots' },
  holo: { label: 'Leurre holographique', item: 'holo' },
  stim: { label: 'Stimulant', item: 'stim' },
  map: { label: 'Plan du secteur' },                                       // T39 : révèle toute la carte
  jetpack: { label: 'Jetpack' },
  fuel: { label: 'Carburant', amount: 50 },
};

export function applyPickup(type, stats, weapons, player = null) {
  const p = PICKUPS[type];
  if (!p) return { taken: false };
  if (type === 'jetpack' || type === 'fuel') {
    const j = player?.jetpack;
    if (!j) return { taken: false };
    if (type === 'jetpack') {
      const isNew = !j.owned;
      if (!isNew && j.fuel >= 100) return { taken: false };
      j.owned = true; j.fuel = 100;
      return { taken: true, message: isNew ? 'Jetpack ! (J pour l\'allumer)' : 'Jetpack : réservoir plein', newWeapon: isNew };
    }
    if (!j.owned || j.fuel >= 100) return { taken: false };
    j.fuel = Math.min(100, j.fuel + p.amount);
    return { taken: true, message: `${p.label} : ${Math.round(j.fuel)} %` };
  }
  if (type === 'health' || type === 'medkit') {
    if (stats.health >= stats.maxHealth) return { taken: false };
    const before = stats.health;
    stats.health = Math.min(stats.maxHealth, stats.health + p.amount);
    return { taken: true, message: `${p.label} : +${Math.round(stats.health - before)} santé` };
  }
  if (type === 'armor' || type === 'shard') {
    if (stats.armor >= 100) return { taken: false };
    stats.armor = Math.min(100, stats.armor + p.amount);
    if (type === 'shard') return { taken: true, message: `${p.label} : armure ${stats.armor}` };
    return { taken: true, message: `${p.label} : armure ${stats.armor}` };
  }
  if (type === 'map') return { taken: true, message: 'Plan du secteur : la carte est complète (Tab).', map: true };
  if (p.item) {
    const inv = player?.items;
    if (!inv || !inv.give(p.item)) return { taken: false };
    return { taken: true, message: `${p.label} !`, item: p.item };
  }
  if (type === 'grenades') {
    const added = weapons.addGrenades(p.amount);
    if (!added) return { taken: false };
    return { taken: true, message: `${p.label} : +${added}` };
  }
  if (p.weapon) {
    const added = weapons.addAmmo(p.weapon, p.amount);
    if (!added) return { taken: false };
    return { taken: true, message: `${p.label} : +${added}` };
  }
  if (p.weaponPickup) {
    const isNew = weapons.give(p.weaponPickup, p.ammo);
    if (isNew) weapons.select(p.weaponPickup);
    else if (weapons.ammo[p.weaponPickup] >= (weapons.specOf?.(p.weaponPickup) ?? WEAPONS[p.weaponPickup]).maxAmmo) return { taken: false };
    return { taken: true, message: isNew ? `${p.label} !` : `${p.label} : munitions`, newWeapon: isNew };
  }
  return { taken: false };
}
