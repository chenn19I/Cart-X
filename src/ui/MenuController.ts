import {
  getModelThumbUrl,
  RACER_PORTRAIT_ASSETS,
  UI_ASSETS,
  VEHICLE_THUMB_ASSETS,
  WHEEL_THUMB_ASSETS,
  WING_THUMB_ASSETS,
  WORLD_ART_ASSETS,
} from '../data/assets';
import {
  CHARACTER_LIST,
  CHARACTERS,
  TRIM_PALETTE_LIST,
  TRIM_PALETTES,
  WHEEL_PART_LIST,
  WING_PART_LIST,
} from '../data/characters';
import {
  DEFAULT_CC0_CHARACTER_MODELS,
  DEFAULT_CC0_KART_MODELS,
  DEFAULT_CC0_TIRE_MODELS,
} from '../data/cc0Defaults';
import { ALL_PLAYABLE_DIMENSIONS, DIMENSIONS } from '../data/dimensions';
import { t } from '../data/i18n';
import { LENS_UPGRADE_COST, LENSES_BY_SLOT } from '../data/lenses';
import { GRAND_PRIX_CUPS, TRACK_LIST } from '../data/tracks';
import { computeVehicleStats, DEFAULT_VEHICLE_ID, VEHICLE_LIST, VEHICLES } from '../data/vehicles';
import { ELEVENLABS_VOICES, GEMINI_VOICES } from '../game/commentator';
import type { RaceFinishSummary, ShowcaseOptions } from '../game/engine';
import { getConnectedGamepadCount } from '../game/gamepad';
import type { ShowroomAction } from '../game/meshes';
import {
  CustomModelSlot,
  ModelAssetEntry,
  ModelCategory,
  modelLibrary,
} from '../game/modelLoader';
import { saveProgress, tryUpgradeLens } from '../game/storage';
import type {
  AiDifficulty,
  CharacterId,
  CommentatorProvider,
  CupId,
  DimensionId,
  GameMode,
  LensId,
  LensSlot,
  PlayerProgress,
  QualityPreset,
  RaceConfig,
  TrackId,
  TrimPaletteId,
  VehicleArchetypeId,
  VehicleId,
  VehicleStats,
  WheelPartId,
  WingPartId,
} from '../game/types';
import {
  renderDimensionIcon,
  renderLensIcon,
  renderUiIcon,
  renderWarpdriftLogoSvg,
  UiIconName,
} from './icons';

export interface MenuCallbacks {
  onShowcaseChanged: (opts: ShowcaseOptions) => void;
  onUiClick?: (kind: 'select' | 'tab' | 'start') => void;
  onSettingsChanged: () => void;
  onTestCommentator?: () => string;
  getCommentatorStatus?: () => string;
  onStartRace: (config: RaceConfig) => void;
  onResumeRace: () => void;
  onRestartRace: () => void;
  onReturnToMenu: () => void;
}

type ShowroomCategory = 'view' | 'driver' | 'vehicle' | 'parts' | 'dim' | 'action';

const MODE_ICON_MAP: Record<GameMode, UiIconName> = {
  grand_prix: 'trophy',
  quick_race: 'flag',
  time_attack: 'timer',
  split_screen: 'split',
  fragmen_rush: 'gem',
  gate_dash: 'gate',
};

export class MenuController {
  private root: HTMLElement;
  private progress: PlayerProgress;
  private callbacks: MenuCallbacks;

  private menuTab: 'race' | 'driver' | 'vehicle' | 'lensa' = 'race';
  private selectedMode: GameMode = 'quick_race';
  private selectedCup: CupId = 'prism_cup';
  private selectedTrack: TrackId = 'lembah_prisma';
  private selectedDifficulty: AiDifficulty = 'normal';
  private selectedP1: CharacterId = 'ratri';
  private selectedP2: CharacterId = 'kirana';
  private selectedVehicle: VehicleId = DEFAULT_VEHICLE_ID;
  private vehicleFilter: VehicleArchetypeId | 'all' = 'all';
  private selectedLabDim: DimensionId = 'kawah';

  private showroomView: 'kart' | 'track' = 'kart';
  private showroomCategory: ShowroomCategory = 'vehicle';
  private showroomDim: DimensionId = 'base';
  private showroomAction: ShowroomAction = 'idle';
  private garageAction: ShowroomAction = 'idle';
  private garageDim: DimensionId = 'base';

  private showAccessibilityModal = false;
  private showControlsModal = false;
  private showModelsModal = false;
  private modelsFilter: ModelCategory | 'all' = 'all';
  private lastModelsModalKey = '';
  private pendingUploadSlot: CustomModelSlot = 'kart';
  private unsubModels: (() => void) | null = null;
  private viewState: 'menu' | 'showroom' | 'hidden' | 'paused' | 'results' = 'menu';
  private lastSummary: RaceFinishSummary | null = null;

  constructor(root: HTMLElement, progress: PlayerProgress, callbacks: MenuCallbacks) {
    this.root = root;
    this.progress = progress;
    this.callbacks = callbacks;
    this.selectedVehicle = progress.vehicleId ?? CHARACTERS[this.selectedP1].defaultVehicle;
    this.applyBodyAccessibilityAttrs();
    this.unsubModels = modelLibrary.subscribe(() => {
      if (!this.showModelsModal) return;
      const nextKey = `${modelLibrary.getEntries().length}:${JSON.stringify(modelLibrary.getActiveOverrides())}`;
      if (nextKey !== this.lastModelsModalKey) {
        this.lastModelsModalKey = nextKey;
        this.render();
      }
    });
    window.addEventListener('keydown', this.handleEscapeModal);
    window.addEventListener('gamepadconnected', this.handleGamepadChange);
    window.addEventListener('gamepaddisconnected', this.handleGamepadChange);
    this.render();
  }

  private handleGamepadChange = (): void => {
    if (this.viewState === 'menu') {
      this.render();
    }
  };

  private handleEscapeModal = (e: KeyboardEvent): void => {
    if (e.code === 'Escape' && (this.showAccessibilityModal || this.showControlsModal || this.showModelsModal)) {
      e.stopImmediatePropagation();
      this.showAccessibilityModal = false;
      this.showControlsModal = false;
      this.showModelsModal = false;
      this.render();
    }
  };

  private formatDurationMMSS(sec: number): string {
    const safe = Math.max(0, sec);
    if (safe < 60) return `${safe.toFixed(2)}s`;
    const mins = Math.floor(safe / 60);
    const rem = (safe - mins * 60).toFixed(2).padStart(5, '0');
    return `${mins}:${rem}`;
  }

  openModelsModal(): void {
    this.showModelsModal = true;
    this.lastModelsModalKey = `${modelLibrary.getEntries().length}:${JSON.stringify(modelLibrary.getActiveOverrides())}`;
    void modelLibrary.init();
    this.render();
  }

  openAccessibilityModal(): void {
    this.showAccessibilityModal = true;
    this.render();
  }

  applyBodyAccessibilityAttrs(): void {
    const s = this.progress.settings;
    document.body.dataset.highContrast = String(s.highContrast);
    document.body.dataset.colorblind = String(s.colorblindMode);
    document.body.dataset.reducedMotion = String(s.reducedMotion);
    document.documentElement.style.setProperty('--hud-scale', String(s.hudScale));
  }

  showMenu(): void {
    this.viewState = 'menu';
    this.lastSummary = null;
    this.showAccessibilityModal = false;
    this.showControlsModal = false;
    this.showModelsModal = false;
    this.notifyPreview();
    this.render();
  }

  enterShowroom(opts?: Partial<ShowcaseOptions>): void {
    if (opts?.view) {
      this.showroomView = opts.view;
      if (opts.view === 'track') this.showroomCategory = 'view';
    }
    if (opts?.charId) this.selectedP1 = opts.charId;
    if (opts?.vehicleId) this.selectedVehicle = opts.vehicleId;
    if (opts?.dimId) this.showroomDim = opts.dimId;
    if (opts?.trackId) this.selectedTrack = opts.trackId;
    if (opts?.action) this.showroomAction = opts.action;
    if (opts?.rig) {
      this.progress.rig = { ...opts.rig };
    }
    this.viewState = 'showroom';
    this.notifyPreview();
    this.render();
  }

  hideAll(): void {
    this.viewState = 'hidden';
    this.render();
  }

  showPause(): void {
    this.viewState = 'paused';
    this.render();
  }

  showResults(summary: RaceFinishSummary): void {
    this.viewState = 'results';
    this.lastSummary = summary;
    this.render();
  }

