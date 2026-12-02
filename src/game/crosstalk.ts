import { CHARACTERS } from '../data/characters';
import { getCharacterName } from '../data/i18n';
import type { CharacterId } from './types';

export type CrosstalkMood = 'hype' | 'rival' | 'alert' | 'warp';

export type CrosstalkEventType =
  | 'race_start'
  | 'perfect_launch'
  | 'overtake'
  | 'overtaken'
  | 'overdrive'
  | 'stunt_chain'
  | 'item_hit'
  | 'got_hit'
  | 'mirror_reflect'
  | 'dimension_warp'
  | 'final_lap'
  | 'ability';

export interface CrosstalkMessage {
  speakerId: CharacterId;
  rivalId?: CharacterId;
  mood: CrosstalkMood;
  line: string;
  tag: string;
  expiresAtMs: number;
  seq: number;
}

export interface CrosstalkTriggerOptions {
  rivalId?: CharacterId;
  rivalName?: string;
  dimensionName?: string;
  nowMs?: number;
}

interface EventRule {
  priority: number;
  cooldownMs: number;
  durationMs: number;
  mood: CrosstalkMood;
  tag: string;
}

const EVENT_RULES: Record<CrosstalkEventType, EventRule> = {
  race_start: { priority: 4, cooldownMs: 4000, durationMs: 9500, mood: 'hype', tag: 'GRID RADIO' },
  perfect_launch: { priority: 7, cooldownMs: 4500, durationMs: 3600, mood: 'hype', tag: 'HOLESHOT' },
  overtake: { priority: 6, cooldownMs: 4800, durationMs: 3600, mood: 'rival', tag: 'OVERTAKE' },
  overtaken: { priority: 6, cooldownMs: 5200, durationMs: 3600, mood: 'rival', tag: 'RIVAL CHASE' },
  overdrive: { priority: 9, cooldownMs: 5000, durationMs: 4000, mood: 'hype', tag: 'CROSS-BOOST' },
  stunt_chain: { priority: 5, cooldownMs: 4800, durationMs: 3400, mood: 'hype', tag: 'AIR STUNT' },
  item_hit: { priority: 6, cooldownMs: 4500, durationMs: 3600, mood: 'rival', tag: 'DIRECT HIT' },
  got_hit: { priority: 7, cooldownMs: 4500, durationMs: 3600, mood: 'alert', tag: 'IMPACT' },
  mirror_reflect: { priority: 8, cooldownMs: 3800, durationMs: 3600, mood: 'alert', tag: 'REFLECTED' },
  dimension_warp: { priority: 10, cooldownMs: 3000, durationMs: 4400, mood: 'warp', tag: 'TRAVEL RING' },
  final_lap: { priority: 10, cooldownMs: 3000, durationMs: 4400, mood: 'hype', tag: 'FINAL LAP' },
  ability: { priority: 5, cooldownMs: 5500, durationMs: 3500, mood: 'hype', tag: 'SIGNATURE' },
};

