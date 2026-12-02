import type { AccessibilitySettings, CommentatorProvider } from './types';

export const GEMINI_VOICES = [
  { id: 'Kore', label: 'Kore — Energetic Announcer' },
  { id: 'Puck', label: 'Puck — Fast Play-by-Play' },
  { id: 'Fenrir', label: 'Fenrir — Heavy Motorsport' },
  { id: 'Zephyr', label: 'Zephyr — Bright Broadcast' },
  { id: 'Charon', label: 'Charon — Deep Arena Anchor' },
  { id: 'Aoede', label: 'Aoede — Studio Desk' },
] as const;

export const ELEVENLABS_VOICES = [
  { id: 'JBFqnCBsd6RMkjVDRZzb', label: 'George — British Announcer' },
  { id: 'TX3LPaxmHKxFdv7VOQHJ', label: 'Liam — Crisp Motorsport' },
  { id: 'EXAVITQu4vr4xnSDxMaL', label: 'Sarah — Stadium Host' },
  { id: 'IKne3meq5aSn9XLyUdCD', label: 'Charlie — High-Energy' },
  { id: 'pNInz6obpgDQGcFmaJgB', label: 'Adam — Classic Play-by-Play' },
] as const;

export type CommentatorEventType =
  | 'race_intro'
  | 'countdown_go'
  | 'perfect_launch'
  | 'launch_stall'
  | 'lead_taken'
  | 'overtake'
  | 'overtaken'
  | 'mini_turbo_lv3'
  | 'glider_trick'
  | 'ability_trigger'
  | 'vote_open'
  | 'dimension_warp'
  | 'item_hit'
  | 'got_hit'
  | 'mirror_reflect'
  | 'lightning_strike'
  | 'final_lap'
  | 'overdrive_surge'
  | 'finish_podium'
  | 'finish_other'
  | 'test_voice';

export interface CommentatorContext {
  driver?: string;
  rival?: string;
  track?: string;
  machine?: string;
  ability?: string;
  dimension?: string;
  rank?: number;
  lapTime?: string;
}

export interface CommentatorState {
  speaking: boolean;
  text: string;
  providerLabel: string;
  lastStatus: string;
  eventType: CommentatorEventType | null;
  visibleUntilMs: number;
}

interface EventSpec {
  priority: number;
  cooldownMs: number;
  lines: string[];
}

