/**
 * Procedural WebAudio SFX Synthesizer, Educational Oud/Lo-Fi Musical Bed,
 * Exportable Master Mix Bus, and Web Speech TTS Narration Engine.
 */

export const VOICE_STYLES = [
  {
    id: 'ustaz_warm',
    label: 'Ustaz Storyteller (Warm Male)',
    pitch: 0.84,
    rateMul: 1.04,
    preferGender: 'male',
  },
  {
    id: 'mecha_deep',
    label: 'Sufi Gundam (Deep Mecha)',
    pitch: 0.72,
    rateMul: 1.0,
    preferGender: 'male',
  },
  {
    id: 'reels_upbeat',
    label: 'IG Reels (Friendly & Lively)',
    pitch: 1.06,
    rateMul: 1.1,
    preferGender: 'female',
  },
  {
    id: 'tok_guru',
    label: 'Tok Guru (Calm & Wise)',
    pitch: 0.9,
    rateMul: 0.96,
    preferGender: 'male',
  },
];

export class ProceduralAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.exportDest = null;
    this.muted = false;
    this.narrationEnabled = true;
    this.triggered = new Set();
    this.lastSpokenShotKey = null;
    this.musicTimer = null;
    this.musicStep = 0;

    // Voice & Speech Synthesis reliability state
    this.voices = [];
    this.selectedVoiceURI = 'AUTO';
    this.voiceStyleId = 'ustaz_warm';
    this.currentUtterance = null;
    this.speakSeq = 0;
    this.speakTimer = null;
    this.startWatchdogTimer = null;
    this.keepAliveTimer = null;
    this.isSpeaking = false;
    this.voiceDuck = 1.0;
    this.needsUserGesture = false;
    this.onVoicesChanged = null;
    this.onVoiceStatus = null;

    this.initVoices();
  }

  initVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !window.speechSynthesis) {
      return;
    }
    const refresh = () => {
      try {
        const list = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
        if (list && list.length > 0) {
          this.voices = list;
          if (typeof this.onVoicesChanged === 'function') {
            this.onVoicesChanged(this.getAvailableVoices());
          }
        }
      } catch (_) {}
    };

    refresh();
    if ('onvoiceschanged' in window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = refresh;
    }
    setTimeout(refresh, 350);
    setTimeout(refresh, 1200);
  }

  _getStyle() {
    return VOICE_STYLES.find((s) => s.id === this.voiceStyleId) || VOICE_STYLES[0];
  }

  _scoreVoice(voice, targetLang = 'ms-MY', preferGender = 'male') {
    const lang = (voice.lang || '').toLowerCase();
    const name = (voice.name || '').toLowerCase();
    const targetPrefix = targetLang.split('-')[0].toLowerCase();

    let score = 0;
    if (lang === targetLang.toLowerCase()) score += 120;
    else if (lang.startsWith(targetPrefix)) score += 100;
    else if (targetPrefix === 'ms' && lang.startsWith('id')) score += 88;
    else if (lang.startsWith('en')) score += 20;
    else score -= 30;

    // Prefer neural/natural/online/Google voices over legacy SAPI voices
    if (name.includes('natural')) score += 50;
    if (name.includes('online')) score += 35;
    if (name.includes('google')) score += 30;
    if (name.includes('neural')) score += 30;

    // Known high-quality Malay/Indonesian voice names
    const knownMalayMale = ['osman', 'ardi', 'rizwan', 'andika'];
    const knownMalayFemale = ['yasmin', 'gadis', 'damayanti', 'siti'];
    if (knownMalayMale.some((k) => name.includes(k))) score += 25;
    if (knownMalayFemale.some((k) => name.includes(k))) score += 22;

    const maleHints = ['osman', 'ardi', 'rizwan', 'andika', 'male', 'david', 'mark', 'daniel', 'guy', 'andrew', 'brian', 'george'];
    const femaleHints = ['yasmin', 'gadis', 'damayanti', 'siti', 'female', 'zira', 'aria', 'jenny', 'samantha', 'hazel', 'susan'];

    if (preferGender === 'male') {
      if (maleHints.some((k) => name.includes(k))) score += 18;
      if (femaleHints.some((k) => name.includes(k))) score -= 8;
    } else {
      if (femaleHints.some((k) => name.includes(k))) score += 18;
      if (maleHints.some((k) => name.includes(k))) score -= 8;
    }

    if (voice.localService) score += 4;
    return score;
  }

  getAvailableVoices(targetLang = 'ms-MY') {
    const style = this._getStyle();
    const list =
      this.voices && this.voices.length > 0
        ? this.voices
        : typeof window !== 'undefined' && window.speechSynthesis && window.speechSynthesis.getVoices
        ? window.speechSynthesis.getVoices()
        : [];
    return [...list].sort(
      (a, b) => this._scoreVoice(b, targetLang, style.preferGender) - this._scoreVoice(a, targetLang, style.preferGender)
    );
  }

  chooseVoice(targetLang = 'ms-MY', preferLocalOnly = false) {
    const ranked = this.getAvailableVoices(targetLang);
    if (!ranked.length) return null;

    if (!preferLocalOnly && this.selectedVoiceURI && this.selectedVoiceURI !== 'AUTO') {
      const exact = ranked.find((v) => v.voiceURI === this.selectedVoiceURI || v.name === this.selectedVoiceURI);
      if (exact) return exact;
    }

    if (preferLocalOnly) {
      const localRanked = ranked.filter((v) => v.localService);
      if (localRanked.length > 0) return localRanked[0];
    }

    return ranked[0];
  }

  setSelectedVoice(uri) {
    this.selectedVoiceURI = uri || 'AUTO';
    this.lastSpokenShotKey = null;
  }

  setVoiceStyle(styleId) {
    this.voiceStyleId = VOICE_STYLES.some((s) => s.id === styleId) ? styleId : VOICE_STYLES[0].id;
    this.lastSpokenShotKey = null;
  }

  prepareSpeechText(text, lang = 'ms-MY') {
    let out = String(text || '').trim();
    if (!out) return '';
    if (lang.startsWith('ms')) {
      out = out
        .replace(/\bSAW\b/g, 'Sallallahu alaihi wasallam')
        .replace(/\bSWT\b/g, 'Subhanahu wataala')
        .replace(/\bRA\b/g, 'Radhiyallahu anhu')
        .replace(/\brah\./gi, 'Rahimahullah')
        .replace(/\bIG\b/g, 'Instagram')
        .replace(/[—–]/g, ', ')
        .replace(/\.\.\./g, ', ');
    }
    return out;
  }

  _emitVoiceStatus(text, state = 'idle') {
    if (typeof this.onVoiceStatus === 'function') {
      this.onVoiceStatus(text, state);
    }
  }

  _clearSpeechTimers() {
    if (this.speakTimer) {
      clearTimeout(this.speakTimer);
      this.speakTimer = null;
    }
    if (this.startWatchdogTimer) {
      clearTimeout(this.startWatchdogTimer);
      this.startWatchdogTimer = null;
    }
    if (this.keepAliveTimer) {
      clearInterval(this.keepAliveTimer);
      this.keepAliveTimer = null;
    }
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 1;
        this.masterGain.connect(this.ctx.destination);

        if (typeof this.ctx.createMediaStreamDestination === 'function') {
          this.exportDest = this.ctx.createMediaStreamDestination();
          this.masterGain.connect(this.exportDest);
        }
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  getExportAudioStream() {
    this.ensureContext();
    return this.exportDest ? this.exportDest.stream : null;
  }

  resetTriggers() {
    this.triggered.clear();
    this.lastSpokenShotKey = null;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(muted ? 0 : 1, this.ctx.currentTime);
    }
    if (muted) {
      this.stopMusicBed();
      this.stopNarration();
    }
  }

  setNarrationEnabled(enabled) {
    this.narrationEnabled = enabled;
    if (!enabled) {
      this.stopNarration();
      this._emitVoiceStatus('Voice: Muted (OFF)', 'idle');
    } else {
      this.lastSpokenShotKey = null;
    }
  }

  stopNarration() {
    this.speakSeq++;
    this._clearSpeechTimers();
    this.lastSpokenShotKey = null;
    this.currentUtterance = null;
    this.isSpeaking = false;
    this.voiceDuck = 1.0;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}
    }
  }

  _speakTextInternal(rawText, shot, lang = 'ms-MY', attempt = 0) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !window.speechSynthesis) {
      this._emitVoiceStatus('Voice: SpeechSynthesis unsupported', 'warn');
      return;
    }

    const preparedText = this.prepareSpeechText(rawText, lang);
    if (!preparedText) return;

    const seq = ++this.speakSeq;
    this._clearSpeechTimers();

    const style = this._getStyle();
    const words = preparedText.split(/\s+/).filter(Boolean).length;
    const shotDuration = shot ? Math.max(2.2, shot.end - shot.start - 0.35) : 4.5;
    const neededRate = Math.max(1.02, Math.min(1.26, words / shotDuration / 2.35));
    const finalRate = Math.max(0.92, Math.min(1.38, neededRate * style.rateMul));

    const preferLocalOnly = attempt > 0;
    const chosen = this.chooseVoice(lang, preferLocalOnly);

    const synth = window.speechSynthesis;
    const wasBusy = synth.speaking || synth.pending;
    if (wasBusy) {
      try {
        synth.cancel();
      } catch (_) {}
    }

    // Chromium on Windows silently drops utterances when speak() is called synchronously after cancel().
    const delayMs = wasBusy ? 75 : 0;
    this.speakTimer = setTimeout(() => {
      if (seq !== this.speakSeq || !this.narrationEnabled || this.muted) return;

      try {
        const utt = new SpeechSynthesisUtterance(preparedText);
        utt.lang = chosen && chosen.lang ? chosen.lang : lang;
        if (chosen) utt.voice = chosen;
        utt.rate = finalRate;
        utt.pitch = style.pitch;
        utt.volume = 1.0;

        this.currentUtterance = utt;

        const sceneTag =
          shot && shot.scene && (shot.scene.startsWith('B') || shot.scene === 'S3') ? ' [B-Roll]' : '';
        const voiceLabel = chosen ? `${chosen.name} (${chosen.lang})` : lang;

        utt.onstart = () => {
          if (seq !== this.speakSeq) return;
          if (this.startWatchdogTimer) {
            clearTimeout(this.startWatchdogTimer);
            this.startWatchdogTimer = null;
          }
          this.isSpeaking = true;
          this.voiceDuck = 0.4;
          this.needsUserGesture = false;
          this._emitVoiceStatus(`Speaking${sceneTag}: ${voiceLabel}`, 'speaking');

          if (this.keepAliveTimer) clearInterval(this.keepAliveTimer);
          this.keepAliveTimer = setInterval(() => {
            if (seq !== this.speakSeq || !synth.speaking) {
              clearInterval(this.keepAliveTimer);
              this.keepAliveTimer = null;
              return;
            }
            try {
              synth.resume();
            } catch (_) {}
          }, 4000);
        };

        utt.onend = () => {
          if (seq !== this.speakSeq) return;
          this._clearSpeechTimers();
          this.isSpeaking = false;
          this.voiceDuck = 1.0;
          this.currentUtterance = null;
          this._emitVoiceStatus(`Ready${sceneTag}: ${voiceLabel}`, 'idle');
        };

        utt.onerror = (ev) => {
          if (seq !== this.speakSeq) return;
          const err = ev && ev.error ? ev.error : 'unknown';
          this._clearSpeechTimers();
          this.isSpeaking = false;
          this.voiceDuck = 1.0;

          if (err === 'not-allowed') {
            this.lastSpokenShotKey = null;
            this.needsUserGesture = true;
            this._emitVoiceStatus('Click Play or page to unlock voice audio', 'warn');
            return;
          }

          if (err !== 'canceled' && err !== 'interrupted' && attempt === 0) {
            this._speakTextInternal(rawText, shot, lang, 1);
          }
        };

        if (synth.paused) {
          try {
            synth.resume();
          } catch (_) {}
        }
        synth.speak(utt);

        // Watchdog: if Chromium swallows speak() without firing onstart within 600ms, retry once on local voice.
        this.startWatchdogTimer = setTimeout(() => {
          if (seq !== this.speakSeq || this.isSpeaking || !this.narrationEnabled || this.muted) return;
          if (attempt === 0) {
            this._speakTextInternal(rawText, shot, lang, 1);
          } else {
            this._emitVoiceStatus(`Voice queued${sceneTag}: ${voiceLabel}`, 'idle');
          }
        }, 600);
      } catch (_) {}
    }, delayMs);
  }

  updateNarration(shot, episodeId, isPlaying, lang = 'ms-MY', options = {}) {
    const force = Boolean(options && options.force);
    if ((!isPlaying && !force) || !this.narrationEnabled || this.muted || !shot || !shot.narration) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !window.speechSynthesis) return;

    const key = `${episodeId}_${shot.id}`;
    if (this.lastSpokenShotKey === key && !force) return;
    this.lastSpokenShotKey = key;

    this._speakTextInternal(shot.narration, shot, lang, 0);
  }

  previewVoice(lang = 'ms-MY') {
    if (!this.narrationEnabled || this.muted) return;
    this.lastSpokenShotKey = null;
    const sample = lang.startsWith('ms')
      ? 'Assalamualaikum! Ini suara baharu Sufi Gundam untuk siri Reels kita.'
      : 'Assalamualaikum! Testing the new Sufi Gundam voice for this series.';
    this._speakTextInternal(sample, { start: 0, end: 5.5, scene: 'PREVIEW' }, lang, 0);
  }

  startMusicBed() {
    if (this.muted || this.musicTimer) return;
    this.ensureContext();
    if (!this.ctx) return;

    // Gentle Hijaz / F-major pentatonic plucked oud-style groove (120 BPM 8th-notes = 250ms)
    const scale = [174.61, 220.0, 261.63, 293.66, 349.23, 293.66, 261.63, 220.0];
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const step = this.musicStep % scale.length;
      this.musicStep++;
      const duck = this.voiceDuck;

      if (step % 2 === 0 || step === 5) {
        const freq = scale[step];
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(950, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.048 * duck, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
        osc.connect(filter).connect(gain).connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.3);
      }

      // Soft muted bass pulse on beats 0 and 4
      if (step === 0 || step === 4) {
        const bass = this.ctx.createOscillator();
        const bGain = this.ctx.createGain();
        bass.type = 'sine';
        bass.frequency.setValueAtTime(87.31, now);
        bGain.gain.setValueAtTime(0.0001, now);
        bGain.gain.linearRampToValueAtTime(0.055 * duck, now + 0.015);
        bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
        bass.connect(bGain).connect(this.masterGain);
        bass.start(now);
        bass.stop(now + 0.38);
      }
    }, 250);
  }

  stopMusicBed() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  update(prevT, currT, shots) {
    if (this.muted || currT <= prevT) return;
    for (const shot of shots) {
      if (!shot.sfx) continue;
      for (const cue of shot.sfx) {
        const key = `${shot.id}_${cue.time}_${cue.type}`;
        if (!this.triggered.has(key) && prevT <= cue.time && currT >= cue.time) {
          this.triggered.add(key);
          this.playCue(cue.type);
        }
      }
    }
  }

  playCue(type) {
    if (this.muted) return;
    this.ensureContext();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    if (type === 'whoosh') {
      this._playNoiseSweep(now, 0.38, 350, 1400, 0.14);
    } else if (type === 'ding') {
      this._playTone(now, 880, 0.9, 'sine', 0.16);
      this._playTone(now, 1320, 0.7, 'triangle', 0.08);
    } else if (type === 'rumble') {
      this._playRumble(now, 1.35, 62, 0.36);
    } else if (type === 'pop') {
      this._playTone(now, 520, 0.18, 'sine', 0.15, 780);
      this._playTone(now + 0.04, 1046.5, 0.45, 'sine', 0.1);
    } else if (type === 'boing') {
      this._playTone(now, 210, 0.36, 'sine', 0.18, 520);
      this._playTone(now + 0.12, 460, 0.28, 'sine', 0.12, 310);
    } else if (type === 'recordScratch') {
      this._playNoiseSweep(now, 0.22, 1600, 320, 0.16);
      this._playTone(now, 480, 0.20, 'sawtooth', 0.09, 140);
    } else if (type === 'vineBoom') {
      this._playTone(now, 115, 0.55, 'sine', 0.34, 34);
    } else if (type === 'sparkle') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        this._playTone(now + idx * 0.06, f, 0.35, 'sine', 0.09);
      });
    }
  }

  _playTone(start, freq, dur, type, peakGain, endFreq = null) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, start + dur * 0.6);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain).connect(this.masterGain);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  _playNoiseSweep(start, dur, fStart, fEnd, peakGain) {
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 2.0;
    filter.frequency.setValueAtTime(fStart, start);
    filter.frequency.exponentialRampToValueAtTime(fEnd, start + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + dur * 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    src.connect(filter).connect(gain).connect(this.masterGain);
    src.start(start);
    src.stop(start + dur + 0.02);
  }

  _playRumble(start, dur, centerFreq, peakGain) {
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(80, start);
    filter.frequency.linearRampToValueAtTime(45, start + dur);

    const subOsc = this.ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(centerFreq, start);
    subOsc.frequency.linearRampToValueAtTime(42, start + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);

    src.connect(filter).connect(gain);
    subOsc.connect(gain);
    gain.connect(this.masterGain);

    src.start(start);
    subOsc.start(start);
    src.stop(start + dur + 0.05);
    subOsc.stop(start + dur + 0.05);
  }
}
