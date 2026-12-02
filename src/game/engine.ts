import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {
  CHARACTER_LIST,
  CHARACTERS,
  DEFAULT_VEHICLE_RIG,
  TRIM_PALETTE_LIST,
  WHEEL_PART_LIST,
  WING_PART_LIST,
} from '../data/characters';
import {
  DEFAULT_CC0_CHARACTER_MODELS,
  DEFAULT_CC0_KART_MODELS,
  DEFAULT_CC0_TIRE_MODELS,
} from '../data/cc0Defaults';
import { DIMENSIONS, LITE_PLAYABLE_DIMENSIONS } from '../data/dimensions';
import { getCharacterName, t } from '../data/i18n';
import { TRACKS } from '../data/tracks';
import { computeVehicleStats, DEFAULT_VEHICLE_ID, VEHICLE_LIST, VEHICLES } from '../data/vehicles';
import { AI_DIFFICULTY_PROFILES, computeAiInput, pickAiVote } from './ai';
import { ProceduralAudio } from './audio';
import { type CommentatorState, RaceCommentator } from './commentator';
import { type CrosstalkMessage, CrosstalkManager } from './crosstalk';
import { readGamepadInput } from './gamepad';
import {
  applyGateFilter,
  grantItemToRacer,
  rollItem,
  stepProjectiles,
  updateItemStaleTimer,
  useHeldItem,
} from './itemSystem';
import {
  createKartVisual,
  KartVisual,
  ShowroomAction,
  syncKartVisual,
  syncShowroomKartVisual,
} from './meshes';
import { modelLibrary } from './modelLoader';
import {
  applyBumpImpulses,
  FIXED_DT,
  getEffectiveMutator,
  stepRacerPhysics,
  updateSlipstream,
} from './physics';
import { createSpeedLinesVignetteShader } from './shaders';
import { TrackGeometryModel, wrapDistanceDiff } from './spline';
import { recordLapAndGhost, saveProgress } from './storage';
import type {
  AccessibilitySettings,
  ActiveProjectile,
  CharacterId,
  DimensionId,
  ForkId,
  GameMode,
  GhostSample,
  HazardInstance,
  PlayableDimensionId,
  PlayerProgress,
  RaceConfig,
  RacerInput,
  RacerState,
  TelemetrySnapshot,
  TrackId,
  VehicleId,
  VehicleRig,
  VotingState,
} from './types';
import { castVote, createVotingState, pickVotingCandidates, resolveVote } from './voting';
import { RaceWorld3D } from './world';

export interface RaceCallbacks {
  onHudUpdate: (snapshot: EngineHudSnapshot) => void;
  onRaceFinished: (summary: RaceFinishSummary) => void;
}

export interface EngineHudSnapshot {
  phase: 'countdown' | 'racing' | 'paused';
  countdownValue: number;
  raceTimeSec: number;
  trackId: TrackId;
  raceMode: GameMode;
  isSplitScreen: boolean;
  isFragmenRush: boolean;
  fragmenRushRemaining: number;
  isGateDash: boolean;
  gateDashRemaining: number;
  gateDashTargetS: number | null;
  p1: RacerState;
  p2: RacerState | null;
  allRacers: RacerState[];
  activeFork: ForkId;
  voting: VotingState | null;
  lockedDimension: PlayableDimensionId | null;
  shortcutOpen: boolean;
  telemetry: TelemetrySnapshot;
  showPerfOverlay: boolean;
  trackModel: TrackGeometryModel;
  commentator: CommentatorState;
  crosstalk: CrosstalkMessage | null;
  cornerWarning: 'left' | 'right' | null;
  cornerSeverity: number;
  rivals: {
    id: string;
    characterId: CharacterId;
    name: string;
    rank: number;
    gapMeters: number;
    isHuman: boolean;
  }[];
}

export interface RaceFinishSummary {
  config: RaceConfig;
  standings: RacerState[];
  bestLapSec: number;
  isNewRecord: boolean;
  earnedLumen: number;
  gpTotals?: { id: string; name: string; characterId: CharacterId; points: number; isHuman: boolean }[];
  telemetry: TelemetrySnapshot;
}

export interface ShowcaseOptions {
  view: 'kart' | 'track';
  charId: CharacterId;
  vehicleId?: VehicleId;
  dimId: DimensionId;
  trackId: TrackId;
  action: ShowroomAction;
  rig?: VehicleRig;
  garageFramed?: boolean;
}

export class GameEngine {
  readonly renderer: THREE.WebGLRenderer;
  readonly world: RaceWorld3D;
  readonly audio = new ProceduralAudio();
  readonly commentator: RaceCommentator;
  readonly crosstalk = new CrosstalkManager();
  readonly progress: PlayerProgress;

  private composer: EffectComposer;
  private renderPass: RenderPass;
  private bloomPass: UnrealBloomPass;
  private speedLinesPass: ShaderPass;
  private adaptiveScale = 1.0;
  private appliedDpr = 1.0;
  private emaFrameMs = 16.6;
  private scaleAdjustTimer = 0;
  private sortedRacers: RacerState[] = [];

  private cam1: THREE.PerspectiveCamera;
  private cam2: THREE.PerspectiveCamera;
  private previewCam: THREE.PerspectiveCamera;
  private previewVisual: KartVisual | null = null;
  private previewCharId: CharacterId = 'ratri';
  private previewVehicleId: VehicleId = DEFAULT_VEHICLE_ID;
  private previewDimId: DimensionId = 'base';
  private previewTrackId: TrackId = 'lembah_prisma';
  private previewView: 'kart' | 'track' = 'kart';
  private previewAction: ShowroomAction = 'idle';
  private previewRig: VehicleRig = { ...DEFAULT_VEHICLE_RIG };
  private previewGarageFramed = false;
  private previewTrackModel: TrackGeometryModel | null = null;
  private previewGroup = new THREE.Group();
  private vfxTick = 0;

  // Interactive 360 orbit camera state for Showroom & Flyover (front-right 3/4 hero angle)
  private orbitYaw = 2.52;
  private orbitPitch = 0.19;
  private orbitDist = 5.2;
  private isDraggingOrbit = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private flyoverS = 20;

  private modeState: 'menu' | 'countdown' | 'racing' | 'paused' | 'finished' = 'menu';
  private config: RaceConfig | null = null;
  private trackModel: TrackGeometryModel | null = null;
  private racers: RacerState[] = [];
  private racerVisuals = new Map<string, KartVisual>();
  private ghostVisual: KartVisual | null = null;
  private ghostPlayback: GhostSample[] = [];
  private ghostRecording: GhostSample[] = [];
  private ghostRecordTimer = 0;

  private itemBoxes: {
    id: number;
    s: number;
    d: number;
    fraction: number;
    lateralFraction: number;
    active: boolean;
    respawnTimer: number;
  }[] = [];
  private fragmenPickups: {
    id: number;
    s: number;
    d: number;
    fraction: number;
    lateralFraction: number;
    active: boolean;
    respawnTimer: number;
  }[] = [];
  private hazards: HazardInstance[] = [];
  private projectiles: ActiveProjectile[] = [];
  private nextProjId = { value: 1 };

  private voting: VotingState | null = null;
  private voteTriggered = false;
  private lockedDimension: PlayableDimensionId | null = null;
  private chosenLap2Fork: ForkId = 'forkA';

  private raceTimeSec = 0;
  private countdownTimer = 0;
  private lastCountdownInt = 4;
  private fragmenRushDuration = 75;
  private gateDashDuration = 60;
  private gateDashTargetS: number | null = null;
  private gateDashDimIdx = 0;
  private prevP1Rank = 1;
  private raceIntroSpoken = false;
  private camShake = 0;
  private accumDt = 0;
  private lastRafMs = 0;
  private rafId = 0;
  private totalTimeSec = 0;

  private cam1Pos = new THREE.Vector3(0, 6, 15);
  private cam2Pos = new THREE.Vector3(0, 6, 15);
  private showPerfOverlay = false;
  private isShowroomStageBuilt = false;
  private glbRefreshTimer: ReturnType<typeof setTimeout> | null = null;
  private unsubModels: (() => void) | null = null;

  // Scratch vectors to avoid per-frame allocations
  private readonly _vRight = new THREE.Vector3();
  private readonly _vUp = new THREE.Vector3();
  private readonly _vTan = new THREE.Vector3();
  private readonly _camDir = new THREE.Vector3();
  private readonly _camTarget = new THREE.Vector3();
  private readonly _sunFocus = new THREE.Vector3();
  private readonly _mGhost = new THREE.Matrix4();

  private keysDown = new Set<string>();
  private keysJustPressed = new Set<string>();

  private telemetry: TelemetrySnapshot = {
    fps: 60,
    frameMs: 16.6,
    maxWarpFrameMs: 0,
    drawCalls: 0,
    triangles: 0,
    materials: 12,
    firstMiniTurboSec: null,
    seamGrazeCount: 0,
    airTrickCount: 0,
    itemHoldMaxSec: 0,
    staleAutoPops: 0,
    gateConversions: 0,
  };
  private fpsAccum = 0;
  private fpsFrames = 0;

  private callbacks: RaceCallbacks;