const DRIVER_QUIPS: Record<CharacterId, Record<CrosstalkEventType, string>> = {
  ratri: {
    race_start: 'Sensors locked on {rival}. No autopilot on these bends — pure reflex!',
    perfect_launch: 'Zero wheelspin! Catch my slipstream if you can, {rival}!',
    overtake: 'Inside line nailed! Clear track ahead — later, {rival}!',
    overtaken: 'Nice draft pass, {rival}. I am braking deeper into the next hairpin!',
    overdrive: 'CROSS-BOOST ENGAGED! Redline all systems!',
    stunt_chain: 'Wings out, gravity off — watch this mid-air spin chain!',
    item_hit: 'Tagged {rival} cleanly from the slipstream!',
    got_hit: 'Direct hit! Re-centering the chassis — I am not dropping this pace!',
    mirror_reflect: 'Sent it right back at you, {rival} — prism optics never miss!',
    dimension_warp: '{dimension} shift active! Time to push past the limit!',
    final_lap: 'Final lap! Shortcut bridge open — full attack mode!',
    ability: 'Signature boost online — holding maximum draft speed!',
  },
  bayu: {
    race_start: 'Heavy chassis rolling onto the grid. Try bumping me, {rival}!',
    perfect_launch: 'Twin pistons screaming off the line! Move aside!',
    overtake: 'Out-muscled through the apex! Back to my rearview, {rival}!',
    overtaken: 'Enjoy that lead for five seconds, {rival} — the Bastion is coming!',
    overdrive: 'FULL ARMOR OVERDRIVE! Nobody blocks this line!',
    stunt_chain: 'All that steel flying higher than a jetwing!',
    item_hit: 'BOOM! Heavy ordnance right on target against {rival}!',
    got_hit: 'Scratch on the bumper — nothing slows this roll cage!',
    mirror_reflect: 'Deflected! You should hit harder than that!',
    dimension_warp: 'Locked into {dimension}! Let us test this hull against the terrain!',
    final_lap: 'Lap three! Time to drop the hammer down every straight!',
    ability: 'Impact dampeners primed — hold the inside line!',
  },
  kirana: {
    race_start: 'Breeze feels electric today! Ready for a clean duel, {rival}?',
    perfect_launch: 'Featherlight launch! Gliding past the pack on Turn One!',
    overtake: 'Through the outside breeze — smooth overtake on {rival}!',
    overtaken: 'Whoa, sharp line by {rival}! Time to weave back in front!',
    overdrive: 'ZEPHYR OVERDRIVE! Riding a typhoon to first place!',
    stunt_chain: 'Up in the clouds! Double roll on the updraft!',
    item_hit: 'Gotcha! Clean mid-corner tag on {rival}!',
    got_hit: 'Turbulence! Catching my balance and charging mini-turbo!',
    mirror_reflect: 'Redirected with precision! Thank you for the boost!',
    dimension_warp: '{dimension} winds rising — glider lift is going wild!',
    final_lap: 'Last lap! Keep the wings crisp and surf every ramp!',
    ability: 'Tailwind resonance locked — high-speed glide ready!',
  },
  tala: {
    race_start: 'Afterburners hot, {rival}. Blink after Turn One and you miss me!',
    perfect_launch: 'Sonic boom at green light! Rocket launch complete!',
    overtake: 'Mach velocity! Left {rival} in my exhaust trail!',
    overtaken: 'Did {rival} just pull alongside?! Lighting third thruster!',
    overdrive: 'ION OVERDRIVE! Breaking the sound barrier right now!',
    stunt_chain: 'Barrel roll above the skyline! Check that altitude!',
    item_hit: 'Splash one! {rival} caught a supersonic payload!',
    got_hit: 'Minor telemetry spike — thrusters spinning right back up!',
    mirror_reflect: 'Return to sender at Mach 2!',
    dimension_warp: 'Entering {dimension}! Thrusters calibrated for distortion!',
    final_lap: 'Final lap burnout! Nothing left in reserve — punch it!',
    ability: 'Apex ignition glowing — tearing up the straightaway!',
  },
  gema: {
    race_start: 'Track BPM set to overdrive! Drop the beat with me, {rival}!',
    perfect_launch: 'Right on the downbeat! Cleanest drop on the grid!',
    overtake: 'Tempo rising — slid right past {rival} on the chorus!',
    overtaken: '{rival} stole the solo! Dropping a bass-boost counter!',
    overdrive: 'MAXIMUM FREQUENCY! Full stadium overdrive chorus!',
    stunt_chain: 'Spinning in stereo! Triple flip on the beat!',
    item_hit: 'Cue the synth drop! {rival} just ate a full chord!',
    got_hit: 'Record scratch! Back in rhythm in two beats!',
    mirror_reflect: 'Echo feedback right back into {rival}’s lane!',
    dimension_warp: 'Remixing the arena into {dimension}! Feel that frequency!',
    final_lap: 'Encore lap! Turn the boost volume all the way to eleven!',
    ability: 'Beat Overdrive synced — turbo pulses locked!',
  },
  odo: {
    race_start: 'Trajectory matrices calculated against {rival}. Commencing sprint.',
    perfect_launch: 'Optimal ignition window achieved. Accelerating ahead.',
    overtake: 'Efficiency superior: {rival} cleared on outside vector.',
    overtaken: 'Anomaly noted: {rival} gained velocity. Adjusting drift angle.',
    overdrive: 'PRISM OVERDRIVE MAXIMIZED! Photon thrust unleashed!',
    stunt_chain: 'Angular momentum nominal. Multi-axis air rotation complete.',
    item_hit: 'Projectile trajectory verified against {rival}. Direct contact.',
    got_hit: 'Crystal lattice destabilized momentarily. Re-aligning vector.',
    mirror_reflect: 'Harmonic shield reflected projectile cleanly.',
    dimension_warp: 'Recalibrating chassis geometry for {dimension}.',
    final_lap: 'Final circuit initialized. Engaging shortcut optics.',
    ability: 'Resonance lattice active — harvesting track energy.',
  },
  surya: {
    race_start: 'Sunbeam blazing at zenith! Ride with honor today, {rival}!',
    perfect_launch: 'Golden ignition! Blazing out ahead of the field!',
    overtake: 'Radiant pass down the inside! Shine on, {rival}!',
    overtaken: 'A bold strike by {rival}! Let us settle this at the hairpin!',
    overdrive: 'SOLAR CORONA OVERDRIVE! Unstoppable brilliance!',
    stunt_chain: 'Golden arc across the sky! Watch this double flip!',
    item_hit: 'Solar flare connects cleanly with {rival}!',
    got_hit: 'Shields rattled, spirit unbroken! Chasing forward!',
    mirror_reflect: 'Mirrored in pure gold! Bounce right back!',
    dimension_warp: '{dimension} awakens! Lighting up the dark bends!',
    final_lap: 'The crown lap beckons! Leave every rival behind!',
    ability: 'Solar Flare ignited — glowing white-hot!',
  },
  nirmala: {
    race_start: 'Cold tire discipline beats raw panic every lap, {rival}.',
    perfect_launch: 'Razor edge off the start line. Smooth and effortless.',
    overtake: 'Ice-cold dive beneath {rival}. Apex belongs to me.',
    overtaken: 'Aggressive line from {rival} — wait till the long sweeper.',
    overdrive: 'ABSOLUTE ZERO OVERDRIVE! Carving past everyone!',
    stunt_chain: 'Graceful rotation above the frostline!',
    item_hit: 'Frozen in tracks! Direct tag on {rival}.',
    got_hit: 'Impact absorbed. Zero hesitation — holding smooth steering.',
    mirror_reflect: 'Crystal mirror deflected the strike cleanly!',
    dimension_warp: 'Shifting into {dimension}. Watch your grip around turns!',
    final_lap: 'Final lap composure. One clean drift seals the podium!',
    ability: 'Frost edge active — sliding along the razor seam!',
  },
  raka: {
    race_start: 'Forge pistons running red-hot! Better hug the wall, {rival}!',
    perfect_launch: 'Vulcan launch! Smoke and sparks from rear tires!',
    overtake: 'Out-braked and out-powered! Back in my soot, {rival}!',
    overtaken: '{rival} slipped past on the straight! Watch me late-brake this hairpin!',
    overdrive: 'MAGMA CORE OVERDRIVE! Melting the tarmac!',
    stunt_chain: 'Launching heavy iron sky-high! Double spin combo!',
    item_hit: 'Smelted! {rival} caught full caldera heat!',
    got_hit: 'You call that a bump?! Just stoked the furnace!',
    mirror_reflect: 'Blocked and hurled right back into your lane!',
    dimension_warp: '{dimension} is boiling hot — right in my element!',
    final_lap: 'Last lap! Push the engine past the redline!',
    ability: 'Magma Armor roaring — shrugs off impacts cleanly!',
  },
  lintang: {
    race_start: 'Stars aligned for a clean sector battle, {rival}. Eyes on the corners!',
    perfect_launch: 'Slingshot maneuver executed! Leaving gravity in the dust!',
    overtake: 'Orbital pass completed around {rival}!',
    overtaken: '{rival} took the inside trajectory — plotting counter-maneuver!',
    overdrive: 'STARLIGHT OVERDRIVE! Breaking orbit on the main straight!',
    stunt_chain: 'Zero-G astrolabe flip! Counting stars overhead!',
    item_hit: 'Precision lock on {rival} confirmed!',
    got_hit: 'Brief course deviation — stabilizing gyros now!',
    mirror_reflect: 'Orbital deflection complete — clean parry!',
    dimension_warp: 'Charting new physics across {dimension}!',
    final_lap: 'Final orbit! Every corner from here defines the finish!',
    ability: 'Starlight drive peaking — velocity climbing!',
  },
};

