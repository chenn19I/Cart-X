export type DimensionId =
  | 'base'
  | 'kawah'
  | 'glasir'
  | 'lumut'
  | 'hampa'
  | 'fatamorgana'
  | 'sirkuit';

export type PlayableDimensionId = Exclude<DimensionId, 'base'>;

export type TrackId =
  | 'lembah_prisma'
  | 'kaldera_cermin'
  | 'menara_spektrum'
  | 'gua_kristal'
  | 'terumbu_cahaya'
  | 'observatorium_bintang';

export type CupId = 'prism_cup' | 'horizon_cup';

export type QualityPreset = 'low' | 'medium' | 'high';

export type ForkId = 'main' | 'forkA' | 'forkB';

export type CharacterId =
  | 'ratri'
  | 'bayu'
  | 'kirana'
  | 'tala'
  | 'gema'
  | 'odo'
  | 'surya'
  | 'nirmala'
  | 'raka'
  | 'lintang';

export type VehicleId =
  | 'belati_fajar'
  | 'benteng_surya'
  | 'sayap_seruling'
  | 'roket_kilat'
  | 'gema_pulsator'
  | 'prisma_monolit'
  | 'kereta_mentari'
  | 'teratai_es'
  | 'palu_kaldera'
  | 'bintang_orbit'
  | 'cakar_terumbu'
  | 'kilau_gua'
  | 'panah_langit'
  | 'badai_pasir'
  | 'kuantum_nova';

export type VehicleAbilityId =
  | 'slipstream_surge'
  | 'juggernaut_ram'
  | 'zephyr_glide'
  | 'apex_launch'
  | 'beat_overdrive'
  | 'seam_resonance'
  | 'solar_flare'
  | 'frost_carve'
  | 'magma_armor'
  | 'starlight_top'
  | 'reef_snap'
  | 'crystal_siphon'
  | 'trick_ascend'
  | 'offroad_nomad'
  | 'warp_echo';

export type VehicleArchetypeId = 'lesat' | 'sentak' | 'lincah' | 'kokoh' | 'dorong';

export type WheelPartId = 'standard' | 'aero' | 'prism_grip';

export type WingPartId = 'delta' | 'twin_fin' | 'crystal_halo';

export type TrimPaletteId = 'signature' | 'obsidian' | 'solar' | 'cyber';

export interface VehicleRig {
  wheels: WheelPartId;
  wing: WingPartId;
  trim: TrimPaletteId;
}

export type LensSlot = 'laju' | 'tempur' | 'spektrum';

export type LensTier = 'redup' | 'terang' | 'berkilau';

export type LensId =
  | 'pengisi_cepat'
  | 'pendaratan_mulus'
  | 'jangkauan_fragmen'
  | 'start_fragmen'
  | 'pelindung_awal'
  | 'pemulihan_cepat'
  | 'tinju_raksasa'
  | 'stok_ganda'
  | 'afinitas_glasir'
  | 'afinitas_kawah'
  | 'afinitas_lumut'
  | 'afinitas_hampa';

export type ItemId =
  | 'pelacak'
  | 'peluru_pantul'
  | 'ranjau'
  | 'perisai'
  | 'sprint'
  | 'gelombang_kejut'
  | 'kait_tarik'
  | 'jangkar_gravitasi'
  | 'cermin_prisma'
  | 'magnet_fragmen'
  | 'kabut_spektrum'
  | 'petir_dimensi';

export type GameMode =
  | 'grand_prix'
  | 'quick_race'
  | 'time_attack'
  | 'split_screen'
  | 'fragmen_rush'
  | 'gate_dash';

export type AiDifficulty = 'santai' | 'normal' | 'cepat' | 'master';

export type Language = 'id' | 'en';

export type CommentatorProvider = 'browser' | 'gemini' | 'elevenlabs';

export type TunnelMotif = 'cracks' | 'crystals' | 'spores' | 'stars' | 'waves' | 'grid';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface DimensionPalette {
  sky: string;
  skyTop: string;
  ground: string;
  road: string;
  accent: string;
  light: string;
  roadLine: string;
}

export interface DimensionMutator {
  boostPadDurationMult: number;
  gripMult: number;
  driftChargeMult: number;
  jumpHeightMult: number;
  airTrickBoostMult: number;
  gravityMult: number;
  airControlMult: number;
  windStrength: number;
  beatSyncBoost: boolean;
}

export interface DimensionDef {
  id: DimensionId;
  isLite: boolean;
  palette: DimensionPalette;
  okabeColor: string;
  mutator: DimensionMutator;
  tunnelMotif: TunnelMotif;
  bpm: number;
  scaleHz: number[];
  iconPoints: string; // SVG polygon/path points
}

