import { RACER_PORTRAIT_ASSETS, UI_ASSETS } from '../data/assets';
import { CHARACTERS } from '../data/characters';
import { DIMENSIONS } from '../data/dimensions';
import { getCharacterName, t } from '../data/i18n';
import { ITEMS } from '../data/items';
import type { CrosstalkMessage } from '../game/crosstalk';
import type { EngineHudSnapshot } from '../game/engine';
import type { CommentatorState } from '../game/commentator';
import type { AccessibilitySettings, CharacterId, ForkId, Language, RacerState, TrackId } from '../game/types';
import { computeVoteTotals } from '../game/voting';
import { renderDimensionIcon, renderItemIcon, renderUiIcon } from './icons';

function formatRankOrdinal(rank: number): string {
  if (rank === 1) return 'ST';
  if (rank === 2) return 'ND';
  if (rank === 3) return 'RD';
  return 'TH';
}

function formatRaceTimer(sec: number): string {
  const safe = Math.max(0, sec);
  if (safe < 60) return `${safe.toFixed(1)}s`;
  const mins = Math.floor(safe / 60);
  const rem = (safe - mins * 60).toFixed(1).padStart(4, '0');
  return `${mins}:${rem}`;
}

interface PerfOverlayRefs {
  root: HTMLElement;
  fps: HTMLElement;
  ms: HTMLElement;
  warp: HTMLElement;
  calls: HTMLElement;
  tris: HTMLElement;
  mats: HTMLElement;
}

interface SoloHudRefs {
  rankNum: HTMLElement;
  rankOrdinal: HTMLElement;
  rankDenom: HTMLElement;
  timerText: HTMLElement;
  lapDeltaBadge: HTMLElement;
  lapText: HTMLElement;
  gateDashChip: HTMLElement;
  dimIconHost: HTMLElement;
  dimName: HTMLElement;
  peakBanner: HTMLElement;
  tipBanner: HTMLElement;
  threatBanner: HTMLElement;
  calloutBanner: HTMLElement;
  itemSlot: HTMLElement;
  secondItemSlot: HTMLElement;
  fragmenScore: HTMLElement;
  speedNum: HTMLElement;
  speedArc: SVGPathElement;
  driftArc: SVGPathElement;
  slipRow: HTMLElement;
  slipFill: HTMLElement;
  seamPill: HTMLElement;
  mt1: HTMLElement;
  mt2: HTMLElement;
  mt3: HTMLElement;
  driverAvatar: HTMLImageElement;
  driverTag: HTMLElement;
  abilityPill: HTMLElement;
  abilityText: HTMLElement;
  votingRoot: HTMLElement;
  countdown: HTMLElement;
  arenaBanner: HTMLElement;
  arenaTitle: HTMLElement;
  arenaSub: HTMLElement;
  launchHint: HTMLElement;
  launchFill: HTMLElement;
  mistOverlay: HTMLElement;
  perf: PerfOverlayRefs;
  minimapCanvas: HTMLCanvasElement;
  minimapCtx: CanvasRenderingContext2D | null;
  commTicker: HTMLElement;
  commProvider: HTMLElement;
  commText: HTMLElement;
  commWave: HTMLElement;
  rivalStrip: HTMLElement;
  cornerWarn: HTMLElement;
  crosstalkCard: HTMLElement;
  crosstalkAvatar: HTMLImageElement;
  crosstalkName: HTMLElement;
  crosstalkTag: HTMLElement;
  crosstalkLine: HTMLElement;
  crosstalkRivalChip: HTMLElement;
  crosstalkRivalAvatar: HTMLImageElement;
  crosstalkRivalName: HTMLElement;
  overdriveRow: HTMLElement;
  overdriveLabel: HTMLElement;
  overdriveFill: HTMLElement;
}

interface SplitPlayerRefs {
  rankText: HTMLElement;
  dimIconHost: HTMLElement;
  lapDimText: HTMLElement;
  itemSlot: HTMLElement;
  scoreSpeedText: HTMLElement;
  callout: HTMLElement;
  threat: HTMLElement;
  mistOverlay: HTMLElement;
}

interface SplitHudRefs {
  p1: SplitPlayerRefs;
  p2: SplitPlayerRefs;
  votingRoot: HTMLElement;
  countdown: HTMLElement;
  arenaBanner: HTMLElement;
  arenaTitle: HTMLElement;
  arenaSub: HTMLElement;
  launchHint: HTMLElement;
  launchFill: HTMLElement;
  perf: PerfOverlayRefs;
  commTicker: HTMLElement;
  commProvider: HTMLElement;
  commText: HTMLElement;
  commWave: HTMLElement;
}

export class HudController {
  private root: HTMLElement;
  private mountedMode: 'solo' | 'split' | null = null;
  private mountedLang: Language | null = null;
  private solo: SoloHudRefs | null = null;
  private split: SplitHudRefs | null = null;

  private lastVoteKey = '';
  private lastItemKeyP1 = '';
  private lastItemKeyP2 = '';
  private lastSecondItemKey = '';
  private lastDimIconKey = '';
  private lastSplitDimKeyP1 = '';
  private lastSplitDimKeyP2 = '';
  private lastSplitLapKeyP1 = '';
  private lastSplitLapKeyP2 = '';
  private lastAccent = '';
  private lastDriverAvatarId: CharacterId | '' = '';
  private lastCrosstalkKey = '';
  private lastRivalKey = '';

  // Cached minimap projection per track (avoids 720-sample bounds scan per frame)
  private minimapTrackId: TrackId | null = null;
  private minimapScale = 1;
  private minimapOx = 0;
  private minimapOz = 0;
  private minimapMainPts: { x: number; y: number }[] = [];
  private minimapForkPts: Record<ForkId, { x: number; y: number }[]> = { main: [], forkA: [], forkB: [] };
  private minimapShortcutPts: { x: number; y: number }[] = [];
  private minimapGatePt: { x: number; y: number } = { x: 0, y: 0 };

  constructor(root: HTMLElement) {
    this.root = root;
  }

  clear(): void {
    this.root.innerHTML = '';
    this.mountedMode = null;
    this.mountedLang = null;
    this.solo = null;
    this.split = null;
    this.lastVoteKey = '';
    this.lastItemKeyP1 = '';
    this.lastItemKeyP2 = '';
    this.lastSecondItemKey = '';
    this.lastDimIconKey = '';
    this.lastSplitDimKeyP1 = '';
    this.lastSplitDimKeyP2 = '';
    this.lastSplitLapKeyP1 = '';
    this.lastSplitLapKeyP2 = '';
    this.lastDriverAvatarId = '';
    this.lastCrosstalkKey = '';
    this.lastRivalKey = '';
    this.minimapTrackId = null;
  }

