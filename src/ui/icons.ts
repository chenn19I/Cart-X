import { DIMENSIONS } from '../data/dimensions';
import type {
  CharacterId,
  DimensionId,
  ItemId,
  LensId,
  TrackDef,
  VehicleArchetypeId,
  VehicleStats,
} from '../game/types';

export type UiIconName =
  | 'lumen'
  | 'play'
  | 'showroom'
  | 'globe'
  | 'controls'
  | 'a11y'
  | 'trophy'
  | 'wheel'
  | 'wing'
  | 'paint'
  | 'timer'
  | 'warning'
  | 'bolt'
  | 'chevrons'
  | 'back'
  | 'flag'
  | 'split'
  | 'gem'
  | 'gamepad'
  | 'gate'
  | 'driver'
  | 'kart'
  | 'world'
  | 'ability'
  | 'star'
  | 'close'
  | 'spark'
  | 'podium';

export function renderDimensionIcon(dimId: DimensionId, color: string, size = 16): string {
  const def = DIMENSIONS[dimId];
  return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true" style="flex-shrink:0;">
    <polygon points="${def.iconPoints}" fill="${color}" />
  </svg>`;
}

export function renderCharacterEmblem(
  charId: CharacterId,
  primary: string,
  visor: string,
  size = 38,
): string {
  let glyph = '';
  switch (charId) {
    case 'ratri': // Vespera — crimson visor + sweeping scarf slash
      glyph = `
        <polygon points="10,20 26,11 32,14 26,19 30,27 14,29" fill="${primary}" />
        <polygon points="12,17 24,14 22,19 11,20" fill="${visor}" />
        <polygon points="8,24 21,21 15,28" fill="#ffffff" opacity="0.7" />
      `;
      break;
    case 'bayu': // Bramwell — heavy shield armor helm
      glyph = `
        <polygon points="10,11 20,7 30,11 28,26 20,32 12,26" fill="${primary}" />
        <polygon points="13,16 27,16 25,21 15,21" fill="${visor}" />
        <line x1="20" y1="8" x2="20" y2="30" stroke="#0d111a" stroke-width="2" />
      `;
      break;
    case 'kirana': // Elowen — twin wind-weaver antennas
      glyph = `
        <polygon points="11,8 16,18 12,19" fill="${visor}" />
        <polygon points="29,8 24,18 28,19" fill="${visor}" />
        <polygon points="14,15 26,15 28,27 20,30 12,27" fill="${primary}" />
        <polygon points="15,20 25,20 23,24 17,24" fill="${visor}" />
      `;
      break;
    case 'tala': // Kestrel — twin ion jet thrusters
      glyph = `
        <polygon points="20,6 28,25 22,22 20,29 18,22 12,25" fill="${primary}" />
        <polygon points="20,11 24,20 20,18 16,20" fill="${visor}" />
        <circle cx="11" cy="27" r="2.2" fill="#3dd6f5" />
        <circle cx="29" cy="27" r="2.2" fill="#3dd6f5" />
      `;
      break;
    case 'gema': // Cadence — stereo acoustic wave crest
      glyph = `
        <rect x="14" y="13" width="12" height="14" rx="2" fill="${primary}" />
        <rect x="16" y="16" width="8" height="4" fill="${visor}" />
        <path d="M10 13a8 8 0 0 0 0 14M30 13a8 8 0 0 1 0 14" fill="none" stroke="${visor}" stroke-width="2.2" />
      `;
      break;
    case 'odo': // Orpheus — suspended diamond core + 4 orbital shards
      glyph = `
        <polygon points="20,9 28,20 20,31 12,20" fill="${primary}" />
        <polygon points="20,14 24,20 20,26 16,20" fill="#ffffff" opacity="0.85" />
        <circle cx="20" cy="5.5" r="2" fill="${visor}" />
        <circle cx="33" cy="20" r="2" fill="${visor}" />
        <circle cx="20" cy="34.5" r="2" fill="${visor}" />
        <circle cx="7" cy="20" r="2" fill="${visor}" />
      `;
      break;
    case 'surya': // Aurelian — solar crown flare
      glyph = `
        <polygon points="20,6 23,13 31,11 26,18 32,24 24,24 20,32 16,24 8,24 14,18 9,11 17,13" fill="${primary}" />
        <circle cx="20" cy="19" r="5" fill="${visor}" />
      `;
      break;
    case 'nirmala': // Isolde — hexagonal crystal halo crown
      glyph = `
        <polygon points="20,6 30,12 20,16 10,12" fill="${visor}" />
        <polygon points="20,13 28,20 25,30 15,30 12,20" fill="${primary}" />
        <polygon points="16,20 24,20 22,25 18,25" fill="#ffffff" />
      `;
      break;
    case 'raka': // Calder — obsidian forge horns
      glyph = `
        <path d="M10 10 L15 17 L13 28 L20 31 L27 28 L25 17 L30 10 L23 15 L17 15 Z" fill="${primary}" />
        <polygon points="15,19 25,19 23,23 17,23" fill="${visor}" />
      `;
      break;
    case 'lintang': // Oriel — astral astrolabe ring + crescent star
      glyph = `
        <circle cx="20" cy="20" r="11" fill="none" stroke="${primary}" stroke-width="2.4" />
        <ellipse cx="20" cy="20" rx="13" ry="5" transform="rotate(-25 20 20)" fill="none" stroke="${visor}" stroke-width="1.8" />
        <polygon points="20,12 22.5,17.5 28,20 22.5,22.5 20,28 17.5,22.5 12,20 17.5,17.5" fill="#ffffff" />
      `;
      break;
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true" style="flex-shrink:0;">
    <polygon points="20,2 36,11 36,29 20,38 4,29 4,11" fill="#0d121d" stroke="${primary}" stroke-width="1.8" stroke-opacity="0.72" />
    ${glyph}
  </svg>`;
}

