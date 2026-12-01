import { DIMENSIONS } from '../data/dimensions';
import type { DimensionId, ItemId, LensId } from '../game/types';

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
  | 'ability';

export function renderDimensionIcon(dimId: DimensionId, color: string, size = 16): string {
  const def = DIMENSIONS[dimId];
  return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true" style="flex-shrink:0;">
    <polygon points="${def.iconPoints}" fill="${color}" />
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
      path = `<polygon points="12,2 15,9 22,12 15,15 12,22 9,15 2,12 9,9" fill="${color}"/>`;
      break;
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" style="flex-shrink:0;vertical-align:middle;">${path}</svg>`;
}