  render(snap: EngineHudSnapshot, settings: AccessibilitySettings): void {
    const tr = t('en');
    const mode: 'solo' | 'split' = snap.isSplitScreen && snap.p2 ? 'split' : 'solo';

    const p1 = snap.p1;
    const activeDimDef = DIMENSIONS[p1.activeDimension];
    const dimColor = settings.colorblindMode ? activeDimDef.okabeColor : activeDimDef.palette.accent;
    if (this.lastAccent !== dimColor) {
      document.documentElement.style.setProperty('--accent', dimColor);
      this.lastAccent = dimColor;
    }

    if (this.mountedMode !== mode) {
      this.lastVoteKey = '';
      this.lastItemKeyP1 = '';
      this.lastItemKeyP2 = '';
      this.lastSecondItemKey = '';
      this.lastDimIconKey = '';
      this.lastSplitDimKeyP1 = '';
      this.lastSplitDimKeyP2 = '';
      this.lastSplitLapKeyP1 = '';
      this.lastSplitLapKeyP2 = '';
      this.lastDriverAvatarId = '';
      this.lastCrosstalkKey = '';
      this.lastRivalKey = '';
      if (mode === 'split') {
        this.mountSplit(tr);
      } else {
        this.mountSolo(tr);
      }
      this.mountedMode = mode;
      this.mountedLang = 'en';
    }

    if (mode === 'split' && this.split && snap.p2) {
      this.updateSplitPlayer(this.split.p1, p1, snap, tr, settings, 'P1', true);
      this.updateSplitPlayer(this.split.p2, snap.p2, snap, tr, settings, 'P2', false);
      this.updateVotingStrip(this.split.votingRoot, snap, settings, tr);
      this.updateCountdown(
        this.split.countdown,
        this.split.arenaBanner,
        this.split.arenaTitle,
        this.split.arenaSub,
        this.split.launchHint,
        this.split.launchFill,
        snap,
        p1,
        tr,
      );
      this.updatePerfOverlay(this.split.perf, snap);
      this.updateCommentatorTicker(
        this.split.commTicker,
        this.split.commProvider,
        this.split.commText,
        this.split.commWave,
        snap.commentator,
      );
      return;
    }

    if (this.solo) {
      const s = this.solo;
      s.rankNum.textContent = String(p1.rank);
      s.rankNum.classList.toggle('rank-1', p1.rank === 1);
      s.rankNum.classList.toggle('rank-2', p1.rank === 2);
      s.rankNum.classList.toggle('rank-3', p1.rank === 3);
      s.rankOrdinal.textContent = formatRankOrdinal(p1.rank);
      s.rankDenom.textContent = `/ ${snap.allRacers.length}`;

      const timeVal = snap.isGateDash
        ? snap.gateDashRemaining
        : snap.isFragmenRush
          ? snap.fragmenRushRemaining
          : snap.raceTimeSec - p1.lapStartSec;
      s.timerText.textContent = formatRaceTimer(timeVal);

      if ((p1.lapDeltaTimer ?? 0) > 0 && p1.lastLapDeltaSec !== null && p1.lastLapDeltaSec !== undefined) {
        const d = p1.lastLapDeltaSec;
        s.lapDeltaBadge.style.display = 'inline-block';
        s.lapDeltaBadge.classList.toggle('behind', d > 0);
        s.lapDeltaBadge.textContent = `${d <= 0 ? '' : '+'}${d.toFixed(2)}s`;
      } else {
        s.lapDeltaBadge.style.display = 'none';
      }

      if (snap.isGateDash) {
        s.lapText.textContent = tr.modes.gate_dash.name;
        s.gateDashChip.style.display = 'inline-flex';
        s.gateDashChip.textContent = `${tr.hud.gatesLabel}: ${p1.gateDashScore ?? 0} · ${tr.hud.comboLabel} x${p1.gateDashCombo ?? 0}`;
      } else {
        s.gateDashChip.style.display = 'none';
        s.lapText.textContent = snap.isFragmenRush
          ? tr.modes.fragmen_rush.name
          : `${tr.hud.lap} ${p1.lap} / 3`;
      }

      const showMist = (p1.mistTimer ?? 0) > 0 && !settings.highContrast && !settings.reducedMotion;
      s.mistOverlay.classList.toggle('active', showMist);

      const dimKey = `${p1.activeDimension}_${dimColor}`;
      if (this.lastDimIconKey !== dimKey) {
        this.lastDimIconKey = dimKey;
        s.dimIconHost.innerHTML = renderDimensionIcon(p1.activeDimension, dimColor, 16);
      }
      s.dimName.textContent = tr.dimensions[p1.activeDimension].name;

      const isPeakBias = p1.lap >= 3 && snap.lockedDimension !== null;
      s.peakBanner.style.display = isPeakBias ? 'block' : 'none';

      const showTip =
        !snap.cornerWarning &&
        p1.lap === 1 &&
        snap.telemetry.firstMiniTurboSec === null &&
        snap.raceTimeSec > 2 &&
        snap.raceTimeSec < 32;
      s.tipBanner.style.display = showTip ? 'block' : 'none';

      if (snap.cornerWarning) {
        s.cornerWarn.style.display = 'inline-flex';
        s.cornerWarn.textContent = snap.cornerWarning === 'left' ? tr.hud.sharpLeft : tr.hud.sharpRight;
        s.cornerWarn.classList.toggle('is-left', snap.cornerWarning === 'left');
        s.cornerWarn.classList.toggle('is-right', snap.cornerWarning === 'right');
      } else {
        s.cornerWarn.style.display = 'none';
      }

      this.updateRivalStrip(s.rivalStrip, snap);

      s.threatBanner.style.display = p1.incomingThreat ? 'inline-flex' : 'none';

      if (p1.calloutKey) {
        s.calloutBanner.style.display = 'block';
        s.calloutBanner.textContent = tr.hud.callouts[p1.calloutKey] ?? p1.calloutKey;
      } else {
        s.calloutBanner.style.display = 'none';
      }

      this.lastItemKeyP1 = this.updateItemSlotNode(s.itemSlot, p1, tr, settings.colorblindMode, this.lastItemKeyP1);

      const secondKey = p1.secondItem ? `${p1.secondItem}` : 'none';
      if (this.lastSecondItemKey !== secondKey) {
        this.lastSecondItemKey = secondKey;
        if (p1.secondItem) {
          s.secondItemSlot.style.display = 'flex';
          s.secondItemSlot.innerHTML = renderItemIcon(p1.secondItem, ITEMS[p1.secondItem].okabeColor, 26);
        } else {
          s.secondItemSlot.style.display = 'none';
          s.secondItemSlot.innerHTML = '';
        }
      }

      // Curved SVG Speed & Drift Gauge
      const kmh = Math.round(p1.speed * 3.6);
      s.fragmenScore.textContent = String(p1.scoreFragmen);
      s.speedNum.textContent = String(kmh);

      const speedPct = Math.min(100, (kmh / 260) * 100);
      s.speedArc.style.strokeDashoffset = String(100 - speedPct);

      const driftPct = p1.boostTimer > 0 ? 100 : Math.min(100, (p1.driftChargeSec / 2.6) * 100);
      s.driftArc.style.strokeDashoffset = String(100 - driftPct);
      s.driftArc.style.stroke =
        p1.driftLevel === 3
          ? '#fdd600'
          : p1.driftLevel === 2
            ? '#fe8d00'
            : p1.driftLevel === 1
              ? '#00ccff'
              : '#1139ff';

      // Slipstream bar
      const slipPct = Math.min(100, (p1.slipstreamCharge / 1.2) * 100);
      s.slipRow.style.opacity = slipPct > 2 ? '1' : '0.35';
      s.slipFill.style.width = `${slipPct.toFixed(0)}%`;

      // Cross-Boost Overdrive bar
      const ovActive = (p1.overdriveTimer ?? 0) > 0;
      const ovReady = !ovActive && (p1.overdriveCharge ?? 0) >= 100;
      const ovPct = ovActive
        ? Math.min(100, ((p1.overdriveTimer ?? 0) / 2.6) * 100)
        : Math.max(0, Math.min(100, p1.overdriveCharge ?? 0));
      s.overdriveFill.style.width = `${ovPct.toFixed(0)}%`;
      s.overdriveRow.classList.toggle('ready', ovReady);
      s.overdriveRow.classList.toggle('active', ovActive);
      s.overdriveLabel.textContent = ovActive ? 'OVERDRIVE!' : ovReady ? tr.hud.overdriveReady : tr.hud.overdrive;

      s.seamPill.style.display = p1.isSeamGrazing ? 'inline-block' : 'none';
      s.mt1.classList.toggle('active', p1.driftLevel >= 1);
      s.mt2.classList.toggle('active', p1.driftLevel >= 2);
      s.mt3.classList.toggle('active', p1.driftLevel >= 3);

      const abVeh = p1.vehicleId ?? 'belati_fajar';
      if (this.lastDriverAvatarId !== p1.characterId) {
        this.lastDriverAvatarId = p1.characterId;
        s.driverAvatar.src = RACER_PORTRAIT_ASSETS[p1.characterId];
      }
      s.driverTag.textContent = `${getCharacterName('en', p1.characterId)} × ${tr.vehicles[abVeh]?.name ?? abVeh}`;
      s.abilityText.textContent = tr.vehicles[abVeh]?.abilityName ?? abVeh;
      s.abilityPill.classList.toggle('active', (p1.abilityGlowTimer ?? 0) > 0);

      this.updateVotingStrip(s.votingRoot, snap, settings, tr);
      this.updateCountdown(
        s.countdown,
        s.arenaBanner,
        s.arenaTitle,
        s.arenaSub,
        s.launchHint,
        s.launchFill,
        snap,
        p1,
        tr,
      );
      this.updatePerfOverlay(s.perf, snap);
      this.updateCommentatorTicker(s.commTicker, s.commProvider, s.commText, s.commWave, snap.commentator);
      this.updateCrosstalkCard(s, snap.crosstalk, tr);
      this.drawMinimap(s.minimapCanvas, s.minimapCtx, snap);
    }
  }

