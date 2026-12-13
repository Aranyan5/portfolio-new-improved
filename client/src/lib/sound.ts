/**
 * Generated WebAudio sound for the public site. No audio files/samples, no
 * autoplay. Sound themes (theme.sound.theme, default 'minecraft'):
 *  - minecraft: original blocky pops, wood/stone taps (filtered noise +
 *    short square/triangle blips with pitch variation), an XP-orb-like
 *    ascending chime arpeggio on success, and a soft ambient pad.
 *  - minimal: soft sine ticks.  - ambient: pad-focused, UI very soft.
 *  - off: sound unavailable (toggle hidden).
 * the AudioContext is created/resumed only from `enableSound()`, which the UI
 * calls from the visitor's explicit toggle click. Everything is subtle —
 * short sine/triangle blips for UI, a quiet filtered pad for ambience.
 */

export interface SoundConfig {
  /** Admin gate: false hides/disables sound entirely. */
  enabled?: boolean;
  /** 0..1 default volume when the visitor has no saved preference. */
  defaultVolume?: number;
  /** Admin gate for the ambient pad. */
  ambient?: boolean;
  /** Admin gate for hover/click/transition/success UI sounds. */
  uiSounds?: boolean;
  /** 'minecraft' (default) | 'minimal' | 'ambient' | 'off'. */
  theme?: string;
  customUrls?: Partial<Record<SoundEvent, string>>;
  volumes?: Partial<Record<SoundEvent, number>>;
  [key: string]: unknown;
}

type SoundTheme = 'minecraft' | 'minimal' | 'ambient' | 'custom' | 'off';
export type SoundEvent = 'click' | 'hover' | 'transition' | 'success' | 'ambient';
let config: Required<Pick<SoundConfig, 'enabled' | 'defaultVolume' | 'ambient' | 'uiSounds'>> & {
  theme: SoundTheme; customUrls: Partial<Record<SoundEvent, string>>; volumes: Partial<Record<SoundEvent, number>>;
} = {
  enabled: true, defaultVolume: 0.5, ambient: true, uiSounds: true, theme: 'minecraft', customUrls: {}, volumes: {},
};
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let ambientNodes: { stop: () => void } | null = null;
let on = false;
let volume = 0.5;
let visibilityBound = false;

const clamp01 = (v: number) => Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0.5));

export function configureSound(cfg: SoundConfig | undefined | null): void {
  if (!cfg || typeof cfg !== 'object') return;
  const theme = (['minecraft', 'minimal', 'ambient', 'custom'].includes(String(cfg.theme))
    ? cfg.theme : 'minecraft') as SoundTheme;
  config = {
    theme,
    // Visitor opt-in is the gate (off by default, no autoplay); admin
    // enabled/theme-off no longer hides the toggle — theme falls back.
    enabled: true,
    defaultVolume: clamp01(typeof cfg.defaultVolume === 'number' ? cfg.defaultVolume : config.defaultVolume),
    ambient: cfg.ambient !== false,
    uiSounds: cfg.uiSounds !== false,
    customUrls: (cfg.customUrls && typeof cfg.customUrls === 'object') ? cfg.customUrls : {},
    volumes: (cfg.volumes && typeof cfg.volumes === 'object') ? cfg.volumes : {},
  };
  if (!config.enabled && on) disableSound();
  if (!config.ambient) stopAmbient();
}