  private notifyPreview(): void {
    if (this.viewState === 'showroom') {
      this.callbacks.onShowcaseChanged({
        view: this.showroomView,
        charId: this.selectedP1,
        vehicleId: this.selectedVehicle,
        dimId: this.showroomDim,
        trackId: this.selectedTrack,
        action: this.showroomAction,
        rig: this.progress.rig,
        garageFramed: false,
      });
    } else {
      const previewDim: DimensionId = this.selectedMode === 'time_attack' ? this.selectedLabDim : this.garageDim;
      this.callbacks.onShowcaseChanged({
        view: 'kart',
        charId: this.selectedP1,
        vehicleId: this.selectedVehicle,
        dimId: previewDim,
        trackId: this.selectedTrack,
        action: this.garageAction,
        rig: this.progress.rig,
        garageFramed: true,
      });
    }
  }

  private buildRaceConfig(
    trackOverride?: TrackId,
    gpScores?: Record<string, number>,
    gpRaceIdx = 0,
    cupOverride?: CupId,
  ): RaceConfig {
    const activeCup = cupOverride ?? this.selectedCup;
    const cupTracks = GRAND_PRIX_CUPS[activeCup];
    return {
      mode: this.selectedMode,
      trackId: trackOverride ?? (this.selectedMode === 'grand_prix' ? cupTracks[0] : this.selectedTrack),
      cupId: this.selectedMode === 'grand_prix' ? activeCup : undefined,
      difficulty: this.selectedDifficulty,
      p1Character: this.selectedP1,
      p2Character: this.selectedP2,
      p1Vehicle: this.selectedVehicle,
      p2Vehicle: CHARACTERS[this.selectedP2].defaultVehicle,
      rig: { ...this.progress.rig },
      labDimension: this.selectedLabDim,
      laps: 3,
      gpRaceIndex: gpRaceIdx,
      gpScores,
    };
  }

  private renderTitleBlock(icon: UiIconName, title: string, watermark: string): string {
    return `
      <div class="cw-title-block">
        <span class="cw-title-bg">${renderUiIcon(icon, 14, '#00ccff')} <span>${title}</span></span>
        <span class="cw-title-watermark" aria-hidden="true">${watermark}</span>
      </div>
    `;
  }

  private renderArcadeStatBars(stats: VehicleStats, tr: ReturnType<typeof t>): string {
    const rows: { key: keyof VehicleStats; label: string; val: number }[] = [
      { key: 'speed', label: tr.statLabels.speed, val: stats.speed },
      { key: 'accel', label: tr.statLabels.accel, val: stats.accel },
      { key: 'handling', label: tr.statLabels.handling, val: stats.handling },
      { key: 'power', label: tr.statLabels.power, val: stats.power },
      { key: 'boost', label: tr.statLabels.boost, val: stats.boost },
    ];
    return `
      <div class="cw-stat-bars">
        ${rows
          .map(
            (r) => `
          <div class="cw-stat-row">
            <span class="cw-stat-label">${r.label}</span>
            <div class="cw-stat-pips" aria-label="${r.label}: ${r.val}/10">
              ${Array.from({ length: 10 }, (_, idx) => {
                const filled = idx < r.val;
                const peak = filled && idx >= 7;
                return `<span class="cw-stat-pip ${filled ? 'filled' : ''} ${peak ? 'peak' : ''}"></span>`;
              }).join('')}
            </div>
            <span class="cw-stat-val">${r.val}</span>
          </div>
        `,
          )
          .join('')}
      </div>
    `;
  }