  private renderPerfOverlayHtml(): string {
    return `
      <div class="perf-overlay" data-ref="perf-overlay" style="display:none;">
        <div><b>FPS:</b> <span data-ref="perf-fps">60</span> | <b>Frame:</b> <span data-ref="perf-ms">16.6 ms</span></div>
        <div><b>Max Warp Spike:</b> <span data-ref="perf-warp">0.0 ms</span> (Gate &lt; 33ms)</div>
        <div><b>Draw Calls:</b> <span data-ref="perf-calls">0</span> / 600</div>
        <div><b>Triangles:</b> <span data-ref="perf-tris">0</span> / 150,000</div>
        <div><b>Materials:</b> <span data-ref="perf-mats">0</span></div>
      </div>
    `;
  }

  private grabPerfRefs(q: <T extends Element>(sel: string) => T): PerfOverlayRefs {
    return {
      root: q('[data-ref="perf-overlay"]'),
      fps: q('[data-ref="perf-fps"]'),
      ms: q('[data-ref="perf-ms"]'),
      warp: q('[data-ref="perf-warp"]'),
      calls: q('[data-ref="perf-calls"]'),
      tris: q('[data-ref="perf-tris"]'),
      mats: q('[data-ref="perf-mats"]'),
    };
  }

  private mountSolo(tr: ReturnType<typeof t>): void {
    this.root.innerHTML = `
      <div class="hud-root">
        <div class="mist-overlay" data-ref="mist-overlay"></div>
        <!-- Top-Left: Position & Timer -->
        <div class="hud-corner-tl">
          <div class="prism-panel rank-panel">
            <div class="prism-unskew" style="display:flex;align-items:baseline;gap:4px;">
              <span class="rank-num mono" data-ref="rank-num">1</span>
              <span class="rank-ordinal" data-ref="rank-ordinal">ST</span>
              <span class="rank-denom mono" data-ref="rank-denom">/ 6</span>
            </div>
          </div>
          <div class="hud-timer-pill mono">
            ${renderUiIcon('timer', 14, '#fdd600')}
            <span data-ref="timer-text">0.0s</span>
          </div>
          <div class="lap-delta-badge mono" data-ref="lap-delta-badge" style="display:none;"></div>
          <div class="rival-gap-strip" data-ref="rival-strip" style="display:none;"></div>
        </div>

        <!-- Top-Right: Lap & Active Dimension -->
        <div class="hud-corner-tr">
          <div class="prism-panel lap-panel">
            <div class="prism-unskew">
              <div class="display-font" style="font-size:1.35rem;font-weight:900;letter-spacing:0.05em;" data-ref="lap-text">${tr.hud.lap} 1 / 3</div>
              <div class="dim-badge">
                <span data-ref="dim-icon-host"></span>
                <span data-ref="dim-name"></span>
              </div>
            </div>
          </div>
          <div class="gate-dash-chip mono" data-ref="gate-dash-chip" style="display:none;"></div>
          <div class="callout-banner" data-ref="peak-banner" style="display:none;margin-top:8px;text-align:right;">
            ${tr.hud.biasPuncak} · ${tr.hud.shortcutOpen}
          </div>
        </div>

        <!-- Top-Center: Gate Voting, Corner Warning, Drift Tip & Live Commentator Broadcast Ticker -->
        <div class="hud-top-center">
          <div data-ref="voting-root"></div>
          <div class="corner-warning-banner display-font" data-ref="corner-warn" style="display:none;"></div>
          <div class="tip-banner" data-ref="tip-banner" style="display:none;">${tr.hud.driftTip}</div>
          <div class="commentator-ticker" data-ref="comm-ticker" style="display:none;">
            <span class="on-air-dot"></span>
            <span class="comm-badge mono" data-ref="comm-provider">LIVE VOICE</span>
            <span class="waveform-bars" data-ref="comm-wave"><i></i><i></i><i></i><i></i></span>
            <span class="comm-caption" data-ref="comm-text"></span>
          </div>
        </div>

        <!-- Bottom-Center: Threat Alert, Callout & Item Slots -->
        <div class="hud-bottom-center">
          <div class="threat-alert" data-ref="threat-banner" style="display:none;">
            ${renderUiIcon('warning', 15, '#fff')}
            <span>${tr.hud.incomingThreat}</span>
          </div>
          <div class="callout-banner" data-ref="callout-banner" style="display:none;"></div>
          <div style="display:flex;align-items:center;gap:10px;">
            <div class="item-box-hud" data-ref="item-slot"></div>
            <div class="item-box-hud" data-ref="second-item-slot" style="width:54px;height:54px;opacity:0.86;display:none;"></div>
          </div>
        </div>

        <!-- Bottom-Left: CrossWorlds Crosstalk Dialogue Card + Floating Minimap -->
        <div class="hud-corner-bl">
          <div class="crosstalk-card" data-ref="crosstalk-card" style="display:none;">
            <div class="crosstalk-portrait-wrap">
              <img data-ref="crosstalk-avatar" class="crosstalk-portrait" alt="" />
            </div>
            <div class="crosstalk-body">
              <div class="crosstalk-head">
                <span class="crosstalk-name display-font" data-ref="crosstalk-name"></span>
                <span class="crosstalk-tag mono" data-ref="crosstalk-tag"></span>
                <span class="crosstalk-rival-chip" data-ref="crosstalk-rival-chip" style="display:none;">
                  <span class="mono" style="opacity:0.75;">VS</span>
                  <img data-ref="crosstalk-rival-avatar" class="crosstalk-rival-img" alt="" />
                  <span data-ref="crosstalk-rival-name"></span>
                </span>
              </div>
              <div class="crosstalk-line" data-ref="crosstalk-line"></div>
            </div>
          </div>
          <div class="minimap-frame">
            <canvas data-ref="minimap" width="168" height="168"></canvas>
          </div>
        </div>

        <!-- Bottom-Right: Curved CrossWorlds SVG Speed/Drift Gauge, Slipstream, Fragmen & MT Pills -->
        <div class="hud-corner-br">
          <div class="prism-panel gauge-panel">
            <div class="prism-unskew" style="display:flex;flex-direction:column;align-items:flex-end;gap:5px;">
              <div style="display:flex;align-items:center;gap:8px;font-size:0.88rem;font-weight:800;color:#ffffff;">
                <img data-ref="driver-avatar" class="hud-driver-avatar" alt="" />
                <span class="hud-driver-chip" data-ref="driver-tag"></span>
                ${renderUiIcon('gem', 14, '#fdd600')}
                <span class="mono" data-ref="fragmen-score" style="color:#fdd600;">0</span>
              </div>

              <div class="gauge-arc-wrap">
                <svg class="gauge-svg" viewBox="0 0 220 96" aria-hidden="true">
                  <defs>
                    <linearGradient id="cw-speed-grad" x1="0" y1="1" x2="1" y2="0">
                      <stop offset="0%" stop-color="#1139ff" />
                      <stop offset="45%" stop-color="#00ccff" />
                      <stop offset="80%" stop-color="#fdd600" />
                      <stop offset="100%" stop-color="#fb2669" />
                    </linearGradient>
                  </defs>
                  <!-- Outer Calibration Ticks + Speed Track & HDR Gradient Fill -->
                  <path d="M 13 84 A 152 152 0 0 1 206 14" fill="none" stroke="rgba(0,204,255,0.34)" stroke-width="2" stroke-dasharray="2 11" />
                  <path d="M 18 86 A 145 145 0 0 1 206 20" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="8" stroke-linecap="butt" />
                  <path data-ref="speed-arc" d="M 18 86 A 145 145 0 0 1 206 20" fill="none" stroke="url(#cw-speed-grad)" stroke-width="8.5" stroke-linecap="butt" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" />
                  <!-- Inner Drift Charge Track & Fill -->
                  <path d="M 32 90 A 130 130 0 0 1 206 34" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="5" stroke-linecap="butt" />
                  <path data-ref="drift-arc" d="M 32 90 A 130 130 0 0 1 206 34" fill="none" stroke="#00ccff" stroke-width="5" stroke-linecap="butt" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" />
                </svg>
                <div class="gauge-readout">
                  <span class="display-font mono" data-ref="speed-num" style="font-size:2.45rem;font-weight:900;line-height:0.95;color:#ffffff;text-shadow:0 3px 0 #020320;">0</span>
                  <span class="display-font" style="font-size:0.86rem;color:#00ccff;font-weight:900;">${tr.hud.speedUnit}</span>
                </div>
              </div>

              <div class="slip-bar-row" data-ref="slip-row">
                <span>${tr.hud.slipstream}</span>
                <div class="slip-track"><div class="slip-fill" data-ref="slip-fill" style="width:0%;"></div></div>
              </div>

              <div class="overdrive-bar-row" data-ref="overdrive-row">
                <span data-ref="overdrive-label">${tr.hud.overdrive}</span>
                <div class="overdrive-track"><div class="overdrive-fill" data-ref="overdrive-fill" style="width:0%;"></div></div>
              </div>

              <div class="mt-pills">
                <span class="mt-pill active" data-ref="seam-pill" style="background:#00ccff;display:none;">${tr.hud.seamGrazeBadge}</span>
                <span class="mt-pill" data-ref="mt-1" style="background:#00ccff;">● LV1</span>
                <span class="mt-pill" data-ref="mt-2" style="background:#fe8d00;">▲ LV2</span>
                <span class="mt-pill" data-ref="mt-3" style="background:#fdd600;">★ LV3</span>
              </div>
              <div class="hud-ability-pill" data-ref="ability-pill">
                ${renderUiIcon('ability', 13, '#fdd600')}
                <span data-ref="ability-text">Slipstream Surge</span>
              </div>
            </div>
          </div>
        </div>

        <div class="arena-intro-banner" data-ref="arena-banner" style="display:none;">
          ${tr.arenaReady ? `<div class="display-font" style="font-size:0.74rem;font-weight:900;letter-spacing:0.16em;color:#fdd600;">${tr.arenaReady}</div>` : ''}
          <div class="display-font" data-ref="arena-title" style="font-size:1.45rem;font-weight:900;letter-spacing:0.06em;color:#ffffff;"></div>
          <div data-ref="arena-sub" style="font-size:0.78rem;color:#b6d6ff;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;"></div>
        </div>
        <div class="countdown-center mono" data-ref="countdown" style="display:none;"></div>
        <div class="launch-hint" data-ref="launch-hint" style="display:none;">
          <span>${tr.hud.prismLaunchHint}</span>
          <div class="launch-meter-track"><div class="launch-meter-fill" data-ref="launch-fill"></div></div>
        </div>
        ${this.renderPerfOverlayHtml()}
      </div>
    `;

    const q = <T extends Element>(sel: string) => this.root.querySelector<T>(sel)!;
    const minimapCanvas = q<HTMLCanvasElement>('[data-ref="minimap"]');
    this.solo = {
      rankNum: q('[data-ref="rank-num"]'),
      rankOrdinal: q('[data-ref="rank-ordinal"]'),
      rankDenom: q('[data-ref="rank-denom"]'),
      timerText: q('[data-ref="timer-text"]'),
      lapDeltaBadge: q('[data-ref="lap-delta-badge"]'),
      lapText: q('[data-ref="lap-text"]'),
      gateDashChip: q('[data-ref="gate-dash-chip"]'),
      dimIconHost: q('[data-ref="dim-icon-host"]'),
      dimName: q('[data-ref="dim-name"]'),
      peakBanner: q('[data-ref="peak-banner"]'),
      tipBanner: q('[data-ref="tip-banner"]'),
      threatBanner: q('[data-ref="threat-banner"]'),
      calloutBanner: q('[data-ref="callout-banner"]'),
      itemSlot: q('[data-ref="item-slot"]'),
      secondItemSlot: q('[data-ref="second-item-slot"]'),
      fragmenScore: q('[data-ref="fragmen-score"]'),
      speedNum: q('[data-ref="speed-num"]'),
      speedArc: q<SVGPathElement>('[data-ref="speed-arc"]'),
      driftArc: q<SVGPathElement>('[data-ref="drift-arc"]'),
      slipRow: q('[data-ref="slip-row"]'),
      slipFill: q('[data-ref="slip-fill"]'),
      seamPill: q('[data-ref="seam-pill"]'),
      mt1: q('[data-ref="mt-1"]'),
      mt2: q('[data-ref="mt-2"]'),
      mt3: q('[data-ref="mt-3"]'),
      driverAvatar: q<HTMLImageElement>('[data-ref="driver-avatar"]'),
      driverTag: q('[data-ref="driver-tag"]'),
      abilityPill: q('[data-ref="ability-pill"]'),
      abilityText: q('[data-ref="ability-text"]'),
      votingRoot: q('[data-ref="voting-root"]'),
      countdown: q('[data-ref="countdown"]'),
      arenaBanner: q('[data-ref="arena-banner"]'),
      arenaTitle: q('[data-ref="arena-title"]'),
      arenaSub: q('[data-ref="arena-sub"]'),
      launchHint: q('[data-ref="launch-hint"]'),
      launchFill: q('[data-ref="launch-fill"]'),
      mistOverlay: q('[data-ref="mist-overlay"]'),
      perf: this.grabPerfRefs(q),
      minimapCanvas,
      minimapCtx: minimapCanvas.getContext('2d'),
      commTicker: q('[data-ref="comm-ticker"]'),
      commProvider: q('[data-ref="comm-provider"]'),
      commText: q('[data-ref="comm-text"]'),
      commWave: q('[data-ref="comm-wave"]'),
      rivalStrip: q('[data-ref="rival-strip"]'),
      cornerWarn: q('[data-ref="corner-warn"]'),
      crosstalkCard: q('[data-ref="crosstalk-card"]'),
      crosstalkAvatar: q<HTMLImageElement>('[data-ref="crosstalk-avatar"]'),
      crosstalkName: q('[data-ref="crosstalk-name"]'),
      crosstalkTag: q('[data-ref="crosstalk-tag"]'),
      crosstalkLine: q('[data-ref="crosstalk-line"]'),
      crosstalkRivalChip: q('[data-ref="crosstalk-rival-chip"]'),
      crosstalkRivalAvatar: q<HTMLImageElement>('[data-ref="crosstalk-rival-avatar"]'),
      crosstalkRivalName: q('[data-ref="crosstalk-rival-name"]'),
      overdriveRow: q('[data-ref="overdrive-row"]'),
      overdriveLabel: q('[data-ref="overdrive-label"]'),
      overdriveFill: q('[data-ref="overdrive-fill"]'),
    };
  }