const EVENT_SPECS: Record<CommentatorEventType, EventSpec> = {
  race_intro: {
    priority: 8,
    cooldownMs: 4000,
    lines: [
      'Welcome live to {track}! {driver} lines up on the grid in the {machine} — buckle up for full-throttle cornering!',
      'Motors howling at {track}! {driver} brings the {machine} to the starting gate for a six-kilometer battle!',
      'Live from the broadcast tower at {track}! Keep both hands on the wheel as {driver} prepares to launch!',
    ],
  },
  countdown_go: {
    priority: 9,
    cooldownMs: 3000,
    lines: [
      'Lights out and away we go at {track}! Six contenders thunder toward Turn One!',
      'Green light! Pedals pinned across the Travel Ring — let the battle begin!',
      'We are racing! Every curve is real grip and raw skill from here on out!',
    ],
  },
  perfect_launch: {
    priority: 7,
    cooldownMs: 6000,
    lines: [
      'Rocket getaway! {driver} nails a Prism Launch right off the grid!',
      'Sensational timing on the launch! The {machine} erupts ahead of the pack!',
      'What a start by {driver}! Flames out the exhaust right into Turn One!',
    ],
  },
  launch_stall: {
    priority: 7,
    cooldownMs: 6000,
    lines: [
      'Too hot on the throttle! {driver} wheel-spins on the grid and has work to do!',
      'Over-rev off the line! {driver} stalls briefly — time to chase through the field!',
    ],
  },
  lead_taken: {
    priority: 8,
    cooldownMs: 9000,
    lines: [
      'New race leader! {driver} storms into P1 in the {machine}!',
      '{driver} claims first place cleanly! Look at that pace through the chicane!',
      'Out front! {driver} threads the apex and takes command of the Grand Prix!',
    ],
  },
  overtake: {
    priority: 6,
    cooldownMs: 9500,
    lines: [
      'Clean overtake! {driver} dives inside {rival} to climb up to P{rank}!',
      'Textbook late braking! {driver} breezes past {rival} into P{rank}!',
      'Hold your breath — {driver} slices past {rival} on the straight!',
    ],
  },
  overtaken: {
    priority: 5,
    cooldownMs: 11000,
    lines: [
      'Pressure from behind! {rival} slips past {driver} — fight back on the next drift!',
      '{rival} finds an opening on the outside and snatches the spot!',
      'Close wheel-to-wheel racing! {driver} drops a position to P{rank}!',
    ],
  },
  mini_turbo_lv3: {
    priority: 5,
    cooldownMs: 13000,
    lines: [
      'Gold sparks blazing! {driver} unleashes a full Level 3 Ultra Mini-Turbo!',
      'Holding the seam all the way through the corner — explosive Ultra Boost!',
      'Pure sideways car control! Massive Level 3 discharge off the apex!',
    ],
  },
  glider_trick: {
    priority: 5,
    cooldownMs: 13000,
    lines: [
      'Airborne over the canyon! {driver} spreads glider wings and hits an aerial trick!',
      'Sky-high flight! Clean facet spin mid-air and gearing up for the landing boost!',
      'Launching off the mega-ramp! What a view over {track}!',
    ],
  },
  ability_trigger: {
    priority: 6,
    cooldownMs: 11000,
    lines: [
      'Signature surge activated! {machine} fires {ability} right on cue!',
      '{ability} engages on the {machine} — {driver} squeezes extra speed out of the chassis!',
      'Machine specialty in motion! {driver} puts {ability} to work!',
    ],
  },
  vote_open: {
    priority: 8,
    cooldownMs: 10000,
    lines: [
      'Travel Gate voting is open! Pick the next Dimension rule set before crossing Lap Two!',
      'Dimension shift approaching! Cast your vote now for the second lap arena!',
    ],
  },
  dimension_warp: {
    priority: 10,
    cooldownMs: 6000,
    lines: [
      'Through the Travel Ring into {dimension}! Track physics just transformed across the whole circuit!',
      'Dimension warp locked to {dimension}! Watch the new surface grip and hazard zones!',
      'Welcome to {dimension} for Lap Two! Adapt fast — every corner feels brand new!',
    ],
  },
  item_hit: {
    priority: 5,
    cooldownMs: 10000,
    lines: [
      'Direct strike! {driver} lands a crisp projectile hit ahead!',
      'Bullseye from range! Rivals spin out on the far bend!',
    ],
  },
  got_hit: {
    priority: 6,
    cooldownMs: 9000,
    lines: [
      'Contact! {driver} takes a heavy hit and loses momentum — recover the racing line!',
      'Watch out! A hazard sends the {machine} spinning — hold steering steady!',
    ],
  },
  mirror_reflect: {
    priority: 7,
    cooldownMs: 8000,
    lines: [
      'Denied by the Prism Mirror! {driver} bounces the attack right back at the sender!',
      'Clutch defensive reflect! Nothing gets past that Prism Mirror!',
    ],
  },
  lightning_strike: {
    priority: 8,
    cooldownMs: 9000,
    lines: [
      'Dimension Lightning slams down across the entire pack! Chaos in every sector!',
      'Shockwaves rolling through {track}! Watch those airborne sparks!',
    ],
  },
  final_lap: {
    priority: 10,
    cooldownMs: 6000,
    lines: [
      'Final Lap! Peak Bias active and the Neon Shortcut Bridge is wide open!',
      'Lap Three — one last six-kilometer charge for all the glory!',
      'White flag waves at {track}! Every drift and mini-turbo counts right now!',
    ],
  },
  overdrive_surge: {
    priority: 8,
    cooldownMs: 9000,
    lines: [
      'UNBELIEVABLE! {driver} unleashes a full Cross-Boost Overdrive down the straight!',
      '100 percent meter discharged! The {machine} blasts past the field in blazing gold!',
    ],
  },
  finish_podium: {
    priority: 10,
    cooldownMs: 4000,
    lines: [
      'Checkered flag! {driver} storms home P{rank} at {track} with a best lap of {lapTime}! What a drive!',
      'It is over! P{rank} on the podium for {driver} in the {machine} — champagne awaits!',
    ],
  },
  finish_other: {
    priority: 10,
    cooldownMs: 4000,
    lines: [
      'Crosses the stripe! {driver} brings the {machine} home in P{rank} after a fierce fight!',
      'Race complete! {driver} finishes P{rank} at {track} with a fastest lap of {lapTime}!',
    ],
  },
  test_voice: {
    priority: 10,
    cooldownMs: 500,
    lines: [
      'Radio check from the broadcast tower! Telemetry live, steering true — see you on the starting grid!',
    ],
  },
};

