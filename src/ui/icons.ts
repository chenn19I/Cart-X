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

export function renderWarpdriftLogoSvg(): string {
  return `<svg viewBox="0 0 320 56" class="cw-logo-svg" role="img" aria-label="Project Warpdrift CrossWorlds">
    <defs>
      <linearGradient id="cw-metal" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ffffff" />
        <stop offset="48%" stop-color="#e7f7ff" />
        <stop offset="52%" stop-color="#9ad8ff" />
        <stop offset="100%" stop-color="#ffffff" />
      </linearGradient>
      <linearGradient id="cw-gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fff49a" />
        <stop offset="50%" stop-color="#fdd600" />
        <stop offset="100%" stop-color="#fe8d00" />
      </linearGradient>
      <linearGradient id="cw-cyan" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#01c2ff" />
        <stop offset="100%" stop-color="#1139ff" />
      </linearGradient>
    </defs>
    <!-- Travel Ring Emblem -->
    <ellipse cx="29" cy="28" rx="19" ry="11" transform="rotate(-24 29 28)" fill="none" stroke="url(#cw-gold)" stroke-width="5.2" />
    <ellipse cx="29" cy="28" rx="19" ry="11" transform="rotate(-24 29 28)" fill="none" stroke="#fff9c4" stroke-width="1.3" stroke-dasharray="10 24" />
    <polygon points="18,30 33,18 39,23 26,34 41,28 24,41" fill="url(#cw-cyan)" stroke="#020320" stroke-width="2" stroke-linejoin="round" />
    <circle cx="29" cy="28" r="5" fill="#00ccff" />
    <!-- Metallic Slanted Title -->
    <g transform="skewX(-11)">
      <text x="64" y="34" font-family="var(--font-display)" font-weight="900" font-style="italic" font-size="31" letter-spacing="1.2"
            fill="#020320" stroke="#020320" stroke-width="6.5" stroke-linejoin="round">WARPDRIFT</text>
      <text x="62" y="32" font-family="var(--font-display)" font-weight="900" font-style="italic" font-size="31" letter-spacing="1.2"
            fill="url(#cw-metal)" stroke="#0d1e68" stroke-width="1.8" paint-order="stroke">WARPDRIFT</text>
      <!-- Sub-badge Checkered Accent -->
      <polygon points="62,38 258,38 252,49 56,49" fill="#0d1e68" stroke="#00ccff" stroke-width="1.2" />
      <polygon points="62,38 92,38 86,49 56,49" fill="url(#cw-gold)" />
      <text x="172" y="46.2" text-anchor="middle" font-family="var(--font-display)" font-weight="800" font-style="italic" font-size="9.2" letter-spacing="2.6" fill="#ffffff">CROSSWORLDS</text>
    </g>
  </svg>`;
}

