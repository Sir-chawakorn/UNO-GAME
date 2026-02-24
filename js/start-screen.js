'use strict';

/**
 * UNO Start Screen Enhancements
 * Features: BG Particles, Card Rain, Difficulty Selector, Rank Badge,
 * Fun Facts, Preview Music, Animated Stats, AI Previews, Interactive Logo,
 * Gradient Wave Background
 */
class StartScreenFX {
    constructor() {
        this._factTimer = null;
        this._previewMusicPlaying = false;
        this._bgmMenuInterval = null;
        this._difficulty = 'easy';
    }

    /** Initialize all start screen effects */
    init() {
        this._spawnBgParticles();
        this._spawnCardRain();
        this._initFunFacts();
        this._initDifficulty();
        this._initInteractiveLogo();
        this._initPreviewMusic();
        this._updateRankBadge();
        this._animateStatsOnLoad();
    }

    /** Cleanup when leaving start screen */
    destroy() {
        if (this._factTimer) clearInterval(this._factTimer);
        this.stopPreviewMusic();
    }

    // ========================================================
    //  #1 Animated Background Particles
    // ========================================================

    _spawnBgParticles() {
        const container = document.getElementById('bg-particles');
        if (!container) return;

        const colors = ['#ED1C24', '#0956BF', '#18A849', '#FFD503'];
        const count = 25;

        for (let i = 0; i < count; i++) {
            const p = document.createElement('div');
            p.className = 'bg-particle';
            const size = 4 + Math.random() * 8;
            p.style.width = `${size}px`;
            p.style.height = `${size}px`;
            p.style.left = `${Math.random() * 100}%`;
            p.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
            p.style.animationDuration = `${6 + Math.random() * 8}s`;
            p.style.animationDelay = `${Math.random() * 8}s`;
            container.appendChild(p);
        }
    }

    // ========================================================
    //  #2 Card Rain
    // ========================================================

    _spawnCardRain() {
        const container = document.getElementById('card-rain');
        if (!container) return;

        const colors = ['#ED1C24', '#0956BF', '#18A849', '#FFD503'];
        const count = 12;

        for (let i = 0; i < count; i++) {
            const card = document.createElement('div');
            card.className = 'rain-card';
            card.style.left = `${Math.random() * 100}%`;
            card.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
            card.style.animationDuration = `${8 + Math.random() * 12}s`;
            card.style.animationDelay = `${Math.random() * 10}s`;
            card.style.transform = `rotate(${Math.random() * 30 - 15}deg)`;
            container.appendChild(card);
        }
    }

    // ========================================================
    //  #3 Difficulty Selector
    // ========================================================