export function decodePcm16MonoToFloat32(base64: string): Float32Array {
  const cleaned = base64.replace(/-/g, '+').replace(/_/g, '/').trim();
  const binary = atob(cleaned);
  const sampleCount = Math.floor(binary.length / 2);
  const out = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    const lo = binary.charCodeAt(i * 2);
    const hi = binary.charCodeAt(i * 2 + 1);
    const raw = (hi << 8) | lo;
    const signed = raw >= 0x8000 ? raw - 0x10000 : raw;
    out[i] = signed / 32768;
  }
  return out;
}

export function interpolateScriptLine(template: string, ctx: CommentatorContext): string {
  return template
    .replaceAll('{driver}', ctx.driver ?? 'Driver')
    .replaceAll('{rival}', ctx.rival ?? 'a rival')
    .replaceAll('{track}', ctx.track ?? 'the circuit')
    .replaceAll('{machine}', ctx.machine ?? 'machine')
    .replaceAll('{ability}', ctx.ability ?? 'Signature Boost')
    .replaceAll('{dimension}', ctx.dimension ?? 'the next dimension')
    .replaceAll('{rank}', String(ctx.rank ?? 1))
    .replaceAll('{lapTime}', ctx.lapTime ?? '--');
}

export class RaceCommentator {
  private getAudioContext: () => AudioContext | null;
  private onSpeakingChange?: (speaking: boolean) => void;

  private enabled = true;
  private provider: CommentatorProvider = 'browser';
  private volume = 0.85;
  private geminiVoice = 'Kore';
  private geminiApiKey = '';
  private elevenLabsApiKey = '';
  private elevenLabsVoiceId = 'JBFqnCBsd6RMkjVDRZzb';

  private lastGlobalTriggerMs = 0;
  private lastEventTriggerMs = new Map<CommentatorEventType, number>();
  private lastVariantIdx = new Map<CommentatorEventType, number>();
  private activePriority = 0;
  private speechSeq = 0;

  private audioCache = new Map<string, AudioBuffer>();
  private activeSource: AudioBufferSourceNode | null = null;
  private activeSafetyTimer: ReturnType<typeof setTimeout> | null = null;
  private chainEntry: GainNode | null = null;
  private chainOut: GainNode | null = null;
  private chainCtx: AudioContext | null = null;

  private state: CommentatorState = {
    speaking: false,
    text: '',
    providerLabel: 'LIVE VOICE',
    lastStatus: 'Ready (Browser Web Speech API)',
    eventType: null,
    visibleUntilMs: 0,
  };

  constructor(getAudioContext: () => AudioContext | null, onSpeakingChange?: (speaking: boolean) => void) {
    this.getAudioContext = getAudioContext;
    this.onSpeakingChange = onSpeakingChange;
  }