  private mountSplit(tr: ReturnType<typeof t>): void {
    const halfHtml = (id: string) => `
      <div style="position:relative;width:100%;height:100%;padding:12px 20px;">
        <div class="mist-overlay" data-ref="${id}-mist" style="position:absolute;"></div>
        <div style="display:flex;justify-content:space-between;align-items:flex-start;">
          <div class="prism-panel" style="padding:6px 16px;">
            <div class="prism-unskew split-compact-stat mono" data-ref="${id}-rank"></div>
          </div>
          <div class="prism-panel" style="padding:6px 16px;">
            <div class="prism-unskew mono" style="font-size:1.25rem;font-weight:900;display:flex;align-items:center;gap:8px;">
              <span data-ref="${id}-dimicon"></span>
              <span data-ref="${id}-lapdim"></span>
            </div>
          </div>
        </div>
        <div style="position:absolute;bottom:14px;left:20px;display:flex;align-items:center;gap:10px;">
          <div class="item-box-hud" data-ref="${id}-item"></div>
          <div class="threat-alert" data-ref="${id}-threat" style="display:none;">
            ${renderUiIcon('warning', 14, '#fff')}
            <span>${tr.hud.incomingThreat}</span>
          </div>
        </div>
        <div style="position:absolute;bottom:14px;right:20px;">
          <div class="prism-panel" style="padding:6px 16px;">
            <div class="prism-unskew mono" data-ref="${id}-scorespeed" style="font-size:1.3rem;font-weight:900;"></div>
          </div>
        </div>
        <div class="callout-banner" data-ref="${id}-callout" style="display:none;position:absolute;bottom:18px;left:50%;transform:translateX(-50%);"></div>
      </div>
    `;

    this.root.innerHTML = `
      <div class="hud-root">
        <div class="split-half-top">${halfHtml('p1')}</div>
        <div class="split-divider"></div>
        <div class="split-half-bottom">${halfHtml('p2')}</div>
        <div style="position:fixed;top:49%;left:50%;transform:translate(-50%,-50%);z-index:20;" data-ref="voting-root"></div>
        <div class="arena-intro-banner" data-ref="arena-banner" style="display:none;top:14%;">
          <div style="font-size:0.70rem;font-weight:900;letter-spacing:0.14em;color:var(--accent);">${tr.arenaReady}</div>
          <div class="display-font" data-ref="arena-title" style="font-size:1.15rem;font-weight:900;"></div>
          <div data-ref="arena-sub" style="font-size:0.74rem;color:var(--text-muted);font-weight:700;"></div>
        </div>
        <div class="countdown-center mono" data-ref="countdown" style="display:none;"></div>
        <div class="launch-hint" data-ref="launch-hint" style="display:none;">
          <span>${tr.hud.prismLaunchHint}</span>
          <div class="launch-meter-track"><div class="launch-meter-fill" data-ref="launch-fill"></div></div>
        </div>
        <div class="commentator-ticker" data-ref="comm-ticker" style="display:none;position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:26;">
          <span class="on-air-dot"></span>
          <span class="comm-badge mono" data-ref="comm-provider">LIVE VOICE</span>
          <span class="waveform-bars" data-ref="comm-wave"><i></i><i></i><i></i><i></i></span>
          <span class="comm-caption" data-ref="comm-text"></span>
        </div>
        ${this.renderPerfOverlayHtml()}
      </div>
    `;

    const q = <T extends Element>(sel: string) => this.root.querySelector<T>(sel)!;
    const grabPlayer = (id: string): SplitPlayerRefs => ({
      rankText: q(`[data-ref="${id}-rank"]`),
      dimIconHost: q(`[data-ref="${id}-dimicon"]`),
      lapDimText: q(`[data-ref="${id}-lapdim"]`),
      itemSlot: q(`[data-ref="${id}-item"]`),
      scoreSpeedText: q(`[data-ref="${id}-scorespeed"]`),
      callout: q(`[data-ref="${id}-callout"]`),
      threat: q(`[data-ref="${id}-threat"]`),
      mistOverlay: q(`[data-ref="${id}-mist"]`),
    });

    this.split = {
      p1: grabPlayer('p1'),
      p2: grabPlayer('p2'),
      votingRoot: q('[data-ref="voting-root"]'),
      countdown: q('[data-ref="countdown"]'),
      arenaBanner: q('[data-ref="arena-banner"]'),
      arenaTitle: q('[data-ref="arena-title"]'),
      arenaSub: q('[data-ref="arena-sub"]'),
      launchHint: q('[data-ref="launch-hint"]'),
      launchFill: q('[data-ref="launch-fill"]'),
      perf: this.grabPerfRefs(q),
      commTicker: q('[data-ref="comm-ticker"]'),
      commProvider: q('[data-ref="comm-provider"]'),
      commText: q('[data-ref="comm-text"]'),
      commWave: q('[data-ref="comm-wave"]'),
    };
  }

