'use strict';

/**
 * UNO Sound Effects — Web Audio API Synthesizer
 * Generates all game sounds + background music without external files.
 */
class SoundFX {
    constructor() {
        this.ctx = null;
        this.enabled = true;
        this.volume = 0.8;       // master volume 0-1
        this.musicEnabled = true;
        this.musicVolume = 0.3;
        this._bgmNodes = null;
        this._bgmInterval = null;
    }

    init() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
        // Load saved settings
        this._loadSettings();
    }

    _loadSettings() {
        try {
            const s = JSON.parse(localStorage.getItem('uno_sound') || '{}');
            if (typeof s.enabled === 'boolean') this.enabled = s.enabled;
            if (typeof s.volume === 'number') this.volume = s.volume;
            if (typeof s.musicEnabled === 'boolean') this.musicEnabled = s.musicEnabled;
            if (typeof s.musicVolume === 'number') this.musicVolume = s.musicVolume;
        } catch { /* ignore */ }
    }

    saveSettings() {
        try {
            localStorage.setItem('uno_sound', JSON.stringify({
                enabled: this.enabled,
                volume: this.volume,
                musicEnabled: this.musicEnabled,
                musicVolume: this.musicVolume,
            }));
        } catch { /* ignore */ }
    }

    _tone(freq, duration, type = 'sine', volume = 0.25) {
        if (!this.ctx || !this.enabled) return;
        const vol = volume * this.volume;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(vol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + duration);
    }

    _noise(duration, volume = 0.1) {
        if (!this.ctx || !this.enabled) return;
        const vol = volume * this.volume;
        const t = this.ctx.currentTime;
        const bufferSize = this.ctx.sampleRate * duration;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
        const source = this.ctx.createBufferSource();
        source.buffer = buffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 2000;
        filter.Q.value = 0.5;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(vol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
        source.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        source.start(t);
    }

    // ---- Game Sound Effects ----

    cardPlay() {
        this._noise(0.08, 0.15);
        this._tone(500, 0.08, 'sine', 0.1);
        setTimeout(() => this._tone(700, 0.06, 'sine', 0.08), 40);
    }

    cardDraw() {
        this._noise(0.06, 0.1);
        this._tone(350, 0.1, 'sine', 0.08);
    }

    skip() {
        this._tone(220, 0.15, 'square', 0.2);
        setTimeout(() => this._tone(180, 0.2, 'square', 0.15), 120);
        setTimeout(() => this._tone(220, 0.15, 'square', 0.2), 280);
    }

    reverse() {
        this._tone(300, 0.12, 'sine', 0.15);
        setTimeout(() => this._tone(500, 0.12, 'sine', 0.2), 80);
        setTimeout(() => this._tone(700, 0.12, 'sine', 0.2), 160);
        setTimeout(() => this._tone(500, 0.12, 'sine', 0.15), 240);
        setTimeout(() => this._tone(300, 0.15, 'sine', 0.1), 320);
    }

    drawTwo() {
        this._tone(200, 0.2, 'sawtooth', 0.2);
        this._noise(0.1, 0.15);
        setTimeout(() => {
            this._tone(180, 0.25, 'sawtooth', 0.2);
            this._noise(0.1, 0.15);
        }, 200);
    }

    wild() {
        [300, 375, 450, 600].forEach((f, i) => {
            setTimeout(() => this._tone(f, 0.4 + i * 0.1, 'sine', 0.12), i * 80);
        });
    }

    wildFour() {
        this._tone(100, 0.3, 'sawtooth', 0.25);
        this._noise(0.15, 0.2);
        setTimeout(() => {
            [200, 300, 400, 600].forEach((f, i) => {
                setTimeout(() => this._tone(f, 0.3, 'sawtooth', 0.15 + i * 0.03), i * 60);
            });
        }, 150);
        setTimeout(() => this._noise(0.2, 0.15), 400);
    }

    unoCall() {
        this._tone(800, 0.15, 'sine', 0.25);
        setTimeout(() => this._tone(1000, 0.15, 'sine', 0.25), 120);
        setTimeout(() => this._tone(1200, 0.25, 'sine', 0.3), 240);
    }

    win() {
        const notes = [523, 659, 784, 880, 1047];
        notes.forEach((f, i) => {
            setTimeout(() => this._tone(f, 0.35, 'sine', 0.2), i * 140);
        });
        setTimeout(() => {
            this._tone(1047, 0.6, 'sine', 0.25);
            this._tone(784, 0.6, 'sine', 0.15);
            this._tone(523, 0.6, 'sine', 0.1);
        }, notes.length * 140);
    }

    lose() {
        [400, 350, 300, 220].forEach((f, i) => {
            setTimeout(() => this._tone(f, 0.35, 'triangle', 0.15), i * 250);
        });
    }

    click() { this._tone(1200, 0.04, 'square', 0.08); }

    yourTurn() {
        this._tone(523, 0.1, 'sine', 0.12);
        setTimeout(() => this._tone(659, 0.15, 'sine', 0.15), 100);
    }

    stackUp() {
        this._tone(350, 0.1, 'sawtooth', 0.18);
        setTimeout(() => this._tone(500, 0.1, 'sawtooth', 0.22), 80);
        setTimeout(() => this._tone(700, 0.15, 'sawtooth', 0.25), 160);
        setTimeout(() => this._noise(0.08, 0.12), 250);
    }

    stackResolve() {
        this._tone(150, 0.3, 'sawtooth', 0.25);
        this._noise(0.15, 0.2);
        setTimeout(() => this._tone(100, 0.4, 'sawtooth', 0.2), 150);
    }

    /** Challenge Wild +4 — dramatic suspense */
    challenge() {
        this._tone(250, 0.15, 'triangle', 0.2);
        setTimeout(() => this._tone(300, 0.15, 'triangle', 0.2), 100);
        setTimeout(() => this._tone(350, 0.15, 'triangle', 0.2), 200);
        setTimeout(() => this._noise(0.1, 0.15), 300);
    }

    /** Challenge succeeded */
    challengeSuccess() {
        this._tone(600, 0.2, 'sine', 0.2);
        setTimeout(() => this._tone(800, 0.2, 'sine', 0.25), 150);
        setTimeout(() => this._tone(1000, 0.3, 'sine', 0.2), 300);
    }

    /** Challenge failed */
    challengeFail() {
        this._tone(400, 0.2, 'sawtooth', 0.2);
        setTimeout(() => this._tone(300, 0.25, 'sawtooth', 0.2), 150);
        setTimeout(() => this._tone(200, 0.3, 'sawtooth', 0.15), 300);
    }

    /** UNO penalty buzz */
    penalty() {
        this._tone(150, 0.2, 'square', 0.2);
        setTimeout(() => this._tone(120, 0.3, 'square', 0.25), 200);
        this._noise(0.15, 0.15);
    }

    gameStart() {
        const notes = [523, 587, 659, 784];
        notes.forEach((f, i) => {
            setTimeout(() => this._tone(f, 0.15, 'sine', 0.15), i * 100);
        });
        setTimeout(() => {
            this._tone(1047, 0.4, 'sine', 0.2);
            this._tone(784, 0.4, 'sine', 0.1);
        }, notes.length * 100);
    }

    // ========================================================
    //  BACKGROUND MUSIC — Simple looping chiptune melody
    // ========================================================

    startBGM() {
        if (!this.ctx || !this.musicEnabled || this._bgmInterval) return;

        // Simple pentatonic loop
        const melody = [
            // Bar 1
            { note: 392, dur: 0.3 }, { note: 440, dur: 0.3 },
            { note: 523, dur: 0.6 }, { note: 440, dur: 0.3 },
            // Bar 2
            { note: 392, dur: 0.3 }, { note: 349, dur: 0.3 },
            { note: 330, dur: 0.6 }, { note: 0, dur: 0.3 },
            // Bar 3
            { note: 294, dur: 0.3 }, { note: 330, dur: 0.3 },
            { note: 392, dur: 0.6 }, { note: 440, dur: 0.3 },
            // Bar 4
            { note: 523, dur: 0.3 }, { note: 440, dur: 0.3 },
            { note: 392, dur: 0.6 }, { note: 0, dur: 0.3 },
        ];

        let noteIndex = 0;
        const playNext = () => {
            if (!this.musicEnabled || !this.ctx) {
                this.stopBGM();
                return;
            }
            const { note, dur } = melody[noteIndex % melody.length];
            if (note > 0) {
                const vol = 0.06 * this.musicVolume;
                const t = this.ctx.currentTime;
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(note, t);
                gain.gain.setValueAtTime(vol, t);
                gain.gain.setValueAtTime(vol, t + dur * 0.7);
                gain.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.95);
                osc.connect(gain);
                gain.connect(this.ctx.destination);
                osc.start(t);
                osc.stop(t + dur);
            }
            noteIndex++;
        };

        playNext();
        this._bgmInterval = setInterval(playNext, 350);
    }

    stopBGM() {
        if (this._bgmInterval) {
            clearInterval(this._bgmInterval);
            this._bgmInterval = null;
        }
    }

    toggleMusic() {
        this.musicEnabled = !this.musicEnabled;
        if (this.musicEnabled) {
            this.startBGM();
        } else {
            this.stopBGM();
        }
        this.saveSettings();
        return this.musicEnabled;
    }

    toggleSFX() {
        this.enabled = !this.enabled;
        this.saveSettings();
        return this.enabled;
    }

    setVolume(v) {
        this.volume = Math.max(0, Math.min(1, v));
        this.saveSettings();
    }

    setMusicVolume(v) {
        this.musicVolume = Math.max(0, Math.min(1, v));
        this.saveSettings();
    }
}