export const soundAvailable = (): boolean =>
  config.enabled && typeof window !== 'undefined'
  && typeof (window.AudioContext || (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext) === 'function';
export const soundIsOn = (): boolean => on;
export const soundVolume = (): number => volume;

/** Ambient pad is skipped for reduced-motion / data-saver visitors. */
function ambientAllowed(): boolean {
  if (!config.ambient || typeof window === 'undefined') return false;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
  const conn = (navigator as unknown as { connection?: { saveData?: boolean } }).connection;
  return !conn?.saveData;
}

function ensureContext(): AudioContext | null {
  if (ctx) return ctx;
  const AC = window.AudioContext
    || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = volume;
  // Gentle limiter-ish safety: a soft compressor before the destination.
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -24; comp.ratio.value = 8;
  master.connect(comp); comp.connect(ctx.destination);
  if (!visibilityBound) {
    visibilityBound = true;
    document.addEventListener('visibilitychange', () => {
      if (!ctx) return;
      if (document.hidden) void ctx.suspend().catch(() => undefined);
      else if (on) void ctx.resume().catch(() => undefined);
    });
  }
  return ctx;
}

/** Call ONLY from a user gesture (the toggle click). */
export async function enableSound(initialVolume?: number): Promise<boolean> {
  if (!soundAvailable()) return false;
  if (typeof initialVolume === 'number') volume = clamp01(initialVolume);
  const ac = ensureContext();
  if (!ac || !master) return false;
  try { await ac.resume(); } catch { return false; }
  on = true;
  master.gain.cancelScheduledValues(ac.currentTime);
  master.gain.setTargetAtTime(volume, ac.currentTime, 0.05);
  if (ambientAllowed()) {
    const url = config.customUrls.ambient;
    if (url) {
      try {
        ambientAudio = new Audio(url);
        ambientAudio.loop = true;
        ambientAudio.volume = clamp01(volume * eventVolume('ambient'));
        void ambientAudio.play().catch(() => { ambientAudio = null; startAmbient(); });
      } catch { startAmbient(); }
    } else startAmbient();
  }
  return true;
}

export function disableSound(): void {
  on = false;
  stopAmbient();
  if (ctx && master) {
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
    const ac = ctx;
    window.setTimeout(() => { if (!on) void ac.suspend().catch(() => undefined); }, 160);
  }
}

export function setSoundVolume(v: number): void {
  volume = clamp01(v);
  if (ctx && master && on) master.gain.setTargetAtTime(volume, ctx.currentTime, 0.03);
  if (ambientAudio) ambientAudio.volume = clamp01(volume * eventVolume('ambient'));
}

function tone(freq: number, opts: {
  type?: OscillatorType; dur?: number; gain?: number; delay?: number; glideTo?: number;
} = {}): void {
  if (!on || !ctx || !master || document.hidden) return;
  const t0 = ctx.currentTime + (opts.delay || 0);
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = opts.type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (opts.glideTo) osc.frequency.exponentialRampToValueAtTime(opts.glideTo, t0 + (opts.dur || 0.12));
  const peak = opts.gain ?? 0.05;
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(peak, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + (opts.dur || 0.12));
  osc.connect(g); g.connect(master);
  osc.start(t0); osc.stop(t0 + (opts.dur || 0.12) + 0.05);
}

const uiOn = () => on && config.uiSounds;
const eventVolume = (e: SoundEvent) => clamp01(typeof config.volumes[e] === 'number' ? config.volumes[e]! : 1);
/** Custom URL/file playback via HTMLAudioElement (CORS-safe: no WebAudio
 *  routing, so cross-origin https files play without CORS headers).
 *  Returns false when no custom URL or playback fails -> generated fallback. */
let ambientAudio: HTMLAudioElement | null = null;
function playCustom(event: SoundEvent, fallback: () => void): boolean {
  const url = config.customUrls[event];
  if (!url || typeof url !== 'string' || !on || document.hidden) return false;
  try {
    const a = new Audio(url);
    a.volume = clamp01(volume * eventVolume(event));
    a.preload = 'auto';
    let fellBack = false;
    const fail = () => { if (!fellBack) { fellBack = true; fallback(); } };
    a.addEventListener('error', fail, { once: true });
    void a.play().catch(fail);
    return true;
  } catch { return false; }
}

/** Filtered noise burst — the "tap" body for wood/stone block sounds. */
function noiseTap(freq: number, opts: { dur?: number; gain?: number; q?: number; delay?: number } = {}): void {
  if (!on || !ctx || !master || document.hidden) return;
  const dur = opts.dur ?? 0.055;
  const t0 = ctx.currentTime + (opts.delay || 0);
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = opts.q ?? 1.1;
  const g = ctx.createGain();
  g.gain.setValueAtTime(opts.gain ?? 0.05, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter); filter.connect(g); g.connect(master);
  src.start(t0);
}
const vary = (base: number, amt = 0.12) => base * (1 + (Math.random() * 2 - 1) * amt);

const generatedHover = (): void => {
  if (!uiOn()) return;
  if (config.theme === 'minecraft') {
    // Soft blocky pop.
    tone(vary(660), { type: 'square', dur: 0.045, gain: 0.008, glideTo: vary(520) });
    noiseTap(vary(1900), { dur: 0.03, gain: 0.012, q: 0.8 });
  } else if (config.theme === 'ambient') {
    tone(740, { dur: 0.09, gain: 0.005 });
  } else {
    tone(880, { dur: 0.07, gain: 0.012 });
  }
};
const generatedClick = (): void => {
  if (!uiOn()) return;
  if (config.theme === 'minecraft') {
    // Wood/stone tap: noise body + low thock, pitch varies per click.
    const stone = Math.random() > 0.5;
    noiseTap(vary(stone ? 1350 : 820), { dur: stone ? 0.045 : 0.07, gain: 0.055, q: stone ? 1.6 : 0.9 });
    tone(vary(stone ? 240 : 175), { type: 'triangle', dur: 0.08, gain: 0.04, glideTo: vary(105) });
    tone(vary(520), { type: 'square', dur: 0.035, gain: 0.01 });
  } else if (config.theme === 'ambient') {
    tone(440, { dur: 0.12, gain: 0.014, glideTo: 392 });
  } else {
    tone(520, { type: 'triangle', dur: 0.09, gain: 0.035, glideTo: 390 });
  }
};
const generatedTransition = (): void => {
  if (!uiOn()) return;
  if (config.theme === 'minecraft') {
    // Two block-place pops stepping up.
    [0, 0.09].forEach((delay, i) => {
      noiseTap(vary(950 + i * 320), { dur: 0.05, gain: 0.045, delay });
      tone(vary(330 + i * 110), { type: 'square', dur: 0.06, gain: 0.018, delay, glideTo: vary(260 + i * 90) });
    });
  } else if (config.theme === 'ambient') {
    tone(349, { dur: 0.3, gain: 0.012, glideTo: 466 });
  } else {
    tone(392, { type: 'triangle', dur: 0.22, gain: 0.028, glideTo: 587 });
    tone(784, { dur: 0.18, gain: 0.014, delay: 0.05 });
  }
};
const generatedSuccess = (): void => {
  if (!uiOn()) return;
  if (config.theme === 'minecraft') {
    // XP-orb-like ascending chime arpeggio (original synth, no samples).
    [880, 1174.66, 1567.98, 2093].forEach((f, i) => {
      tone(f, { type: 'sine', dur: 0.34, gain: 0.045, delay: i * 0.075 });
      tone(f * 2, { type: 'triangle', dur: 0.2, gain: 0.012, delay: i * 0.075 + 0.02 });
    });
    tone(2637, { dur: 0.42, gain: 0.03, delay: 0.34 });
  } else if (config.theme === 'ambient') {
    [523.25, 783.99].forEach((f, i) =>
      tone(f, { dur: 0.5, gain: 0.022, delay: i * 0.16 }));
  } else {
    [523.25, 659.25, 783.99].forEach((f, i) =>
      tone(f, { type: 'triangle', dur: 0.28, gain: 0.04, delay: i * 0.09 }));
  }
};

export const playHover = (): void => { if (uiOn() && !playCustom('hover', generatedHover)) generatedHover(); };
export const playClick = (): void => { if (uiOn() && !playCustom('click', generatedClick)) generatedClick(); };
export const playTransition = (): void => { if (uiOn() && !playCustom('transition', generatedTransition)) generatedTransition(); };
export const playSuccess = (): void => { if (uiOn() && !playCustom('success', generatedSuccess)) generatedSuccess(); };

/** Quiet graphite pad: detuned low chord through a slowly swept lowpass. */
function startAmbient(): void {
  if (!ctx || !master || ambientNodes) return;
  const ac = ctx;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 420; filter.Q.value = 0.6;
  const padGain = ac.createGain();
  padGain.gain.setValueAtTime(0, ac.currentTime);
  padGain.gain.linearRampToValueAtTime(
    config.theme === 'ambient' ? 0.052 : config.theme === 'minecraft' ? 0.028 : 0.035,
    ac.currentTime + 2.4);
  filter.connect(padGain); padGain.connect(master);
  const oscs = [110, 164.81, 220, 261.63].map((f, i) => {
    const o = ac.createOscillator();
    o.type = i % 2 ? 'triangle' : 'sine';
    o.frequency.value = f;
    o.detune.value = (i - 1.5) * 4;
    const g = ac.createGain(); g.gain.value = i === 0 ? 0.5 : 0.26;
    o.connect(g); g.connect(filter); o.start();
    return o;
  });
  const lfo = ac.createOscillator(); lfo.frequency.value = 0.07;
  const lfoGain = ac.createGain(); lfoGain.gain.value = 140;
  lfo.connect(lfoGain); lfoGain.connect(filter.frequency); lfo.start();
  ambientNodes = {
    stop: () => {
      const t = ac.currentTime;
      padGain.gain.cancelScheduledValues(t);
      padGain.gain.setTargetAtTime(0, t, 0.25);
      window.setTimeout(() => {
        [...oscs, lfo].forEach((o) => { try { o.stop(); } catch { /* already stopped */ } o.disconnect(); });
        filter.disconnect(); padGain.disconnect();
      }, 900);
    },
  };
}

function stopAmbient(): void {
  ambientNodes?.stop();
  ambientNodes = null;
  if (ambientAudio) { ambientAudio.pause(); ambientAudio.src = ''; ambientAudio = null; }
}

/** Fire from contact/guestbook success handlers; Home listens and plays. */
export function dispatchSuccessSound(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('portfolio:success'));
  }
}