  constructor(container: HTMLElement, progress: PlayerProgress, callbacks: RaceCallbacks) {
    this.progress = progress;
    this.callbacks = callbacks;

    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(w, h);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(this.renderer.domElement);

    this.world = new RaceWorld3D();
    this.world.setupEnvironment(this.renderer);
    this.commentator = new RaceCommentator(
      () => this.audio.getContext(),
      (speaking) => this.audio.setCommentatorDucking(speaking),
    );
    this.cam1 = new THREE.PerspectiveCamera(64, w / h, 0.2, 1900);
    this.cam2 = new THREE.PerspectiveCamera(56, w / (h * 0.5), 0.2, 1900);
    this.previewCam = new THREE.PerspectiveCamera(46, w / h, 0.2, 1900);

    // Post-processing EffectComposer with lighter 2x MSAA & half-res Bloom
    const rt = new THREE.WebGLRenderTarget(w, h, {
      type: THREE.HalfFloatType,
      samples: 2,
    });
    this.composer = new EffectComposer(this.renderer, rt);
    this.composer.setPixelRatio(this.renderer.getPixelRatio());
    this.composer.setSize(w, h);

    this.renderPass = new RenderPass(this.world.scene, this.previewCam);
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5))),
      0.26,
      0.34,
      0.95,
    );
    this.speedLinesPass = new ShaderPass(createSpeedLinesVignetteShader());

    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.speedLinesPass);
    this.composer.addPass(new OutputPass());

    this.world.scene.add(this.previewGroup);
    this.unsubModels = modelLibrary.subscribe(() => {
      this.previewVisual?.syncGlbAttachments(modelLibrary);
      for (const vis of this.racerVisuals.values()) {
        vis.syncGlbAttachments(modelLibrary);
      }
      if (this.modeState !== 'menu' || this.previewView === 'track') {
        if (this.glbRefreshTimer !== null) clearTimeout(this.glbRefreshTimer);
        this.glbRefreshTimer = setTimeout(() => {
          this.glbRefreshTimer = null;
          if (this.modeState !== 'menu' || this.previewView === 'track') {
            this.world.refreshGlbWorldModels();
          }
        }, 180);
      }
    });
    void modelLibrary.init().then(() => modelLibrary.preloadCore());

    this.setShowcaseMode({
      view: 'kart',
      charId: 'ratri',
      dimId: 'base',
      trackId: 'lembah_prisma',
      action: 'idle',
    });

    this.applySettings(this.progress.settings);
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.addEventListener('wheel', this.onWheel, { passive: true });

    this.lastRafMs = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  applySettings(settings: AccessibilitySettings): void {
    this.progress.settings = { ...settings };
    this.adaptiveScale = 1.0;
    this.audio.setVolumes(settings.musicVolume, settings.sfxVolume);
    this.commentator.applySettings(settings);
    this.world.applyQualityPreset(settings.qualityPreset);
    this.applyQualityRuntime();
  }

  private getTargetDpr(): number {
    const preset = this.progress.settings.qualityPreset ?? 'medium';
    const isSplit = this.modeState !== 'menu' && this.config?.mode === 'split_screen';
    const maxDpr = preset === 'low' ? 0.8 : preset === 'medium' ? 1.0 : 1.45;
    const rawCap = isSplit ? Math.min(preset === 'high' ? 1.15 : 0.95, maxDpr) : Math.min(window.devicePixelRatio || 1, maxDpr);
    return Number((rawCap * (preset === 'low' ? 1.0 : this.adaptiveScale)).toFixed(2));
  }

  private applyQualityRuntime(): void {
    const preset = this.progress.settings.qualityPreset ?? 'medium';
    const isSplit = this.modeState !== 'menu' && this.config?.mode === 'split_screen';
    const dpr = this.getTargetDpr();
    this.appliedDpr = dpr;
    this.renderer.setPixelRatio(dpr);
    this.composer.setPixelRatio(dpr);
    this.renderer.shadowMap.enabled = !isSplit && preset !== 'low';
    this.bloomPass.enabled = !this.progress.settings.reducedMotion && preset !== 'low';
    this.onResize();
  }

  dispose(): void {
    cancelAnimationFrame(this.rafId);
    if (this.glbRefreshTimer !== null) {
      clearTimeout(this.glbRefreshTimer);
      this.glbRefreshTimer = null;
    }
    this.commentator.stop();
    this.unsubModels?.();
    this.unsubModels = null;
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.removeEventListener('wheel', this.onWheel);
    this.clearRaceVisuals();
    this.previewVisual?.dispose();
    this.composer.dispose();
    this.renderer.dispose();
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (this.modeState !== 'menu') return;
    this.isDraggingOrbit = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.isDraggingOrbit || this.modeState !== 'menu') return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.orbitYaw -= dx * 0.008;
    this.orbitPitch = Math.max(0.06, Math.min(1.12, this.orbitPitch + dy * 0.006));
  };

  private onPointerUp = (): void => {
    this.isDraggingOrbit = false;
  };

  private onWheel = (e: WheelEvent): void => {
    if (this.modeState !== 'menu') return;
    this.orbitDist = Math.max(3.4, Math.min(12.5, this.orbitDist + e.deltaY * 0.004));
  };

  private onResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.bloomPass.setSize(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5)));
    this.previewCam.aspect = w / h;
    this.previewCam.updateProjectionMatrix();
    if (this.config?.mode === 'split_screen') {
      this.cam1.aspect = w / (h * 0.5);
      this.cam2.aspect = w / (h * 0.5);
    } else {
      this.cam1.aspect = w / h;
    }
    this.cam1.updateProjectionMatrix();
    this.cam2.updateProjectionMatrix();
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    this.audio.unlock();
    const code = e.code;
    if (!this.keysDown.has(code)) {
      this.keysJustPressed.add(code);
    }
    this.keysDown.add(code);

    if (code === 'F3') {
      e.preventDefault();
      this.showPerfOverlay = !this.showPerfOverlay;
    }
    if ((code === 'Escape' || code === 'KeyP') && (this.modeState === 'racing' || this.modeState === 'paused')) {
      this.togglePause();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keysDown.delete(e.code);
  };

  setShowcaseMode(opts: ShowcaseOptions): void {
    const comingFromRace = this.modeState !== 'menu';
    const prevView = this.previewView;
    const prevTrack = this.previewTrackId;
    const prevChar = this.previewCharId;
    const prevVehicle = this.previewVehicleId;
    const nextVehicle = opts.vehicleId ?? this.progress.vehicleId ?? CHARACTERS[opts.charId].defaultVehicle;
    const nextRig = opts.rig ?? this.progress.rig;
    const rigChanged =
      nextRig.wheels !== this.previewRig.wheels ||
      nextRig.wing !== this.previewRig.wing ||
      nextRig.trim !== this.previewRig.trim;

    this.previewView = opts.view;
    this.previewCharId = opts.charId;
    this.previewVehicleId = nextVehicle;
    this.previewDimId = opts.dimId;
    this.previewTrackId = opts.trackId;
    this.previewAction = opts.action;
    this.previewRig = { ...nextRig };
    this.previewGarageFramed = Boolean(opts.garageFramed);
    this.modeState = 'menu';

    this.commentator.stop();
    this.crosstalk.clear();
    this.audio.setEngineState(false, 0, false);
    this.audio.setDriftState(false, 0);
    this.audio.setMusicState('menu');
    this.clearRaceVisuals();

    if (comingFromRace) {
      this.config = null;
      this.trackModel = null;
      this.racers = [];
      this.sortedRacers = [];
      this.projectiles = [];
      this.hazards = [];
      this.itemBoxes = [];
      this.fragmenPickups = [];
      this.voting = null;
      this.lockedDimension = null;
      this.voteTriggered = false;
      this.gateDashTargetS = null;
      this.keysDown.clear();
      this.keysJustPressed.clear();
      this.camShake = 0;
      this.orbitYaw = 2.52;
      this.orbitPitch = 0.19;
      this.orbitDist = 5.2;
    }

    this.world.warpTunnelMesh.visible = false;
    this.renderer.setScissorTest(false);
    this.renderer.setViewport(0, 0, window.innerWidth, window.innerHeight);
    if (comingFromRace) {
      this.applyQualityRuntime();
    }
    this.renderer.shadowMap.enabled = (this.progress.settings.qualityPreset ?? 'medium') !== 'low';
    this.renderPass.camera = this.previewCam;

    if (opts.view === 'kart') {
      void modelLibrary.loadModel('characters', DEFAULT_CC0_CHARACTER_MODELS[opts.charId]);
      void modelLibrary.loadModel('karts', DEFAULT_CC0_KART_MODELS[nextVehicle]?.modelId ?? nextVehicle);
      void modelLibrary.loadModel('tires', DEFAULT_CC0_TIRE_MODELS[this.previewRig.wheels]);
      if (comingFromRace || prevView !== 'kart' || !this.isShowroomStageBuilt || !this.previewVisual) {
        this.world.buildShowroomStage();
        this.isShowroomStageBuilt = true;
      }
      if (comingFromRace || prevChar !== opts.charId || prevVehicle !== nextVehicle || rigChanged || !this.previewVisual) {
        this.previewGroup.clear();
        this.previewVisual?.dispose();
        this.previewVisual = createKartVisual(opts.charId, this.world.mats, false, this.previewRig, nextVehicle);
        this.previewVisual.syncGlbAttachments(modelLibrary);
        this.previewGroup.add(this.previewVisual.root);
      } else {
        this.previewVisual?.syncGlbAttachments(modelLibrary);
      }
      this.previewGroup.visible = true;
    } else {
      this.isShowroomStageBuilt = false;
      this.previewGroup.visible = false;
      void modelLibrary.preloadCore();
      if (comingFromRace || prevView !== 'track' || prevTrack !== opts.trackId || !this.previewTrackModel) {
        const trackDef = TRACKS[opts.trackId];
        const model = new TrackGeometryModel(trackDef);
        this.previewTrackModel = model;
        const len = model.mainSpline.totalLength;
        const boxes: {
          id: number;
          s: number;
          d: number;
          fraction: number;
          lateralFraction: number;
          active: boolean;
          respawnTimer: number;
        }[] = [];
        let bid = 1;
        for (const frac of trackDef.itemRows) {
          const s = frac * len;
          const samp = model.mainSpline.sampleAtDistance(s);
          for (const lat of [-0.45, 0, 0.45]) {
            boxes.push({
              id: bid++,
              s,
              d: lat * (samp.width * 0.5),
              fraction: frac,
              lateralFraction: lat,
              active: true,
              respawnTimer: 0,
            });
          }
        }
        const frags: {
          id: number;
          s: number;
          d: number;
          fraction: number;
          lateralFraction: number;
          active: boolean;
          respawnTimer: number;
        }[] = [];
        let fid = 1;
        for (const arc of trackDef.fragmenArcs) {
          for (let k = 0; k < arc.count; k++) {
            const frac = (arc.startFraction + k * (10.5 / len)) % 1;
            const s = frac * len;
            const samp = model.mainSpline.sampleAtDistance(s);
            frags.push({
              id: fid++,
              s,
              d: arc.lateralFraction * (samp.width * 0.5),
              fraction: frac,
              lateralFraction: arc.lateralFraction,
              active: true,
              respawnTimer: 0,
            });
          }
        }
        this.world.buildTrack(model, frags, boxes, []);
        this.flyoverS = len * 0.94;
      }
      this.world.setActiveFork(opts.dimId === 'base' ? 'main' : 'forkA');
      this.world.setShortcutOpen(opts.dimId !== 'base');
    }

    // Pre-snap palette immediately so instant screenshots capture exact target Dimension
    this.world.updateDimensionPalette({
      targetDim: opts.dimId,
      lap2Winner: opts.dimId,
      isPeakBiasLap3: false,
      isShowroomStage: opts.view === 'kart',
      colorblindMode: this.progress.settings.colorblindMode,
      highContrast: this.progress.settings.highContrast,
      dt: 1.0,
      timeSec: this.totalTimeSec,
      cameraPos: this.previewCam.position,
    });
  }

  setupMenuPreview(charId: CharacterId, dimId: DimensionId, vehicleId?: VehicleId): void {
    this.setShowcaseMode({
      view: 'kart',
      charId,
      vehicleId: vehicleId ?? this.progress.vehicleId ?? CHARACTERS[charId].defaultVehicle,
      dimId,
      trackId: this.previewTrackId,
      action: this.previewAction,
      rig: this.progress.rig,
      garageFramed: true,
    });
  }

  returnToMenu(charId: CharacterId, dimId: DimensionId): void {
    this.setupMenuPreview(charId, dimId);
  }

  getDebugState() {
    return {
      modeState: this.modeState,
      previewView: this.previewView,
      isShowroomStageBuilt: this.isShowroomStageBuilt,
      showroomVisible: this.world.isShowroomVisible(),
      trackChildren: this.world.getTrackChildCount(),
      racerCount: this.racers.length,
    };
  }

  togglePause(): void {
    if (this.modeState === 'racing') {
      this.modeState = 'paused';
      this.commentator.stop();
      this.audio.setEngineState(false, 0, false);
      this.audio.setDriftState(false, 0);
      this.emitHud();
    } else if (this.modeState === 'paused') {
      this.modeState = 'racing';
      this.emitHud();
    }
  }

  private buildCommentatorCtx(r: RacerState, extra: { rival?: string; dimension?: string; ability?: string; lapTime?: string } = {}) {
    const tr = t('en');
    const trackName = tr.tracks[this.config?.trackId ?? 'lembah_prisma']?.name ?? 'Circuit';
    const vehId = r.vehicleId ?? DEFAULT_VEHICLE_ID;
    return {
      driver: getCharacterName('en', r.characterId),
      track: trackName,
      machine: tr.vehicles[vehId]?.name ?? vehId,
      ability: extra.ability ?? tr.vehicles[vehId]?.abilityName ?? 'Signature Boost',
      rank: r.rank,
      rival: extra.rival,
      dimension: extra.dimension,
      lapTime: extra.lapTime,
    };
  }

  startRace(config: RaceConfig): void {
    this.audio.unlock();
    this.audio.setVolumes(this.progress.settings.musicVolume, this.progress.settings.sfxVolume);
    this.commentator.stop();
    this.crosstalk.clear();
    this.commentator.applySettings(this.progress.settings);
    this.isShowroomStageBuilt = false;
    this.config = config;
    void modelLibrary.preloadCore();
    this.previewGroup.visible = false;
    this.clearRaceVisuals();

    const trackDef = TRACKS[config.trackId];
    const trackModel = new TrackGeometryModel(trackDef);
    this.trackModel = trackModel;
    const trackLen = trackModel.mainSpline.totalLength;

    this.itemBoxes = [];
    let boxId = 1;
    for (const frac of trackDef.itemRows) {
      const s = frac * trackLen;
      const sample = trackModel.mainSpline.sampleAtDistance(s);
      for (const lat of [-0.45, 0, 0.45]) {
        this.itemBoxes.push({
          id: boxId++,
          s,
          d: lat * (sample.width * 0.5),
          fraction: frac,
          lateralFraction: lat,
          active: true,
          respawnTimer: 0,
        });
      }
    }

    this.fragmenPickups = [];
    let fragId = 1;
    const extraArcs = config.mode === 'fragmen_rush' ? 2 : 1;
    for (let copy = 0; copy < extraArcs; copy++) {
      for (const arc of trackDef.fragmenArcs) {
        for (let k = 0; k < arc.count; k++) {
          const frac = (arc.startFraction + k * (10.5 / trackLen) + copy * (48 / trackLen)) % 1;
          const s = frac * trackLen;
          const sample = trackModel.mainSpline.sampleAtDistance(s);
          const latSign = copy === 1 ? -1 : 1;
          const latFrac = arc.lateralFraction * latSign;
          this.fragmenPickups.push({
            id: fragId++,
            s,
            d: latFrac * (sample.width * 0.5),
            fraction: frac,
            lateralFraction: latFrac,
            active: true,
            respawnTimer: 0,
          });
        }
      }
    }

    this.hazards = trackDef.hazardSpots.map((h, idx) => {
      const s = h.fraction * trackLen;
      const sample = trackModel.mainSpline.sampleAtDistance(s);
      return {
        id: idx + 1,
        fraction: h.fraction,
        lateralFraction: h.lateralFraction,
        s,
        d: h.lateralFraction * (sample.width * 0.5),
        cyclePeriod: 3.6,
        phaseOffset: idx * 0.85,
        active: false,
        telegraph: 0,
      };
    });

    this.projectiles = [];
    this.world.buildTrack(trackModel, this.fragmenPickups, this.itemBoxes, this.hazards);

    this.racers = [];
    const isTimeAttack = config.mode === 'time_attack';
    const isSplit = config.mode === 'split_screen';
    const roster: { charId: CharacterId; vehicleId: VehicleId; isHuman: boolean; humanIdx: number; name: string }[] = [];

    const lang = this.progress.settings.language;
    const tr = t(lang);
    const p1Veh = config.p1Vehicle ?? this.progress.vehicleId ?? CHARACTERS[config.p1Character].defaultVehicle;
    roster.push({
      charId: config.p1Character,
      vehicleId: p1Veh,
      isHuman: true,
      humanIdx: 0,
      name: isSplit
        ? `P1 · ${getCharacterName(lang, config.p1Character)}`
        : `${getCharacterName(lang, config.p1Character)} ${tr.youTag}`,
    });

    if (isSplit) {
      const p2Veh = config.p2Vehicle ?? CHARACTERS[config.p2Character].defaultVehicle;
      roster.push({
        charId: config.p2Character,
        vehicleId: p2Veh,
        isHuman: true,
        humanIdx: 1,
        name: `P2 · ${getCharacterName(lang, config.p2Character)}`,
      });
    }

    if (!isTimeAttack) {
      const used = new Set(roster.map((r) => r.charId));
      const pool = CHARACTER_LIST.filter((c) => !used.has(c.id));
      // Keep GP opponents consistent per cup, rotate by track otherwise across all 10 chars & 15 vehicles
      const seedStr = config.mode === 'grand_prix' ? (config.cupId ?? 'prism_cup') : config.trackId;
      let hash = 0;
      for (let i = 0; i < seedStr.length; i++) hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
      const aiNeeded = Math.max(0, 6 - roster.length);
      for (let i = 0; i < Math.min(aiNeeded, pool.length); i++) {
        const c = pool[(i + hash) % pool.length];
        const vChoice = i % 2 === 0 ? c.defaultVehicle : VEHICLE_LIST[(i * 3 + hash) % VEHICLE_LIST.length].id;
        roster.push({
          charId: c.id,
          vehicleId: vChoice,
          isHuman: false,
          humanIdx: -1,
          name: getCharacterName(lang, c.id),
        });
      }
    }

    const diffProfile = AI_DIFFICULTY_PROFILES[config.difficulty];
    const startDim: DimensionId = isTimeAttack ? config.labDimension : 'base';
    const p1Rig = config.rig ?? this.progress.rig;

    roster.forEach((entry, idx) => {
      const charDef = CHARACTERS[entry.charId];
      const vehDef = VEHICLES[entry.vehicleId] ?? VEHICLES[DEFAULT_VEHICLE_ID];
      const loadout = this.progress.loadouts[this.progress.activeLoadoutIndex];
      const tiers = this.progress.lensTiers;
      const rig: VehicleRig =
        entry.humanIdx === 0
          ? { ...p1Rig }
          : entry.isHuman
            ? { ...DEFAULT_VEHICLE_RIG }
            : {
                wheels: WHEEL_PART_LIST[idx % WHEEL_PART_LIST.length],
                wing: WING_PART_LIST[idx % WING_PART_LIST.length],
                trim: TRIM_PALETTE_LIST[idx % TRIM_PALETTE_LIST.length],
              };
      const effectiveStats = computeVehicleStats(entry.vehicleId, rig);

      const startS = Math.max(4, 28 - idx * 4.2);
      const startD = (idx % 2 === 0 ? -1 : 1) * 3.2;
      const startFragmen = entry.isHuman && loadout.laju === 'start_fragmen' ? 10 : 0;
      const startShield = entry.isHuman && !isTimeAttack && loadout.tempur === 'pelindung_awal' ? 6.0 : 0;

      const state: RacerState = {
        id: entry.isHuman ? `human_${entry.humanIdx}` : `ai_${idx}`,
        name: entry.name,
        characterId: entry.charId,
        vehicleId: entry.vehicleId,
        abilityId: vehDef.abilityId,
        archetype: vehDef.archetype,
        isHuman: entry.isHuman,
        humanIndex: entry.humanIdx,
        loadout: entry.isHuman ? { ...loadout } : { ...this.progress.loadouts[idx % 5] },
        lensTiers: { ...tiers },
        rig,
        stats: effectiveStats,
        s: startS,
        d: startD,
        height: 0,
        vy: 0,
        speed: 0,
        headingOffset: 0,
        worldX: 0,
        worldY: 0,
        worldZ: 0,
        worldYaw: 0,
        lap: 1,
        activeDimension: startDim,
        activeFork: 'main',
        totalProgress: trackLen + startS,
        rank: idx + 1,
        finished: false,
        finishTimeSec: 0,
        lapStartSec: 0,
        bestLapSec: 0,
        onShortcut: false,
        isDrifting: false,
        driftDir: 0,
        driftChargeSec: 0,
        driftLevel: 0,
        isSeamGrazing: false,
        boostTimer: 0,
        boostStrength: 0,
        gliderBlend: 0,
        isAirborne: false,
        airTrickUsed: false,
        airTrickTimer: 0,
        airTrickCount: 0,
        airTrickCooldown: 0,
        overdriveCharge: 0,
        overdriveTimer: 0,
        slipstreamCharge: 0,
        fragmen: startFragmen,
        scoreFragmen: startFragmen,
        heldItem: null,
        secondItem: null,
        itemHoldTime: 0,
        itemStaleWarning: false,
        shieldTimer: startShield,
        spinOutTimer: 0,
        kawahImmuneUsedLap: 0,
        warpTunnelTimer: 0,
        warpTunnelTargetDim: null,
        incomingThreat: false,
        calloutKey: null,
        calloutTimer: 0,
        wheelSpin: 0,
        steerVisual: 0,
        mirrorTimer: 0,
        magnetTimer: 0,
        mistTimer: 0,
        launchChargeSec: 0,
        gateDashScore: 0,
        gateDashCombo: 0,
        lastLapDeltaSec: null,
        lapDeltaTimer: 0,
        suspensionDip: 0,
        isBraking: false,
        aiLineOffset: startD,
        aiLineTimer: 1.5,
        aiSkill: diffProfile.skill + (Math.random() - 0.5) * 0.04,
        aiAggression: diffProfile.aggression,
      };

      const frame = trackModel.sampleFrame(state.s, 'main');
      state.worldX = frame.pos.x + frame.right.x * state.d;
      state.worldY = frame.pos.y + frame.right.y * state.d;
      state.worldZ = frame.pos.z + frame.right.z * state.d;

      this.racers.push(state);
      void modelLibrary.loadModel('characters', DEFAULT_CC0_CHARACTER_MODELS[entry.charId]);
      void modelLibrary.loadModel('karts', DEFAULT_CC0_KART_MODELS[entry.vehicleId]?.modelId ?? entry.vehicleId);
      void modelLibrary.loadModel('tires', DEFAULT_CC0_TIRE_MODELS[rig.wheels]);
      const vis = createKartVisual(entry.charId, this.world.mats, false, rig, entry.vehicleId);
      vis.syncGlbAttachments(modelLibrary);
      this.racerVisuals.set(state.id, vis);
      this.world.scene.add(vis.root);
      this.world.scene.add(vis.trailGroup);
      this._vRight.set(frame.right.x, frame.right.y, frame.right.z);
      this._vUp.set(frame.up.x, frame.up.y, frame.up.z);
      this._vTan.set(frame.tangent.x, frame.tangent.y, frame.tangent.z);
      syncKartVisual(
        vis,
        state,
        this._vRight,
        this._vUp,
        this._vTan,
        0,
        this.progress.settings.colorblindMode,
      );
    });

    this.ghostRecording = [];
    this.ghostRecordTimer = 0;
    const ghostKey = `${config.trackId}_${startDim}`;
    this.ghostPlayback = isTimeAttack ? [...(this.progress.ghosts[ghostKey] ?? [])] : [];
    if (isTimeAttack && this.ghostPlayback.length > 0) {
      this.ghostVisual = createKartVisual(config.p1Character, this.world.mats, true, p1Rig, p1Veh);
      this.world.scene.add(this.ghostVisual.root);
    }

    this.voting = null;
    this.voteTriggered = false;
    this.lockedDimension = isTimeAttack && config.labDimension !== 'base' ? config.labDimension : null;
    this.chosenLap2Fork = Math.random() < 0.5 ? 'forkA' : 'forkB';
    this.syncForkZoneFeatures('main');
    this.world.setShortcutOpen(false);

    this.raceTimeSec = 0;
    this.prevP1Rank = 1;
    this.raceIntroSpoken = false;
    this.camShake = 0;
    this.vfxTick = 0;
    this.countdownTimer = 3.1;
    this.lastCountdownInt = 4;
    this.modeState = 'countdown';
    this.world.setCountdownLights('countdown', 3, 0);
    const isMoto =
      p1Veh === 'roket_kilat' ||
      p1Veh === 'sayap_seruling' ||
      p1Veh === 'panah_langit' ||
      p1Veh === 'bintang_orbit';
    this.audio.setEngineProfile(isMoto ? 'moto' : 'car');
    this.audio.setMusicState('pre_race');
    this.audio.playArenaIntro();

    if (config.mode === 'gate_dash') {
      this.gateDashDimIdx = 0;
      this.gateDashTargetS = 240 % trackLen;
      this.world.setGateDashTarget(trackModel, this.gateDashTargetS, 'main');
    } else {
      this.gateDashTargetS = null;
      this.world.setGateDashTarget(null, null);
    }

    this.telemetry = {
      fps: 60,
      frameMs: 16.6,
      maxWarpFrameMs: 0,
      drawCalls: 0,
      triangles: 0,
      materials: this.world.getMaterialCount(),
      firstMiniTurboSec: null,
      seamGrazeCount: 0,
      airTrickCount: 0,
      itemHoldMaxSec: 0,
      staleAutoPops: 0,
      gateConversions: 0,
    };

    this.adaptiveScale = 1.0;
    this.renderPass.camera = this.cam1;
    this.applyQualityRuntime();

    this.updateCamera(this.cam1, this.cam1Pos, this.racers[0], 1.0);
    if (isSplit && this.racers[1]) {
      this.updateCamera(this.cam2, this.cam2Pos, this.racers[1], 1.0);
    }

    this.renderer.compile(this.world.scene, this.cam1);
    this.emitHud();
  }

  private syncForkZoneFeatures(fork: ForkId): void {
    this.world.setActiveFork(fork);
    if (!this.trackModel) return;
    const def = this.trackModel.def;
    const fStart = Math.min(def.forkA.startFraction, def.forkB.startFraction);
    const fEnd = Math.max(def.forkA.endFraction, def.forkB.endFraction);
    const spline = this.trackModel.getSpline(fork);
    const len = spline.totalLength;

    for (const box of this.itemBoxes) {
      if (box.fraction >= fStart && box.fraction <= fEnd) {
        box.s = box.fraction * len;
        const samp = spline.sampleAtDistance(box.s);
        box.d = box.lateralFraction * (samp.width * 0.5);
      }
    }
    for (const frag of this.fragmenPickups) {
      if (frag.fraction >= fStart && frag.fraction <= fEnd) {
        frag.s = frag.fraction * len;
        const samp = spline.sampleAtDistance(frag.s);
        frag.d = frag.lateralFraction * (samp.width * 0.5);
      }
    }
    for (const haz of this.hazards) {
      if (haz.fraction >= fStart && haz.fraction <= fEnd) {
        haz.s = haz.fraction * len;
        const samp = spline.sampleAtDistance(haz.s);
        if (haz.lateralFraction !== undefined) {
          haz.d = haz.lateralFraction * (samp.width * 0.5);
        }
      }
    }
  }

  private clearRaceVisuals(): void {
    for (const vis of this.racerVisuals.values()) {
      this.world.scene.remove(vis.root);
      this.world.scene.remove(vis.trailGroup);
      vis.dispose();
    }
    this.racerVisuals.clear();
    if (this.ghostVisual) {
      this.world.scene.remove(this.ghostVisual.root);
      this.ghostVisual.dispose();
      this.ghostVisual = null;
    }
  }

  private readHumanInput(humanIdx: number, isSplit: boolean): RacerInput {
    const down = this.keysDown;
    const just = this.keysJustPressed;
    const gp = readGamepadInput(humanIdx, this.voting?.candidates ?? []);
    if (gp.pauseJustPressed && this.modeState === 'racing') {
      this.togglePause();
    }

    if (humanIdx === 0) {
      const accel = isSplit ? down.has('KeyW') : down.has('KeyW') || down.has('ArrowUp');
      const brake = isSplit ? down.has('KeyS') : down.has('KeyS') || down.has('ArrowDown');
      const left = isSplit ? down.has('KeyA') : down.has('KeyA') || down.has('ArrowLeft');
      const right = isSplit ? down.has('KeyD') : down.has('KeyD') || down.has('ArrowRight');
      const driftHeld = isSplit ? down.has('Space') : down.has('Space') || down.has('ShiftLeft');
      const driftJustPressed = isSplit
        ? just.has('Space')
        : just.has('Space') || just.has('ShiftLeft');
      const useItemJustPressed = isSplit
        ? just.has('KeyE') || just.has('KeyF')
        : just.has('KeyE') || just.has('KeyF') || just.has('Enter');

      let voteChoice: PlayableDimensionId | null = null;
      if (this.voting?.active) {
        if (just.has('Digit1')) voteChoice = this.voting.candidates[0] ?? null;
        else if (just.has('Digit2')) voteChoice = this.voting.candidates[1] ?? null;
        else if (just.has('Digit3')) voteChoice = this.voting.candidates[2] ?? null;
      }

      const keySteer = (right ? 1 : 0) - (left ? 1 : 0);
      return {
        throttle: Math.min(1, Math.max(accel ? 1 : 0, gp.throttle)),
        brake: Math.min(1, Math.max(brake ? 1 : 0, gp.brake)),
        steer: Math.abs(gp.steer) > 0.08 ? gp.steer : keySteer,
        driftHeld: driftHeld || gp.driftHeld,
        driftJustPressed: driftJustPressed || gp.driftJustPressed,
        useItemJustPressed: useItemJustPressed || gp.useItemJustPressed,
        overdriveJustPressed: just.has('KeyQ') || gp.overdriveJustPressed,
        voteChoice,
        voteCycleJustPressed: just.has('KeyV') || gp.voteCycleJustPressed,
      };
    }

    const accel = down.has('ArrowUp');
    const brake = down.has('ArrowDown');
    const left = down.has('ArrowLeft');
    const right = down.has('ArrowRight');
    const driftHeld = down.has('ShiftRight') || down.has('Slash');
    const driftJustPressed = just.has('ShiftRight') || just.has('Slash');
    const useItemJustPressed = just.has('Period') || just.has('KeyM');

    let voteChoice: PlayableDimensionId | null = null;
    if (this.voting?.active) {
      if (just.has('Digit9')) voteChoice = this.voting.candidates[0] ?? null;
      else if (just.has('Digit0')) voteChoice = this.voting.candidates[1] ?? null;
    }

    const keySteer = (right ? 1 : 0) - (left ? 1 : 0);
    return {
      throttle: Math.min(1, Math.max(accel ? 1 : 0, gp.throttle)),
      brake: Math.min(1, Math.max(brake ? 1 : 0, gp.brake)),
      steer: Math.abs(gp.steer) > 0.08 ? gp.steer : keySteer,
      driftHeld: driftHeld || gp.driftHeld,
      driftJustPressed: driftJustPressed || gp.driftJustPressed,
      useItemJustPressed: useItemJustPressed || gp.useItemJustPressed,
      overdriveJustPressed: just.has('ControlRight') || just.has('Comma') || gp.overdriveJustPressed,
      voteChoice,
      voteCycleJustPressed: just.has('KeyO') || gp.voteCycleJustPressed,
    };
  }

  private loop = (nowMs: number): void => {
    this.rafId = requestAnimationFrame(this.loop);
    const frameStart = performance.now();
    const wallDt = Math.max(0.001, (nowMs - this.lastRafMs) / 1000);
    const rawDt = Math.min(0.05, wallDt);
    this.lastRafMs = nowMs;
    this.totalTimeSec += rawDt;

    if (this.modeState === 'menu') {
      this.renderMenuPreview(rawDt);
      this.keysJustPressed.clear();
      return;
    }

    const activeDim = this.racers[0]?.activeDimension ?? 'base';
    const isPeakBias = (this.racers[0]?.lap ?? 1) >= 3 && this.lockedDimension !== null;
    const isBoostMusic = (this.racers[0]?.boostTimer ?? 0) > 0 || (this.racers[0]?.lap ?? 1) >= 2;
    this.audio.setMusicMood(activeDim, isBoostMusic ? 0.85 : 0.2, isPeakBias ? 1.1 : 1.0);
    const { beatPhase } = this.audio.update(
      rawDt,
      this.modeState === 'racing' || this.modeState === 'countdown',
    );

    if (this.modeState === 'countdown') {
      const isSplit = this.config?.mode === 'split_screen';
      for (const r of this.racers) {
        if (!r.isHuman) continue;
        const inp = this.readHumanInput(r.humanIndex, isSplit);
        if (inp.throttle > 0.25) {
          r.launchChargeSec = (r.launchChargeSec ?? 0) + rawDt;
          r.wheelSpin += rawDt * 18;
          if (!this.progress.settings.reducedMotion && Math.random() < 0.35) {
            this.world.vfx.emitBurst(r.worldX, r.worldY + 0.35, r.worldZ, '#FF9F43', 2, 4, 2, 0.55, 0.28, 8);
          }
        } else {
          r.launchChargeSec = Math.max(0, (r.launchChargeSec ?? 0) - rawDt * 1.8);
        }
        if (r.humanIndex === 0) {
          const ch = r.launchChargeSec ?? 0;
          this.audio.setLaunchChargeAudio(ch, ch > 1.9);
        }
        const vis = this.racerVisuals.get(r.id);
        if (vis && this.trackModel) {
          const f = this.trackModel.sampleFrame(r.s, r.activeFork);
          this._vRight.set(f.right.x, f.right.y, f.right.z);
          this._vUp.set(f.up.x, f.up.y, f.up.z);
          this._vTan.set(f.tangent.x, f.tangent.y, f.tangent.z);
          syncKartVisual(vis, r, this._vRight, this._vUp, this._vTan, this.totalTimeSec, this.progress.settings.colorblindMode);
        }
      }

      this.countdownTimer -= Math.min(0.35, wallDt);
      const ceilVal = Math.ceil(this.countdownTimer);
      if (ceilVal < this.lastCountdownInt && ceilVal >= 1 && ceilVal <= 3) {
        this.lastCountdownInt = ceilVal;
        this.audio.playCountdownStep(ceilVal as 1 | 2 | 3);
      }
      if (this.countdownTimer <= 0) {
        this.modeState = 'racing';
        this.audio.setMusicState('race');
        this.audio.playCountdownStep('go');
        let humanLaunchedPerfect = false;
        let humanStalled = false;
        for (const r of this.racers) {
          if (r.isHuman) {
            const charge = r.launchChargeSec ?? 0;
            const hasApex = r.abilityId === 'apex_launch';
            const minWin = hasApex ? 0.15 : 0.25;
            const maxWin = hasApex ? 1.65 : 1.35;
            if (charge >= minWin && charge <= maxWin) {
              r.boostTimer = hasApex ? 1.75 : 1.25;
              r.boostStrength = 0.34;
              r.calloutKey = hasApex ? 'ability_apex_launch' : 'prism_launch';
              r.calloutTimer = 2.0;
              if (hasApex) r.abilityGlowTimer = 2.0;
              this.world.spawnPrismBurstVfx(r.worldX, r.worldY, r.worldZ, '#4CD964');
              if (this.trackModel) {
                const f = this.trackModel.sampleFrame(r.s, r.activeFork);
                this.world.spawnSonicRingVfx(
                  r.worldX,
                  r.worldY,
                  r.worldZ,
                  f.tangent.x,
                  f.tangent.y,
                  f.tangent.z,
                  '#4CD964',
                );
              }
              this.audio.playPrismLaunch(true);
              if (r.humanIndex === 0) humanLaunchedPerfect = true;
            } else if (charge > 1.9) {
              r.spinOutTimer = 0.45;
              r.calloutKey = 'launch_stall';
              r.calloutTimer = 2.0;
              this.audio.playPrismLaunch(false);
              if (r.humanIndex === 0) humanStalled = true;
            }
          } else if (Math.random() < 0.45) {
            r.boostTimer = 0.75;
            r.boostStrength = 0.18;
          }
          r.launchChargeSec = 0;
        }
        const p1 = this.racers[0];
        if (p1) {
          if (humanLaunchedPerfect) {
            this.commentator.trigger('perfect_launch', this.buildCommentatorCtx(p1));
            const riv = this.racers[1];
            this.crosstalk.trigger('perfect_launch', p1.characterId, {
              rivalId: riv?.characterId,
              rivalName: riv ? getCharacterName('en', riv.characterId) : 'rivals',
            });
          } else if (humanStalled) {
            this.commentator.trigger('launch_stall', this.buildCommentatorCtx(p1));
          } else {
            this.commentator.trigger('countdown_go', this.buildCommentatorCtx(p1));
          }
        }
      }
      this.world.setCountdownLights(this.modeState, Math.max(0, ceilVal), this.raceTimeSec);
      this.world.updateVisuals({
        targetDim: activeDim,
        lap2Winner: this.lockedDimension ?? 'base',
        isPeakBiasLap3: false,
        colorblindMode: this.progress.settings.colorblindMode,
        highContrast: this.progress.settings.highContrast,
        reducedMotion: this.progress.settings.reducedMotion,
        beatPhase,
        timeSec: this.totalTimeSec,
        dt: rawDt,
        cameraPos: this.cam1.position,
        itemBoxes: this.itemBoxes,
        fragmenPickups: this.fragmenPickups,
        hazards: this.hazards,
        projectiles: this.projectiles,
        model: this.trackModel!,
      });
      this.renderRace();
      if (!this.raceIntroSpoken && this.racers[0]) {
        this.raceIntroSpoken = true;
        this.commentator.trigger('race_intro', this.buildCommentatorCtx(this.racers[0]));
        const firstRival = this.racers[1];
        this.crosstalk.trigger('race_start', this.racers[0].characterId, {
          rivalId: firstRival?.characterId,
          rivalName: firstRival ? getCharacterName('en', firstRival.characterId) : 'the grid',
        });
      }
      if (this.countdownTimer > 0.4) {
        this.crosstalk.extendActive(3200);
        this.commentator.extendCaption(3200);
      }
      this.emitHud();
      this.keysJustPressed.clear();
      return;
    }

    if (this.modeState === 'racing') {
      this.accumDt += rawDt;
      while (this.accumDt >= FIXED_DT) {
        this.fixedStep(FIXED_DT, beatPhase);
        this.accumDt -= FIXED_DT;
        this.keysJustPressed.clear();
      }

      const p1 = this.racers[0];
      this.audio.setEngineState(true, Math.min(1, p1.speed / 60), p1.boostTimer > 0);
      this.audio.setDriftState(p1.isDrifting && !p1.isAirborne, p1.driftLevel);
      this.world.setCountdownLights('racing', 0, this.raceTimeSec);

      this.world.updateVisuals({
        targetDim: p1.activeDimension,
        lap2Winner: this.lockedDimension ?? 'base',
        isPeakBiasLap3: p1.lap >= 3 && this.lockedDimension !== null,
        colorblindMode: this.progress.settings.colorblindMode,
        highContrast: this.progress.settings.highContrast,
        reducedMotion: this.progress.settings.reducedMotion,
        beatPhase,
        timeSec: this.totalTimeSec,
        dt: rawDt,
        cameraPos: this.cam1.position,
        itemBoxes: this.itemBoxes,
        fragmenPickups: this.fragmenPickups,
        hazards: this.hazards,
        projectiles: this.projectiles,
        model: this.trackModel!,
      });

      this.renderRace();

      const frameElapsed = performance.now() - frameStart;
      this.telemetry.frameMs = frameElapsed;
      this.emaFrameMs = this.emaFrameMs * 0.9 + frameElapsed * 0.1;
      if (p1.warpTunnelTimer > 0) {
        this.telemetry.maxWarpFrameMs = Math.max(this.telemetry.maxWarpFrameMs, frameElapsed);
      }

      this.scaleAdjustTimer += rawDt;
      if (this.scaleAdjustTimer >= 0.6 && this.progress.settings.qualityPreset !== 'low') {
        this.scaleAdjustTimer = 0;
        const prevScale = this.adaptiveScale;
        if (this.emaFrameMs > 21) {
          this.adaptiveScale = Math.max(0.72, Number((this.adaptiveScale - 0.08).toFixed(2)));
        } else if (this.emaFrameMs < 12.5) {
          this.adaptiveScale = Math.min(1.0, Number((this.adaptiveScale + 0.06).toFixed(2)));
        }
        if (this.adaptiveScale !== prevScale) {
          const nextDpr = this.getTargetDpr();
          if (Math.abs(nextDpr - this.appliedDpr) >= 0.05) {
            this.appliedDpr = nextDpr;
            this.renderer.setPixelRatio(nextDpr);
            this.composer.setPixelRatio(nextDpr);
          }
        }
      }

      this.fpsAccum += rawDt;
      this.fpsFrames++;
      if (this.fpsAccum >= 0.5) {
        this.telemetry.fps = Math.round(this.fpsFrames / this.fpsAccum);
        this.fpsAccum = 0;
        this.fpsFrames = 0;
      }
      this.telemetry.drawCalls = this.renderer.info.render.calls;
      this.telemetry.triangles = this.renderer.info.render.triangles;
      this.telemetry.materials = this.world.getMaterialCount();

      this.emitHud();
    } else {
      if (this.modeState === 'paused' && readGamepadInput(0, []).pauseJustPressed) {
        this.togglePause();
      }
      this.renderRace();
    }

    this.keysJustPressed.clear();
  };

  private fixedStep(dt: number, beatPhase: number): void {
    if (!this.trackModel || !this.config) return;
    this.raceTimeSec += dt;
    this.vfxTick++;
    this.camShake = Math.max(0, this.camShake - dt * 2.8);
    const trackLen = this.trackModel.mainSpline.totalLength;
    const isTimeAttack = this.config.mode === 'time_attack';
    const isSplit = this.config.mode === 'split_screen';
    const isRush = this.config.mode === 'fragmen_rush';
    const isGateDash = this.config.mode === 'gate_dash';

    for (const box of this.itemBoxes) {
      if (!box.active) {
        box.respawnTimer -= dt;
        if (box.respawnTimer <= 0) box.active = true;
      }
    }
    for (const frag of this.fragmenPickups) {
      if (!frag.active) {
        frag.respawnTimer -= dt;
        if (frag.respawnTimer <= 0) frag.active = true;
      }
    }

    const p1Dim = this.racers[0].activeDimension;
    for (const h of this.hazards) {
      const phase = ((this.raceTimeSec + h.phaseOffset) % h.cyclePeriod) / h.cyclePeriod;
      const prevTele = h.telegraph;
      if (phase > 0.55 && phase < 0.78) {
        h.telegraph = (phase - 0.55) / 0.23;
        h.active = false;
        if (prevTele === 0 && p1Dim !== 'base') {
          this.audio.playHazardWarning();
        }
      } else if (phase >= 0.78) {
        h.telegraph = 0;
        h.active = true;
      } else {
        h.telegraph = 0;
        h.active = false;
      }
    }

    this.sortedRacers.length = 0;
    for (let i = 0; i < this.racers.length; i++) {
      this.sortedRacers.push(this.racers[i]);
    }
    this.sortedRacers.sort((a, b) => {
      if (isRush) return b.scoreFragmen - a.scoreFragmen || b.totalProgress - a.totalProgress;
      if (isGateDash) return (b.gateDashScore ?? 0) - (a.gateDashScore ?? 0) || b.totalProgress - a.totalProgress;
      if (a.finished && b.finished) return a.finishTimeSec - b.finishTimeSec;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.totalProgress - a.totalProgress;
    });
    for (let idx = 0; idx < this.sortedRacers.length; idx++) {
      this.sortedRacers[idx].rank = idx + 1;
    }
    const leader = this.sortedRacers[0];
    const p1 = this.racers[0];
    if (p1 && this.raceTimeSec > 4.0 && p1.rank !== this.prevP1Rank) {
      if (p1.rank === 1 && this.prevP1Rank > 1) {
        const passed = this.sortedRacers[1];
        this.commentator.trigger('lead_taken', this.buildCommentatorCtx(p1));
        this.crosstalk.trigger('overtake', p1.characterId, {
          rivalId: passed?.characterId,
          rivalName: passed ? getCharacterName('en', passed.characterId) : 'the field',
        });
      } else if (p1.rank < this.prevP1Rank) {
        const passed = this.sortedRacers[p1.rank];
        this.commentator.trigger(
          'overtake',
          this.buildCommentatorCtx(p1, {
            rival: passed ? getCharacterName('en', passed.characterId) : 'a rival',
          }),
        );
        this.crosstalk.trigger('overtake', p1.characterId, {
          rivalId: passed?.characterId,
          rivalName: passed ? getCharacterName('en', passed.characterId) : 'a rival',
        });
      } else if (p1.rank > this.prevP1Rank && this.raceTimeSec > 7.0) {
        const passer = this.sortedRacers[Math.max(0, p1.rank - 2)];
        this.commentator.trigger(
          'overtaken',
          this.buildCommentatorCtx(p1, {
            rival: passer ? getCharacterName('en', passer.characterId) : 'a rival',
          }),
        );
        this.crosstalk.trigger('overtaken', p1.characterId, {
          rivalId: passer?.characterId,
          rivalName: passer ? getCharacterName('en', passer.characterId) : 'a rival',
        });
      }
    }
    if (p1) this.prevP1Rank = p1.rank;

    if (!isTimeAttack && !isRush && !isGateDash && !this.voteTriggered && leader.lap === 1 && leader.s >= trackLen * 0.78) {
      this.voteTriggered = true;
      const seed = Math.floor(performance.now()) ^ (this.config.trackId.length * 7919);
      const candidates = pickVotingCandidates(seed, true);
      this.voting = createVotingState(candidates, seed, 9.0);
      for (const r of this.racers) {
        if (!r.isHuman) {
          castVote(this.voting, r.id, pickAiVote(r, this.voting));
        }
      }
      if (p1) this.commentator.trigger('vote_open', this.buildCommentatorCtx(p1));
    }

    if (this.voting?.active) {
      this.voting.timeRemaining -= dt;
      if (this.voting.timeRemaining <= 0) {
        this.lockedDimension = resolveVote(this.voting, this.racers);
      }
    }

    const diffProfile = AI_DIFFICULTY_PROFILES[this.config.difficulty];
    for (const r of this.racers) {
      const input: RacerInput = r.isHuman
        ? this.readHumanInput(r.humanIndex, isSplit)
        : computeAiInput({ racer: r, allRacers: this.racers, track: this.trackModel, hazards: this.hazards, dt });

      if (r.isHuman && this.voting?.active) {
        if (input.voteChoice) {
          castVote(this.voting, r.id, input.voteChoice);
          this.audio.playVoteCast();
        } else if (input.voteCycleJustPressed) {
          const curr = this.voting.votes[r.id];
          const currIdx = curr ? this.voting.candidates.indexOf(curr) : -1;
          const next = this.voting.candidates[(currIdx + 1) % this.voting.candidates.length];
          castVote(this.voting, r.id, next);
          this.audio.playVoteCast();
        }
      }

      if (input.useItemJustPressed && r.heldItem && !r.finished) {
        const preX = r.worldX;
        const preY = r.worldY;
        const preZ = r.worldZ;
        const used = useHeldItem(r, this.racers, this.trackModel, this.projectiles, this.nextProjId);
        if (used) {
          if (r.isHuman) this.audio.playItemUse();
          if (used.type === 'shockwave') {
            this.world.spawnShockwaveVfx(preX, preY, preZ, '#CC79A7');
            this.camShake = Math.max(this.camShake, 0.45);
          } else if (used.type === 'grapple' && used.targetId) {
            const target = this.racers.find((o) => o.id === used.targetId);
            if (target) {
              this.world.spawnGrappleBeamVfx(
                preX,
                preY,
                preZ,
                target.worldX,
                target.worldY,
                target.worldZ,
                '#009E73',
              );
            }
          } else if (used.type === 'lightning') {
            let hitHuman = false;
            for (const tid of used.affectedIds ?? []) {
              const target = this.racers.find((o) => o.id === tid);
              if (target) {
                this.world.spawnLightningVfx(target.worldX, target.worldY, target.worldZ, '#F0E442');
                this.world.vfx.emitBurst(target.worldX, target.worldY + 0.8, target.worldZ, '#F0E442', 14, 15, 7, 1.1, 0.5, 14);
                if (target.isHuman) hitHuman = true;
              }
            }
            this.audio.playLightningStrike();
            if (hitHuman) {
              this.camShake = Math.max(this.camShake, 0.55);
            }
            if (p1) this.commentator.trigger('lightning_strike', this.buildCommentatorCtx(p1));
          } else if (used.type === 'mirror' || used.type === 'magnet' || used.type === 'mist') {
            const burstColor = used.type === 'mirror' ? '#F0E442' : used.type === 'magnet' ? '#3DD6F5' : '#CC79A7';
            this.world.spawnPrismBurstVfx(preX, preY, preZ, burstColor);
            if (used.type === 'mist') {
              this.audio.playMistWhoosh();
            } else if (r.isHuman) {
              this.audio.playVehicleAbility();
            }
          }
        }
      }

      const stale = updateItemStaleTimer(r, dt);
      if (r.isHuman) {
        this.telemetry.itemHoldMaxSec = Math.max(this.telemetry.itemHoldMaxSec, stale.maxHoldObserved);
        if (stale.autoPopped) this.telemetry.staleAutoPops++;
      }

      const progressGap = Math.max(0, leader.totalProgress - r.totalProgress);
      const rubberBonus = !r.isHuman ? Math.min(diffProfile.rubberMax, (progressGap / 260) * diffProfile.rubberMax) : 0;

      const isPeakLap3 = !isTimeAttack && r.lap >= 3 && this.lockedDimension !== null;
      const effectiveDim = isPeakLap3 ? this.lockedDimension! : r.activeDimension;
      const mutator = getEffectiveMutator(effectiveDim, isPeakLap3);
      const wasDrifting = r.isDrifting;

      const events = stepRacerPhysics({
        racer: r,
        input,
        track: this.trackModel,
        settings: this.progress.settings,
        mutator,
        beatPhase,
        raceTimeSec: this.raceTimeSec,
        rubberBandBonus: rubberBonus,
        hazards: this.hazards,
        fragmenPickups: this.fragmenPickups,
        itemBoxes: this.itemBoxes,
        totalLaps: isRush || isGateDash ? 99 : this.config.laps,
        dt,
        onPickupItemBox: (picker) => {
          const gapSec = Math.max(0, (leader.totalProgress - picker.totalProgress) / 52);
          const item = rollItem({
            rank: picker.rank,
            timeGapToLeaderSec: gapSec,
            raceElapsedSec: this.raceTimeSec,
            totalRacers: this.racers.length,
          });
          grantItemToRacer(picker, item, isTimeAttack);
          if (picker.isHuman) this.audio.playItemPickup();
        },
      });

      if (r.isHuman) {
        if (!wasDrifting && r.isDrifting) {
          this.audio.playDriftHop();
        }
        const mtLvl = events.achievedMiniTurboLevel;
        if (mtLvl !== 0) {
          this.audio.playMiniTurbo(mtLvl);
          if (this.telemetry.firstMiniTurboSec === null) {
            this.telemetry.firstMiniTurboSec = this.raceTimeSec;
          }
          if (mtLvl === 3 && r.humanIndex === 0) {
            this.commentator.trigger('mini_turbo_lv3', this.buildCommentatorCtx(r));
          }
        }
        if (events.seamGrazeTriggered) {
          this.telemetry.seamGrazeCount++;
          this.audio.playSeamGraze();
        }
        if (events.airTrickTriggered) {
          this.telemetry.airTrickCount++;
          if (r.humanIndex === 0) {
            this.commentator.trigger('glider_trick', this.buildCommentatorCtx(r));
            if ((events.airTrickCount ?? 1) >= 2) {
              this.crosstalk.trigger('stunt_chain', r.characterId);
            }
          }
        }
        if (events.boostPadHit) this.audio.playBoostPad();
        if (events.overdriveActivated) {
          const ovCol = VEHICLES[r.vehicleId ?? DEFAULT_VEHICLE_ID].accentColor;
          this.audio.playVehicleAbility();
          const sf = this.trackModel.sampleFrame(r.s, r.activeFork);
          this.world.spawnSonicRingVfx(r.worldX, r.worldY, r.worldZ, sf.tangent.x, sf.tangent.y, sf.tangent.z, '#fdd600');
          this.world.spawnSonicRingVfx(r.worldX, r.worldY, r.worldZ, sf.tangent.x, sf.tangent.y, sf.tangent.z, ovCol);
          this.camShake = Math.max(this.camShake, 0.35);
          if (r.humanIndex === 0) {
            this.commentator.trigger('overdrive_surge', this.buildCommentatorCtx(r));
            this.crosstalk.trigger('overdrive', r.characterId);
          }
        }
        if (events.hazardHit) {
          this.audio.playHit();
          this.camShake = Math.max(this.camShake, 0.35);
          this.world.vfx.emitBurst(r.worldX, r.worldY + 0.6, r.worldZ, '#FF5436', 12, 12, 7, 1.0, 0.5, 16);
          if (r.humanIndex === 0) {
            this.commentator.trigger('got_hit', this.buildCommentatorCtx(r));
            this.crosstalk.trigger('got_hit', r.characterId);
          }
        }
        if (events.fragmenCollected > 0) this.audio.playFragmen(r.fragmen);
        if (events.rampLaunched) {
          this.audio.playRampLaunch();
          this.camShake = Math.max(this.camShake, 0.28);
          const rf = this.trackModel.sampleFrame(r.s, r.activeFork);
          this.world.spawnSonicRingVfx(r.worldX, r.worldY, r.worldZ, rf.tangent.x, rf.tangent.y, rf.tangent.z, '#fdd600');
          if (this.progress.settings.qualityPreset !== 'low') {
            this.world.vfx.emitRampLaunchBurst(r.worldX, r.worldY, r.worldZ, rf.tangent.x, rf.tangent.z);
          }
          if (r.humanIndex === 0) {
            this.commentator.trigger('glider_trick', this.buildCommentatorCtx(r));
            this.crosstalk.trigger('stunt_chain', r.characterId);
          }
        }
        if (events.wallHit) {
          this.audio.playWallScrape();
          this.camShake = Math.max(this.camShake, 0.22);
          if (this.progress.settings.qualityPreset !== 'low') {
            const wf = this.trackModel.sampleFrame(r.s, r.activeFork);
            const side = Math.sign(r.d) || 1;
            this.world.vfx.emitWallSparks(r.worldX, r.worldY, r.worldZ, -wf.right.x * side, -wf.right.z * side);
          }
        }
        if (events.abilityTriggered) {
          const abCol = VEHICLES[r.vehicleId ?? DEFAULT_VEHICLE_ID].accentColor;
          this.audio.playVehicleAbility();
          this.world.vfx.emitBurst(r.worldX, r.worldY + 0.8, r.worldZ, abCol, 14, 13, 6, 1.05, 0.48, 12);
          const sf = this.trackModel.sampleFrame(r.s, r.activeFork);
          this.world.spawnSonicRingVfx(r.worldX, r.worldY, r.worldZ, sf.tangent.x, sf.tangent.y, sf.tangent.z, abCol);
          if (r.humanIndex === 0) {
            this.commentator.trigger('ability_trigger', this.buildCommentatorCtx(r));
            this.crosstalk.trigger('ability', r.characterId);
          }
        }
      }

      if (events.landedFromJump && this.progress.settings.qualityPreset !== 'low') {
        const dustCol = DIMENSIONS[r.activeDimension].palette.light;
        this.world.vfx.emitBurst(r.worldX, r.worldY + 0.2, r.worldZ, dustCol, 10, 9, 4.5, 0.85, 0.40, 15);
        this.world.spawnLandingRingVfx(r.worldX, r.worldY, r.worldZ, dustCol);
        if (r.isHuman) {
          this.audio.playLandingThud();
          this.camShake = Math.max(this.camShake, 0.18);
        }
      }

      if (events.lapCompleted !== null && !isTimeAttack && !isRush && !isGateDash) {
        if (r.abilityId === 'warp_echo') {
          r.boostTimer = Math.max(r.boostTimer, 1.5);
          r.boostStrength = Math.max(r.boostStrength, 0.28);
          r.abilityGlowTimer = 1.6;
          r.calloutKey = 'ability_warp_echo';
          r.calloutTimer = 1.5;
          if (r.isHuman) this.audio.playVehicleAbility();
        }
        if (events.lapCompleted === 1) {
          if (this.voting && !this.voting.locked) {
            this.lockedDimension = resolveVote(this.voting, this.racers);
          }
          const winDim = this.lockedDimension ?? 'kawah';
          r.activeDimension = winDim;
          r.activeFork = this.chosenLap2Fork;
          r.warpTunnelTimer = 1.6;
          r.warpTunnelTargetDim = winDim;

          const converted = applyGateFilter(r);
          if (converted && r.isHuman) {
            this.telemetry.gateConversions++;
          }

          if (r.humanIndex === 0) {
            this.syncForkZoneFeatures(this.chosenLap2Fork);
            this.audio.playWarpTunnel();
            this.audio.playLapComplete(false);
            const dimLabel = t('en').dimensions[winDim]?.name ?? winDim;
            this.commentator.trigger('dimension_warp', this.buildCommentatorCtx(r, { dimension: dimLabel }));
            this.crosstalk.trigger('dimension_warp', r.characterId, { dimensionName: dimLabel });
          }
        } else if (events.lapCompleted === 2) {
          r.activeDimension = 'base';
          r.activeFork = 'main';
          r.warpTunnelTimer = 1.1;
          r.warpTunnelTargetDim = this.lockedDimension;
          if (r.humanIndex === 0) {
            this.syncForkZoneFeatures('main');
            this.world.setShortcutOpen(true);
            this.audio.playWarpTunnel();
            this.audio.playLapComplete(true);
            this.commentator.trigger('final_lap', this.buildCommentatorCtx(r));
            this.crosstalk.trigger('final_lap', r.characterId);
          }
        }
      }

      if (r.warpTunnelTimer > 0) {
        r.warpTunnelTimer = Math.max(0, r.warpTunnelTimer - dt);
      }

      const vis = this.racerVisuals.get(r.id);
      if (vis) {
        const f = this.trackModel.sampleFrame(r.s, r.activeFork);
        this._vRight.set(f.right.x, f.right.y, f.right.z);
        this._vUp.set(f.up.x, f.up.y, f.up.z);
        this._vTan.set(f.tangent.x, f.tangent.y, f.tangent.z);
        syncKartVisual(
          vis,
          r,
          this._vRight,
          this._vUp,
          this._vTan,
          this.totalTimeSec,
          this.progress.settings.colorblindMode,
          dt,
        );

        // Emit pooled particle effects (drift sparks & character aura motes)
        if (!this.progress.settings.reducedMotion && this.progress.settings.qualityPreset !== 'low') {
          if (r.isDrifting && !r.isAirborne && this.vfxTick % 2 === 0) {
            const sparkCol =
              r.driftLevel === 3
                ? '#F0E442'
                : r.driftLevel === 2
                  ? '#E69F00'
                  : r.driftLevel === 1
                    ? '#56B4E9'
                    : '#CBD5E1';
            this.world.vfx.emitDriftSparks(
              r.worldX,
              r.worldY,
              r.worldZ,
              f.right.x,
              f.right.z,
              f.tangent.x,
              f.tangent.z,
              sparkCol,
              r.driftLevel,
            );
          } else if (r.isHuman && this.vfxTick % 6 === 0) {
            const charCol = CHARACTERS[r.characterId].primaryColor;
            this.world.vfx.emitCharacterAura(r.worldX, r.worldY, r.worldZ, charCol, 1.45);
          }
        }
      }
      if (isGateDash && this.gateDashTargetS !== null && r.isHuman) {
        const fwd = wrapDistanceDiff(r.s, this.gateDashTargetS, trackLen);
        const ds = Math.min(fwd, trackLen - fwd);
        if (ds < 9.5) {
          r.gateDashCombo = (r.gateDashCombo ?? 0) + 1;
          r.gateDashScore = (r.gateDashScore ?? 0) + 100 * r.gateDashCombo;
          const isEcho = r.abilityId === 'warp_echo';
          r.boostTimer = Math.max(r.boostTimer, isEcho ? 1.5 : 1.0);
          r.boostStrength = Math.max(r.boostStrength, isEcho ? 0.28 : 0.25);
          if (isEcho) r.abilityGlowTimer = 1.5;
          r.calloutKey = 'gate_dash_hit';
          r.calloutTimer = 1.6;
          this.world.spawnPrismBurstVfx(r.worldX, r.worldY, r.worldZ, '#F0E442');
          const gf = this.trackModel.sampleFrame(r.s, r.activeFork);
          this.world.spawnSonicRingVfx(r.worldX, r.worldY, r.worldZ, gf.tangent.x, gf.tangent.y, gf.tangent.z, '#F0E442');
          this.audio.playGateDashCombo(r.gateDashCombo);

          this.gateDashTargetS =
            (this.gateDashTargetS + 260 + (r.gateDashCombo % 3) * 45) % trackLen;
          if (r.gateDashCombo % 3 === 0) {
            const nextDim = LITE_PLAYABLE_DIMENSIONS[this.gateDashDimIdx % LITE_PLAYABLE_DIMENSIONS.length];
            this.gateDashDimIdx++;
            for (const other of this.racers) {
              other.activeDimension = nextDim;
              if (other.isHuman) {
                other.warpTunnelTimer = 0.85;
                other.warpTunnelTargetDim = nextDim;
              }
            }
            this.audio.playWarpTunnel();
          }
          this.world.setGateDashTarget(this.trackModel, this.gateDashTargetS, this.racers[0].activeFork);
        }
      }
    }

    updateSlipstream(this.racers, this.trackModel, dt);
    applyBumpImpulses(this.racers, this.trackModel);
    const reflected = stepProjectiles(this.projectiles, this.racers, this.trackModel, dt, (hit) => {
      if (hit.outcome !== 'stunned') return;
      const attacker = this.racers.find((x) => x.id === hit.attackerId);
      const victim = this.racers.find((x) => x.id === hit.victimId);
      if (p1 && hit.attackerId === p1.id && victim) {
        this.audio.playHit();
        const victimName = getCharacterName('en', victim.characterId);
        this.commentator.trigger('item_hit', this.buildCommentatorCtx(p1, { rival: victimName }));
        this.crosstalk.trigger('item_hit', p1.characterId, {
          rivalId: victim.characterId,
          rivalName: victimName,
        });
      } else if (p1 && hit.victimId === p1.id) {
        this.audio.playHit();
        this.camShake = Math.max(this.camShake, 0.4);
        const atkName = attacker ? getCharacterName('en', attacker.characterId) : 'a rival';
        this.commentator.trigger('got_hit', this.buildCommentatorCtx(p1, { rival: atkName }));
        this.crosstalk.trigger('got_hit', p1.characterId, {
          rivalId: attacker?.characterId,
          rivalName: atkName,
        });
      }
    });
    if (reflected) {
      this.audio.playMirrorReflect();
      if (p1) {
        this.commentator.trigger('mirror_reflect', this.buildCommentatorCtx(p1));
        this.crosstalk.trigger('mirror_reflect', p1.characterId);
      }
    }

    // Detect incoming seeker projectiles threatening human players
    for (const r of this.racers) {
      if (!r.isHuman) continue;
      let threat = false;
      const rLen = this.trackModel.getTotalLength(r.activeFork);
      for (const p of this.projectiles) {
        if (p.kind !== 'pelacak' || p.ownerId === r.id) continue;
        const dBehind = wrapDistanceDiff(p.s, r.s, rLen);
        if (dBehind > 1 && dBehind < 65) {
          threat = true;
          break;
        }
      }
      r.incomingThreat = threat;
    }

    if (isTimeAttack) {
      this.ghostRecordTimer += dt;
      if (this.ghostRecordTimer >= 0.1) {
        this.ghostRecordTimer -= 0.1;
        const p1 = this.racers[0];
        this.ghostRecording.push({
          t: Number(this.raceTimeSec.toFixed(2)),
          s: Number(p1.s.toFixed(2)),
          d: Number(p1.d.toFixed(2)),
          h: Number(p1.height.toFixed(2)),
          yaw: Number(p1.headingOffset.toFixed(3)),
        });
      }
      this.updateGhostPlayback();
    }

    const humansFinished = this.racers.filter((r) => r.isHuman).every((r) => r.finished);
    const rushOver = isRush && this.raceTimeSec >= this.fragmenRushDuration;
    const gateDashOver = isGateDash && this.raceTimeSec >= this.gateDashDuration;
    if (humansFinished || rushOver || gateDashOver) {
      this.finishRace();
    }
  }

  private updateGhostPlayback(): void {
    if (!this.ghostVisual || this.ghostPlayback.length < 2 || !this.trackModel) return;
    const t = this.raceTimeSec;
    let i = 0;
    while (i < this.ghostPlayback.length - 2 && this.ghostPlayback[i + 1].t < t) i++;
    const a = this.ghostPlayback[i];
    const b = this.ghostPlayback[i + 1];
    const alpha = b.t > a.t ? Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))) : 0;
    const s = a.s + (b.s - a.s) * alpha;
    const d = a.d + (b.d - a.d) * alpha;
    const h = a.h + (b.h - a.h) * alpha;
    const f = this.trackModel.sampleFrame(s, 'main');
    this.ghostVisual.root.position.set(
      f.pos.x + f.right.x * d + f.up.x * h,
      f.pos.y + f.right.y * d + f.up.y * h,
      f.pos.z + f.right.z * d + f.up.z * h,
    );
    this._vTan.set(-f.tangent.x, -f.tangent.y, -f.tangent.z);
    this._vRight.set(f.right.x, f.right.y, f.right.z);
    this._vUp.set(f.up.x, f.up.y, f.up.z);
    this._mGhost.makeBasis(this._vRight, this._vUp, this._vTan);
    this.ghostVisual.root.quaternion.setFromRotationMatrix(this._mGhost);
  }

  private finishRace(): void {
    if (!this.config || !this.trackModel) return;
    this.modeState = 'finished';
    this.audio.setEngineState(false, 0, false);
    this.audio.setDriftState(false, 0);
    this.audio.setMusicState('results');
    const isRush = this.config.mode === 'fragmen_rush';
    const isTimeAttack = this.config.mode === 'time_attack';

    for (const r of this.racers) {
      if (!r.finished) {
        const remDist = Math.max(10, (this.config.laps + 1) * this.trackModel.mainSpline.totalLength - r.totalProgress);
        r.finishTimeSec = this.raceTimeSec + remDist / Math.max(30, r.speed || 45);
      }
    }

    const isGateDash = this.config.mode === 'gate_dash';
    const standings = [...this.racers].sort((a, b) => {
      if (isRush) return b.scoreFragmen - a.scoreFragmen;
      if (isGateDash) return (b.gateDashScore ?? 0) - (a.gateDashScore ?? 0) || b.totalProgress - a.totalProgress;
      return a.finishTimeSec - b.finishTimeSec;
    });
    standings.forEach((r, idx) => (r.rank = idx + 1));

    const p1 = this.racers[0];
    this.audio.playVictoryFanfare(p1.rank);
    const lapTimeStr = p1.bestLapSec > 0 ? `${p1.bestLapSec.toFixed(1)} seconds` : '--';
    this.commentator.trigger(
      p1.rank <= 3 ? 'finish_podium' : 'finish_other',
      this.buildCommentatorCtx(p1, { lapTime: lapTimeStr }),
    );
    if (!this.progress.settings.reducedMotion) {
      this.world.spawnVictoryFireworks(p1.worldX, p1.worldY, p1.worldZ);
    }
    const dimKey = isTimeAttack ? this.config.labDimension : 'base';
    const recordKey = `${this.config.trackId}_${dimKey}`;
    let isNewRecord = false;
    if (p1.bestLapSec > 0) {
      isNewRecord = recordLapAndGhost(this.progress, recordKey, p1.bestLapSec, this.ghostRecording);
    }

    const rankRewards = [85, 65, 50, 40, 30, 25];
    const earnedLumen =
      (rankRewards[p1.rank - 1] ?? 25) +
      Math.floor(p1.scoreFragmen * 0.6) +
      Math.floor((p1.gateDashScore ?? 0) * 0.04);
    this.progress.lumen += earnedLumen;
    saveProgress(this.progress);

    let gpTotals: RaceFinishSummary['gpTotals'];
    if (this.config.mode === 'grand_prix') {
      const gpPts = [15, 12, 10, 8, 7, 6];
      const scores = { ...(this.config.gpScores ?? {}) };
      standings.forEach((r, idx) => {
        scores[r.characterId] = (scores[r.characterId] ?? 0) + (gpPts[idx] ?? 5);
      });
      this.config.gpScores = scores;
      gpTotals = standings
        .map((r) => ({
          id: r.id,
          name: r.name,
          characterId: r.characterId,
          points: scores[r.characterId] ?? 0,
          isHuman: r.isHuman,
        }))
        .sort((a, b) => b.points - a.points);
    }

    this.callbacks.onRaceFinished({
      config: this.config,
      standings,
      bestLapSec: p1.bestLapSec,
      isNewRecord,
      earnedLumen,
      gpTotals,
      telemetry: { ...this.telemetry },
    });
  }

  private renderMenuPreview(dt: number): void {
    const dimDef = DIMENSIONS[this.previewDimId];
    this.audio.setMusicState('menu');
    this.audio.setMusicMood(this.previewDimId, 0.25, 1.0);
    this.audio.update(dt, this.audio.isUnlocked());
    if (!this.isDraggingOrbit && this.previewView === 'kart') {
      this.orbitYaw += dt * 0.35;
    }

    if (this.previewView === 'kart') {
      if (this.previewVisual) {
        syncShowroomKartVisual(
          this.previewVisual,
          this.previewAction,
          this.totalTimeSec,
          this.progress.settings.colorblindMode,
          dt,
        );
        if (!this.progress.settings.reducedMotion && this.progress.settings.qualityPreset !== 'low') {
          const vCol = VEHICLES[this.previewVehicleId]?.accentColor ?? dimDef.palette.light;
          if (this.previewAction === 'ability' || this.previewAction === 'boost') {
            if (Math.random() < 0.28) {
              this.world.vfx.emitCharacterAura(0, 0.4, 0, vCol, 1.35);
            }
          } else if (this.previewAction === 'drift') {
            if (Math.random() < 0.35) {
              this.world.vfx.emitDriftSparks(0, 0.25, 0, 1, 0, 0, -1, '#F0E442', 2);
            }
          } else if (Math.random() < 0.06) {
            this.world.vfx.emitCharacterAura(0, 0.4, 0, vCol, 1.4);
          }
        }
      }
      const effectiveDist = this.previewGarageFramed && window.innerWidth > 900 ? Math.max(this.orbitDist, 5.65) : this.orbitDist;
      const cy = Math.sin(this.orbitPitch) * effectiveDist + 1.02;
      const flatR = Math.cos(this.orbitPitch) * effectiveDist;
      const shift = this.previewGarageFramed && window.innerWidth > 900 ? 0.46 : 0;
      const lookY = this.previewGarageFramed ? 0.85 : 0.32;
      const targetX = -Math.cos(this.orbitYaw) * shift;
      const targetZ = Math.sin(this.orbitYaw) * shift;
      this.previewCam.position.set(
        targetX + Math.sin(this.orbitYaw) * flatR,
        cy,
        targetZ + Math.cos(this.orbitYaw) * flatR,
      );
      this.previewCam.lookAt(targetX, lookY, targetZ);
      this.world.updateSunShadowFocus(this._sunFocus.set(0, 0, 0));
    } else if (this.previewTrackModel) {
      const activeFork: ForkId = this.previewDimId === 'base' ? 'main' : 'forkA';
      const spline = this.previewTrackModel.getSpline(activeFork);
      this.flyoverS = (this.flyoverS + 32 * dt) % spline.totalLength;
      const f = spline.sampleAtDistance(this.flyoverS);
      const ahead = spline.sampleAtDistance(this.flyoverS + 38);
      const camH = 5.5 + (this.orbitDist - 3.4) * 1.4;
      this.previewCam.position.set(
        f.pos.x + Math.sin(this.orbitYaw - 2.52) * 10,
        f.pos.y + camH,
        f.pos.z + Math.cos(this.orbitYaw - 2.52) * 10,
      );
      this.previewCam.lookAt(ahead.pos.x, ahead.pos.y + 1.5, ahead.pos.z);
      this.world.updateSunShadowFocus(this._sunFocus.set(ahead.pos.x, ahead.pos.y, ahead.pos.z));
    }

    this.world.updateDimensionPalette({
      targetDim: this.previewDimId,
      lap2Winner: this.previewDimId,
      isPeakBiasLap3: false,
      isShowroomStage: this.previewView === 'kart',
      colorblindMode: this.progress.settings.colorblindMode,
      highContrast: this.progress.settings.highContrast,
      dt,
      timeSec: this.totalTimeSec,
      cameraPos: this.previewCam.position,
    });

    const isLow = (this.progress.settings.qualityPreset ?? 'medium') === 'low';
    this.bloomPass.enabled = !this.progress.settings.reducedMotion && !isLow;
    const boostVal = this.previewView === 'kart' && this.previewAction === 'boost' ? 0.65 : 0;

    this.renderPass.camera = this.previewCam;
    this.renderer.setScissorTest(false);
    if (isLow || (!this.bloomPass.enabled && boostVal < 0.05)) {
      this.renderer.render(this.world.scene, this.previewCam);
    } else {
      const spU = this.speedLinesPass.uniforms;
      spU.uTime.value = this.totalTimeSec;
      spU.uBoostIntensity.value = boostVal;
      spU.uAccentColor.value.set(dimDef.palette.light);
      spU.uReducedMotion.value = this.progress.settings.reducedMotion ? 1.0 : 0.0;
      this.composer.render();
    }
  }

  private updateCamera(cam: THREE.PerspectiveCamera, camPos: THREE.Vector3, racer: RacerState, blend: number): void {
    if (!this.trackModel) return;
    const f = this.trackModel.sampleFrame(racer.s, racer.activeFork);
    const camHeadingFactor = racer.isDrifting ? 0.58 : 0.78;
    const cosH = Math.cos(racer.headingOffset * camHeadingFactor);
    const sinH = Math.sin(racer.headingOffset * camHeadingFactor);
    this._camDir
      .set(
        f.tangent.x * cosH + f.right.x * sinH,
        f.tangent.y * cosH + f.right.y * sinH,
        f.tangent.z * cosH + f.right.z * sinH,
      )
      .normalize();

    const speedPull = Math.min(2.2, Math.max(0, racer.speed - 35) * 0.045);
    const camDist = 9.5 + speedPull;
    const lookSide = racer.steerVisual * 2.4 + (racer.isDrifting ? racer.driftDir * 1.4 : 0);

    this._camTarget.set(
      racer.worldX - this._camDir.x * camDist + f.up.x * 4.1,
      racer.worldY - this._camDir.y * camDist + f.up.y * 4.1,
      racer.worldZ - this._camDir.z * camDist + f.up.z * 4.1,
    );
    camPos.lerp(this._camTarget, blend);
    if (!this.progress.settings.reducedMotion && this.camShake > 0.01) {
      cam.position.set(
        camPos.x + (Math.random() - 0.5) * this.camShake * 0.9,
        camPos.y + (Math.random() - 0.5) * this.camShake * 0.6,
        camPos.z + (Math.random() - 0.5) * this.camShake * 0.9,
      );
    } else {
      cam.position.copy(camPos);
    }
    cam.lookAt(
      racer.worldX + this._camDir.x * 12 + f.right.x * lookSide,
      racer.worldY + 1.4,
      racer.worldZ + this._camDir.z * 12 + f.right.z * lookSide,
    );

    const baseFov = this.config?.mode === 'split_screen' ? 56 : 64;
    const kick = this.progress.settings.reducedMotion
      ? 0
      : (racer.boostTimer > 0 ? 10 : 0) +
        ((racer.overdriveTimer ?? 0) > 0 ? 5 : 0) +
        (racer.warpTunnelTimer > 0 ? 12 : 0) +
        (racer.isAirborne ? Math.min(7, racer.height * 0.8) : 0);
    const targetFov = baseFov + kick;
    if (Math.abs(cam.fov - targetFov) > 0.1) {
      cam.fov += (targetFov - cam.fov) * 0.2;
      cam.updateProjectionMatrix();
    }
  }

  private renderRace(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const p1 = this.racers[0];
    const p2 = this.racers[1];

    const positionTunnelForCam = (cam: THREE.PerspectiveCamera, racer: RacerState) => {
      if (racer.warpTunnelTimer > 0 && racer.warpTunnelTargetDim) {
        const norm = racer.warpTunnelTimer / 1.6;
        const intensity = Math.sin(norm * Math.PI);
        const dim = DIMENSIONS[racer.warpTunnelTargetDim];
        const motifMap: Record<typeof dim.tunnelMotif, number> = {
          cracks: 0,
          crystals: 1,
          spores: 2,
          stars: 3,
          waves: 4,
          grid: 5,
        };
        this.world.warpTunnelMesh.visible = true;
        this.world.warpTunnelMesh.position.copy(cam.position);
        this.world.warpTunnelMesh.quaternion.copy(cam.quaternion);
        this.world.warpTunnelMesh.translateZ(-16);
        const u = this.world.mats.warpTunnelMat.uniforms;
        u.uTime.value = this.totalTimeSec;
        u.uIntensity.value = intensity;
        u.uAccent.value.set(dim.palette.accent);
        u.uLight.value.set(dim.palette.light);
        u.uMotif.value = motifMap[dim.tunnelMotif];
        u.uReducedMotion.value = this.progress.settings.reducedMotion ? 1.0 : 0.0;
      } else {
        this.world.warpTunnelMesh.visible = false;
      }
    };

    if (this.config?.mode === 'split_screen' && p2) {
      this.updateCamera(this.cam1, this.cam1Pos, p1, 0.18);
      this.updateCamera(this.cam2, this.cam2Pos, p2, 0.18);

      const halfH = Math.floor(h / 2);
      this.renderer.setScissorTest(true);

      this.renderer.setViewport(0, halfH, w, h - halfH);
      this.renderer.setScissor(0, halfH, w, h - halfH);
      positionTunnelForCam(this.cam1, p1);
      this.renderer.render(this.world.scene, this.cam1);

      this.renderer.setViewport(0, 0, w, halfH);
      this.renderer.setScissor(0, 0, w, halfH);
      positionTunnelForCam(this.cam2, p2);
      this.renderer.render(this.world.scene, this.cam2);

      this.renderer.setScissorTest(false);
    } else if (p1) {
      this.updateCamera(this.cam1, this.cam1Pos, p1, 0.18);
      this.world.updateSunShadowFocus(this._sunFocus.set(p1.worldX, p1.worldY, p1.worldZ));
      positionTunnelForCam(this.cam1, p1);

      const isLow = (this.progress.settings.qualityPreset ?? 'medium') === 'low';
      this.bloomPass.enabled = !this.progress.settings.reducedMotion && !isLow;
      const boostInt = p1.boostTimer > 0 ? 0.85 : p1.isSeamGrazing ? 0.45 : Math.max(0, ((p1.speed - 44) / 30) * 0.25);

      this.renderPass.camera = this.cam1;
      this.renderer.setScissorTest(false);
      if (isLow || (!this.bloomPass.enabled && boostInt < 0.05)) {
        this.renderer.render(this.world.scene, this.cam1);
      } else {
        const spU = this.speedLinesPass.uniforms;
        spU.uTime.value = this.totalTimeSec;
        spU.uBoostIntensity.value = boostInt;
        spU.uAccentColor.value.set(DIMENSIONS[p1.activeDimension].palette.light);
        spU.uReducedMotion.value = this.progress.settings.reducedMotion ? 1.0 : 0.0;
        this.composer.render();
      }
    }
  }

  private emitHud(): void {
    if (!this.trackModel || !this.config || !this.racers[0]) return;
    if (this.modeState === 'menu' || this.modeState === 'finished') return;

    const p1 = this.racers[0];
    let cornerWarning: 'left' | 'right' | null = null;
    let cornerSeverity = 0;
    if (this.modeState === 'racing') {
      const sp = this.trackModel.getSpline(p1.activeFork);
      let peakCurv = 0;
      for (let d = 65; d <= 145; d += 20) {
        const samp = sp.sampleAtDistance(p1.s + d);
        if (Math.abs(samp.curvature) > Math.abs(peakCurv)) {
          peakCurv = samp.curvature;
        }
      }
      if (Math.abs(peakCurv) > 0.0115) {
        cornerWarning = peakCurv > 0 ? 'left' : 'right';
        cornerSeverity = Math.min(1, (Math.abs(peakCurv) - 0.0115) / 0.014);
      }
    }

    const ordered = this.sortedRacers.length === this.racers.length ? this.sortedRacers : this.racers;
    const p1Idx = Math.max(0, ordered.findIndex((r) => r.id === p1.id));
    const sliceStart = Math.max(0, Math.min(Math.max(0, ordered.length - 3), p1Idx - 1));
    const rivals = ordered.slice(sliceStart, sliceStart + 3).map((r) => ({
      id: r.id,
      characterId: r.characterId,
      name: getCharacterName('en', r.characterId),
      rank: r.rank,
      gapMeters: Math.round(r.totalProgress - p1.totalProgress),
      isHuman: r.humanIndex === 0,
    }));

    this.callbacks.onHudUpdate({
      phase: this.modeState,
      countdownValue: Math.max(0, Math.ceil(this.countdownTimer)),
      raceTimeSec: this.raceTimeSec,
      trackId: this.config.trackId,
      raceMode: this.config.mode,
      isSplitScreen: this.config.mode === 'split_screen',
      isFragmenRush: this.config.mode === 'fragmen_rush',
      fragmenRushRemaining: Math.max(0, this.fragmenRushDuration - this.raceTimeSec),
      isGateDash: this.config.mode === 'gate_dash',
      gateDashRemaining: Math.max(0, this.gateDashDuration - this.raceTimeSec),
      gateDashTargetS: this.gateDashTargetS,
      p1,
      p2: this.config.mode === 'split_screen' ? this.racers[1] ?? null : null,
      allRacers: this.racers,
      activeFork: p1.activeFork,
      voting: this.voting,
      lockedDimension: this.lockedDimension,
      shortcutOpen: p1.lap >= 3 && this.lockedDimension !== null,
      telemetry: this.telemetry,
      showPerfOverlay: this.showPerfOverlay,
      trackModel: this.trackModel,
      commentator: this.commentator.getState(),
      crosstalk: this.crosstalk.getActive(),
      cornerWarning,
      cornerSeverity,
      rivals,
    });
  }
}