  private render(): void {
    const tr = t('en');
    const activeChar = CHARACTERS[this.selectedP1];
    const activeVeh = VEHICLES[this.selectedVehicle] ?? VEHICLES[DEFAULT_VEHICLE_ID];
    document.documentElement.style.setProperty('--char-accent', activeChar.primaryColor);
    document.documentElement.style.setProperty('--veh-accent', activeVeh.accentColor);

    if (this.viewState === 'hidden') {
      this.root.innerHTML = '';
      return;
    }

    if (this.viewState === 'paused') {
      this.root.innerHTML = `
        <div class="results-backdrop">
          <div class="modal-box cw-frame">
            ${this.renderTitleBlock('flag', tr.pause.title, 'PAUSED')}
            <div style="display:flex;flex-direction:column;gap:10px;margin-top:4px;">
              <button class="cw-btn cw-btn-cta" data-act="resume">${tr.pause.resume}</button>
              <button class="cw-btn cw-btn-yellow" data-act="restart">${tr.pause.restart}</button>
              <button class="cw-btn" data-act="open-a11y">${renderUiIcon('a11y', 15)} ${tr.accessibility}</button>
              <button class="cw-btn" data-act="quit">${tr.pause.quit}</button>
            </div>
          </div>
          ${this.showAccessibilityModal ? this.renderA11yModalHtml() : ''}
        </div>
      `;
      this.bindEvents();
      return;
    }

    if (this.viewState === 'results' && this.lastSummary) {
      const s = this.lastSummary;
      const cupId = s.config.cupId ?? 'prism_cup';
      const cupTracks = GRAND_PRIX_CUPS[cupId];
      const gpIdx = s.config.gpRaceIndex ?? 0;
      const nextTrackId =
        s.config.mode === 'grand_prix' && gpIdx < cupTracks.length - 1
          ? cupTracks[gpIdx + 1]
          : null;
      const bestLapStr = s.bestLapSec > 0 ? this.formatDurationMMSS(s.bestLapSec) : '--';

      this.root.innerHTML = `
        <div class="results-backdrop">
          <div class="results-box cw-frame">
            <div class="results-hero-banner">
              <img src="${UI_ASSETS.heroKeyArt}" alt="CrossWorlds Championship" />
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
              <div>
                <h2 class="display-font" style="font-size:1.75rem;font-weight:900;letter-spacing:0.06em;color:#ffffff;">
                  ${s.gpTotals ? tr.results.gpTitle : tr.results.title}
                </h2>
                <div class="choice-desc">
                  ${tr.modes[s.config.mode].name} · ${tr.tracks[s.config.trackId].name}
                </div>
              </div>
              <div class="pill-badge mono">
                ${renderUiIcon('lumen', 14, '#fdd600')}
                <span>+${s.earnedLumen} ${tr.lumen} (${this.progress.lumen})</span>
              </div>
            </div>

            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <div class="pill-badge mono">${tr.results.bestLap}: ${bestLapStr} ${s.isNewRecord ? `${renderUiIcon('star', 13, '#fdd600')} ` + tr.results.newRecord : ''}</div>
            </div>

            <div>
              ${this.renderTitleBlock('podium', tr.podiumTitle, 'PODIUM')}
              <div class="podium-grid">
                ${[0, 1, 2]
                  .map((pIdx) => {
                    const pr = s.standings[pIdx];
                    if (!pr) return '';
                    const pc = CHARACTERS[pr.characterId];
                    const pv = VEHICLES[pr.vehicleId ?? pc.defaultVehicle];
                    return `
                      <div class="podium-col p${pIdx + 1}">
                        <div class="display-font" style="font-size:1.15rem;font-weight:900;color:${pIdx === 0 ? '#fdd600' : pIdx === 1 ? '#00ccff' : '#fe8d00'};">#${pIdx + 1}</div>
                        <div class="racer-portrait-frame podium">
                          <img class="racer-portrait-img" src="${RACER_PORTRAIT_ASSETS[pr.characterId]}" alt="${tr.characters[pr.characterId].name}" />
                        </div>
                        <div class="display-font" style="font-size:0.95rem;font-weight:900;text-align:center;">${tr.characters[pr.characterId].name}</div>
                        <div class="choice-desc" style="margin:0;text-align:center;">${pv ? tr.vehicles[pv.id].name : ''}</div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            </div>

            <table class="standings-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>${tr.results.racer}</th>
                  <th>${
                    s.config.mode === 'fragmen_rush'
                      ? tr.hud.fragmen
                      : s.config.mode === 'gate_dash'
                        ? tr.hud.gatesLabel
                        : tr.results.timeCol
                  }</th>
                  ${s.gpTotals ? `<th>${tr.results.gpPoints}</th>` : ''}
                </tr>
              </thead>
              <tbody>
                ${s.standings
                  .map((r, i) => {
                    const gpPts = s.gpTotals?.find((g) => g.characterId === r.characterId)?.points;
                    return `
                      <tr class="${r.isHuman ? 'is-human' : ''}">
                        <td class="mono">${i + 1}</td>
                        <td>${r.name}</td>
                        <td class="mono">${
                          s.config.mode === 'fragmen_rush'
                            ? `${r.scoreFragmen}`
                            : s.config.mode === 'gate_dash'
                              ? `${r.gateDashScore ?? 0}`
                              : this.formatDurationMMSS(r.finishTimeSec)
                        }</td>
                        ${s.gpTotals ? `<td class="mono">${gpPts ?? 0} ${tr.results.pointsUnit}</td>` : ''}
                      </tr>
                    `;
                  })
                  .join('')}
              </tbody>
            </table>

            <div>
              ${this.renderTitleBlock('spark', tr.results.telemetryTitle, 'TELEMETRY')}
              <div class="telemetry-grid">
                <div class="tele-cell">Mini-Turbo 1: <b class="mono">${
                  s.telemetry.firstMiniTurboSec !== null ? s.telemetry.firstMiniTurboSec.toFixed(1) + 's' : '--'
                }</b></div>
                <div class="tele-cell">Seam Graze: <b class="mono">${s.telemetry.seamGrazeCount}×</b></div>
                <div class="tele-cell">Air Tricks: <b class="mono">${s.telemetry.airTrickCount}×</b></div>
                <div class="tele-cell">Prism Burst (Gate): <b class="mono">${s.telemetry.gateConversions}×</b></div>
                <div class="tele-cell">Max Hold Item: <b class="mono">${s.telemetry.itemHoldMaxSec.toFixed(1)}s</b></div>
                <div class="tele-cell">${tr.results.stalePopLabel}: <b class="mono">${s.telemetry.staleAutoPops}×</b></div>
              </div>
            </div>

            <div style="display:flex;gap:12px;justify-content:flex-end;flex-wrap:wrap;margin-top:4px;">
              <button class="cw-btn" data-act="back-menu">${tr.results.backToMenu}</button>
              <button class="cw-btn cw-btn-yellow" data-act="play-again">${tr.results.playAgain}</button>
              ${
                nextTrackId
                  ? `<button class="cw-btn cw-btn-cta" data-act="gp-next">${tr.results.nextRacePrefix}: ${tr.tracks[nextTrackId].name}</button>`
                  : ''
              }
            </div>
          </div>
        </div>
      `;
      this.bindEvents();
      return;
    }

    if (this.viewState === 'showroom') {
      this.root.innerHTML = this.renderShowroomHtml(tr);
      this.bindEvents();
      return;
    }

    // MAIN GARAGE — CROSSWORLDS OVERDRIVE 4-TAB SHELL
    const activeStats = computeVehicleStats(activeVeh.id, this.progress.rig);
    const activeLoadout = this.progress.loadouts[this.progress.activeLoadoutIndex];
    const recordKey = `${this.selectedTrack}_${this.selectedMode === 'time_attack' ? this.selectedLabDim : 'base'}`;
    const bestMs = this.progress.bestLaps[recordKey];
    const stageActions: ShowroomAction[] = ['idle', 'drift', 'boost', 'glider', 'trick', 'ability'];
    const stageDims: DimensionId[] = ['base', 'kawah', 'glasir', 'lumut', 'hampa', 'sirkuit'];

    this.root.innerHTML = `
      <div class="menu-shell">
        <div class="menu-topbar">
          <div class="brand-wrap">
            ${renderWarpdriftLogoSvg()}
          </div>
          <div class="topbar-actions">
            ${
              getConnectedGamepadCount() > 0
                ? `<div class="gamepad-badge">${renderUiIcon('gamepad', 14, '#00ccff')}<span>${tr.gamepadConnected}</span></div>`
                : ''
            }
            <div class="pill-badge mono">
              ${renderUiIcon('lumen', 14, '#fdd600')}
              <span>${this.progress.lumen} ${tr.lumen}</span>
            </div>
            <button class="cw-btn cw-btn-yellow" data-act="open-showroom">${renderUiIcon('showroom', 15, '#020320')} ${tr.showroomBtn}</button>
            <button class="cw-btn" data-act="open-models">${renderUiIcon('kart', 14)} ${tr.modelsBtn}</button>
            <button class="cw-btn" data-act="open-controls">${renderUiIcon('controls', 14)} ${tr.controls}</button>
            <button class="cw-btn" data-act="open-a11y">${renderUiIcon('a11y', 14)} ${tr.accessibility}</button>
          </div>
        </div>

        <div class="menu-body">
          <div class="menu-dock-left">
            <div class="menu-tabs-4" role="tablist">
              <button class="tab-btn ${this.menuTab === 'race' ? 'active' : ''}" role="tab" aria-selected="${this.menuTab === 'race'}" data-tab="race">
                ${renderUiIcon('world', 13)} ${tr.tabs.race}
              </button>
              <button class="tab-btn ${this.menuTab === 'driver' ? 'active' : ''}" role="tab" aria-selected="${this.menuTab === 'driver'}" data-tab="driver">
                ${renderUiIcon('driver', 13)} ${tr.tabs.driver}
              </button>
              <button class="tab-btn ${this.menuTab === 'vehicle' ? 'active' : ''}" role="tab" aria-selected="${this.menuTab === 'vehicle'}" data-tab="vehicle">
                ${renderUiIcon('kart', 13)} ${tr.tabs.vehicle}
              </button>
              <button class="tab-btn ${this.menuTab === 'lensa' ? 'active' : ''}" role="tab" aria-selected="${this.menuTab === 'lensa'}" data-tab="lensa">
                ${renderUiIcon('gem', 13)} ${tr.tabs.lensa}
              </button>
            </div>

            ${this.menuTab === 'race' ? this.renderRaceTabHtml(tr, bestMs) : ''}
            ${this.menuTab === 'driver' ? this.renderDriverTabHtml(tr) : ''}
            ${this.menuTab === 'vehicle' ? this.renderVehicleTabHtml(tr) : ''}
            ${this.menuTab === 'lensa' ? this.renderLensaTabHtml(tr, activeLoadout) : ''}
          </div>

          <!-- Slim Right Hero Column leaving center viewport wide open for the 3D Machine -->
          <div class="hero-right-cta">
            <div class="hero-dossier cw-frame">
              <div class="hero-dossier-head">
                <div class="racer-portrait-frame hero">
                  <img class="racer-portrait-img" src="${RACER_PORTRAIT_ASSETS[activeChar.id]}" alt="${tr.characters[activeChar.id].name}" />
                </div>
                <div style="min-width:0;flex:1;">
                  <div class="display-font" style="font-size:1.22rem;font-weight:900;line-height:1.1;">
                    ${tr.characters[activeChar.id].name} <span style="color:#fdd600;">×</span> ${tr.vehicles[activeVeh.id].name}
                  </div>
                  <div style="margin-top:4px;display:flex;align-items:center;gap:6px;">
                    <span class="biome-tag">${tr.archetypes[activeVeh.archetype]}</span>
                    <span class="choice-desc" style="margin:0;">${tr.characters[activeChar.id].callsign}</span>
                  </div>
                </div>
              </div>
              <div class="ability-card-highlight">
                <div style="display:flex;align-items:center;gap:6px;font-size:0.78rem;font-weight:900;color:#fdd600;">
                  ${renderUiIcon('ability', 13, '#fdd600')}
                  <span>${tr.vehicles[activeVeh.id].abilityName}</span>
                </div>
                <div class="choice-desc" style="color:#ffffff;margin-top:2px;">${tr.vehicles[activeVeh.id].abilityDesc}</div>
              </div>
              ${this.renderArcadeStatBars(activeStats, tr)}
            </div>

            <button class="cw-btn cw-btn-cta btn-launch" data-act="start-race">
              <span class="cta-chevrons" aria-hidden="true">&gt;&gt;</span>
              <span>${tr.play}</span>
              <span class="cta-chevrons" aria-hidden="true">&gt;&gt;</span>
            </button>
          </div>
        </div>

        <div class="garage-stage-floating cw-frame">
          <span class="section-label" style="margin:0 4px 0 0;font-size:0.70rem;">${tr.liveStageLabel}</span>
          ${stageActions
            .map(
              (act) => `
            <button class="stage-pill-btn ${this.garageAction === act ? 'active' : ''}" data-garage-action="${act}">
              ${tr.poses[act]}
            </button>
          `,
            )
            .join('')}
          <span style="width:1px;height:14px;background:rgba(0,204,255,0.35);margin:0 3px;"></span>
          ${stageDims
            .map(
              (d) => `
            <button
              class="stage-dim-dot ${this.garageDim === d ? 'active' : ''}"
              title="${tr.dimensions[d].name}"
              aria-label="${tr.dimensions[d].name}"
              style="background:${DIMENSIONS[d].palette.accent};"
              data-garage-dim="${d}"
            ></button>
          `,
            )
            .join('')}
        </div>
      </div>

      ${this.showAccessibilityModal ? this.renderA11yModalHtml() : ''}
      ${this.showControlsModal ? this.renderControlsModalHtml() : ''}
      ${this.showModelsModal ? this.renderModelsModalHtml() : ''}
    `;

    this.bindEvents();
  }

  private renderShowroomHtml(tr: ReturnType<typeof t>): string {
    const dims: DimensionId[] = ['base', ...ALL_PLAYABLE_DIMENSIONS];
    const actions: ShowroomAction[] = ['idle', 'drift', 'boost', 'glider', 'trick', 'ability'];
    const categories: ShowroomCategory[] = ['view', 'driver', 'vehicle', 'parts', 'dim', 'action'];

    let activeChips = '';
    switch (this.showroomCategory) {
      case 'view':
        activeChips = `
          <button class="cw-btn ${this.showroomView === 'kart' ? 'cw-btn-yellow' : ''}" data-showroom-view="kart">${renderUiIcon('showroom', 13)} ${tr.showroomKartView}</button>
          ${TRACK_LIST.map(
            (tk) => `
            <button class="cw-btn ${this.showroomView === 'track' && this.selectedTrack === tk.id ? 'cw-btn-yellow' : ''}" data-showroom-track="${tk.id}">
              ${tr.showroomFlyover}: ${tr.tracks[tk.id].name}
            </button>
          `,
          ).join('')}
        `;
        break;
      case 'driver':
        activeChips = CHARACTER_LIST.map(
          (c) => `
          <button class="cw-btn ${this.selectedP1 === c.id ? 'cw-btn-yellow' : ''}" style="border-left:4px solid ${c.primaryColor};padding:5px 11px;font-size:0.82rem;" data-showroom-char="${c.id}">
            ${tr.characters[c.id].name}
          </button>
        `,
        ).join('');
        break;
      case 'vehicle':
        activeChips = VEHICLE_LIST.map(
          (v) => `
          <button class="cw-btn ${this.selectedVehicle === v.id ? 'cw-btn-yellow' : ''}" style="border-left:4px solid ${v.accentColor};padding:5px 10px;font-size:0.78rem;" data-showroom-vehicle="${v.id}">
            ${tr.vehicles[v.id].name}
          </button>
        `,
        ).join('');
        break;
      case 'parts':
        activeChips = `
          ${WHEEL_PART_LIST.map(
            (w) => `
            <button class="cw-btn ${this.progress.rig.wheels === w ? 'cw-btn-yellow' : ''}" style="padding:5px 10px;font-size:0.78rem;" data-rig-wheels="${w}">
              ${renderUiIcon('wheel', 12)} ${tr.wheels[w].name}
            </button>
          `,
          ).join('')}
          ${WING_PART_LIST.map(
            (w) => `
            <button class="cw-btn ${this.progress.rig.wing === w ? 'cw-btn-yellow' : ''}" style="padding:5px 10px;font-size:0.78rem;" data-rig-wing="${w}">
              ${renderUiIcon('wing', 12)} ${tr.wings[w].name}
            </button>
          `,
          ).join('')}
          ${TRIM_PALETTE_LIST.map(
            (tm) => `
            <button class="cw-btn ${this.progress.rig.trim === tm ? 'cw-btn-yellow' : ''}" style="padding:5px 10px;font-size:0.78rem;" data-rig-trim="${tm}">
              <span class="swatch-dot" style="background:${TRIM_PALETTES[tm].swatch}"></span> ${tr.trims[tm]}
            </button>
          `,
          ).join('')}
        `;
        break;
      case 'dim':
        activeChips = dims
          .map(
            (d) => `
          <button class="cw-btn ${this.showroomDim === d ? 'cw-btn-yellow' : ''}" style="border-left:4px solid ${DIMENSIONS[d].palette.accent};padding:5px 11px;" data-showroom-dim="${d}">
            ${renderDimensionIcon(d, DIMENSIONS[d].palette.accent, 13)} ${tr.dimensions[d].name}
          </button>
        `,
          )
          .join('');
        break;
      case 'action':
        activeChips = actions
          .map(
            (a) => `
          <button class="cw-btn ${this.showroomAction === a ? 'cw-btn-yellow' : ''}" style="padding:5px 12px;font-size:0.82rem;" data-showroom-action="${a}">
            ${a === 'ability' ? tr.showroomAbilityAction : tr.poses[a]}
          </button>
        `,
          )
          .join('');
        break;
    }

    return `
      <div class="showroom-shell">
        <div class="menu-topbar showroom-topbar">
          <div class="brand-wrap">
            ${renderWarpdriftLogoSvg()}
            <div class="brand-sub">${tr.showroomHint}</div>
          </div>
          <div class="topbar-actions">
            <button class="cw-btn" data-act="close-showroom">${renderUiIcon('back', 14)} ${tr.showroomBack}</button>
            <button class="cw-btn cw-btn-cta" data-act="start-race">${tr.play} ${renderUiIcon('play', 14, '#ffffff')}</button>
          </div>
        </div>

        <!-- Minimal single-category dock leaves > 80% of 3D viewport unobstructed -->
        <div class="showroom-dock cw-frame">
          <div class="showroom-cats">
            ${categories
              .map(
                (cat) => `
              <button class="cw-btn ${this.showroomCategory === cat ? 'active' : ''}" style="padding:5px 13px;font-size:0.82rem;" data-showroom-cat="${cat}">
                ${tr.showroomCats[cat]}
              </button>
            `,
              )
              .join('')}
          </div>
          <div class="showroom-chips">${activeChips}</div>
        </div>
      </div>
    `;
  }

  private renderRaceTabHtml(tr: ReturnType<typeof t>, bestMs: number | undefined): string {
    return `
      <div class="menu-card cw-frame">
        ${this.renderTitleBlock('flag', tr.selectMode, 'MODES')}
        <div class="grid-2">
          ${(['quick_race', 'grand_prix', 'time_attack', 'split_screen', 'fragmen_rush', 'gate_dash'] as GameMode[])
            .map(
              (m) => `
            <button class="choice-card ${this.selectedMode === m ? 'selected' : ''}" data-mode="${m}">
              <div class="choice-title">
                <span>${tr.modes[m].name}</span>
                ${renderUiIcon(MODE_ICON_MAP[m], 14, '#00ccff')}
              </div>
            </button>
          `,
            )
            .join('')}
        </div>
        ${
          this.selectedMode === 'grand_prix'
            ? `<div class="section-label" style="margin-top:6px;">${renderUiIcon('trophy', 13, '#fdd600')} ${tr.selectCup}</div>
               <div class="cup-pills">
                 ${(['prism_cup', 'horizon_cup'] as CupId[])
                   .map(
                     (cup) => `
                   <button class="choice-card ${this.selectedCup === cup ? 'selected' : ''}" data-cup="${cup}">
                     <div class="choice-title">${tr.cups[cup].name}</div>
                     <div class="choice-desc">${tr.cups[cup].desc}</div>
                   </button>
                 `,
                   )
                   .join('')}
               </div>`
            : ''
        }
      </div>

      <div class="menu-card cw-frame">
        ${this.renderTitleBlock('world', tr.selectTrack, 'COURSES')}
        <div class="grid-2">
          ${TRACK_LIST.map((tk) => {
            const artAccent =
              tk.biome === 'kaldera'
                ? '#ff5a36'
                : tk.biome === 'skyline'
                  ? '#00ccff'
                  : tk.biome === 'cavern'
                    ? '#4ef2b8'
                    : tk.biome === 'reef'
                      ? '#00e5ff'
                      : tk.biome === 'astral'
                        ? '#fdd600'
                        : '#00ccff';
            return `
            <button class="world-card ${this.selectedTrack === tk.id ? 'selected' : ''}" data-track="${tk.id}">
              <div class="world-art-wrap">
                <img src="${WORLD_ART_ASSETS[tk.id]}" alt="${tr.tracks[tk.id].name}" class="world-art-img" loading="lazy" />
                <span class="world-biome-chip" style="border-color:${artAccent};">${tr.biomes[tk.biome]}</span>
                <div class="world-overlay-title">${tr.tracks[tk.id].name}</div>
              </div>
            </button>
          `;
          }).join('')}
        </div>
      </div>

      <div class="menu-card cw-frame">
        ${this.renderTitleBlock('bolt', this.selectedMode === 'time_attack' ? tr.selectLabDim : tr.selectDifficulty, 'CLASS')}
        ${
          this.selectedMode === 'time_attack'
            ? `<div class="grid-2">
                ${(['base', ...ALL_PLAYABLE_DIMENSIONS] as DimensionId[])
                  .map(
                    (d) => `
                  <button class="choice-card ${this.selectedLabDim === d ? 'selected' : ''}" data-labdim="${d}" style="border-left:4px solid ${DIMENSIONS[d].palette.accent};">
                    <div class="choice-title" style="font-size:0.84rem;justify-content:flex-start;">
                      ${renderDimensionIcon(d, DIMENSIONS[d].palette.accent, 14)}
                      <span>${tr.dimensions[d].name}</span>
                    </div>
                  </button>
                `,
                  )
                  .join('')}
              </div>`
            : `<div class="grid-2">
                ${(['santai', 'normal', 'cepat', 'master'] as AiDifficulty[])
                  .map(
                    (diff) => `
                  <button class="choice-card ${this.selectedDifficulty === diff ? 'selected' : ''}" data-diff="${diff}">
                    <div class="choice-title">${tr.difficulties[diff]}</div>
                  </button>
                `,
                  )
                  .join('')}
              </div>`
        }
        ${
          bestMs
            ? `<div class="choice-desc mono" style="margin-top:4px;">${tr.results.bestLap}: ${this.formatDurationMMSS(bestMs / 1000)}</div>`
            : ''
        }
      </div>
    `;
  }

  private renderDriverTabHtml(tr: ReturnType<typeof t>): string {
    return `
      <div class="menu-card cw-frame">
        ${this.renderTitleBlock('driver', tr.selectCharacter, 'RACERS')}
        <div class="grid-2">
          ${CHARACTER_LIST.map(
            (c) => `
            <button class="driver-card ${this.selectedP1 === c.id ? 'selected' : ''}" data-p1="${c.id}" style="--driver-col:${c.primaryColor};">
              <div class="racer-portrait-frame">
                <img class="racer-portrait-img" src="${RACER_PORTRAIT_ASSETS[c.id]}" alt="${tr.characters[c.id].name}" />
              </div>
              <div style="min-width:0;flex:1;">
                <div class="choice-title">
                  <span>${tr.characters[c.id].name}</span>
                </div>
                <div style="margin-top:3px;display:flex;align-items:center;gap:5px;">
                  <span class="biome-tag">${tr.archetypes[c.archetype]}</span>
                </div>
              </div>
            </button>
          `,
          ).join('')}
        </div>
        ${
          this.selectedMode === 'split_screen'
            ? `
          <div class="section-label" style="margin-top:6px;">${tr.selectP2Character}</div>
          <div class="grid-2">
            ${CHARACTER_LIST.map(
              (c) => `
              <button class="driver-card ${this.selectedP2 === c.id ? 'selected' : ''}" data-p2="${c.id}" style="--driver-col:${c.primaryColor};">
                <div class="racer-portrait-frame" style="width:36px;height:36px;">
                  <img class="racer-portrait-img" src="${RACER_PORTRAIT_ASSETS[c.id]}" alt="${tr.characters[c.id].name}" />
                </div>
                <div class="choice-title">${tr.characters[c.id].name}</div>
              </button>
            `,
            ).join('')}
          </div>
        `
            : ''
        }
      </div>
    `;
  }

  private renderVehicleTabHtml(tr: ReturnType<typeof t>): string {
    const classes: (VehicleArchetypeId | 'all')[] = ['all', 'lesat', 'sentak', 'lincah', 'kokoh', 'dorong'];
    const filtered =
      this.vehicleFilter === 'all'
        ? VEHICLE_LIST
        : VEHICLE_LIST.filter((v) => v.archetype === this.vehicleFilter);

    return `
      <div class="menu-card cw-frame">
        ${this.renderTitleBlock('kart', tr.selectVehicle, 'MACHINES')}
        <div class="class-filter-pills">
          ${classes
            .map(
              (cls) => `
            <button class="class-filter-btn ${this.vehicleFilter === cls ? 'active' : ''}" data-vfilter="${cls}">
              ${cls === 'all' ? tr.allClasses : tr.archetypes[cls]}
            </button>
          `,
            )
            .join('')}
        </div>
        <div class="grid-2">
          ${filtered
            .map(
              (v) => `
            <button class="vehicle-card ${this.selectedVehicle === v.id ? 'selected' : ''}" data-veh="${v.id}" style="--veh-col:${v.accentColor};">
              <div class="vehicle-card-head">
                <div class="part-thumb-frame kart">
                  <img class="part-thumb-img" src="${VEHICLE_THUMB_ASSETS[v.id]}" alt="${tr.vehicles[v.id].name}" loading="lazy" />
                </div>
                <div style="min-width:0;flex:1;">
                  <div class="choice-title">
                    <span>${tr.vehicles[v.id].name}</span>
                    <span class="biome-tag">${tr.archetypes[v.archetype]}</span>
                  </div>
                  <div class="vehicle-ability-strip">
                    ${renderUiIcon('ability', 11, '#fdd600')}
                    <span>${tr.vehicles[v.id].abilityName}</span>
                  </div>
                </div>
              </div>
            </button>
          `,
            )
            .join('')}
        </div>
      </div>

      <div class="menu-card cw-frame">
        ${this.renderTitleBlock('wheel', tr.rigTitle, 'PARTS')}

        <div class="choice-desc" style="font-weight:800;color:#ffffff;">${tr.wheelsLabel}</div>
        <div class="grid-3">
          ${WHEEL_PART_LIST.map(
            (w) => `
            <button class="choice-card part-card ${this.progress.rig.wheels === w ? 'selected' : ''}" data-rig-wheels="${w}">
              <div class="part-thumb-frame sm">
                <img class="part-thumb-img" src="${WHEEL_THUMB_ASSETS[w]}" alt="${tr.wheels[w].name}" loading="lazy" />
              </div>
              <div class="choice-title" style="font-size:0.78rem;">${tr.wheels[w].name}</div>
              <div class="choice-desc mono" style="font-size:0.68rem;">${tr.wheels[w].delta}</div>
            </button>
          `,
          ).join('')}
        </div>

        <div class="choice-desc" style="font-weight:800;color:#ffffff;margin-top:4px;">${tr.wingLabel}</div>
        <div class="grid-3">
          ${WING_PART_LIST.map(
            (w) => `
            <button class="choice-card part-card ${this.progress.rig.wing === w ? 'selected' : ''}" data-rig-wing="${w}">
              <div class="part-thumb-frame sm">
                <img class="part-thumb-img" src="${WING_THUMB_ASSETS[w]}" alt="${tr.wings[w].name}" loading="lazy" />
              </div>
              <div class="choice-title" style="font-size:0.78rem;">${tr.wings[w].name}</div>
              <div class="choice-desc mono" style="font-size:0.68rem;">${tr.wings[w].delta}</div>
            </button>
          `,
          ).join('')}
        </div>

        <div class="choice-desc" style="font-weight:800;color:#ffffff;margin-top:4px;">${tr.trimLabel}</div>
        <div class="grid-2">
          ${TRIM_PALETTE_LIST.map(
            (tm) => `
            <button class="choice-card ${this.progress.rig.trim === tm ? 'selected' : ''}" data-rig-trim="${tm}">
              <div class="choice-title" style="font-size:0.78rem;justify-content:flex-start;">
                <span class="swatch-dot" style="background:${TRIM_PALETTES[tm].swatch}"></span>
                <span>${tr.trims[tm]}</span>
              </div>
            </button>
          `,
          ).join('')}
        </div>
      </div>
    `;
  }

  private renderLensaTabHtml(tr: ReturnType<typeof t>, activeLoadout: PlayerProgress['loadouts'][number]): string {
    return `
      <div class="menu-card cw-frame">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          ${this.renderTitleBlock('gem', tr.lensaTitle, 'GADGETS')}
          <div style="display:flex;gap:4px;">
            ${[0, 1, 2, 3, 4]
              .map(
                (idx) => `
              <button class="cw-btn ${this.progress.activeLoadoutIndex === idx ? 'cw-btn-yellow' : ''}" style="padding:3px 9px;font-size:0.76rem;" data-loadout="${idx}">
                #${idx + 1}
              </button>
            `,
              )
              .join('')}
          </div>
        </div>
        ${(['laju', 'tempur', 'spektrum'] as LensSlot[])
          .map(
            (slot) => `
          <div class="lens-slot-box">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span class="section-label" style="margin:0;">${tr.lensSlots[slot]}</span>
              ${this.renderLensUpgradeBtn(activeLoadout[slot], tr)}
            </div>
            <div class="lens-options">
              ${LENSES_BY_SLOT[slot]
                .map((lens) => {
                  const isSel = activeLoadout[slot] === lens.id;
                  const tier = this.progress.lensTiers[lens.id];
                  const iconColor = lens.affinityDimension
                    ? DIMENSIONS[lens.affinityDimension].palette.accent
                    : '#00ccff';
                  return `
                  <button class="lens-btn ${isSel ? 'selected' : ''}" data-slot="${slot}" data-lens="${lens.id}">
                    <div style="display:flex;justify-content:space-between;width:100%;font-weight:800;align-items:center;gap:4px;">
                      <span style="display:inline-flex;align-items:center;gap:5px;">
                        ${renderLensIcon(lens.id, iconColor, 14)}
                        <span>${tr.lenses[lens.id].name}</span>
                      </span>
                      <span class="mono" style="color:#fdd600;font-size:0.68rem;">[${tr.tiers[tier]}]</span>
                    </div>
                    <span style="font-size:0.69rem;color:var(--text-muted);">${tr.lenses[lens.id].desc}</span>
                  </button>
                `;
                })
                .join('')}
            </div>
          </div>
        `,
          )
          .join('')}
      </div>
    `;
  }

  private renderLensUpgradeBtn(lensId: LensId, tr: ReturnType<typeof t>): string {
    const tier = this.progress.lensTiers[lensId];
    const cost = LENS_UPGRADE_COST[tier];
    if (cost === null) {
      return `<span class="mono" style="font-size:0.72rem;color:#fdd600;display:inline-flex;align-items:center;gap:4px;">${renderUiIcon('star', 12, '#fdd600')} ${tr.maxTier}</span>`;
    }
    const canAfford = this.progress.lumen >= cost;
    return `<button class="cw-btn" style="padding:3px 9px;font-size:0.72rem;opacity:${canAfford ? 1 : 0.45};" data-upgrade="${lensId}">
      ${tr.upgrade} (${cost})
    </button>`;
  }

  private renderA11yModalHtml(): string {
    const s = this.progress.settings;
    const tr = t('en');
    return `
      <div class="modal-backdrop" data-act="close-modals">
        <div class="modal-box cw-frame" onclick="event.stopPropagation()">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <h3 class="display-font" style="font-size:1.3rem;font-weight:900;">${tr.accessibility}</h3>
            <button class="cw-btn" aria-label="Close" data-act="close-modals">${renderUiIcon('close', 14)}</button>
          </div>
          <label class="setting-row">
            <span>${tr.colorblindLabel}</span>
            <input type="checkbox" class="toggle-input" data-set="colorblindMode" ${s.colorblindMode ? 'checked' : ''} />
          </label>
          <label class="setting-row">
            <span>${tr.highContrastLabel}</span>
            <input type="checkbox" class="toggle-input" data-set="highContrast" ${s.highContrast ? 'checked' : ''} />
          </label>
          <label class="setting-row">
            <span>${tr.reducedMotionLabel}</span>
            <input type="checkbox" class="toggle-input" data-set="reducedMotion" ${s.reducedMotion ? 'checked' : ''} />
          </label>
          <div class="setting-row" style="flex-direction:column;align-items:stretch;gap:6px;">
            <span>${tr.qualityLabel}</span>
            <div class="grid-3">
              ${(['low', 'medium', 'high'] as QualityPreset[])
                .map(
                  (q) => `
                <button class="choice-card ${(s.qualityPreset ?? 'medium') === q ? 'selected' : ''}" style="text-align:center;padding:6px 8px;" data-quality="${q}">
                  <div class="choice-title" style="justify-content:center;font-size:0.78rem;">${tr.qualities[q]}</div>
                </button>
              `,
                )
                .join('')}
            </div>
          </div>
          <label class="setting-row">
            <span>${tr.autoGasLabel}</span>
            <input type="checkbox" class="toggle-input" data-set="autoGas" ${s.autoGas ? 'checked' : ''} />
          </label>
          <label class="setting-row">
            <span>${tr.steerAssistLabel}</span>
            <input type="checkbox" class="toggle-input" data-set="steerAssist" ${s.steerAssist ? 'checked' : ''} />
          </label>
          <label class="setting-row">
            <span>${tr.hudScaleLabel}: <b class="mono" data-range-val="hudScale">${Math.round(s.hudScale * 100)}%</b></span>
            <input type="range" class="range-input" min="0.8" max="1.5" step="0.05" value="${s.hudScale}" data-range="hudScale" />
          </label>
          <label class="setting-row">
            <span>${tr.musicVolLabel}: <b class="mono" data-range-val="musicVolume">${Math.round(s.musicVolume * 100)}%</b></span>
            <input type="range" class="range-input" min="0" max="1" step="0.05" value="${s.musicVolume}" data-range="musicVolume" />
          </label>
          <label class="setting-row">
            <span>${tr.sfxVolLabel}: <b class="mono" data-range-val="sfxVolume">${Math.round(s.sfxVolume * 100)}%</b></span>
            <input type="range" class="range-input" min="0" max="1" step="0.05" value="${s.sfxVolume}" data-range="sfxVolume" />
          </label>

          <div class="comm-settings-box">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <span class="section-label" style="margin:0;color:#fdd600;">${tr.commentator.title}</span>
              <button class="cw-btn cw-btn-yellow" style="padding:4px 12px;font-size:0.74rem;" data-act="test-commentator">
                ${tr.commentator.testBtn}
              </button>
            </div>
            <label class="setting-row">
              <span>${tr.commentator.enabledLabel}</span>
              <input type="checkbox" class="toggle-input" data-set="commentatorEnabled" ${s.commentatorEnabled ? 'checked' : ''} />
            </label>
            <label class="setting-row">
              <span>${tr.commentator.volLabel}: <b class="mono" data-range-val="commentatorVolume">${Math.round((s.commentatorVolume ?? 0.85) * 100)}%</b></span>
              <input type="range" class="range-input" min="0" max="1" step="0.05" value="${s.commentatorVolume ?? 0.85}" data-range="commentatorVolume" />
            </label>
            <div style="display:flex;flex-direction:column;gap:6px;padding:6px 0;">
              <span style="font-size:0.84rem;font-weight:700;">${tr.commentator.providerLabel}</span>
              <div class="grid-3">
                ${(['browser', 'gemini', 'elevenlabs'] as CommentatorProvider[])
                  .map(
                    (prov) => `
                  <button class="choice-card ${(s.commentatorProvider ?? 'browser') === prov ? 'selected' : ''}" style="text-align:center;padding:6px 8px;" data-comm-provider="${prov}">
                    <div class="choice-title" style="justify-content:center;font-size:0.76rem;">${tr.commentator.providers[prov]}</div>
                  </button>
                `,
                  )
                  .join('')}
              </div>
            </div>
            ${
              s.commentatorProvider === 'gemini'
                ? `
              <label class="setting-row">
                <span>${tr.commentator.voiceLabel}</span>
                <select class="comm-select" data-comm-voice>
                  ${GEMINI_VOICES.map((v) => `<option value="${v.id}" ${s.commentatorVoice === v.id ? 'selected' : ''}>${v.label}</option>`).join('')}
                </select>
              </label>
              <label class="setting-row" style="flex-direction:column;align-items:stretch;gap:4px;">
                <span>${tr.commentator.geminiKeyLabel}</span>
                <input type="password" class="comm-input" placeholder="AIza..." value="${(s.geminiApiKey ?? '').replace(/"/g, '&quot;')}" data-comm-key="gemini" />
              </label>
            `
                : s.commentatorProvider === 'elevenlabs'
                  ? `
              <label class="setting-row">
                <span>${tr.commentator.voiceLabel}</span>
                <select class="comm-select" data-comm-voiceid-select>
                  ${ELEVENLABS_VOICES.map((v) => `<option value="${v.id}" ${s.elevenLabsVoiceId === v.id ? 'selected' : ''}>${v.label}</option>`).join('')}
                </select>
              </label>
              <label class="setting-row" style="flex-direction:column;align-items:stretch;gap:4px;">
                <span>${tr.commentator.voiceIdLabel}</span>
                <input type="text" class="comm-input mono" value="${(s.elevenLabsVoiceId ?? '').replace(/"/g, '&quot;')}" data-comm-voiceid-input />
              </label>
              <label class="setting-row" style="flex-direction:column;align-items:stretch;gap:4px;">
                <span>${tr.commentator.elevenKeyLabel}</span>
                <input type="password" class="comm-input" placeholder="sk_..." value="${(s.elevenLabsApiKey ?? '').replace(/"/g, '&quot;')}" data-comm-key="elevenlabs" />
              </label>
            `
                  : ''
            }
            <div class="comm-status-note" data-ref="comm-status-note">
              <span>${this.callbacks.getCommentatorStatus?.() ?? 'Ready'}</span>
              <span style="display:block;opacity:0.76;margin-top:2px;">${tr.commentator.keyHint}</span>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private renderControlsModalHtml(): string {
    const tr = t('en');
    const c = tr.controlsModal;
    return `
      <div class="modal-backdrop" data-act="close-modals">
        <div class="modal-box cw-frame" onclick="event.stopPropagation()">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <h3 class="display-font" style="font-size:1.3rem;font-weight:900;">${tr.controls}</h3>
            <button class="cw-btn" aria-label="Close" data-act="close-modals">${renderUiIcon('close', 14)}</button>
          </div>
          <div style="font-size:0.88rem;line-height:1.7;">
            <p><b>${c.p1Title}</b></p>
            <p>• ${c.p1Drive}</p>
            <p>• ${c.p1Drift}</p>
            <p>• ${c.p1Item}</p>
            <p>• ${c.p1Vote}</p>
            <hr style="margin:10px 0;border-color:rgba(0,204,255,0.28);" />
            <p><b>${c.p2Title}</b></p>
            <p>• ${c.p2Line1}</p>
            <p>• ${c.p2Line2}</p>
            <hr style="margin:10px 0;border-color:rgba(0,204,255,0.28);" />
            <p><b>${c.sysTitle}</b> ${c.sysLine}</p>
          </div>
        </div>
      </div>
    `;
  }

  private renderModelsModalHtml(): string {
    const tr = t('en');
    const mm = tr.modelsModal;
    const cats: (ModelCategory | 'all')[] = ['all', 'characters', 'karts', 'tires', 'gliders', 'items', 'props'];
    const entries = modelLibrary.getEntries(this.modelsFilter === 'all' ? undefined : this.modelsFilter);
    const overrides = modelLibrary.getActiveOverrides();

    const slotMap: Partial<Record<ModelCategory, CustomModelSlot>> = {
      characters: 'character',
      karts: 'kart',
      tires: 'tire',
      gliders: 'glider',
    };

    const isEquipped = (m: ModelAssetEntry): boolean => {
      const slot = slotMap[m.category];
      if (!slot) return false;
      const ov = overrides[slot];
      if (ov) return ov === m.id;
      if (slot === 'character') return m.id === (DEFAULT_CC0_CHARACTER_MODELS[this.selectedP1] ?? this.selectedP1);
      if (slot === 'kart') return m.id === (DEFAULT_CC0_KART_MODELS[this.selectedVehicle]?.modelId ?? this.selectedVehicle);
      if (slot === 'tire') return m.id === (DEFAULT_CC0_TIRE_MODELS[this.progress.rig.wheels] ?? this.progress.rig.wheels);
      if (slot === 'glider') return m.id === this.progress.rig.wing;
      return false;
    };

    const licenseBadgeClass = (lic: string): string =>
      lic.startsWith('CC0') ? 'cc0' : lic === 'Local' ? 'local' : 'orig';

    return `
      <div class="modal-backdrop" data-act="close-modals">
        <div class="modal-box models-modal-box cw-frame" onclick="event.stopPropagation()">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
            <h3 class="display-font" style="font-size:1.3rem;font-weight:900;">${mm.title}</h3>
            <button class="cw-btn" aria-label="Close" data-act="close-modals">${renderUiIcon('close', 14)}</button>
          </div>

          <div class="class-filter-pills">
            ${cats
              .map(
                (cat) => `
              <button class="class-filter-btn ${this.modelsFilter === cat ? 'active' : ''}" data-model-filter="${cat}">
                ${cat === 'all' ? mm.all : mm.cats[cat]}
              </button>
            `,
              )
              .join('')}
          </div>

          <div class="models-import-bar">
            <span class="choice-desc" style="margin:0;font-weight:800;color:#ffffff;">${mm.importLabel}:</span>
            ${(['character', 'kart', 'tire', 'glider'] as CustomModelSlot[])
              .map(
                (slot) => `
              <button class="cw-btn" style="padding:4px 10px;font-size:0.74rem;" data-upload-slot="${slot}">
                + ${mm.slots[slot]}
              </button>
            `,
              )
              .join('')}
            <button class="cw-btn" style="padding:4px 10px;font-size:0.74rem;margin-left:auto;" data-act="reset-models">
              ${mm.resetBtn}
            </button>
            <input type="file" id="glb-file-input" accept=".glb,.gltf" style="display:none" />
          </div>

          <div class="models-grid">
            ${entries
              .map((m) => {
                const slot = slotMap[m.category];
                const equipped = isEquipped(m);
                const sizeKb = Math.max(1, Math.round(m.sizeBytes / 1024));
                return `
                <div class="model-asset-card ${equipped ? 'equipped' : ''}">
                  <div class="model-card-thumb">
                    <img class="model-thumb-img" src="${getModelThumbUrl(m.category, m.id)}" alt="${m.name}" onerror="this.style.visibility='hidden'" />
                    <span class="license-pill ${licenseBadgeClass(m.license)}">${m.license}</span>
                  </div>
                  <div class="model-card-meta">
                    <div class="choice-title" style="font-size:0.80rem;">
                      <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${m.name}</span>
                    </div>
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:4px;">
                      <span class="mono" style="font-size:0.68rem;color:var(--cw-cyan-soft);">${sizeKb} KB</span>
                      ${
                        slot
                          ? `<button class="cw-btn ${equipped ? 'cw-btn-yellow' : ''}" style="padding:3px 9px;font-size:0.70rem;" data-equip-slot="${slot}" data-equip-id="${m.id}" data-equip-alt="${m.isAlternateCc0 || m.isLocal ? '1' : '0'}">${equipped ? mm.activeBtn : mm.equipBtn}</button>`
                          : `<span class="biome-tag" style="font-size:0.58rem;">WORLD</span>`
                      }
                    </div>
                  </div>
                </div>
              `;
              })
              .join('')}
          </div>
        </div>
      </div>
    `;
  }

  private bindEvents(): void {
    this.root.querySelectorAll<HTMLElement>('[data-tab]').forEach((el) => {
      el.addEventListener('click', () => {
        this.menuTab = el.dataset.tab as 'race' | 'driver' | 'vehicle' | 'lensa';
        this.callbacks.onUiClick?.('tab');
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-mode]').forEach((el) => {
      el.addEventListener('click', () => {
        this.selectedMode = el.dataset.mode as GameMode;
        this.callbacks.onUiClick?.('select');
        this.notifyPreview();
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-cup]').forEach((el) => {
      el.addEventListener('click', () => {
        this.selectedCup = el.dataset.cup as CupId;
        this.selectedTrack = GRAND_PRIX_CUPS[this.selectedCup][0];
        this.callbacks.onUiClick?.('select');
        this.notifyPreview();
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-track]').forEach((el) => {
      el.addEventListener('click', () => {
        this.selectedTrack = el.dataset.track as TrackId;
        this.callbacks.onUiClick?.('select');
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-diff]').forEach((el) => {
      el.addEventListener('click', () => {
        this.selectedDifficulty = el.dataset.diff as AiDifficulty;
        this.callbacks.onUiClick?.('select');
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-labdim]').forEach((el) => {
      el.addEventListener('click', () => {
        this.selectedLabDim = el.dataset.labdim as DimensionId;
        this.callbacks.onUiClick?.('select');
        this.notifyPreview();
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-p1]').forEach((el) => {
      el.addEventListener('click', () => {
        this.selectedP1 = el.dataset.p1 as CharacterId;
        this.callbacks.onUiClick?.('select');
        this.notifyPreview();
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-vfilter]').forEach((el) => {
      el.addEventListener('click', () => {
        this.vehicleFilter = el.dataset.vfilter as VehicleArchetypeId | 'all';
        this.callbacks.onUiClick?.('tab');
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-veh]').forEach((el) => {
      el.addEventListener('click', () => {
        this.selectedVehicle = el.dataset.veh as VehicleId;
        this.progress.vehicleId = this.selectedVehicle;
        saveProgress(this.progress);
        this.callbacks.onUiClick?.('select');
        this.notifyPreview();
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-p2]').forEach((el) => {
      el.addEventListener('click', () => {
        this.selectedP2 = el.dataset.p2 as CharacterId;
        this.callbacks.onUiClick?.('select');
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-rig-wheels]').forEach((el) => {
      el.addEventListener('click', () => {
        this.progress.rig.wheels = el.dataset.rigWheels as WheelPartId;
        saveProgress(this.progress);
        this.notifyPreview();
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-rig-wing]').forEach((el) => {
      el.addEventListener('click', () => {
        this.progress.rig.wing = el.dataset.rigWing as WingPartId;
        saveProgress(this.progress);
        this.notifyPreview();
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-rig-trim]').forEach((el) => {
      el.addEventListener('click', () => {
        this.progress.rig.trim = el.dataset.rigTrim as TrimPaletteId;
        saveProgress(this.progress);
        this.notifyPreview();
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-loadout]').forEach((el) => {
      el.addEventListener('click', () => {
        this.progress.activeLoadoutIndex = Number(el.dataset.loadout);
        saveProgress(this.progress);
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-lens]').forEach((el) => {
      el.addEventListener('click', () => {
        const slot = el.dataset.slot as LensSlot;
        const lens = el.dataset.lens as LensId;
        this.progress.loadouts[this.progress.activeLoadoutIndex][slot] = lens;
        saveProgress(this.progress);
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-upgrade]').forEach((el) => {
      el.addEventListener('click', () => {
        const lens = el.dataset.upgrade as LensId;
        tryUpgradeLens(this.progress, lens);
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-act]').forEach((el) => {
      el.addEventListener('click', () => {
        const act = el.dataset.act;
        if (act === 'open-showroom') {
          this.viewState = 'showroom';
          this.notifyPreview();
          this.render();
        } else if (act === 'close-showroom') {
          this.viewState = 'menu';
          this.notifyPreview();
          this.render();
        } else if (act === 'open-a11y') {
          this.showAccessibilityModal = true;
          this.render();
        } else if (act === 'open-controls') {
          this.showControlsModal = true;
          this.render();
        } else if (act === 'open-models') {
          this.showModelsModal = true;
          void modelLibrary.init();
          this.render();
        } else if (act === 'reset-models') {
          modelLibrary.clearCustomOverrides();
          this.notifyPreview();
          this.render();
        } else if (act === 'test-commentator') {
          this.callbacks.onUiClick?.('select');
          const status = this.callbacks.onTestCommentator?.();
          const stEl = this.root.querySelector<HTMLElement>('[data-ref="comm-status-note"] span');
          if (stEl && status) stEl.textContent = status;
        } else if (act === 'close-modals') {
          this.showAccessibilityModal = false;
          this.showControlsModal = false;
          this.showModelsModal = false;
          this.render();
        } else if (act === 'start-race') {
          this.hideAll();
          this.callbacks.onStartRace(this.buildRaceConfig());
        } else if (act === 'resume') {
          this.hideAll();
          this.callbacks.onResumeRace();
        } else if (act === 'restart') {
          this.hideAll();
          this.callbacks.onRestartRace();
        } else if (act === 'quit' || act === 'back-menu') {
          this.callbacks.onReturnToMenu();
        } else if (act === 'play-again') {
          this.hideAll();
          this.callbacks.onRestartRace();
        } else if (act === 'gp-next' && this.lastSummary) {
          const cupId = this.lastSummary.config.cupId ?? 'prism_cup';
          const cupTracks = GRAND_PRIX_CUPS[cupId];
          const nextIdx = (this.lastSummary.config.gpRaceIndex ?? 0) + 1;
          const nextTrack = cupTracks[nextIdx] ?? cupTracks[0];
          this.hideAll();
          this.callbacks.onStartRace(
            this.buildRaceConfig(nextTrack, this.lastSummary.config.gpScores, nextIdx, cupId),
          );
        }
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-showroom-cat]').forEach((el) => {
      el.addEventListener('click', () => {
        const cat = el.dataset.showroomCat as ShowroomCategory;
        this.showroomCategory = cat;
        if ((cat === 'driver' || cat === 'vehicle' || cat === 'parts' || cat === 'action') && this.showroomView === 'track') {
          this.showroomView = 'kart';
          this.notifyPreview();
        }
        this.callbacks.onUiClick?.('tab');
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-showroom-view]').forEach((el) => {
      el.addEventListener('click', () => {
        this.showroomView = el.dataset.showroomView as 'kart' | 'track';
        this.notifyPreview();
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-showroom-track]').forEach((el) => {
      el.addEventListener('click', () => {
        this.showroomView = 'track';
        this.selectedTrack = el.dataset.showroomTrack as TrackId;
        this.notifyPreview();
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-showroom-char]').forEach((el) => {
      el.addEventListener('click', () => {
        this.selectedP1 = el.dataset.showroomChar as CharacterId;
        this.callbacks.onUiClick?.('select');
        this.notifyPreview();
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-showroom-vehicle]').forEach((el) => {
      el.addEventListener('click', () => {
        this.selectedVehicle = el.dataset.showroomVehicle as VehicleId;
        this.progress.vehicleId = this.selectedVehicle;
        saveProgress(this.progress);
        this.callbacks.onUiClick?.('select');
        this.notifyPreview();
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-showroom-dim]').forEach((el) => {
      el.addEventListener('click', () => {
        this.showroomDim = el.dataset.showroomDim as DimensionId;
        this.notifyPreview();
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-showroom-action]').forEach((el) => {
      el.addEventListener('click', () => {
        this.showroomAction = el.dataset.showroomAction as ShowroomAction;
        this.notifyPreview();
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-garage-action]').forEach((el) => {
      el.addEventListener('click', () => {
        this.garageAction = el.dataset.garageAction as ShowroomAction;
        this.callbacks.onUiClick?.('tab');
        this.notifyPreview();
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-garage-dim]').forEach((el) => {
      el.addEventListener('click', () => {
        this.garageDim = el.dataset.garageDim as DimensionId;
        this.callbacks.onUiClick?.('select');
        this.notifyPreview();
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-quality]').forEach((el) => {
      el.addEventListener('click', () => {
        this.progress.settings.qualityPreset = el.dataset.quality as QualityPreset;
        saveProgress(this.progress);
        this.callbacks.onSettingsChanged();
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLInputElement>('[data-set]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const key = inp.dataset.set as
          | 'colorblindMode'
          | 'highContrast'
          | 'reducedMotion'
          | 'autoGas'
          | 'steerAssist'
          | 'commentatorEnabled';
        this.progress.settings[key] = inp.checked;
        saveProgress(this.progress);
        this.applyBodyAccessibilityAttrs();
        this.callbacks.onSettingsChanged();
      });
    });

    this.root.querySelectorAll<HTMLInputElement>('[data-range]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const key = inp.dataset.range as 'hudScale' | 'musicVolume' | 'sfxVolume' | 'commentatorVolume';
        const val = Number(inp.value);
        this.progress.settings[key] = val;
        saveProgress(this.progress);
        this.applyBodyAccessibilityAttrs();
        this.callbacks.onSettingsChanged();
        const badge = this.root.querySelector<HTMLElement>(`[data-range-val="${key}"]`);
        if (badge) badge.textContent = `${Math.round(val * 100)}%`;
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-comm-provider]').forEach((el) => {
      el.addEventListener('click', () => {
        this.progress.settings.commentatorProvider = el.dataset.commProvider as CommentatorProvider;
        saveProgress(this.progress);
        this.callbacks.onUiClick?.('select');
        this.callbacks.onSettingsChanged();
        this.render();
      });
    });

    this.root.querySelector<HTMLSelectElement>('[data-comm-voice]')?.addEventListener('change', (ev) => {
      this.progress.settings.commentatorVoice = (ev.currentTarget as HTMLSelectElement).value;
      saveProgress(this.progress);
      this.callbacks.onSettingsChanged();
    });

    this.root
      .querySelector<HTMLSelectElement>('[data-comm-voiceid-select]')
      ?.addEventListener('change', (ev) => {
        const nextId = (ev.currentTarget as HTMLSelectElement).value;
        this.progress.settings.elevenLabsVoiceId = nextId;
        saveProgress(this.progress);
        this.callbacks.onSettingsChanged();
        const txt = this.root.querySelector<HTMLInputElement>('[data-comm-voiceid-input]');
        if (txt) txt.value = nextId;
      });

    this.root
      .querySelector<HTMLInputElement>('[data-comm-voiceid-input]')
      ?.addEventListener('input', (ev) => {
        this.progress.settings.elevenLabsVoiceId = (ev.currentTarget as HTMLInputElement).value.trim();
        saveProgress(this.progress);
        this.callbacks.onSettingsChanged();
      });

    this.root.querySelectorAll<HTMLInputElement>('[data-comm-key]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const which = inp.dataset.commKey;
        if (which === 'gemini') {
          this.progress.settings.geminiApiKey = inp.value.trim();
        } else {
          this.progress.settings.elevenLabsApiKey = inp.value.trim();
        }
        saveProgress(this.progress);
        this.callbacks.onSettingsChanged();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-model-filter]').forEach((el) => {
      el.addEventListener('click', () => {
        this.modelsFilter = el.dataset.modelFilter as ModelCategory | 'all';
        this.callbacks.onUiClick?.('tab');
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-upload-slot]').forEach((el) => {
      el.addEventListener('click', () => {
        this.pendingUploadSlot = el.dataset.uploadSlot as CustomModelSlot;
        this.root.querySelector<HTMLInputElement>('#glb-file-input')?.click();
      });
    });

    this.root.querySelector<HTMLInputElement>('#glb-file-input')?.addEventListener('change', (ev) => {
      const input = ev.currentTarget as HTMLInputElement;
      const file = input.files?.[0];
      if (!file) return;
      void modelLibrary.registerLocalGlbFile(this.pendingUploadSlot, file).then(() => {
        this.callbacks.onUiClick?.('select');
        this.notifyPreview();
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-equip-slot]').forEach((el) => {
      el.addEventListener('click', () => {
        const slot = el.dataset.equipSlot as CustomModelSlot;
        const id = el.dataset.equipId!;
        const isAlt = el.dataset.equipAlt === '1';
        if (isAlt) {
          const cur = modelLibrary.getOverride(slot);
          modelLibrary.setSlotOverride(slot, cur === id ? null : id);
        } else {
          modelLibrary.setSlotOverride(slot, null);
          if (slot === 'character') this.selectedP1 = id as CharacterId;
          else if (slot === 'kart') {
            this.selectedVehicle = id as VehicleId;
            this.progress.vehicleId = this.selectedVehicle;
            saveProgress(this.progress);
          } else if (slot === 'tire') {
            this.progress.rig.wheels = id as WheelPartId;
            saveProgress(this.progress);
          } else if (slot === 'glider') {
            this.progress.rig.wing = id as WingPartId;
            saveProgress(this.progress);
          }
        }
        this.callbacks.onUiClick?.('select');
        this.notifyPreview();
        this.render();
      });
    });
  }
}