export interface VehicleStats {
  speed: number;    // Lesat
  accel: number;    // Sentak
  handling: number; // Lincah
  power: number;    // Kokoh
  boost: number;    // Dorong
}

export interface VehicleArchetypeDef {
  id: VehicleArchetypeId;
  stats: VehicleStats;
}

export interface CharacterDef {
  id: CharacterId;
  archetype: VehicleArchetypeId;
  defaultVehicle: VehicleId;
  primaryColor: string;
  secondaryColor: string;
  visorColor: string;
  silhouetteKey:
    | 'scarf'
    | 'helmet'
    | 'antenna'
    | 'rocket'
    | 'speaker'
    | 'crystal'
    | 'suncrest'
    | 'halo_crown'
    | 'forge_horns'
    | 'astral_cowl';
}

export interface VehicleDef {
  id: VehicleId;
  archetype: VehicleArchetypeId;
  stats: VehicleStats;
  abilityId: VehicleAbilityId;
  accentColor: string;
}

export interface LensDef {
  id: LensId;
  slot: LensSlot;
  affinityDimension?: PlayableDimensionId;
  iconSymbol: string;
}

export interface LensLoadout {
  laju: LensId;
  tempur: LensId;
  spektrum: LensId;
}

export interface ItemDef {
  id: ItemId;
  isStrong: boolean;
  okabeColor: string;
  symbol: string;
}

export interface TrackPoint {
  x: number;
  y: number;
  z: number;
  bank: number; // radians
  width: number;
}

export interface ForkSegmentDef {
  id: 'forkA' | 'forkB';
  startFraction: number;
  endFraction: number;
  maxLateralOffset: number; // signed offset (+ right, - left)
  elevationOffset: number;
  extraWidth: number;
}

export interface TrackFeatureZone {
  fraction: number;
  lateralFraction: number; // -0.7 .. +0.7 of halfWidth
  lengthFraction?: number;
  isGlider?: boolean;
}

export interface ShortcutBridgeDef {
  startFraction: number;
  endFraction: number;
  lateralOffset: number;
  width: number;
}

export interface TrackDef {
  id: TrackId;
  biome: 'nusantara' | 'kaldera' | 'skyline' | 'cavern' | 'reef' | 'astral';
  points: TrackPoint[];
  forkA: ForkSegmentDef;
  forkB: ForkSegmentDef;
  shortcut: ShortcutBridgeDef;
  boostPads: TrackFeatureZone[];
  ramps: TrackFeatureZone[];
  itemRows: number[]; // track fractions
  fragmenArcs: { startFraction: number; count: number; lateralFraction: number }[];
  hazardSpots: TrackFeatureZone[];
}

export interface AccessibilitySettings {
  language: Language;
  colorblindMode: boolean;
  highContrast: boolean;
  reducedMotion: boolean;
  qualityPreset: QualityPreset;
  hudScale: number; // 0.8 .. 1.5
  autoGas: boolean;
  steerAssist: boolean;
  musicVolume: number; // 0 .. 1
  sfxVolume: number; // 0 .. 1
  commentatorEnabled: boolean;
  commentatorProvider: CommentatorProvider;
  commentatorVolume: number; // 0 .. 1
  commentatorVoice: string;
  geminiApiKey: string;
  elevenLabsApiKey: string;
  elevenLabsVoiceId: string;
}

export interface PlayerProgress {
  lumen: number;
  lensTiers: Record<LensId, LensTier>;
  loadouts: LensLoadout[];
  activeLoadoutIndex: number;
  rig: VehicleRig;
  vehicleId?: VehicleId;
  bestLaps: Record<string, number>; // key: `${trackId}_${dimensionId}` -> ms
  ghosts: Record<string, GhostSample[]>;
  settings: AccessibilitySettings;
}

export interface GhostSample {
  t: number; // seconds
  s: number;
  d: number;
  h: number;
  yaw: number;
}

export interface RacerInput {
  throttle: number; // 0..1
  brake: number; // 0..1
  steer: number; // -1..1
  driftHeld: boolean;
  driftJustPressed: boolean;
  useItemJustPressed: boolean;
  overdriveJustPressed?: boolean;
  voteChoice?: PlayableDimensionId | null;
  voteCycleJustPressed?: boolean;
}

export interface RacerState {
  id: string;
  name: string;
  characterId: CharacterId;
  vehicleId?: VehicleId;
  abilityId?: VehicleAbilityId;
  archetype: VehicleArchetypeId;
  isHuman: boolean;
  humanIndex: number; // 0 = P1, 1 = P2, -1 = AI
  loadout: LensLoadout;
  lensTiers: Record<LensId, LensTier>;
  rig?: VehicleRig;
  stats: VehicleStats;