  private updateSplitPlayer(
    refs: SplitPlayerRefs,
    r: RacerState,
    snap: EngineHudSnapshot,
    tr: ReturnType<typeof t>,
    settings: AccessibilitySettings,
    tag: string,
    isP1: boolean,
  ): void {
    const kmh = Math.round(r.speed * 3.6);
    const dimDef = DIMENSIONS[r.activeDimension];
    const dimCol = settings.colorblindMode ? dimDef.okabeColor : dimDef.palette.accent;
    const dimKey = `${r.activeDimension}_${dimCol}`;

    if (isP1) {
      if (this.lastSplitDimKeyP1 !== dimKey) {
        this.lastSplitDimKeyP1 = dimKey;
        refs.dimIconHost.innerHTML = renderDimensionIcon(r.activeDimension, dimCol, 16);
      }
    } else if (this.lastSplitDimKeyP2 !== dimKey) {
      this.lastSplitDimKeyP2 = dimKey;
      refs.dimIconHost.innerHTML = renderDimensionIcon(r.activeDimension, dimCol, 16);
    }

    const lapLabel = snap.isGateDash
      ? `${tr.modes.gate_dash.name} x${r.gateDashCombo ?? 0}`
      : `${tr.hud.lap} ${r.lap}/3 · ${tr.dimensions[r.activeDimension].name}`;
    const splitLapKey = `${lapLabel}_${r.rank}`;
    if (isP1) {
      if (this.lastSplitLapKeyP1 !== splitLapKey) {
        this.lastSplitLapKeyP1 = splitLapKey;
        refs.rankText.textContent = `${tag} · #${r.rank}/${snap.allRacers.length}`;
        refs.lapDimText.textContent = lapLabel;
      }
    } else {
      if (this.lastSplitLapKeyP2 !== splitLapKey) {
        this.lastSplitLapKeyP2 = splitLapKey;
        refs.rankText.textContent = `${tag} · #${r.rank}/${snap.allRacers.length}`;
        refs.lapDimText.textContent = lapLabel;
      }
    }

    refs.scoreSpeedText.textContent = snap.isGateDash
      ? `${r.gateDashScore ?? 0} · ${kmh} ${tr.hud.speedUnit}`
      : `◆ ${r.scoreFragmen} · ${kmh} ${tr.hud.speedUnit}`;
    refs.threat.style.display = r.incomingThreat ? 'inline-flex' : 'none';
    const showMist = (r.mistTimer ?? 0) > 0 && !settings.highContrast && !settings.reducedMotion;
    refs.mistOverlay.classList.toggle('active', showMist);

    if (r.calloutKey) {
      refs.callout.style.display = 'block';
      refs.callout.textContent = tr.hud.callouts[r.calloutKey] ?? r.calloutKey;
    } else {
      refs.callout.style.display = 'none';
    }

    if (isP1) {
      this.lastItemKeyP1 = this.updateItemSlotNode(refs.itemSlot, r, tr, settings.colorblindMode, this.lastItemKeyP1);
    } else {
      this.lastItemKeyP2 = this.updateItemSlotNode(refs.itemSlot, r, tr, settings.colorblindMode, this.lastItemKeyP2);
    }
  }