  applySettings(settings: AccessibilitySettings): void {
    this.enabled = settings.commentatorEnabled ?? true;
    this.provider = settings.commentatorProvider ?? 'browser';
    this.volume = Math.max(0, Math.min(1, settings.commentatorVolume ?? 0.85));
    this.geminiVoice = settings.commentatorVoice || 'Kore';
    this.geminiApiKey = (settings.geminiApiKey ?? '').trim();
    this.elevenLabsApiKey = (settings.elevenLabsApiKey ?? '').trim();
    this.elevenLabsVoiceId = (settings.elevenLabsVoiceId ?? '').trim() || 'JBFqnCBsd6RMkjVDRZzb';

    if (this.chainOut && this.chainCtx) {
      this.chainOut.gain.setTargetAtTime(this.volume, this.chainCtx.currentTime, 0.05);
    }

    if (!this.enabled) {
      this.stop();
      this.state.lastStatus = 'Commentator muted';
    } else {
      this.state.providerLabel = this.computeProviderLabel(this.provider);
      this.updateIdleStatus();
    }
  }

  private computeProviderLabel(provider: CommentatorProvider): string {
    if (provider === 'gemini') return 'GEMINI TTS';
    if (provider === 'elevenlabs') return 'ELEVENLABS';
    return 'LIVE VOICE';
  }

  private updateIdleStatus(): void {
    if (this.provider === 'gemini') {
      this.state.lastStatus = this.geminiApiKey
        ? `Ready · Gemini TTS (${this.geminiVoice})`
        : 'Gemini selected (add API key -> using Browser fallback)';
    } else if (this.provider === 'elevenlabs') {
      this.state.lastStatus = this.elevenLabsApiKey
        ? `Ready · ElevenLabs (${this.elevenLabsVoiceId.slice(0, 8)}...)`
        : 'ElevenLabs selected (add API key -> using Browser fallback)';
    } else {
      this.state.lastStatus = 'Ready (Browser Web Speech API)';
    }
  }

  getState(): CommentatorState {
    return { ...this.state };
  }

  extendCaption(minRemainingMs: number, nowMs = Date.now()): void {
    if (this.enabled && this.state.text) {
      this.state.visibleUntilMs = Math.max(this.state.visibleUntilMs, nowMs + minRemainingMs);
    }
  }