export class CrosstalkManager {
  private active: CrosstalkMessage | null = null;
  private activePriority = 0;
  private lastGlobalAtMs = -1e15;
  private lastPerEventAtMs = new Map<CrosstalkEventType, number>();
  private seq = 0;

  clear(): void {
    this.active = null;
    this.activePriority = 0;
  }

  extendActive(minRemainingMs: number, nowMs = Date.now()): void {
    if (this.active) {
      this.active.expiresAtMs = Math.max(this.active.expiresAtMs, nowMs + minRemainingMs);
    }
  }

  getActive(nowMs = Date.now()): CrosstalkMessage | null {
    if (!this.active) return null;
    if (nowMs >= this.active.expiresAtMs) {
      this.active = null;
      this.activePriority = 0;
      return null;
    }
    return this.active;
  }

  trigger(
    eventType: CrosstalkEventType,
    speakerId: CharacterId,
    opts: CrosstalkTriggerOptions = {},
  ): CrosstalkMessage | null {
    const rule = EVENT_RULES[eventType];
    if (!rule) return null;
    const nowMs = opts.nowMs ?? Date.now();
    const currentlyVisible = this.active !== null && nowMs < this.active.expiresAtMs;

    if (currentlyVisible && rule.priority < 9 && rule.priority <= this.activePriority) {
      return null;
    }
    const lastEvt = this.lastPerEventAtMs.get(eventType);
    if (lastEvt !== undefined && nowMs - lastEvt < rule.cooldownMs) return null;
    if (rule.priority < 8 && nowMs - this.lastGlobalAtMs < 2400) return null;

    const charQuips = DRIVER_QUIPS[speakerId] ?? DRIVER_QUIPS.ratri;
    const template = charQuips[eventType];
    const rivalLabel = opts.rivalName ?? (opts.rivalId ? getCharacterName('en', opts.rivalId) : 'rivals');
    const line = template
      .replaceAll('{rival}', rivalLabel)
      .replaceAll('{dimension}', opts.dimensionName ?? 'CrossWorld')
      .replaceAll('{driver}', CHARACTERS[speakerId]?.id ?? speakerId);

    this.lastGlobalAtMs = nowMs;
    this.lastPerEventAtMs.set(eventType, nowMs);
    this.activePriority = rule.priority;
    this.active = {
      speakerId,
      rivalId: opts.rivalId,
      mood: rule.mood,
      line,
      tag: rule.tag,
      expiresAtMs: nowMs + rule.durationMs,
      seq: ++this.seq,
    };
    return this.active;
  }
}