  private updateItemSlotNode(
    el: HTMLElement,
    r: RacerState,
    tr: ReturnType<typeof t>,
    colorblind: boolean,
    prevKey: string,
  ): string {
    if (!r.heldItem) {
      const nextKey = 'empty';
      if (prevKey !== nextKey) {
        el.className = 'item-box-hud';
        el.style.borderColor = 'rgba(255,255,255,0.35)';
        el.innerHTML = `<span style="opacity:0.38;font-size:0.75rem;font-weight:800;">${tr.hud.itemEmpty}</span>`;
      }
      return nextKey;
    }

    const staleRem = Math.max(0, Math.ceil(30 - r.itemHoldTime));
    const remPct = r.itemStaleWarning ? Math.max(0, Math.min(100, ((30 - r.itemHoldTime) / 10) * 100)) : 100;
    const nextKey = `${r.heldItem}_${r.itemStaleWarning}_${staleRem}_${colorblind}`;
    const def = ITEMS[r.heldItem];

    if (prevKey !== nextKey) {
      el.className = `item-box-hud ${r.itemStaleWarning ? 'stale' : ''}`;
      el.style.borderColor = r.itemStaleWarning ? '#ff4757' : def.okabeColor;
      el.innerHTML = `
        ${
          r.itemStaleWarning
            ? `<svg class="stale-ring-svg" viewBox="0 0 36 36" aria-hidden="true">
                <circle cx="18" cy="18" r="16" fill="none" stroke="rgba(255,71,87,0.28)" stroke-width="2.5" />
                <circle cx="18" cy="18" r="16" fill="none" stroke="#ff4757" stroke-width="2.5" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${(100 - remPct).toFixed(1)}" />
              </svg>
              <span class="mono" style="position:absolute;top:2px;right:4px;font-size:0.72rem;color:#ff4757;font-weight:900;">${staleRem}s</span>`
            : ''
        }
        ${renderItemIcon(r.heldItem, def.okabeColor, 34)}
        <span style="font-size:0.67rem;font-weight:800;margin-top:2px;text-align:center;">${tr.items[r.heldItem]}</span>
      `;
    } else if (r.itemStaleWarning) {
      const circle = el.querySelectorAll('circle')[1];
      if (circle) {
        circle.setAttribute('stroke-dashoffset', (100 - remPct).toFixed(1));
      }
    }
    return nextKey;
  }

  private updateCountdown(
    el: HTMLElement,
    arenaEl: HTMLElement,
    titleEl: HTMLElement,
    subEl: HTMLElement,
    hintEl: HTMLElement,
    fillEl: HTMLElement,
    snap: EngineHudSnapshot,
    p1: RacerState,
    tr: ReturnType<typeof t>,
  ): void {
    if (snap.phase === 'countdown') {
      el.style.display = 'block';
      el.textContent = snap.countdownValue > 0 ? String(snap.countdownValue) : tr.hud.go;
      arenaEl.style.display = 'block';
      titleEl.textContent = tr.tracks[snap.trackId].name.toUpperCase();
      subEl.textContent = tr.modes[snap.raceMode].name;
      hintEl.style.display = 'flex';
      const charge = p1.launchChargeSec ?? 0;
      const pct = Math.min(100, (charge / 2.2) * 100);
      fillEl.style.width = `${pct.toFixed(0)}%`;
      fillEl.style.background =
        charge > 1.9 ? '#fb2669' : charge >= 0.25 && charge <= 1.35 ? '#00ccff' : '#fdd600';
    } else {
      el.style.display = 'none';
      arenaEl.style.display = 'none';
      hintEl.style.display = 'none';
    }
  }