  // Curvilinear coordinates
  s: number;
  d: number;
  height: number;
  vy: number;
  speed: number;
  headingOffset: number; // radians relative to spline tangent
  worldX: number;
  worldY: number;
  worldZ: number;
  worldYaw: number;

  // Lap & progression
  lap: number; // 1..3
  activeDimension: DimensionId;
  activeFork: ForkId;
  totalProgress: number; // lap * trackLen + s
  rank: number; // 1..N
  finished: boolean;
  finishTimeSec: number;
  lapStartSec: number;
  bestLapSec: number;
  onShortcut: boolean;

  // Drift & abilities
  isDrifting: boolean;
  driftDir: number; // -1 left, +1 right, 0 none
  driftChargeSec: number;
  driftLevel: 0 | 1 | 2 | 3;
  isSeamGrazing: boolean;
  boostTimer: number;
  boostStrength: number; // multiplier addition, e.g. 0.25 => +25%
  gliderBlend: number; // 0..1
  isAirborne: boolean;
  airTrickUsed: boolean;
  airTrickTimer: number;
  airTrickCount?: number;
  airTrickCooldown?: number;
  overdriveCharge?: number; // 0..100
  overdriveTimer?: number;
  slipstreamCharge: number;
  fragmen: number;
  scoreFragmen: number;

  // Items & status
  heldItem: ItemId | null;
  secondItem: ItemId | null;
  itemHoldTime: number;
  itemStaleWarning: boolean;
  shieldTimer: number;
  mirrorTimer?: number;
  magnetTimer?: number;
  mistTimer?: number;
  spinOutTimer: number;
  kawahImmuneUsedLap: number;
  warpTunnelTimer: number;
  warpTunnelTargetDim: PlayableDimensionId | null;
  incomingThreat?: boolean;
  launchChargeSec?: number;
  gateDashScore?: number;
  gateDashCombo?: number;
  lastLapDeltaSec?: number | null;
  lapDeltaTimer?: number;
  suspensionDip?: number;
  rampPitch?: number;
  isBraking?: boolean;
  abilityGlowTimer?: number;
  siphonCounter?: number;
  seamGrazeAccum?: number;

  // Visual / HUD callout
  calloutKey: string | null;
  calloutTimer: number;
  wheelSpin: number;
  steerVisual: number;

  // AI specific
  aiLineOffset: number;
  aiLineTimer: number;
  aiSkill: number;
  aiAggression: number;
}

export interface VotingState {
  active: boolean;
  locked: boolean;
  timeRemaining: number;
  duration: number;
  candidates: PlayableDimensionId[];
  votes: Record<string, PlayableDimensionId | null>; // racerId -> candidate
  winner: PlayableDimensionId | null;
  seed: number;
}

export interface ActiveProjectile {
  id: number;
  kind: 'pelacak' | 'peluru_pantul' | 'ranjau' | 'jangkar_gravitasi';
  ownerId: string;
  fork: ForkId;
  s: number;
  d: number;
  height: number;
  speed: number;
  lateralSpeed: number;
  bouncesLeft: number;
  ttl: number;
  radius: number;
  isGiant: boolean;
}

export interface WorldVfxBurst {
  kind: 'shockwave' | 'grapple' | 'lightning' | 'prism_burst' | 'sonic_ring' | 'firework';
  x: number;
  y: number;
  z: number;
  tx?: number;
  ty?: number;
  tz?: number;
  color: string;
  age: number;
  duration: number;
}

export interface HazardInstance {
  id: number;
  fraction: number;
  lateralFraction?: number;
  s: number;
  d: number;
  cyclePeriod: number;
  phaseOffset: number;
  active: boolean;
  telegraph: number; // 0..1 warning before burst
}

export interface TelemetrySnapshot {
  fps: number;
  frameMs: number;
  maxWarpFrameMs: number;
  drawCalls: number;
  triangles: number;
  materials: number;
  firstMiniTurboSec: number | null;
  seamGrazeCount: number;
  airTrickCount: number;
  itemHoldMaxSec: number;
  staleAutoPops: number;
  gateConversions: number;
}

export interface RaceConfig {
  mode: GameMode;
  trackId: TrackId;
  cupId?: CupId;
  difficulty: AiDifficulty;
  p1Character: CharacterId;
  p2Character: CharacterId;
  p1Vehicle?: VehicleId;
  p2Vehicle?: VehicleId;
  rig?: VehicleRig;
  labDimension: DimensionId;
  laps: number;
  gpRaceIndex?: number;
  gpScores?: Record<string, number>;
}