export function renderDimensionIcon(dimId: DimensionId, color: string, size = 16): string {
  const def = DIMENSIONS[dimId];
  return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true" style="flex-shrink:0;">
    <polygon points="${def.iconPoints}" fill="${color}" stroke="#020320" stroke-width="1.4" stroke-linejoin="round" />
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
        <polygon points="8,24 21,21 15,28" fill="#ffffff" opacity="0.82" />
      `;
      break;
    case 'bayu': // Bramwell — heavy shield armor helm
      glyph = `
        <polygon points="10,11 20,7 30,11 28,26 20,32 12,26" fill="${primary}" />
        <polygon points="13,16 27,16 25,21 15,21" fill="${visor}" />
        <line x1="20" y1="8" x2="20" y2="30" stroke="#020320" stroke-width="2" />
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
        <circle cx="11" cy="27" r="2.2" fill="#00ccff" />
        <circle cx="29" cy="27" r="2.2" fill="#00ccff" />
      `;
      break;
    case 'gema': // Cadence — stereo acoustic wave crest
      glyph = `
        <rect x="14" y="13" width="12" height="14" rx="3" fill="${primary}" />
        <rect x="16" y="16" width="8" height="4" rx="1" fill="${visor}" />
        <path d="M10 13a8 8 0 0 0 0 14M30 13a8 8 0 0 1 0 14" fill="none" stroke="${visor}" stroke-width="2.3" />
      `;
      break;
    case 'odo': // Orpheus — suspended diamond core + 4 orbital shards
      glyph = `
        <polygon points="20,9 28,20 20,31 12,20" fill="${primary}" />
        <polygon points="20,14 24,20 20,26 16,20" fill="#ffffff" opacity="0.9" />
        <circle cx="20" cy="5.5" r="2.1" fill="${visor}" />
        <circle cx="33" cy="20" r="2.1" fill="${visor}" />
        <circle cx="20" cy="34.5" r="2.1" fill="${visor}" />
        <circle cx="7" cy="20" r="2.1" fill="${visor}" />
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
        <circle cx="20" cy="20" r="11" fill="none" stroke="${primary}" stroke-width="2.5" />
        <ellipse cx="20" cy="20" rx="13" ry="5" transform="rotate(-25 20 20)" fill="none" stroke="${visor}" stroke-width="1.9" />
        <polygon points="20,12 22.5,17.5 28,20 22.5,22.5 20,28 17.5,22.5 12,20 17.5,17.5" fill="#ffffff" />
      `;
      break;
  }
  const gradId = `ce-${charId}`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true" style="flex-shrink:0;">
    <defs>
      <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#1733a1" />
        <stop offset="100%" stop-color="#050d3a" />
      </linearGradient>
    </defs>
    <polygon points="20,2 36,11 36,29 20,38 4,29 4,11" fill="url(#${gradId})" stroke="${primary}" stroke-width="2.2" />
    <polygon points="20,4.5 33.5,12 20,19 6.5,12" fill="#ffffff" opacity="0.14" />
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
        <ellipse cx="16" cy="18" rx="11" ry="12" fill="${accent}" opacity="0.18" />
        <polygon points="16,3 23,14 21,28 11,28 9,14" fill="${accent}" stroke="#020320" stroke-width="1" />
        <rect x="6" y="25" width="20" height="4" rx="1" fill="#fdd600" />
        <polygon points="16,6 19,15 13,15" fill="#00ccff" />
      `;
      break;
    case 'kokoh': // Broad armored ram frame + quad pods
      body = `
        <ellipse cx="16" cy="18" rx="12" ry="11" fill="${accent}" opacity="0.18" />
        <rect x="7" y="5" width="18" height="6" rx="1.5" fill="#fdd600" />
        <rect x="8" y="10" width="16" height="17" rx="3" fill="${accent}" stroke="#020320" stroke-width="1" />
        <rect x="4" y="11" width="3.5" height="6" rx="1" fill="#cfe9ff" />
        <rect x="24.5" y="11" width="3.5" height="6" rx="1" fill="#cfe9ff" />
        <rect x="4" y="21" width="3.5" height="6" rx="1" fill="#cfe9ff" />
        <rect x="24.5" y="21" width="3.5" height="6" rx="1" fill="#cfe9ff" />
      `;
      break;
    case 'lincah': // Twin-fuselage trimaran aero frame
      body = `
        <ellipse cx="16" cy="17" rx="11" ry="11" fill="${accent}" opacity="0.18" />
        <polygon points="16,4 20,16 18,28 14,28 12,16" fill="${accent}" />
        <polygon points="7.5,11 11,14 11,25 6.5,25" fill="#00ccff" />
        <polygon points="24.5,11 21,14 21,25 25.5,25" fill="#00ccff" />
      `;
      break;
    case 'sentak': // Compact tri-booster dragster
      body = `
        <polygon points="16,4 22,12 22,25 10,25 10,12" fill="${accent}" stroke="#020320" stroke-width="1" />
        <rect x="9" y="25" width="4" height="5" rx="1" fill="#fdd600" />
        <rect x="14" y="24" width="4" height="6" rx="1" fill="#00ccff" />
        <rect x="19" y="25" width="4" height="5" rx="1" fill="#fdd600" />
      `;
      break;
    case 'dorong': // Resonator hull + twin halo pods
      body = `
        <polygon points="16,4 25,13 22,27 10,27 7,13" fill="${accent}" stroke="#020320" stroke-width="1" />
        <circle cx="16" cy="17.5" r="4.2" fill="#051042" stroke="#fdd600" stroke-width="1.8" />
        <rect x="10" y="26" width="12" height="3.2" rx="1" fill="#00ccff" />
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
      return `<svg viewBox="0 0 180 48" preserveAspectRatio="none" aria-hidden="true" class="world-art-svg">
        <defs><linearGradient id="gn" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0633a8"/><stop offset="65%" stop-color="#32b8ff"/><stop offset="100%" stop-color="#9cf2ff"/></linearGradient></defs>
        <rect width="180" height="48" fill="url(#gn)" />
        <ellipse cx="144" cy="14" rx="18" ry="8" fill="#fdd600" opacity="0.28" />
        <polygon points="0,48 34,20 68,48" fill="#187856" />
        <polygon points="48,48 88,16 128,48" fill="#115e49" />
        <polygon points="116,48 150,12 180,48" fill="#1c8b5e" />
        <polygon points="145,17 150,12 155,17" fill="#ffffff" />
        <ellipse cx="92" cy="18" rx="14" ry="14" fill="none" stroke="#fdd600" stroke-width="2.4" />
        <path d="M0 40 Q70 32 180 41" fill="none" stroke="${accent}" stroke-width="2.4" />
      </svg>`;
    case 'kaldera':
      return `<svg viewBox="0 0 180 48" preserveAspectRatio="none" aria-hidden="true" class="world-art-svg">
        <defs><linearGradient id="gk" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#340624"/><stop offset="100%" stop-color="#b81b3a"/></linearGradient></defs>
        <rect width="180" height="48" fill="url(#gk)" />
        <polygon points="16,48 56,12 94,48" fill="#4f1224" />
        <polygon points="76,48 122,9 168,48" fill="#3a0d1c" />
        <polygon points="115,15 122,9 129,15" fill="#fdd600" />
        <polygon points="146,20 154,9 162,20 154,31" fill="${accent}" opacity="0.95" />
        <line x1="0" y1="41" x2="180" y2="41" stroke="#ff6b35" stroke-width="2.6" />
      </svg>`;
    case 'skyline':
      return `<svg viewBox="0 0 180 48" preserveAspectRatio="none" aria-hidden="true" class="world-art-svg">
        <defs><linearGradient id="gs" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0a1f78"/><stop offset="100%" stop-color="#1cb5ff"/></linearGradient></defs>
        <rect width="180" height="48" fill="url(#gs)" />
        <rect x="14" y="15" width="14" height="33" fill="#0d2361" />
        <rect x="34" y="8" width="16" height="40" fill="#173a99" />
        <rect x="58" y="19" width="18" height="29" fill="#112b73" />
        <rect x="128" y="10" width="16" height="38" fill="#173a99" />
        <rect x="150" y="16" width="14" height="32" fill="#0d2361" />
        <ellipse cx="102" cy="23" rx="23" ry="8" fill="none" stroke="#fdd600" stroke-width="2.2" />
        <line x1="0" y1="39" x2="180" y2="39" stroke="#00ccff" stroke-width="2.2" />
      </svg>`;
    case 'cavern':
      return `<svg viewBox="0 0 180 48" preserveAspectRatio="none" aria-hidden="true" class="world-art-svg">
        <defs><linearGradient id="gc" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0c154a"/><stop offset="100%" stop-color="#194a85"/></linearGradient></defs>
        <rect width="180" height="48" fill="url(#gc)" />
        <polygon points="18,0 28,17 38,0" fill="#2966a8" />
        <polygon points="62,0 69,15 76,0" fill="#00ccff" opacity="0.82" />
        <polygon points="120,0 130,18 140,0" fill="#fdd600" opacity="0.72" />
        <polygon points="94,48 106,15 118,48" fill="#00ccff" opacity="0.9" />
        <polygon points="140,48 151,21 162,48" fill="#8fffcb" opacity="0.88" />
        <line x1="0" y1="42" x2="180" y2="42" stroke="#00ccff" stroke-width="2.2" />
      </svg>`;
    case 'reef':
      return `<svg viewBox="0 0 180 48" preserveAspectRatio="none" aria-hidden="true" class="world-art-svg">
        <defs><linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#054194"/><stop offset="100%" stop-color="#28d0ff"/></linearGradient></defs>
        <rect width="180" height="48" fill="url(#gr)" />
        <circle cx="136" cy="14" r="7.5" fill="#fdd600" />
        <path d="M22 48 Q42 12 62 48" fill="none" stroke="#ff9824" stroke-width="4.5" />
        <polygon points="88,48 98,17 108,48" fill="#00e5ff" opacity="0.92" />
        <path d="M0 36 Q45 32 90 36 T180 36" fill="none" stroke="#ffffff" stroke-width="2" />
        <path d="M0 42 Q45 38 90 42 T180 42" fill="none" stroke="#fdd600" stroke-width="1.6" />
      </svg>`;
    case 'astral':
      return `<svg viewBox="0 0 180 48" preserveAspectRatio="none" aria-hidden="true" class="world-art-svg">
        <defs><linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#060830"/><stop offset="100%" stop-color="#231c78"/></linearGradient></defs>
        <rect width="180" height="48" fill="url(#ga)" />
        <circle cx="24" cy="11" r="1.4" fill="#ffffff" />
        <circle cx="52" cy="18" r="1.2" fill="#00ccff" />
        <circle cx="152" cy="12" r="1.6" fill="#fdd600" />
        <circle cx="104" cy="23" r="9.5" fill="#3a2fa8" />
        <ellipse cx="104" cy="23" rx="23" ry="6.5" transform="rotate(-14 104 23)" fill="none" stroke="#fdd600" stroke-width="2" />
        <ellipse cx="104" cy="23" rx="31" ry="9" transform="rotate(12 104 23)" fill="none" stroke="#00ccff" stroke-width="1.3" opacity="0.9" />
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
    return `<polygon points="${pts}" fill="none" stroke="rgba(0,204,255,0.28)" stroke-width="1" />`;
  });

  const spokes = titles.map((_, i) => {
    const ang = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    const x2 = (cx + Math.cos(ang) * maxR).toFixed(1);
    const y2 = (cy + Math.sin(ang) * maxR).toFixed(1);
    return `<line x1="${cx}" y1="${cy}" x2="${x2}" y2="${y2}" stroke="rgba(0,204,255,0.22)" stroke-width="1" />`;
  });

  const statRadii = values.map((v) => maxR * Math.max(0.18, Math.min(1, v / 10)));
  const statPts = polyAt(statRadii);

  const vertexNodes = statRadii.map((r, i) => {
    const ang = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    const vx = (cx + Math.cos(ang) * r).toFixed(1);
    const vy = (cy + Math.sin(ang) * r).toFixed(1);
    return `<circle cx="${vx}" cy="${vy}" r="3.1" fill="${light}" stroke="${accent}" stroke-width="1.4" />`;
  });

  const textLabels = titles.map((lbl, i) => {
    const ang = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    const lx = (cx + Math.cos(ang) * (maxR + 17)).toFixed(1);
    const ly = (cy + Math.sin(ang) * (maxR + 14) + 3).toFixed(1);
    return `<text x="${lx}" y="${ly}" text-anchor="middle" fill="#e6f7ff" font-size="8.5" font-weight="800" font-family="var(--font-ui)" letter-spacing="0.06em">${lbl.toUpperCase()} ${values[i]}</text>`;
  });

  return `<svg viewBox="0 0 220 172" class="stat-radar-svg" aria-hidden="true">
    ${rings.join('')}
    ${spokes.join('')}
    <polygon points="${statPts}" fill="${accent}" fill-opacity="0.34" stroke="${accent}" stroke-width="2.2" />
    ${vertexNodes.join('')}
    ${textLabels.join('')}
  </svg>`;
}