export function renderVehicleSilhouette(
  archetype: VehicleArchetypeId,
  accent: string,
  size = 34,
): string {
  let body = '';
  switch (archetype) {
    case 'lesat': // Sleek dart nose + wide rear GT wing
      body = `
        <polygon points="16,3 23,14 21,28 11,28 9,14" fill="${accent}" />
        <rect x="6" y="25" width="20" height="4" fill="#fff6da" />
        <polygon points="16,6 19,15 13,15" fill="#0d121d" opacity="0.65" />
      `;
      break;
    case 'kokoh': // Broad armored ram frame + quad pods
      body = `
        <rect x="7" y="6" width="18" height="6" fill="#fff6da" />
        <rect x="8" y="10" width="16" height="17" rx="2" fill="${accent}" />
        <rect x="4" y="11" width="3" height="6" fill="#9aa8bd" />
        <rect x="25" y="11" width="3" height="6" fill="#9aa8bd" />
        <rect x="4" y="21" width="3" height="6" fill="#9aa8bd" />
        <rect x="25" y="21" width="3" height="6" fill="#9aa8bd" />
      `;
      break;
    case 'lincah': // Twin-fuselage trimaran aero frame
      body = `
        <polygon points="16,4 20,16 18,28 14,28 12,16" fill="${accent}" />
        <polygon points="8,11 11,14 11,25 7,25" fill="#fff6da" opacity="0.88" />
        <polygon points="24,11 21,14 21,25 25,25" fill="#fff6da" opacity="0.88" />
      `;
      break;
    case 'sentak': // Compact tri-booster dragster
      body = `
        <polygon points="16,4 22,12 22,25 10,25 10,12" fill="${accent}" />
        <rect x="9" y="25" width="4" height="5" fill="#fff6da" />
        <rect x="14" y="24" width="4" height="6" fill="#3dd6f5" />
        <rect x="19" y="25" width="4" height="5" fill="#fff6da" />
      `;
      break;
    case 'dorong': // Resonator hull + twin halo pods
      body = `
        <polygon points="16,4 25,13 22,27 10,27 7,13" fill="${accent}" />
        <circle cx="16" cy="18" r="4" fill="#0d121d" stroke="#fff6da" stroke-width="1.6" />
        <rect x="10" y="26" width="12" height="3" fill="#3dd6f5" />
      `;
      break;
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true" style="flex-shrink:0;">
    ${body}
  </svg>`;
}

export function renderTrackHorizonArt(biome: TrackDef['biome'], accent: string): string {
  switch (biome) {
    case 'nusantara':
      return `<svg viewBox="0 0 180 44" preserveAspectRatio="none" aria-hidden="true" class="world-art-svg">
        <defs><linearGradient id="gn" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#19253a"/><stop offset="100%" stop-color="${accent}" stop-opacity="0.32"/></linearGradient></defs>
        <rect width="180" height="44" fill="url(#gn)" />
        <polygon points="0,44 26,20 56,44" fill="#25364d" />
        <polygon points="42,44 74,16 106,44" fill="#1e2d40" />
        <polygon points="118,44 146,12 168,44" fill="#2e4058" />
        <polygon points="142,10 146,5 150,10" fill="#fff6da" />
        <circle cx="96" cy="13" r="4" fill="${accent}" opacity="0.85" />
        <circle cx="122" cy="18" r="2.2" fill="#fff6da" opacity="0.8" />
        <path d="M0 39 Q70 33 180 39" fill="none" stroke="${accent}" stroke-width="1.8" />
      </svg>`;
    case 'kaldera':
      return `<svg viewBox="0 0 180 44" preserveAspectRatio="none" aria-hidden="true" class="world-art-svg">
        <rect width="180" height="44" fill="#1a121b" />
        <polygon points="18,44 58,12 92,44" fill="#321b26" />
        <polygon points="78,44 120,8 164,44" fill="#261522" />
        <polygon points="114,13 120,8 126,13" fill="#ff6b35" />
        <polygon points="145,20 152,10 159,20 152,30" fill="${accent}" opacity="0.9" />
        <line x1="0" y1="38" x2="180" y2="38" stroke="#ff6b35" stroke-width="1.8" opacity="0.85" />
      </svg>`;
    case 'skyline':
      return `<svg viewBox="0 0 180 44" preserveAspectRatio="none" aria-hidden="true" class="world-art-svg">
        <rect width="180" height="44" fill="#0d1629" />
        <rect x="16" y="14" width="12" height="30" fill="#1b2a47" />
        <rect x="34" y="8" width="14" height="36" fill="#24395c" />
        <rect x="58" y="18" width="16" height="26" fill="#192842" />
        <rect x="132" y="10" width="14" height="34" fill="#233759" />
        <rect x="152" y="16" width="12" height="28" fill="#1a2842" />
        <ellipse cx="102" cy="22" rx="22" ry="7" fill="none" stroke="#3dd6f5" stroke-width="1.8" />
        <line x1="0" y1="36" x2="180" y2="36" stroke="${accent}" stroke-width="1.6" />
      </svg>`;
    case 'cavern':
      return `<svg viewBox="0 0 180 44" preserveAspectRatio="none" aria-hidden="true" class="world-art-svg">
        <rect width="180" height="44" fill="#130e24" />
        <polygon points="20,0 28,16 36,0" fill="#2e2252" />
        <polygon points="62,0 68,14 75,0" fill="#3dd6f5" opacity="0.7" />
        <polygon points="122,0 130,18 138,0" fill="#cc79a7" opacity="0.75" />
        <polygon points="94,44 106,15 118,44" fill="#3dd6f5" opacity="0.85" />
        <polygon points="140,44 150,21 160,44" fill="#cc79a7" opacity="0.85" />
        <line x1="0" y1="40" x2="180" y2="40" stroke="#3dd6f5" stroke-width="1.5" />
      </svg>`;
    case 'reef':
      return `<svg viewBox="0 0 180 44" preserveAspectRatio="none" aria-hidden="true" class="world-art-svg">
        <rect width="180" height="44" fill="#0d2236" />
        <circle cx="136" cy="14" r="7" fill="#fff6da" opacity="0.9" />
        <path d="M22 44 Q42 12 62 44" fill="none" stroke="#e69f00" stroke-width="4" />
        <polygon points="88,44 98,16 108,44" fill="#56b4e9" opacity="0.85" />
        <path d="M0 34 Q45 31 90 34 T180 34" fill="none" stroke="#3dd6f5" stroke-width="1.8" />
        <path d="M0 39 Q45 36 90 39 T180 39" fill="none" stroke="#fff6da" stroke-width="1.2" opacity="0.7" />
      </svg>`;
    case 'astral':
      return `<svg viewBox="0 0 180 44" preserveAspectRatio="none" aria-hidden="true" class="world-art-svg">
        <rect width="180" height="44" fill="#09071a" />
        <circle cx="24" cy="11" r="1.2" fill="#ffffff" />
        <circle cx="52" cy="18" r="1" fill="#3dd6f5" />
        <circle cx="152" cy="12" r="1.4" fill="#f0e442" />
        <circle cx="104" cy="21" r="9" fill="#2c2459" />
        <ellipse cx="104" cy="21" rx="22" ry="6" transform="rotate(-14 104 21)" fill="none" stroke="#f0e442" stroke-width="1.6" />
        <ellipse cx="104" cy="21" rx="30" ry="9" transform="rotate(12 104 21)" fill="none" stroke="#3dd6f5" stroke-width="1.1" opacity="0.8" />
      </svg>`;
  }
}

export function renderStatRadarSvg(
  stats: VehicleStats,
  accent: string,
  light: string,
  labels: { speed: string; accel: string; handling: string; power: string; boost: string },
): string {
  const cx = 110;
  const cy = 88;
  const maxR = 54;
  const values = [stats.speed, stats.accel, stats.handling, stats.power, stats.boost];
  const titles = [labels.speed, labels.accel, labels.handling, labels.power, labels.boost];

  const polyAt = (radii: number[]) =>
    radii
      .map((r, i) => {
        const ang = -Math.PI / 2 + (i * Math.PI * 2) / 5;
        return `${(cx + Math.cos(ang) * r).toFixed(1)},${(cy + Math.sin(ang) * r).toFixed(1)}`;
      })
      .join(' ');

  const rings = [0.34, 0.67, 1.0].map((frac) => {
    const pts = polyAt([maxR * frac, maxR * frac, maxR * frac, maxR * frac, maxR * frac]);
    return `<polygon points="${pts}" fill="none" stroke="rgba(255,255,255,0.13)" stroke-width="1" />`;
  });

  const spokes = titles.map((_, i) => {
    const ang = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    const x2 = (cx + Math.cos(ang) * maxR).toFixed(1);
    const y2 = (cy + Math.sin(ang) * maxR).toFixed(1);
    return `<line x1="${cx}" y1="${cy}" x2="${x2}" y2="${y2}" stroke="rgba(255,255,255,0.14)" stroke-width="1" />`;
  });

  const statRadii = values.map((v) => maxR * Math.max(0.18, Math.min(1, v / 10)));
  const statPts = polyAt(statRadii);

  const vertexNodes = statRadii.map((r, i) => {
    const ang = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    const vx = (cx + Math.cos(ang) * r).toFixed(1);
    const vy = (cy + Math.sin(ang) * r).toFixed(1);
    return `<circle cx="${vx}" cy="${vy}" r="3.1" fill="${light}" stroke="${accent}" stroke-width="1.3" />`;
  });

  const textLabels = titles.map((lbl, i) => {
    const ang = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    const lx = (cx + Math.cos(ang) * (maxR + 17)).toFixed(1);
    const ly = (cy + Math.sin(ang) * (maxR + 14) + 3).toFixed(1);
    return `<text x="${lx}" y="${ly}" text-anchor="middle" fill="#cdd7e8" font-size="8.5" font-weight="800" font-family="var(--font-ui)" letter-spacing="0.06em">${lbl.toUpperCase()} ${values[i]}</text>`;
  });

  return `<svg viewBox="0 0 220 172" class="stat-radar-svg" aria-hidden="true">
    ${rings.join('')}
    ${spokes.join('')}
    <polygon points="${statPts}" fill="${accent}" fill-opacity="0.28" stroke="${accent}" stroke-width="2.1" />
    ${vertexNodes.join('')}
    ${textLabels.join('')}
  </svg>`;
}

export function renderItemIcon(itemId: ItemId, color: string, size = 34): string {
  let body = '';
  switch (itemId) {
    case 'pelacak':
      body = `
        <circle cx="16" cy="16" r="10" fill="none" stroke="${color}" stroke-width="2.2" />
        <polygon points="16,4 22,18 16,15 10,18" fill="${color}" />
        <line x1="16" y1="2" x2="16" y2="8" stroke="${color}" stroke-width="2" />
        <line x1="16" y1="24" x2="16" y2="30" stroke="${color}" stroke-width="2" />
      `;
      break;
    case 'peluru_pantul':
      body = `
        <polygon points="16,4 26,12 22,26 10,26 6,12" fill="${color}" />
        <polygon points="16,9 21,14 19,21 13,21 11,14" fill="#FFF6DA" opacity="0.7" />
      `;
      break;
    case 'ranjau':
      body = `
        <polygon points="16,4 28,26 4,26" fill="none" stroke="${color}" stroke-width="2.5" />
        <polygon points="16,10 23,24 9,24" fill="${color}" />
      `;
      break;
    case 'perisai':
      body = `
        <polygon points="16,3 27,8 25,21 16,29 7,21 5,8" fill="none" stroke="${color}" stroke-width="2.5" />
        <polygon points="16,7 23,11 21,20 16,25 11,20 9,11" fill="${color}" opacity="0.82" />
      `;
      break;
    case 'sprint':
      body = `
        <polygon points="4,8 15,16 4,24 8,24 19,16 8,8" fill="${color}" />
        <polygon points="14,8 25,16 14,24 18,24 29,16 18,8" fill="#FFF6DA" />
      `;
      break;
    case 'gelombang_kejut':
      body = `
        <circle cx="16" cy="16" r="12" fill="none" stroke="${color}" stroke-width="2" stroke-dasharray="4 3" />
        <circle cx="16" cy="16" r="7.5" fill="none" stroke="${color}" stroke-width="2.2" />
        <polygon points="16,11 21,16 16,21 11,16" fill="#FFF6DA" />
      `;
      break;
    case 'kait_tarik':
      body = `
        <polygon points="27,5 19,20 16,15 11,12" fill="${color}" />
        <line x1="5" y1="27" x2="18" y2="14" stroke="#FFF6DA" stroke-width="2.5" />
      `;
      break;
    case 'jangkar_gravitasi':
      body = `
        <ellipse cx="16" cy="19" rx="12" ry="5" fill="none" stroke="${color}" stroke-width="2.2" />
        <polygon points="16,3 21,13 16,20 11,13" fill="#FFF6DA" />
      `;
      break;
    case 'cermin_prisma':
      body = `
        <polygon points="16,3 27,16 16,29 5,16" fill="none" stroke="${color}" stroke-width="2.4" />
        <polygon points="16,7 23,16 16,25 9,16" fill="#FFF6DA" opacity="0.82" />
        <line x1="9" y1="9" x2="23" y2="23" stroke="${color}" stroke-width="2" />
      `;
      break;
    case 'magnet_fragmen':
      body = `
        <path d="M8 6v10a8 8 0 0 0 16 0V6" fill="none" stroke="${color}" stroke-width="4.2" stroke-linecap="square" />
        <rect x="5" y="4" width="6" height="4" fill="#FFF6DA" />
        <rect x="21" y="4" width="6" height="4" fill="#FFF6DA" />
      `;
      break;
    case 'kabut_spektrum':
      body = `
        <polygon points="7,12 16,6 25,12 22,22 10,22" fill="${color}" opacity="0.55" />
        <line x1="5" y1="15" x2="27" y2="15" stroke="#FFF6DA" stroke-width="2.2" />
        <line x1="8" y1="21" x2="24" y2="21" stroke="${color}" stroke-width="2.4" />
      `;
      break;
    case 'petir_dimensi':
      body = `
        <polygon points="18,2 8,17 15,17 12,30 24,13 17,13" fill="${color}" />
        <polygon points="17,6 11,15 15,15 14,23 20,14 17,14" fill="#FFF6DA" />
      `;
      break;
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true">${body}</svg>`;
}

export function renderLensIcon(lensId: LensId, color: string, size = 16): string {
  switch (lensId) {
    case 'afinitas_glasir':
      return renderDimensionIcon('glasir', color, size);
    case 'afinitas_kawah':
      return renderDimensionIcon('kawah', color, size);
    case 'afinitas_lumut':
      return renderDimensionIcon('lumut', color, size);
    case 'afinitas_hampa':
      return renderDimensionIcon('hampa', color, size);
    case 'pengisi_cepat':
      return renderUiIcon('bolt', size, color);
    case 'pendaratan_mulus':
      return renderUiIcon('wing', size, color);
    case 'jangkauan_fragmen':
      return renderUiIcon('gem', size, color);
    case 'start_fragmen':
      return renderUiIcon('chevrons', size, color);
    case 'pelindung_awal':
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,2 21,6 19,16 12,22 5,16 3,6" fill="${color}" /></svg>`;
    case 'pemulihan_cepat':
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a8 8 0 1 1-7.5 5.2" fill="none" stroke="${color}" stroke-width="2.4"/><polygon points="4,4 9,6 5,10" fill="${color}"/></svg>`;
    case 'tinju_raksasa':
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,2 22,12 12,22 2,12" fill="${color}" /></svg>`;
    case 'stok_ganda':
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><polygon points="8,3 14,9 8,15 2,9" fill="${color}"/><polygon points="16,9 22,15 16,21 10,15" fill="${color}"/></svg>`;
  }
}

export function renderUiIcon(name: UiIconName, size = 16, color = 'currentColor'): string {
  let path = '';
  switch (name) {
    case 'lumen':
    case 'gem':
      path = `<polygon points="12,2 21,12 12,22 3,12" fill="${color}" />`;
      break;
    case 'play':
      path = `<polygon points="6,4 20,12 6,20" fill="${color}" />`;
      break;
    case 'showroom':
      path = `<polygon points="12,2 21,7 12,12 3,7" fill="${color}" opacity="0.9"/><polygon points="3,9 11,14 11,22 3,17" fill="${color}" opacity="0.7"/><polygon points="21,9 13,14 13,22 21,17" fill="${color}" opacity="0.5"/>`;
      break;
    case 'globe':
      path = `<circle cx="12" cy="12" r="9" fill="none" stroke="${color}" stroke-width="2"/><ellipse cx="12" cy="12" rx="4" ry="9" fill="none" stroke="${color}" stroke-width="1.6"/><line x1="3" y1="12" x2="21" y2="12" stroke="${color}" stroke-width="1.6"/>`;
      break;
    case 'controls':
      path = `<rect x="3" y="6" width="18" height="12" rx="2" fill="none" stroke="${color}" stroke-width="2"/><path d="M8 9v6M5 12h6M15 11h1M18 13h1" stroke="${color}" stroke-width="2" stroke-linecap="square"/>`;
      break;
    case 'a11y':
      path = `<line x1="4" y1="7" x2="20" y2="7" stroke="${color}" stroke-width="2"/><circle cx="9" cy="7" r="2.5" fill="${color}"/><line x1="4" y1="17" x2="20" y2="17" stroke="${color}" stroke-width="2"/><circle cx="15" cy="17" r="2.5" fill="${color}"/>`;
      break;
    case 'trophy':
      path = `<polygon points="5,4 19,4 17,13 12,16 7,13" fill="${color}"/><rect x="10.5" y="16" width="3" height="4" fill="${color}"/><rect x="7" y="20" width="10" height="2.2" fill="${color}"/>`;
      break;
    case 'wheel':
      path = `<circle cx="12" cy="12" r="8.5" fill="none" stroke="${color}" stroke-width="3"/><circle cx="12" cy="12" r="2.6" fill="${color}"/>`;
      break;
    case 'wing':
      path = `<polygon points="2,15 12,5 22,15 16,15 12,11 8,15" fill="${color}"/>`;
      break;
    case 'paint':
      path = `<polygon points="4,17 15,6 19,10 8,21 3,21" fill="${color}"/><polygon points="16,4 20,8 22,6 18,2" fill="${color}"/>`;
      break;
    case 'timer':
      path = `<circle cx="12" cy="13" r="8" fill="none" stroke="${color}" stroke-width="2"/><line x1="12" y1="13" x2="12" y2="8.5" stroke="${color}" stroke-width="2"/><line x1="12" y1="13" x2="15.5" y2="15" stroke="${color}" stroke-width="2"/><line x1="9" y1="2.5" x2="15" y2="2.5" stroke="${color}" stroke-width="2"/>`;
      break;
    case 'warning':
      path = `<polygon points="12,3 22,20 2,20" fill="none" stroke="${color}" stroke-width="2.2"/><line x1="12" y1="9" x2="12" y2="14.5" stroke="${color}" stroke-width="2.2"/><circle cx="12" cy="17.5" r="1.2" fill="${color}"/>`;
      break;
    case 'bolt':
      path = `<polygon points="13,2 5,13 11,13 9,22 19,10 13,10" fill="${color}"/>`;
      break;
    case 'chevrons':
      path = `<polygon points="6,19 12,11 18,19 15,19 12,15 9,19" fill="${color}"/><polygon points="6,12 12,4 18,12 15,12 12,8 9,12" fill="${color}"/>`;
      break;
    case 'back':
      path = `<polygon points="15,5 7,12 15,19" fill="${color}"/>`;
      break;
    case 'flag':
      path = `<line x1="6" y1="3" x2="6" y2="21" stroke="${color}" stroke-width="2.2"/><polygon points="6,4 20,7 16,13 6,13" fill="${color}"/>`;
      break;
    case 'split':
      path = `<rect x="3" y="4" width="18" height="16" fill="none" stroke="${color}" stroke-width="2"/><line x1="3" y1="12" x2="21" y2="12" stroke="${color}" stroke-width="2"/>`;
      break;
    case 'gamepad':
      path = `<polygon points="4,8 20,8 22,17 17,19 14,15 10,15 7,19 2,17" fill="none" stroke="${color}" stroke-width="2"/><line x1="6" y1="12" x2="10" y2="12" stroke="${color}" stroke-width="2"/><line x1="8" y1="10" x2="8" y2="14" stroke="${color}" stroke-width="2"/><circle cx="16" cy="11.5" r="1.2" fill="${color}"/><circle cx="18" cy="13.5" r="1.2" fill="${color}"/>`;
      break;
    case 'gate':
      path = `<polygon points="12,2 21,9 21,21 17,21 17,11 12,7 7,11 7,21 3,21 3,9" fill="${color}"/><polygon points="12,10 15,15 12,20 9,15" fill="#FFF6DA"/>`;
      break;
    case 'driver':
      path = `<circle cx="12" cy="8" r="4" fill="${color}"/><path d="M5 20c0-3.8 3.1-6 7-6s7 2.2 7 6" fill="${color}"/>`;
      break;
    case 'kart':
      path = `<polygon points="3,14 8,9 17,9 21,14 21,17 3,17" fill="${color}"/><circle cx="7" cy="18" r="2.3" fill="#FFF6DA"/><circle cx="17" cy="18" r="2.3" fill="#FFF6DA"/>`;
      break;
    case 'world':
      path = `<polygon points="12,3 22,19 2,19" fill="${color}" opacity="0.88"/><polygon points="16,9 22,19 10,19" fill="#FFF6DA" opacity="0.55"/>`;
      break;
    case 'ability':
    case 'spark':
      path = `<polygon points="12,2 15,9 22,12 15,15 12,22 9,15 2,12 9,9" fill="${color}"/>`;
      break;
    case 'star':
      path = `<polygon points="12,2 14.9,8.6 22,9.3 16.6,14 18.2,21 12,17.3 5.8,21 7.4,14 2,9.3 9.1,8.6" fill="${color}"/>`;
      break;
    case 'close':
      path = `<line x1="6" y1="6" x2="18" y2="18" stroke="${color}" stroke-width="2.4" stroke-linecap="square"/><line x1="18" y1="6" x2="6" y2="18" stroke="${color}" stroke-width="2.4" stroke-linecap="square"/>`;
      break;
    case 'podium':
      path = `<rect x="2" y="13" width="6" height="8" fill="${color}" opacity="0.72"/><rect x="9" y="7" width="6" height="14" fill="${color}"/><rect x="16" y="15" width="6" height="6" fill="${color}" opacity="0.55"/>`;
      break;
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" style="flex-shrink:0;vertical-align:middle;">${path}</svg>`;
}
