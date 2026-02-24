'use strict';

/**
 * UNO Particle System — DOM-based visual effects
 * Confetti, sparks, floating text, impact phrases, emoji bursts, fireworks
 */
class Particles {
    constructor() {
        let c = document.getElementById('particle-container');
        if (!c) {
            c = document.createElement('div');
            c.id = 'particle-container';
            document.body.appendChild(c);
        }
        this.el = c;
    }

    // ---- Impact Phrases (Thai) ----
    static PHRASES = {
        skip: ['ข้ามเลย! 🚫', 'โดนข้ามว่ะ! 😏', 'หายไปซะ! 👋', 'เสียตานะ!'],
        reverse: ['กลับหลังหัน! 🔄', 'เปลี่ยนทิศ! 🌀', 'ย้อนกลับ! ↩️'],
        draw2: ['รับไป! 💥', 'โดนเต็มๆ! 😱', 'โหดมาก! 🔥', 'จั่วเลยจ้า! ✌️'],
        wild4: ['ปังมาก! 💣', 'โหดสุดๆ! 🤯', 'โดนหนักเลย! 😈', 'ยอมแพ้เลย! 💀'],
        uno: ['เหลือใบเดียว! ⚡', 'ระวังนะ! 🔥', 'ใกล้ชนะแล้ว! 🏆'],
    };

    static randomPhrase(type) {
        const list = Particles.PHRASES[type];
        return list ? list[Math.floor(Math.random() * list.length)] : '';
    }

    // ---- Helpers ----
    _spawn(className, styles, duration) {
        const el = document.createElement('div');
        el.className = className;
        Object.assign(el.style, styles);
        this.el.appendChild(el);
        setTimeout(() => el.remove(), duration);
        return el;
    }

    // ============================================================
    //  CONFETTI — Colored paper falling from top
    // ============================================================
    confetti(count = 80) {
        const colors = ['#ED1C24', '#0956BF', '#18A849', '#FFD503', '#FF6B9D', '#C678FF', '#00D4FF', '#FF9500'];
        for (let i = 0; i < count; i++) {
            const color = colors[Math.floor(Math.random() * colors.length)];
            const size = 6 + Math.random() * 10;
            const isRect = Math.random() > 0.4;
            const delay = Math.random() * 1.5;
            const dur = 2.2 + Math.random() * 2;

            this._spawn(
                `p-confetti ${Math.random() > 0.6 ? 'p-circle' : ''}`,
                {
                    left: `${Math.random() * 100}vw`,
                    width: `${size}px`,
                    height: `${isRect ? size * 0.5 : size}px`,
                    background: color,
                    animationDelay: `${delay}s`,
                    animationDuration: `${dur}s`,
                    '--wobble': `${(Math.random() - 0.5) * 220}px`,
                    '--rotation': `${(Math.random() - 0.5) * 720}deg`,
                },
                (delay + dur) * 1000 + 200
            );
        }
    }