export function renderItemIcon(itemId: ItemId, color: string, size = 34): string {
  const gid = `it-${itemId}-${size}`;
  let body = '';
  switch (itemId) {
    case 'pelacak':
      body = `
        <circle cx="16" cy="16" r="11" fill="rgba(2,3,32,0.45)" stroke="url(#${gid}-g)" stroke-width="2.5" />
        <polygon points="16,4 23,19 16,15.5 9,19" fill="url(#${gid}-g)" stroke="#020320" stroke-width="1.3" stroke-linejoin="round" />
        <polygon points="16,6 19,14.5 16,13.5 13,14.5" fill="#ffffff" opacity="0.6" />
        <line x1="16" y1="1.5" x2="16" y2="7" stroke="#ffffff" stroke-width="2" />
        <line x1="16" y1="25" x2="16" y2="30.5" stroke="#ffffff" stroke-width="2" />
      `;
      break;
    case 'peluru_pantul':
      body = `
        <polygon points="16,3 27,12 23,27 9,27 5,12" fill="url(#${gid}-g)" stroke="#020320" stroke-width="1.6" stroke-linejoin="round" />
        <polygon points="16,7 22,13 19.5,22 12.5,22 10,13" fill="#ffffff" opacity="0.72" />
        <ellipse cx="14" cy="10" rx="3.2" ry="1.6" fill="#ffffff" opacity="0.85" />
      `;
      break;
    case 'ranjau':
      body = `
        <polygon points="16,3.5 29,26.5 3,26.5" fill="rgba(2,3,32,0.55)" stroke="url(#${gid}-g)" stroke-width="2.6" stroke-linejoin="round" />
        <polygon points="16,9 23.5,23.5 8.5,23.5" fill="url(#${gid}-g)" />
        <circle cx="16" cy="19" r="2.6" fill="#fff7b2" />
      `;
      break;
    case 'perisai':
      body = `
        <polygon points="16,2.5 28,8 25.5,22 16,29.5 6.5,22 4,8" fill="rgba(2,3,32,0.45)" stroke="url(#${gid}-g)" stroke-width="2.4" stroke-linejoin="round" />
        <polygon points="16,6.5 23.5,11 21.5,20 16,25.5 10.5,20 8.5,11" fill="url(#${gid}-g)" opacity="0.92" />
        <polygon points="16,6.5 23.5,11 16,15.5 8.5,11" fill="#ffffff" opacity="0.45" />
      `;
      break;
    case 'sprint':
      body = `
        <polygon points="3,7 16,16 3,25 8.5,25 21,16 8.5,7" fill="url(#${gid}-g)" stroke="#020320" stroke-width="1.4" stroke-linejoin="round" />
        <polygon points="13.5,7 26.5,16 13.5,25 18.5,25 30,16 18.5,7" fill="#fdd600" stroke="#020320" stroke-width="1.4" stroke-linejoin="round" />
        <polygon points="15,9.5 24,16 15,22.5 18,16" fill="#ffffff" opacity="0.65" />
      `;
      break;
    case 'gelombang_kejut':
      body = `
        <circle cx="16" cy="16" r="12.5" fill="none" stroke="url(#${gid}-g)" stroke-width="2.4" stroke-dasharray="4.5 3" />
        <circle cx="16" cy="16" r="8" fill="rgba(2,3,32,0.5)" stroke="${color}" stroke-width="2.4" />
        <polygon points="16,9.5 22.5,16 16,22.5 9.5,16" fill="#fdd600" stroke="#020320" stroke-width="1.2" />
        <circle cx="16" cy="16" r="2.2" fill="#ffffff" />
      `;
      break;
    case 'kait_tarik':
      body = `
        <line x1="4.5" y1="27.5" x2="18.5" y2="13.5" stroke="#fdd600" stroke-width="3.2" stroke-linecap="round" />
        <polygon points="28.5,3.5 20.5,21.5 16,16 10.5,11.5" fill="url(#${gid}-g)" stroke="#020320" stroke-width="1.5" stroke-linejoin="round" />
        <polygon points="26.5,5.5 20.5,16.5 16,12" fill="#ffffff" opacity="0.65" />
      `;
      break;
    case 'jangkar_gravitasi':
      body = `
        <ellipse cx="16" cy="20.5" rx="12.5" ry="5.5" fill="rgba(2,3,32,0.45)" stroke="url(#${gid}-g)" stroke-width="2.6" />
        <polygon points="16,2.5 22,14 16,21.5 10,14" fill="#ffffff" stroke="#020320" stroke-width="1.4" stroke-linejoin="round" />
        <polygon points="16,5 19.5,13 16,17.5" fill="${color}" opacity="0.85" />
      `;
      break;
    case 'cermin_prisma':
      body = `
        <polygon points="16,2.5 28,16 16,29.5 4,16" fill="rgba(2,3,32,0.45)" stroke="url(#${gid}-g)" stroke-width="2.4" stroke-linejoin="round" />
        <polygon points="16,6.5 23.5,16 16,25.5 8.5,16" fill="url(#${gid}-g)" opacity="0.92" />
        <polygon points="16,6.5 23.5,16 16,16 8.5,16" fill="#ffffff" opacity="0.6" />
        <line x1="9.5" y1="9.5" x2="22.5" y2="22.5" stroke="#ffffff" stroke-width="1.8" />
      `;
      break;
    case 'magnet_fragmen':
      body = `
        <path d="M8 6.5v10a8 8 0 0 0 16 0V6.5" fill="none" stroke="#020320" stroke-width="6.2" stroke-linecap="square" />
        <path d="M8 6.5v10a8 8 0 0 0 16 0V6.5" fill="none" stroke="url(#${gid}-g)" stroke-width="4.2" stroke-linecap="square" />
        <rect x="4.5" y="3.5" width="7" height="4.5" rx="1" fill="#fdd600" stroke="#020320" stroke-width="1.1" />
        <rect x="20.5" y="3.5" width="7" height="4.5" rx="1" fill="#fdd600" stroke="#020320" stroke-width="1.1" />
      `;
      break;
    case 'kabut_spektrum':
      body = `
        <polygon points="7,12 16,5 25,12 22.5,22 9.5,22" fill="url(#${gid}-g)" opacity="0.82" stroke="#020320" stroke-width="1.3" />
        <line x1="4.5" y1="15" x2="27.5" y2="15" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" />
        <line x1="7.5" y1="21.5" x2="24.5" y2="21.5" stroke="${color}" stroke-width="2.6" stroke-linecap="round" />
      `;
      break;
    case 'petir_dimensi':
      body = `
        <polygon points="18.5,1.5 7,17 15,17 11.5,30.5 25,13 17,13" fill="url(#${gid}-g)" stroke="#020320" stroke-width="1.5" stroke-linejoin="round" />
        <polygon points="17.5,5.5 11,15 15.5,15 13.8,24 21,14 17,14" fill="#fff49a" />
      `;
      break;
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true">
    <defs>
      <linearGradient id="${gid}-g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95" />
        <stop offset="38%" stop-color="${color}" />
        <stop offset="100%" stop-color="${color}" />
      </linearGradient>
    </defs>
    ${body}
  </svg>`;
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
      path = `<polygon points="12,2 21,9 21,21 17,21 17,11 12,7 7,11 7,21 3,21 3,9" fill="${color}"/><polygon points="12,10 15,15 12,20 9,15" fill="#fdd600"/>`;
      break;
    case 'driver':
      path = `<circle cx="12" cy="8" r="4" fill="${color}"/><path d="M5 20c0-3.8 3.1-6 7-6s7 2.2 7 6" fill="${color}"/>`;
      break;
    case 'kart':
      path = `<polygon points="3,14 8,9 17,9 21,14 21,17 3,17" fill="${color}"/><circle cx="7" cy="18" r="2.3" fill="#fdd600"/><circle cx="17" cy="18" r="2.3" fill="#fdd600"/>`;
      break;
    case 'world':
      path = `<polygon points="12,3 22,19 2,19" fill="${color}" opacity="0.9"/><polygon points="16,9 22,19 10,19" fill="#fdd600" opacity="0.65"/>`;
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