  stop(): void {
    this.speechSeq++;
    if (this.activeSafetyTimer !== null) {
      clearTimeout(this.activeSafetyTimer);
      this.activeSafetyTimer = null;
    }
    if (this.activeSource) {
      try {
        this.activeSource.stop();
        this.activeSource.disconnect();
      } catch {}
      this.activeSource = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
    if (this.state.speaking) {
      this.state.speaking = false;
      this.onSpeakingChange?.(false);
    }
    this.activePriority = 0;
  }

  trigger(
    eventType: CommentatorEventType,
    ctx: CommentatorContext = {},
    nowMs = Date.now(),
    overrideText?: string,
  ): boolean {
    if (!this.enabled) return false;
    const spec = EVENT_SPECS[eventType];
    if (!spec) return false;

    const bypassCooldown = eventType === 'test_voice';
    if (!bypassCooldown) {
      if (this.state.speaking && spec.priority < 9 && spec.priority <= this.activePriority) {
        return false;
      }
      const lastEvt = this.lastEventTriggerMs.get(eventType) ?? 0;
      if (nowMs - lastEvt < spec.cooldownMs) return false;
      if (spec.priority < 9 && nowMs - this.lastGlobalTriggerMs < 4200) return false;
    }

    const lines = spec.lines;
    const prevIdx = this.lastVariantIdx.get(eventType) ?? -1;
    let pickIdx = Math.floor(Math.random() * lines.length);
    if (lines.length > 1 && pickIdx === prevIdx) {
      pickIdx = (pickIdx + 1) % lines.length;
    }
    this.lastVariantIdx.set(eventType, pickIdx);

    const text = overrideText ?? interpolateScriptLine(lines[pickIdx], ctx);
    this.lastGlobalTriggerMs = nowMs;
    this.lastEventTriggerMs.set(eventType, nowMs);

    const mySeq = ++this.speechSeq;
    if (this.activeSafetyTimer !== null) {
      clearTimeout(this.activeSafetyTimer);
      this.activeSafetyTimer = null;
    }
    if (this.activeSource) {
      try {
        this.activeSource.stop();
        this.activeSource.disconnect();
      } catch {}
      this.activeSource = null;
    }

    this.activePriority = spec.priority;
    this.state = {
      speaking: true,
      text,
      providerLabel: this.computeProviderLabel(this.provider),
      lastStatus: this.state.lastStatus,
      eventType,
      visibleUntilMs: nowMs + Math.max(6400, text.length * 68 + 2400),
    };
    this.onSpeakingChange?.(true);

    void this.dispatchSpeech(text, mySeq);
    return true;
  }

  private async dispatchSpeech(text: string, seq: number): Promise<void> {
    if (seq !== this.speechSeq) return;

    if (this.provider === 'gemini' && this.geminiApiKey) {
      try {
        const buf = await this.fetchGeminiAudioBuffer(text);
        if (seq !== this.speechSeq) return;
        if (buf) {
          this.state.providerLabel = 'GEMINI TTS';
          this.state.lastStatus = `Live · Gemini TTS (${this.geminiVoice})`;
          this.playBufferedBroadcast(buf, seq);
          return;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gemini request failed';
        this.state.lastStatus = `Gemini fallback: ${msg}`;
      }
    } else if (this.provider === 'elevenlabs' && this.elevenLabsApiKey) {
      try {
        const buf = await this.fetchElevenLabsAudioBuffer(text);
        if (seq !== this.speechSeq) return;
        if (buf) {
          this.state.providerLabel = 'ELEVENLABS';
          this.state.lastStatus = 'Live · ElevenLabs Flash';
          this.playBufferedBroadcast(buf, seq);
          return;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'ElevenLabs request failed';
        this.state.lastStatus = `ElevenLabs fallback: ${msg}`;
      }
    }

    this.speakWithBrowser(text, seq);
  }

  private ensureRadioChain(ctx: AudioContext): GainNode {
    if (this.chainEntry && this.chainOut && this.chainCtx === ctx) {
      return this.chainEntry;
    }
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 140;

    const eq = ctx.createBiquadFilter();
    eq.type = 'peaking';
    eq.frequency.value = 2800;
    eq.Q.value = 1.1;
    eq.gain.value = 3.5;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 4;

    const out = ctx.createGain();
    out.gain.value = this.volume;

    const entry = ctx.createGain();
    entry.gain.value = 1.0;
    entry.connect(hp);
    hp.connect(eq);
    eq.connect(comp);
    comp.connect(out);
    out.connect(ctx.destination);

    this.chainEntry = entry;
    this.chainOut = out;
    this.chainCtx = ctx;
    return entry;
  }

  private playBufferedBroadcast(buf: AudioBuffer, seq: number): void {
    const ctx = this.getAudioContext();
    if (!ctx || seq !== this.speechSeq) {
      this.finishSpeech(seq, 2500);
      return;
    }
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const entry = this.ensureRadioChain(ctx);
    if (this.chainOut) {
      this.chainOut.gain.setTargetAtTime(this.volume, ctx.currentTime, 0.03);
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(entry);
    this.activeSource = src;

    const durMs = Math.ceil(buf.duration * 1000);
    this.state.visibleUntilMs = Date.now() + Math.max(4000, durMs + 1600);

    src.onended = () => {
      if (this.activeSource === src) this.activeSource = null;
      this.finishSpeech(seq, 0);
    };
    this.activeSafetyTimer = setTimeout(() => this.finishSpeech(seq, 0), durMs + 600);
    src.start();
  }

  private speakWithBrowser(text: string, seq: number): void {
    if (seq !== this.speechSeq) return;
    if (this.provider === 'browser') {
      this.state.providerLabel = 'LIVE VOICE';
    } else {
      this.state.providerLabel = 'BROWSER FALLBACK';
    }

    const estMs = Math.min(7500, Math.max(2200, text.length * 58));
    this.state.visibleUntilMs = Date.now() + estMs + 1600;

    if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      this.activeSafetyTimer = setTimeout(() => this.finishSpeech(seq, 0), estMs);
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices?.() ?? [];
      const enVoice = voices.find((v) => v.lang.startsWith('en') && /natural|google|david|mark|aria|guy/i.test(v.name))
        ?? voices.find((v) => v.lang.startsWith('en'));
      if (enVoice) utt.voice = enVoice;
      utt.rate = 1.12;
      utt.pitch = 1.06;
      utt.volume = this.volume;

      utt.onend = () => this.finishSpeech(seq, 0);
      utt.onerror = () => this.finishSpeech(seq, 0);
      this.activeSafetyTimer = setTimeout(() => this.finishSpeech(seq, 0), estMs + 1200);
      window.speechSynthesis.speak(utt);
    } catch {
      this.activeSafetyTimer = setTimeout(() => this.finishSpeech(seq, 0), estMs);
    }
  }

  private finishSpeech(seq: number, delayMs: number): void {
    if (seq !== this.speechSeq) return;
    if (delayMs > 0) {
      this.activeSafetyTimer = setTimeout(() => this.finishSpeech(seq, 0), delayMs);
      return;
    }
    if (this.activeSafetyTimer !== null) {
      clearTimeout(this.activeSafetyTimer);
      this.activeSafetyTimer = null;
    }
    if (this.enabled && this.state.text) {
      this.state.visibleUntilMs = Math.max(this.state.visibleUntilMs, Date.now() + 4800);
    }
    this.state.speaking = false;
    this.activePriority = 0;
    this.onSpeakingChange?.(false);
  }

  private cachePut(key: string, buf: AudioBuffer): void {
    if (this.audioCache.size >= 48) {
      const oldestKey = this.audioCache.keys().next().value;
      if (oldestKey) this.audioCache.delete(oldestKey);
    }
    this.audioCache.set(key, buf);
  }

  private async fetchGeminiAudioBuffer(text: string): Promise<AudioBuffer | null> {
    const ctx = this.getAudioContext();
    if (!ctx || typeof fetch !== 'function') return null;
    const cacheKey = `gemini:${this.geminiVoice}:${text}`;
    const hit = this.audioCache.get(cacheKey);
    if (hit) return hit;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(this.geminiApiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `Say in an energetic, crisp arcade motorsport broadcaster style: ${text}`,
              },
            ],
          },
        ],
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: this.geminiVoice,
              },
            },
          },
        },
      }),
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ inlineData?: { data?: string; mimeType?: string } }> };
      }>;
    };
    const b64 = data.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!b64) {
      throw new Error('No audio returned');
    }

    const pcm = decodePcm16MonoToFloat32(b64);
    const buffer = ctx.createBuffer(1, pcm.length, 24000);
    buffer.copyToChannel(pcm as Float32Array<ArrayBuffer>, 0);
    this.cachePut(cacheKey, buffer);
    return buffer;
  }

  private async fetchElevenLabsAudioBuffer(text: string): Promise<AudioBuffer | null> {
    const ctx = this.getAudioContext();
    if (!ctx || typeof fetch !== 'function') return null;
    const cacheKey = `elevenlabs:${this.elevenLabsVoiceId}:${text}`;
    const hit = this.audioCache.get(cacheKey);
    if (hit) return hit;

    const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(this.elevenLabsVoiceId)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'xi-api-key': this.elevenLabsApiKey,
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
      },
      body: JSON.stringify({
        text,
        model_id: 'eleven_flash_v2_5',
        voice_settings: {
          stability: 0.45,
          similarity_boost: 0.78,
        },
      }),
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const ab = await res.arrayBuffer();
    const buffer = await ctx.decodeAudioData(ab);
    this.cachePut(cacheKey, buffer);
    return buffer;
  }
}