    _initDifficulty() {
        const btns = document.querySelectorAll('.diff-btn');
        // Load saved difficulty
        try {
            this._difficulty = localStorage.getItem('uno_difficulty') || 'easy';
        } catch { /* ignore */ }

        btns.forEach(btn => {
            if (btn.dataset.diff === this._difficulty) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }

            btn.addEventListener('click', () => {
                btns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this._difficulty = btn.dataset.diff;
                try { localStorage.setItem('uno_difficulty', this._difficulty); } catch { /* ignore */ }
            });
        });
    }

    getDifficulty() {
        return this._difficulty;
    }

    // ========================================================
    //  #4 Rank Badge
    // ========================================================

    _updateRankBadge() {
        const badge = document.getElementById('rank-badge');
        if (!badge) return;

        let wins = 0;
        try {
            const stats = JSON.parse(localStorage.getItem('uno_stats') || '{}');
            wins = stats.wins || 0;
        } catch { /* ignore */ }

        const ranks = [
            { min: 0, icon: '🥉', name: 'Beginner', tier: 'bronze' },
            { min: 3, icon: '🥈', name: 'Rookie', tier: 'silver' },
            { min: 5, icon: '🥇', name: 'Player', tier: 'silver' },
            { min: 10, icon: '🏆', name: 'Champion', tier: 'gold' },
            { min: 25, icon: '👑', name: 'King', tier: 'gold' },
            { min: 50, icon: '💎', name: 'Legend', tier: 'diamond' },
        ];

        let currentRank = ranks[0];
        for (const r of ranks) {
            if (wins >= r.min) currentRank = r;
        }

        badge.querySelector('.rank-icon').textContent = currentRank.icon;
        badge.querySelector('.rank-name').textContent = currentRank.name;
        badge.className = `rank-badge rank-${currentRank.tier}`;
    }

    // ========================================================
    //  #5 Fun Facts Ticker
    // ========================================================

    _initFunFacts() {
        const factEl = document.getElementById('fact-text');
        if (!factEl) return;

        const facts = [
            'รู้หรือไม่? UNO แปลว่า "หนึ่ง" ในภาษาอิตาลี 🇮🇹',
            'UNO ถูกประดิษฐ์ขึ้นในปี 1971 โดย Merle Robbins 🎴',
            'ไพ่ UNO มีทั้งหมด 108 ใบ ต่อสำรับ 📊',
            'สีในเกม UNO คือ แดง, น้ำเงิน, เขียว, เหลือง 🌈',
            'ถ้าไม่ตะโกน UNO! ตอนเหลือไพ่ใบเดียว ต้องจั่ว 2 ใบ! 😱',
            'ไพ่ Wild +4 มีแค่ 4 ใบ ในสำรับ ⚡',
            'เคล็ดลับ: เก็บไพ่พิเศษไว้ใช้ตอนสำคัญ 🧠',
            'เคล็ดลับ: ดูสีที่มีมากที่สุดในมือ แล้วเล่นสีนั้น 🎯',
            'ท้าประท้วง Wild +4 ได้! ถ้าสำเร็จ เขาจั่วแทน 🔥',
            'กด ปุ่มจัดไพ่ เพื่อเรียงไพ่ตามสีอัตโนมัติ 🔀',
            'ไพ่ Reverse ใน 2 คน = Skip! 🔄',
            'คะแนนของฝ่ายแพ้จะถูกบวกให้ผู้ชนะ 💰',
        ];

        let currentIdx = 0;
        const rotate = () => {
            factEl.style.opacity = '0';
            setTimeout(() => {
                currentIdx = (currentIdx + 1) % facts.length;
                factEl.textContent = facts[currentIdx];
                factEl.style.opacity = '1';
            }, 400);
        };

        this._factTimer = setInterval(rotate, 5000);
    }

    // ========================================================
    //  #6 Preview Music
    // ========================================================

    _initPreviewMusic() {
        const btn = document.getElementById('preview-music-btn');
        if (!btn) return;

        btn.addEventListener('click', () => {
            if (this._previewMusicPlaying) {
                this.stopPreviewMusic();
                btn.classList.remove('playing');
                btn.textContent = '🎵';
            } else {
                this._playPreviewMusic();
                btn.classList.add('playing');
                btn.textContent = '🔇';
            }
        });
    }

    _playPreviewMusic() {
        try {
            if (!this._audioCtx) {
                this._audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            }
            this._previewMusicPlaying = true;

            // Gentle ambient melody
            const melody = [
                { note: 330, dur: 0.4 }, { note: 392, dur: 0.4 },
                { note: 440, dur: 0.8 }, { note: 0, dur: 0.4 },
                { note: 392, dur: 0.4 }, { note: 330, dur: 0.4 },
                { note: 294, dur: 0.8 }, { note: 0, dur: 0.4 },
                { note: 262, dur: 0.4 }, { note: 294, dur: 0.4 },
                { note: 330, dur: 0.8 }, { note: 392, dur: 0.4 },
                { note: 440, dur: 0.4 }, { note: 392, dur: 0.4 },
                { note: 330, dur: 0.8 }, { note: 0, dur: 0.4 },
            ];

            let idx = 0;
            const playNote = () => {
                if (!this._previewMusicPlaying || !this._audioCtx) return;
                const { note, dur } = melody[idx % melody.length];
                if (note > 0) {
                    const t = this._audioCtx.currentTime;
                    const osc = this._audioCtx.createOscillator();
                    const gain = this._audioCtx.createGain();
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(note, t);
                    gain.gain.setValueAtTime(0.04, t);
                    gain.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.9);
                    osc.connect(gain);
                    gain.connect(this._audioCtx.destination);
                    osc.start(t);
                    osc.stop(t + dur);
                }
                idx++;
            };

            playNote();
            this._bgmMenuInterval = setInterval(playNote, 400);
        } catch { /* ignore audio errors */ }
    }

    stopPreviewMusic() {
        this._previewMusicPlaying = false;
        if (this._bgmMenuInterval) {
            clearInterval(this._bgmMenuInterval);
            this._bgmMenuInterval = null;
        }
    }

    // ========================================================
    //  #7 Animated Stats Counter
    // ========================================================

    _animateStatsOnLoad() {
        const counters = document.querySelectorAll('.animated-count');

        counters.forEach(el => {
            const target = parseInt(el.dataset.target) || 0;
            if (target <= 0) return;

            let current = 0;
            const increment = Math.max(1, Math.ceil(target / 30));
            const duration = 1200;
            const stepTime = duration / (target / increment);

            const timer = setInterval(() => {
                current += increment;
                if (current >= target) {
                    current = target;
                    clearInterval(timer);
                    el.classList.add('counting');
                    setTimeout(() => el.classList.remove('counting'), 300);
                }
                el.textContent = current;
            }, stepTime);
        });
    }

    /** Update animated counter targets (called from app.js) */
    setStatTargets(stats) {
        const wins = document.getElementById('stat-wins');
        const losses = document.getElementById('stat-losses');
        const high = document.getElementById('stat-high');

        if (wins) { wins.dataset.target = stats.wins || 0; wins.textContent = '0'; }
        if (losses) { losses.dataset.target = stats.losses || 0; losses.textContent = '0'; }
        if (high) { high.dataset.target = stats.highScore || 0; high.textContent = '0'; }

        this._animateStatsOnLoad();
    }

    // ========================================================
    //  #9 Interactive Logo — Confetti on click
    // ========================================================

    _initInteractiveLogo() {
        const logo = document.getElementById('uno-logo-interactive');
        if (!logo) return;

        logo.addEventListener('click', (e) => {
            e.stopPropagation();
            this._burstConfetti();
        });
    }

    _burstConfetti() {
        const container = document.getElementById('logo-confetti');
        if (!container) return;

        const colors = ['#ED1C24', '#0956BF', '#18A849', '#FFD503', '#fff', '#ff69b4'];
        const count = 30;

        for (let i = 0; i < count; i++) {
            const piece = document.createElement('div');
            piece.className = 'confetti-piece';
            piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
            piece.style.left = `${40 + Math.random() * 20}%`;
            piece.style.top = `${40 + Math.random() * 20}%`;

            const angle = (Math.random() * Math.PI * 2);
            const distance = 60 + Math.random() * 120;
            const cx = Math.cos(angle) * distance;
            const cy = Math.sin(angle) * distance;

            piece.style.setProperty('--cx', `${cx}px`);
            piece.style.setProperty('--cy', `${cy}px`);
            piece.style.setProperty('--cr', `${Math.random() * 720 - 360}deg`);
            piece.style.animationDelay = `${Math.random() * 0.15}s`;

            // Varied shapes
            if (Math.random() > 0.5) {
                piece.style.borderRadius = '50%';
            }
            if (Math.random() > 0.7) {
                piece.style.width = '4px';
                piece.style.height = '12px';
            }

            container.appendChild(piece);
            setTimeout(() => piece.remove(), 1200);
        }
    }
}

// Auto-init on DOM ready
document.addEventListener('DOMContentLoaded', () => {
    window.startScreenFX = new StartScreenFX();
    window.startScreenFX.init();
});