  private updateCommentatorTicker(
    tickerEl: HTMLElement | null,
    providerEl: HTMLElement | null,
    textEl: HTMLElement | null,
    waveEl: HTMLElement | null,
    comm: CommentatorState,
  ): void {
    if (!tickerEl || !providerEl || !textEl || !waveEl) return;
    const active = Boolean(comm.text) && (comm.speaking || Date.now() < comm.visibleUntilMs);
    if (!active) {
      tickerEl.style.display = 'none';
      return;
    }
    tickerEl.style.display = 'flex';
    providerEl.textContent = comm.providerLabel;
    textEl.textContent = comm.text;
    waveEl.classList.toggle('speaking', comm.speaking);
  }

  private updateRivalStrip(container: HTMLElement, snap: EngineHudSnapshot): void {
    if (!snap.rivals || snap.rivals.length <= 1) {
      if (this.lastRivalKey !== 'none') {
        this.lastRivalKey = 'none';
        container.style.display = 'none';
        container.innerHTML = '';
      }
      return;
    }
    const key = snap.rivals.map((r) => `${r.id}:${r.rank}:${r.gapMeters}`).join('|');
    if (this.lastRivalKey === key) return;
    this.lastRivalKey = key;
    container.style.display = 'flex';
    container.innerHTML = snap.rivals
      .map((r) => {
        const gapStr = r.isHuman ? 'YOU' : `${r.gapMeters >= 0 ? '+' : ''}${r.gapMeters}m`;
        return `
          <div class="rival-row ${r.isHuman ? 'is-human' : ''}">
            <span class="mono rival-pos">P${r.rank}</span>
            <img class="rival-avatar" src="${RACER_PORTRAIT_ASSETS[r.characterId]}" alt="" />
            <span class="rival-name">${r.name}</span>
            <span class="mono rival-gap">${gapStr}</span>
          </div>
        `;
      })
      .join('');
  }

  private updateCrosstalkCard(s: SoloHudRefs, msg: CrosstalkMessage | null, tr: ReturnType<typeof t>): void {
    if (!msg) {
      if (this.lastCrosstalkKey !== 'none') {
        this.lastCrosstalkKey = 'none';
        s.crosstalkCard.style.display = 'none';
      }
      return;
    }
    s.crosstalkCard.style.display = 'flex';
    const key = `${msg.seq}:${msg.speakerId}:${msg.rivalId ?? ''}:${msg.mood}`;
    if (this.lastCrosstalkKey === key) return;
    this.lastCrosstalkKey = key;

    const charDef = CHARACTERS[msg.speakerId];
    s.crosstalkCard.style.setProperty('--ct-accent', charDef?.primaryColor ?? '#00ccff');
    s.crosstalkCard.className = `crosstalk-card mood-${msg.mood}`;
    s.crosstalkAvatar.src = RACER_PORTRAIT_ASSETS[msg.speakerId];
    s.crosstalkName.textContent = tr.characters[msg.speakerId]?.name ?? msg.speakerId;
    s.crosstalkTag.textContent = msg.tag;
    s.crosstalkLine.textContent = msg.line;

    if (msg.rivalId) {
      s.crosstalkRivalChip.style.display = 'inline-flex';
      s.crosstalkRivalAvatar.src = RACER_PORTRAIT_ASSETS[msg.rivalId];
      s.crosstalkRivalName.textContent = tr.characters[msg.rivalId]?.name ?? msg.rivalId;
    } else {
      s.crosstalkRivalChip.style.display = 'none';
    }
  }

  private updatePerfOverlay(perf: PerfOverlayRefs, snap: EngineHudSnapshot): void {
    if (!snap.showPerfOverlay) {
      perf.root.style.display = 'none';
      return;
    }
    perf.root.style.display = 'block';
    const warpCol = snap.telemetry.maxWarpFrameMs <= 33 ? '#7CFF6B' : '#FF6B35';
    perf.fps.textContent = String(snap.telemetry.fps);
    perf.ms.textContent = `${snap.telemetry.frameMs.toFixed(1)} ms`;
    perf.warp.textContent = `${snap.telemetry.maxWarpFrameMs.toFixed(1)} ms`;
    perf.warp.style.color = warpCol;
    perf.calls.textContent = String(snap.telemetry.drawCalls);
    perf.tris.textContent = snap.telemetry.triangles.toLocaleString();
    perf.mats.textContent = String(snap.telemetry.materials);
  }