    // ============================================================
    //  SPARKS — Radiate outward from screen center
    // ============================================================
    sparks(count = 24, color = '#FFD700') {
        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;

        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
            const dist = 80 + Math.random() * 160;
            const size = 4 + Math.random() * 6;

            this._spawn('p-spark', {
                left: `${cx}px`,
                top: `${cy}px`,
                width: `${size}px`,
                height: `${size}px`,
                background: color,
                boxShadow: `0 0 ${size * 2}px ${color}`,
                '--dx': `${Math.cos(angle) * dist}px`,
                '--dy': `${Math.sin(angle) * dist}px`,
            }, 900);
        }
    }

    // ============================================================
    //  FLOATING TEXT — Rises and fades from center
    // ============================================================
    floatingText(text, color = '#fff', size = 56) {
        const el = this._spawn('p-float-text', {
            left: '50%',
            top: '50%',
            fontSize: `${size}px`,
            color: color,
        }, 1800);
        el.textContent = text;
    }

    // ============================================================
    //  IMPACT PHRASE — Slams in with bounce
    // ============================================================
    impactPhrase(text, color = '#FFD503') {
        const el = this._spawn('p-impact', { color }, 1600);
        el.textContent = text;
    }

    // ============================================================
    //  EMOJI BURST — Emojis explode outward
    // ============================================================
    emojiBurst(emoji, count = 10) {
        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;

        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count;
            const dist = 90 + Math.random() * 120;

            const el = this._spawn('p-emoji', {
                left: `${cx}px`,
                top: `${cy}px`,
                fontSize: `${24 + Math.random() * 18}px`,
                '--dx': `${Math.cos(angle) * dist}px`,
                '--dy': `${Math.sin(angle) * dist}px`,
            }, 1300);
            el.textContent = emoji;
        }
    }

    // ============================================================
    //  COLOR FLASH — Full-screen color glow
    // ============================================================
    colorFlash(color, duration = 500) {
        this._spawn('p-color-flash', {
            background: `radial-gradient(circle, ${color}44 0%, transparent 70%)`,
            animationDuration: `${duration}ms`,
        }, duration + 100);
    }

    // ============================================================
    //  FIREWORKS — Multiple bursts at random positions
    // ============================================================
    fireworks(count = 5) {
        const colors = ['#ED1C24', '#FFD503', '#18A849', '#0956BF', '#FF6B9D', '#C678FF', '#00D4FF'];
        for (let b = 0; b < count; b++) {
            setTimeout(() => {
                const color = colors[Math.floor(Math.random() * colors.length)];
                const bx = 15 + Math.random() * 70; // vw
                const by = 10 + Math.random() * 45; // vh

                for (let i = 0; i < 22; i++) {
                    const angle = (Math.PI * 2 * i) / 22;
                    const dist = 40 + Math.random() * 90;
                    const size = 3 + Math.random() * 4;

                    this._spawn('p-firework', {
                        left: `${bx}vw`,
                        top: `${by}vh`,
                        width: `${size}px`,
                        height: `${size}px`,
                        background: color,
                        boxShadow: `0 0 ${size * 2}px ${color}`,
                        '--dx': `${Math.cos(angle) * dist}px`,
                        '--dy': `${Math.sin(angle) * dist}px`,
                    }, 1000);
                }
            }, b * 350);
        }
    }

    // ============================================================
    //  COMBO EFFECTS — Combined effects for specific actions
    // ============================================================

    /** Skip card: red sparks + impact phrase + 🚫 burst */
    skipEffect() {
        this.sparks(20, '#ff4444');
        this.emojiBurst('🚫', 6);
        setTimeout(() => {
            this.impactPhrase(Particles.randomPhrase('skip'), '#ff4444');
        }, 200);
    }

    /** Reverse card: blue swirl sparks + 🔄 burst */
    reverseEffect() {
        this.sparks(18, '#4da6ff');
        this.emojiBurst('🔄', 5);
        setTimeout(() => {
            this.impactPhrase(Particles.randomPhrase('reverse'), '#4da6ff');
        }, 200);
    }

    /** Draw 2: orange/red sparks + floating "+2" + impact phrase */
    draw2Effect() {
        this.sparks(22, '#ff6600');
        this.floatingText('+2', '#ff4444', 72);
        this.emojiBurst('💥', 6);
        setTimeout(() => {
            this.impactPhrase(Particles.randomPhrase('draw2'), '#ff6600');
        }, 300);
    }

    /** Wild Draw 4: rainbow sparks + massive "+4" + impact phrase + color flash */
    wild4Effect() {
        this.sparks(30, '#FFD700');
        setTimeout(() => this.sparks(20, '#ff4444'), 100);
        setTimeout(() => this.sparks(15, '#4da6ff'), 200);
        this.floatingText('+4', '#FFD503', 88);
        this.emojiBurst('💣', 8);
        this.colorFlash('#FFD700', 600);
        setTimeout(() => {
            this.impactPhrase(Particles.randomPhrase('wild4'), '#FFD503');
        }, 350);
    }

    /** UNO call: gold sparks + UNO text */
    unoEffect() {
        this.sparks(16, '#FFD503');
        this.emojiBurst('⚡', 6);
        setTimeout(() => {
            this.impactPhrase(Particles.randomPhrase('uno'), '#FFD503');
        }, 200);
    }

    /** Win celebration: confetti + fireworks + floating 🏆 */
    winCelebration() {
        this.confetti(100);
        this.fireworks(6);
        this.emojiBurst('🎉', 12);
        this.floatingText('🏆', '#FFD503', 80);
        // Second wave
        setTimeout(() => {
            this.confetti(60);
            this.fireworks(4);
        }, 1500);
    }

    /** Lose effect: sad burst */
    loseEffect() {
        this.emojiBurst('😢', 6);
        this.colorFlash('#333333', 800);
    }

    /** Color change flash */
    colorChange(color) {
        const colorMap = {
            red: '#ED1C24',
            blue: '#0956BF',
            green: '#18A849',
            yellow: '#FFD503',
        };
        this.colorFlash(colorMap[color] || '#ffffff', 400);
    }

    clear() { this.el.innerHTML = ''; }
}
