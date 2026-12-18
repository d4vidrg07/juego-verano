import songUrl from '../assets/sunburst.mp3';
import { Surface } from '../world/worldTypes';

/**
 * Audio 100 % sintetizado con Web Audio. Todo pasa por un "SPU2" de PS2:
 * filtro paso bajo (~5200 Hz) + reverb corta y cálida por convolución.
 * Capas: música dream-pop generativa (~74 BPM), ambientes por zona y efectos.
 */
export interface AmbienceState {
  sea: number;        // 0..1 cercanía a la orilla
  day: number; dusk: number; night: number;
  hum: number; furin: number; fan: number; train: number;
  fountain: number; sprinkler: number; gulls: number; frogs: number; ac: number; engine: number; bubbles: number; festival: number;
  region: 'japan' | 'harbor' | 'med' | 'florida';
}

export class PS2AudioEngine {
  ctx: AudioContext | null = null;
  master!: GainNode;
  private sfxBus!: GainNode; private musicBus!: GainNode; private ambBus!: GainNode;
  private noise!: AudioBuffer;
  muted = false;
  private nextBeat = 0; private beat = 0;
  private layers: Record<string, { gain: GainNode; level: number }> = {};
  private guitarCache = new Map<number, AudioBuffer>();
  private lastFurin = 0; private lastGull = 0; private lastFrog = 0; private lastCricket = 0; private lastSprinkler = 0;
  private trainRattle = 0;
  /** Canción de fondo en bucle (sustituye a la música generativa); va directa, sin el filtro SPU2. */
  private song: HTMLAudioElement | null = null; private songGain: GainNode | null = null;

  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const ctx = new AudioContext();
    this.ctx = ctx;
    // Cadena maestra SPU2
    this.master = ctx.createGain(); this.master.gain.value = 0.8;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; lp.Q.value = 0.4;
    const conv = ctx.createConvolver(); conv.buffer = this.impulse(1.6, 2.6);
    const wet = ctx.createGain(); wet.gain.value = 0.32;
    const dry = ctx.createGain(); dry.gain.value = 0.85;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3;
    this.master.connect(lp); lp.connect(dry); lp.connect(conv); conv.connect(wet);
    dry.connect(comp); wet.connect(comp); comp.connect(ctx.destination);
    this.sfxBus = ctx.createGain(); this.sfxBus.connect(this.master);
    this.musicBus = ctx.createGain(); this.musicBus.gain.value = 0.42; this.musicBus.connect(this.master);
    this.ambBus = ctx.createGain(); this.ambBus.gain.value = 0.7; this.ambBus.connect(this.master);
    this.noise = this.makeNoise(4, true);
    this.buildAmbience();
    this.nextBeat = ctx.currentTime + 0.3;
    try {
      const song = new Audio(songUrl); song.loop = true;
      const src = ctx.createMediaElementSource(song);
      this.songGain = ctx.createGain(); this.songGain.gain.value = 0.55;
      src.connect(this.songGain); this.songGain.connect(ctx.destination);
      song.play().then(() => { this.song = song; }).catch(() => { this.song = null; });
      this.song = song;
    } catch { this.song = null; }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.8, this.ctx.currentTime, 0.1);
    if (this.ctx && this.songGain) this.songGain.gain.setTargetAtTime(this.muted ? 0 : 0.55, this.ctx.currentTime, 0.1);
    return this.muted;
  }

  private impulse(sec: number, decay: number) {
    const ctx = this.ctx!; const len = Math.floor(ctx.sampleRate * sec);
    const b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay) * (i < 300 ? i / 300 : 1);
    }
    return b;
  }

  private makeNoise(sec: number, pink: boolean) {
    const ctx = this.ctx!; const len = Math.floor(ctx.sampleRate * sec);
    const b = ctx.createBuffer(1, len, ctx.sampleRate); const d = b.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (pink) { b0 = 0.997 * b0 + w * 0.029591; b1 = 0.985 * b1 + w * 0.032534; b2 = 0.95 * b2 + w * 0.048056; d[i] = (b0 + b1 + b2 + w * 0.05) * 2.2; }
      else d[i] = w;
    }
    return b;
  }

  private loopNoise(filterType: BiquadFilterType, freq: number, q = 0.7) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource(); src.buffer = this.noise; src.loop = true;
    src.playbackRate.value = 0.9 + Math.random() * 0.2;
    const f = ctx.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q;
    src.connect(f); src.start(ctx.currentTime + Math.random());
    return { src, f };
  }

  private layer(name: string, node: AudioNode) {
    const g = this.ctx!.createGain(); g.gain.value = 0;
    node.connect(g); g.connect(this.ambBus);
    this.layers[name] = { gain: g, level: 0 };
    return g;
  }

  private lfo(freq: number, depth: number, target: AudioParam, type: OscillatorType = 'sine') {
    const ctx = this.ctx!;
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq;
    const g = ctx.createGain(); g.gain.value = depth;
    o.connect(g); g.connect(target); o.start();
    return o;
  }

  private buildAmbience() {
    const ctx = this.ctx!;
    // Olas: ruido rosa filtrado con LFO lento de amplitud y corte
    const sea = this.loopNoise('lowpass', 600, 0.5);
    const seaAmp = ctx.createGain(); seaAmp.gain.value = 0.6;
    this.lfo(0.11, 0.4, seaAmp.gain); this.lfo(0.11, 380, sea.f.frequency);
    sea.f.connect(seaAmp); this.layer('sea', seaAmp);
    // Cigarras (minminzemi): ruido banda estrecha con trémolo rápido y oleadas
    const cic = this.loopNoise('bandpass', 4600, 6);
    const cicT = ctx.createGain(); cicT.gain.value = 0.5;
    this.lfo(38, 0.5, cicT.gain, 'square');
    const cicS = ctx.createGain(); cicS.gain.value = 0.6; this.lfo(0.07, 0.4, cicS.gain);
    cic.f.connect(cicT); cicT.connect(cicS); this.layer('cicada', cicS);
    // Zumbido eléctrico del konbini / máquinas (60/120 Hz filtrado)
    const hum = ctx.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 120;
    const humF = ctx.createBiquadFilter(); humF.type = 'lowpass'; humF.frequency.value = 420;
    const hum2 = ctx.createOscillator(); hum2.type = 'sine'; hum2.frequency.value = 60;
    hum.connect(humF); hum2.connect(humF); hum.start(); hum2.start();
    const humG = ctx.createGain(); humG.gain.value = 0.08; humF.connect(humG); this.layer('hum', humG);
    // Ventilador: ruido suave con pulsación de aspas
    const fan = this.loopNoise('lowpass', 900);
    const fanG = ctx.createGain(); fanG.gain.value = 0.25; this.lfo(9, 0.06, fanG.gain);
    fan.f.connect(fanG); this.layer('fan', fanG);
    // Tren: traqueteo grave
    const tr = this.loopNoise('lowpass', 300);
    const trG = ctx.createGain(); trG.gain.value = 0.5; tr.f.connect(trG); this.layer('train', trG);
    // Fuente / aspersor / burbujeo: ruido agudo
    const ft = this.loopNoise('bandpass', 1800, 0.6);
    const ftG = ctx.createGain(); ftG.gain.value = 0.5; this.lfo(3.1, 0.12, ftG.gain); ft.f.connect(ftG); this.layer('fountain', ftG);
    const bub = this.loopNoise('bandpass', 700, 4);
    const bubG = ctx.createGain(); bubG.gain.value = 0.3; this.lfo(13, 0.25, bubG.gain, 'square'); bub.f.connect(bubG); this.layer('bubbles', bubG);
    // Aire acondicionado / motor de ferry: graves continuos
    const ac = ctx.createOscillator(); ac.type = 'triangle'; ac.frequency.value = 48;
    const acN = this.loopNoise('lowpass', 160);
    const acG = ctx.createGain(); acG.gain.value = 0.35; ac.connect(acG); acN.f.connect(acG); ac.start(); this.layer('ac', acG);
    const eng = ctx.createOscillator(); eng.type = 'sawtooth'; eng.frequency.value = 38;
    const engF = ctx.createBiquadFilter(); engF.type = 'lowpass'; engF.frequency.value = 140;
    const engG = ctx.createGain(); engG.gain.value = 0.25; this.lfo(4, 0.1, engG.gain);
    eng.connect(engF); engF.connect(engG); eng.start(); this.layer('engine', engG);
    // Murmullo del festival
    const fest = this.loopNoise('bandpass', 500, 0.8);
    const festG = ctx.createGain(); festG.gain.value = 0.18; this.lfo(0.3, 0.06, festG.gain); fest.f.connect(festG); this.layer('festival', festG);
  }

  private setLayer(name: string, v: number) {
    const l = this.layers[name]; if (!l || !this.ctx) return;
    if (Math.abs(l.level - v) < 0.01) return;
    l.level = v;
    l.gain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.4);
  }

  /** Actualiza mezcla de ambientes según la posición y la hora; dispara eventos aleatorios. */
  update(s: AmbienceState) {
    const ctx = this.ctx; if (!ctx) return;
    const now = ctx.currentTime;
    this.setLayer('sea', 0.12 + s.sea * 0.55);
    this.setLayer('cicada', s.region === 'japan' || s.region === 'harbor' ? 0.05 * (s.day + s.dusk * 0.4) * (1 - s.sea * 0.4) : 0.015 * s.day);
    this.setLayer('hum', s.hum * 0.8);
    this.setLayer('fan', s.fan * 0.6);
    this.setLayer('train', s.train * 0.9);
    this.setLayer('fountain', Math.max(s.fountain, s.sprinkler * 0.5) * 0.5);
    this.setLayer('bubbles', s.bubbles * 0.4);
    this.setLayer('ac', s.ac * 0.5);
    this.setLayer('engine', s.engine * 0.6);
    this.setLayer('festival', s.festival * (s.dusk + s.night * 0.6) * 0.5);
    // Rachas de traqueteo del tren (clac-clac)
    if (s.train > 0.05 && now > this.trainRattle) {
      this.trainRattle = now + 0.42;
      this.thump(70, 0.12 * s.train, 0.08); this.thump(90, 0.08 * s.train, 0.06, 0.11);
    }
    if (s.furin > 0.05 && now - this.lastFurin > 1.5 + Math.random() * 3) { this.lastFurin = now; this.bell(2400 + Math.random() * 600, 0.06 * s.furin); }
    if (s.night > 0.5 && s.region !== 'harbor' && now - this.lastCricket > 0.6 + Math.random() * 0.8) { this.lastCricket = now; this.cricket(0.03 * s.night); }
    if (s.gulls > 0.05 && now - this.lastGull > 4 + Math.random() * 6) { this.lastGull = now; this.gull(0.05 * s.gulls); }
    if (s.frogs > 0.05 && now - this.lastFrog > 1 + Math.random() * 2) { this.lastFrog = now; this.frog(0.06 * s.frogs); }
    if (s.sprinkler > 0.05 && now - this.lastSprinkler > 0.16) { this.lastSprinkler = now; this.noiseHit(5200, 0.02 * s.sprinkler, 0.03); }
    if (!this.song) this.scheduleMusic(); // música generativa solo si la canción no pudo sonar
  }

  /* -------------------------------------------------- síntesis de eventos */
  private env(g: GainNode, t: number, a: number, peak: number, d: number) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  private thump(freq: number, vol: number, dur: number, delay = 0) {
    const ctx = this.ctx!; const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(); o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 0.5, t + dur);
    const g = ctx.createGain(); this.env(g, t, 0.005, vol, dur);
    o.connect(g); g.connect(this.sfxBus); o.start(t); o.stop(t + dur + 0.05);
  }
  private noiseHit(freq: number, vol: number, dur: number, type: BiquadFilterType = 'bandpass', q = 1, delay = 0, bus?: AudioNode) {
    const ctx = this.ctx!; const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource(); src.buffer = this.noise;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); this.env(g, t, 0.003, vol, dur);
    src.connect(f); f.connect(g); g.connect(bus ?? this.sfxBus);
    src.start(t, Math.random() * 3); src.stop(t + dur + 0.05);
  }
  private bell(freq: number, vol: number) {
    const ctx = this.ctx!; const t = ctx.currentTime;
    for (const [m, a] of [[1, 1], [2.76, 0.5], [5.4, 0.25]]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq * m;
      const g = ctx.createGain(); this.env(g, t, 0.002, vol * a, 1.8 / m);
      o.connect(g); g.connect(this.sfxBus); o.start(t); o.stop(t + 2);
    }
  }
  private cricket(vol: number) {
    const ctx = this.ctx!; const t0 = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const t = t0 + i * 0.07;
      const o = ctx.createOscillator(); o.frequency.value = 4300 + Math.random() * 200;
      const g = ctx.createGain(); this.env(g, t, 0.005, vol, 0.04);
      o.connect(g); g.connect(this.ambBus); o.start(t); o.stop(t + 0.08);
    }
  }
  private gull(vol: number) {
    const ctx = this.ctx!; const t = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      const s = t + i * 0.28;
      o.frequency.setValueAtTime(1500, s); o.frequency.exponentialRampToValueAtTime(900, s + 0.22);
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 3;
      const g = ctx.createGain(); this.env(g, s, 0.02, vol, 0.22);
      o.connect(f); f.connect(g); g.connect(this.ambBus); o.start(s); o.stop(s + 0.3);
    }
  }
  private frog(vol: number) {
    const ctx = this.ctx!; const t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = 180 + Math.random() * 60;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 600;
    const g = ctx.createGain(); this.env(g, t, 0.01, vol, 0.18);
    this.lfo(30, 0, g.gain);
    o.connect(f); f.connect(g); g.connect(this.ambBus); o.start(t); o.stop(t + 0.25);
  }

  footstep(s: Surface) {
    if (!this.ctx) return;
    switch (s) {
      case 'sand': this.noiseHit(900, 0.12, 0.11, 'lowpass', 0.6); break;
      case 'wood': this.thump(160, 0.12, 0.07); this.noiseHit(1200, 0.05, 0.05); break;
      case 'tatami': this.noiseHit(700, 0.07, 0.08, 'bandpass', 0.8); break;
      case 'grass': this.noiseHit(2200, 0.05, 0.09, 'highpass', 0.5); break;
      case 'water': this.noiseHit(1100, 0.12, 0.22, 'bandpass', 0.6); break;
      case 'stone': this.noiseHit(2600, 0.08, 0.05, 'bandpass', 1.5); this.thump(120, 0.05, 0.04); break;
      default: this.noiseHit(1900, 0.09, 0.05, 'bandpass', 1.2); this.thump(95, 0.06, 0.04);
    }
  }

  sfx(name: string) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    if (name === 'can') {
      // Lata cayendo + abrir (pssht) + burbujas
      this.thump(220, 0.25, 0.12); this.thump(180, 0.18, 0.1, 0.12);
      this.noiseHit(3200, 0.3, 0.35, 'highpass', 0.7, 0.55);
      for (let i = 0; i < 6; i++) this.noiseHit(5000 + Math.random() * 2000, 0.04, 0.03, 'bandpass', 8, 0.9 + i * 0.07);
    } else if (name === 'shutter') {
      this.noiseHit(4000, 0.25, 0.04, 'highpass'); this.thump(400, 0.1, 0.03, 0.06); this.noiseHit(3000, 0.2, 0.05, 'highpass', 1, 0.08);
    } else if (name === 'splash') {
      this.noiseHit(800, 0.3, 0.5, 'lowpass', 0.5);
    } else if (name === 'land') {
      this.thump(80, 0.15, 0.1);
    } else if (name === 'chime') {
      [880, 1108, 1318].forEach((f, i) => { const t = ctx.currentTime + i * 0.12; const o = ctx.createOscillator(); o.frequency.value = f; const g = ctx.createGain(); this.env(g, t, 0.01, 0.08, 0.6); o.connect(g); g.connect(this.sfxBus); o.start(t); o.stop(t + 0.7); });
    } else if (name === 'horn') {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 98;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500;
      const g = ctx.createGain(); this.env(g, ctx.currentTime, 0.1, 0.2, 1.4);
      o.connect(f); f.connect(g); g.connect(this.sfxBus); o.start(); o.stop(ctx.currentTime + 1.6);
    } else if (name === 'bark') {
      for (let i = 0; i < 2; i++) { this.noiseHit(700, 0.2, 0.08, 'bandpass', 2, i * 0.22); this.thump(300, 0.12, 0.08, i * 0.22); }
    } else if (name === 'flap') {
      for (let i = 0; i < 5; i++) this.noiseHit(600, 0.12, 0.06, 'lowpass', 1, i * 0.12);
    } else if (name === 'bell') {
      this.bell(1250, 0.12);
    }
  }

  /* -------------------------------------------------- música generativa */
  // Progresión maj7 / m9 a 74 BPM: Fmaj7 – Em7 – Dm9 – Cmaj7
  private chords = [[53, 57, 60, 64, 69], [52, 55, 59, 62, 67], [50, 53, 57, 60, 64], [48, 52, 55, 59, 64]];
  private scale = [60, 62, 64, 67, 69, 72, 74, 76, 79];

  private scheduleMusic() {
    const ctx = this.ctx!;
    const spb = 60 / 74;
    while (this.nextBeat < ctx.currentTime + 0.25) {
      const t = this.nextBeat;
      const bar = Math.floor(this.beat / 4) % 4, b = this.beat % 4;
      const chord = this.chords[bar];
      if (b === 0) {
        this.pad(chord, t, spb * 4);
        this.bass(chord[0] - 12, t, spb * 2.6);
        this.kick(t);
      }
      if (b === 2) { this.bass(chord[0] - 12 + (bar % 2 ? 7 : 0), t, spb * 1.6); this.snare(t); }
      if (b === 1 || b === 3) this.ep(chord, t + spb * 0.5, spb);
      // Melodía dispersa de guitarra limpia (Karplus-Strong + chorus)
      if (Math.random() < 0.38) {
        const n = this.scale[Math.floor(Math.random() * this.scale.length)];
        this.guitar(n, t + (Math.random() < 0.3 ? spb / 2 : 0), 0.13);
      }
      this.beat++;
      this.nextBeat += spb;
    }
  }
  private mtof(m: number) { return 440 * Math.pow(2, (m - 69) / 12); }

  private pad(notes: number[], t: number, dur: number) {
    const ctx = this.ctx!;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1100; f.Q.value = 0.3;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 1.2); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.8);
    f.connect(g); g.connect(this.musicBus);
    for (const n of notes) for (const det of [-6, 6]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = this.mtof(n); o.detune.value = det;
      o.connect(f); o.start(t); o.stop(t + dur + 1);
    }
  }
  private ep(notes: number[], t: number, dur: number) {
    const ctx = this.ctx!;
    for (const n of notes.slice(1, 4)) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = this.mtof(n + 12);
      const m = ctx.createOscillator(); m.frequency.value = this.mtof(n + 12) * 2;
      const mg = ctx.createGain(); mg.gain.setValueAtTime(this.mtof(n) * 0.8, t); mg.gain.exponentialRampToValueAtTime(1, t + 0.6);
      m.connect(mg); mg.connect(o.frequency);
      const g = ctx.createGain(); this.env(g, t, 0.01, 0.025, dur * 1.4);
      o.connect(g); g.connect(this.musicBus); o.start(t); m.start(t); o.stop(t + dur * 1.6); m.stop(t + dur * 1.6);
    }
  }
  private bass(n: number, t: number, dur: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = this.mtof(n);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 320;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(this.musicBus); o.start(t); o.stop(t + dur + 0.1);
  }
  private kick(t: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.18);
    const g = ctx.createGain(); this.env(g, t, 0.003, 0.15, 0.3);
    o.connect(g); g.connect(this.musicBus); o.start(t); o.stop(t + 0.4);
  }
  private snare(t: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource(); src.buffer = this.noise;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.7;
    const g = ctx.createGain(); this.env(g, t, 0.003, 0.045, 0.35);
    src.connect(f); f.connect(g); g.connect(this.musicBus); src.start(t, Math.random()); src.stop(t + 0.4);
  }
  private guitar(n: number, t: number, vol: number) {
    const ctx = this.ctx!;
    let buf = this.guitarCache.get(n);
    if (!buf) {
      // Karplus-Strong: ráfaga de ruido realimentada en una línea de retardo con promedio
      const sr = ctx.sampleRate, len = Math.floor(sr * 2.6);
      buf = ctx.createBuffer(1, len, sr); const d = buf.getChannelData(0);
      const period = Math.round(sr / this.mtof(n));
      const ring = new Float32Array(period);
      for (let i = 0; i < period; i++) ring[i] = (Math.random() * 2 - 1) * 0.5;
      let idx = 0, prev = 0;
      for (let i = 0; i < len; i++) {
        const cur = ring[idx];
        const next = 0.4985 * (cur + prev);
        prev = cur; ring[idx] = next; d[i] = cur;
        idx = (idx + 1) % period;
      }
      this.guitarCache.set(n, buf);
    }
    const src = ctx.createBufferSource(); src.buffer = buf;
    const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 2200; // pastilla de mástil
    const g = ctx.createGain(); g.gain.value = vol;
    // Chorus + delay
    const ch = ctx.createDelay(0.05); ch.delayTime.value = 0.018;
    const chL = ctx.createOscillator(); chL.frequency.value = 0.8; const chG = ctx.createGain(); chG.gain.value = 0.004;
    chL.connect(chG); chG.connect(ch.delayTime); chL.start(t); chL.stop(t + 3);
    const dl = ctx.createDelay(1); dl.delayTime.value = (60 / 74) * 0.75;
    const fb = ctx.createGain(); fb.gain.value = 0.35;
    src.connect(tone); tone.connect(g); g.connect(this.musicBus); g.connect(ch); ch.connect(this.musicBus);
    g.connect(dl); dl.connect(fb); fb.connect(dl); fb.connect(this.musicBus);
    // Deslizamiento lento ocasional
    if (Math.random() < 0.25) { src.playbackRate.setValueAtTime(0.944, t); src.playbackRate.linearRampToValueAtTime(1, t + 0.25); }
    src.start(t); src.stop(t + 2.6);
    setTimeout(() => { try { dl.disconnect(); fb.disconnect(); } catch { /* ya desconectado */ } }, (t - ctx.currentTime + 6) * 1000);
  }
}