  private updateVotingStrip(
    container: HTMLElement,
    snap: EngineHudSnapshot,
    settings: AccessibilitySettings,
    tr: ReturnType<typeof t>,
  ): void {
    const v = snap.voting;
    if (!v) {
      if (this.lastVoteKey !== 'none') {
        this.lastVoteKey = 'none';
        container.innerHTML = '';
      }
      return;
    }

    if (v.locked && v.winner && snap.p1.lap === 1) {
      const key = `locked:${v.winner}`;
      if (this.lastVoteKey !== key) {
        this.lastVoteKey = key;
        const winDef = DIMENSIONS[v.winner];
        container.innerHTML = `
          <div class="voting-strip" style="min-width:300px;text-align:center;">
            <div style="font-size:0.78rem;color:var(--text-muted);">${tr.hud.voteLocked}</div>
            <div style="font-size:1.05rem;font-weight:900;color:${winDef.palette.light};display:inline-flex;align-items:center;gap:8px;">
              ${renderDimensionIcon(v.winner, winDef.palette.accent, 18)}
              <span>${tr.dimensions[v.winner].name} — ${tr.dimensions[v.winner].mutator}</span>
            </div>
          </div>
        `;
      }
      return;
    }

    if (!v.active) {
      if (this.lastVoteKey !== 'none') {
        this.lastVoteKey = 'none';
        container.innerHTML = '';
      }
      return;
    }

    const activeKey = `active:${v.candidates.join(',')}:${settings.colorblindMode}:${snap.isSplitScreen}`;
    if (this.lastVoteKey !== activeKey) {
      this.lastVoteKey = activeKey;
      container.innerHTML = `
        <div class="voting-strip">
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.78rem;">
            <b style="display:inline-flex;align-items:center;gap:6px;"><img src="${UI_ASSETS.travelRingFlare}" class="vote-ring-icon" alt="" />${tr.hud.votingTitle}</b>
            <span class="mono" data-vote-timer style="color:#f0e442;font-weight:900;">${Math.max(0, v.timeRemaining).toFixed(1)}s</span>
            <span style="color:var(--text-muted);">${snap.isSplitScreen ? tr.hud.votingHint2P : tr.hud.votingHint}</span>
          </div>
          <div class="voting-cards">
            ${v.candidates
              .map((c, idx) => {
                const d = DIMENSIONS[c];
                const col = settings.colorblindMode ? d.okabeColor : d.palette.accent;
                return `
                  <div class="vote-card" data-vote-card="${c}" style="border-left:3px solid ${col}">
                    <div style="display:flex;justify-content:space-between;align-items:center;font-weight:800;gap:4px;">
                      <span style="display:inline-flex;align-items:center;gap:4px;">${renderDimensionIcon(c, col, 13)}[${idx + 1}] ${tr.dimensions[c].name}</span>
                      <span class="mono" data-vote-total="${c}">0.0</span>
                    </div>
                    <div style="font-size:0.68rem;color:var(--text-muted);margin-top:2px;">${tr.dimensions[c].mutator}</div>
                    <div class="vote-bar-track">
                      <div class="vote-bar-fill" data-vote-fill="${c}" style="width:0%;background:${col};"></div>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
      `;
    }

    // Update vote weights & timer smoothly without recreating cards
    const totals = computeVoteTotals(v, snap.allRacers);
    const maxTotal = Math.max(1, ...Object.values(totals));
    const p1Pick = v.votes[snap.p1.id];

    const timerEl = container.querySelector<HTMLElement>('[data-vote-timer]');
    if (timerEl) timerEl.textContent = `${Math.max(0, v.timeRemaining).toFixed(1)}s`;

    for (const c of v.candidates) {
      const card = container.querySelector<HTMLElement>(`[data-vote-card="${c}"]`);
      const totalEl = container.querySelector<HTMLElement>(`[data-vote-total="${c}"]`);
      const fillEl = container.querySelector<HTMLElement>(`[data-vote-fill="${c}"]`);
      const pct = Math.round((totals[c] / maxTotal) * 100);
      if (card) card.classList.toggle('picked', p1Pick === c);
      if (totalEl) totalEl.textContent = totals[c].toFixed(1);
      if (fillEl) fillEl.style.width = `${pct}%`;
    }
  }

  private ensureMinimapCache(canvas: HTMLCanvasElement, snap: EngineHudSnapshot): void {
    const model = snap.trackModel;
    if (this.minimapTrackId === model.def.id) return;
    this.minimapTrackId = model.def.id;

    const samples = model.mainSpline.samples;
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const s of samples) {
      if (s.pos.x < minX) minX = s.pos.x;
      if (s.pos.x > maxX) maxX = s.pos.x;
      if (s.pos.z < minZ) minZ = s.pos.z;
      if (s.pos.z > maxZ) maxZ = s.pos.z;
    }

    const pad = 16;
    const scale = Math.min(
      (canvas.width - pad * 2) / Math.max(1, maxX - minX),
      (canvas.height - pad * 2) / Math.max(1, maxZ - minZ),
    );
    const ox = (canvas.width - (maxX - minX) * scale) * 0.5 - minX * scale;
    const oz = (canvas.height - (maxZ - minZ) * scale) * 0.5 - minZ * scale;

    this.minimapScale = scale;
    this.minimapOx = ox;
    this.minimapOz = oz;
    const toPx = (x: number, z: number) => ({ x: ox + x * scale, y: oz + z * scale });

    const sampleToPts = (arr: typeof samples) => {
      const out: { x: number; y: number }[] = [];
      const stride = Math.max(1, Math.floor(arr.length / 180));
      for (let i = 0; i < arr.length; i += stride) {
        out.push(toPx(arr[i].pos.x, arr[i].pos.z));
      }
      return out;
    };

    this.minimapMainPts = sampleToPts(samples);
    this.minimapForkPts = {
      main: this.minimapMainPts,
      forkA: sampleToPts(model.forkASpline.samples),
      forkB: sampleToPts(model.forkBSpline.samples),
    };

    this.minimapShortcutPts = [];
    for (let i = 0; i <= 8; i++) {
      const sp = model.sampleShortcutPosition(i / 8);
      this.minimapShortcutPts.push(toPx(sp.pos.x, sp.pos.z));
    }
    this.minimapGatePt = toPx(samples[0].pos.x, samples[0].pos.z);
  }

  private drawMinimap(
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D | null,
    snap: EngineHudSnapshot,
  ): void {
    if (!ctx) return;
    this.ensureMinimapCache(canvas, snap);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const strokePoly = (pts: { x: number; y: number }[], closed: boolean) => {
      if (pts.length === 0) return;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      if (closed) ctx.closePath();
      ctx.stroke();
    };

    ctx.strokeStyle = 'rgba(0, 204, 255, 0.55)';
    ctx.lineWidth = 5;
    strokePoly(this.minimapMainPts, true);
    ctx.strokeStyle = '#e6f7ff';
    ctx.lineWidth = 2.2;
    strokePoly(this.minimapMainPts, true);

    if (snap.activeFork !== 'main') {
      ctx.strokeStyle = '#00ccff';
      ctx.lineWidth = 4;
      strokePoly(this.minimapForkPts[snap.activeFork], true);
    }

    if (snap.shortcutOpen) {
      ctx.strokeStyle = '#fdd600';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([4, 3]);
      strokePoly(this.minimapShortcutPts, false);
      ctx.setLineDash([]);
    }

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#fdd600';
    ctx.lineWidth = 2;
    ctx.fillRect(this.minimapGatePt.x - 4, this.minimapGatePt.y - 4, 8, 8);
    ctx.strokeRect(this.minimapGatePt.x - 4, this.minimapGatePt.y - 4, 8, 8);

    const ox = this.minimapOx;
    const oz = this.minimapOz;
    const scale = this.minimapScale;

    if (snap.isGateDash && snap.gateDashTargetS !== null) {
      const gf = snap.trackModel.sampleFrame(snap.gateDashTargetS, snap.activeFork);
      const gx = ox + gf.pos.x * scale;
      const gy = oz + gf.pos.z * scale;
      ctx.save();
      ctx.fillStyle = '#fdd600';
      ctx.strokeStyle = '#00ccff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gx, gy - 7);
      ctx.lineTo(gx + 7, gy);
      ctx.lineTo(gx, gy + 7);
      ctx.lineTo(gx - 7, gy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    for (const r of snap.allRacers) {
      const px = ox + r.worldX * scale;
      const py = oz + r.worldZ * scale;
      ctx.fillStyle = r.humanIndex === 0 ? '#fdd600' : r.humanIndex === 1 ? '#00ccff' : '#fb2669';

      if (r.isHuman) {
        // Directional chevron triangle pointing along racer yaw
        const dirX = -Math.sin(r.worldYaw);
        const dirZ = -Math.cos(r.worldYaw);
        const sideX = dirZ;
        const sideZ = -dirX;
        ctx.beginPath();
        ctx.moveTo(px + dirX * 7, py + dirZ * 7);
        ctx.lineTo(px - dirX * 4 + sideX * 4.5, py - dirZ * 4 + sideZ * 4.5);
        ctx.lineTo(px - dirX * 4 - sideX * 4.5, py - dirZ * 4 - sideZ * 4.5);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}
