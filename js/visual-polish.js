'use strict';

/**
 * UNO Visual Polish Module
 * Features: Victory Confetti, Announcer Voice, Game Over Stats
 */
class VisualPolish {
    constructor() {
        this._announcerTimeout = null;
    }

    // ========================================================
    //  #16 Victory Screen — Full-screen confetti burst
    // ========================================================

    /**
     * Spawn victory confetti when player wins
     * @param {boolean} isWin - true for win (colorful), false for lose (muted)
     */
    spawnVictoryConfetti(isWin = true) {
        const overlay = document.getElementById('victory-overlay');
        if (!overlay) return;

        overlay.innerHTML = '';
        overlay.classList.remove('hidden');

        const colors = isWin
            ? ['#ED1C24', '#0956BF', '#18A849', '#FFD503', '#ff69b4', '#fff', '#ffd700']
            : ['#666', '#888', '#555', '#777'];
        const count = isWin ? 80 : 30;

        for (let i = 0; i < count; i++) {
            const piece = document.createElement('div');
            piece.className = 'victory-confetti';
            piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
            piece.style.left = `${Math.random() * 100}%`;
            piece.style.top = `${-5 - Math.random() * 10}%`;
            piece.style.width = `${6 + Math.random() * 10}px`;
            piece.style.height = `${6 + Math.random() * 10}px`;
            piece.style.setProperty('--vr', `${Math.random() * 1080 - 540}deg`);
            piece.style.animationDuration = `${2 + Math.random() * 3}s`;
            piece.style.animationDelay = `${Math.random() * 1.5}s`;
            piece.style.opacity = `${0.6 + Math.random() * 0.4}`;

            // Varied shapes
            if (Math.random() > 0.5) piece.style.borderRadius = '50%';
            if (Math.random() > 0.7) {
                piece.style.width = '4px';
                piece.style.height = '14px';
            }

            overlay.appendChild(piece);
        }

        // Auto-cleanup after 6 seconds
        setTimeout(() => {
            overlay.classList.add('hidden');
            overlay.innerHTML = '';
        }, 6000);
    }

    // ========================================================
    //  #16 Game Over Stats
    // ========================================================

    /**
     * Render game-over stats (games played, total wins, best score)
     */
    renderGameOverStats() {
        const container = document.getElementById('game-over-stats');
        if (!container) return;

        let stats = {};
        try {
            stats = JSON.parse(localStorage.getItem('uno_stats') || '{}');
        } catch { /* ignore */ }

        const totalGames = (stats.wins || 0) + (stats.losses || 0);
        const winRate = totalGames > 0
            ? Math.round(((stats.wins || 0) / totalGames) * 100)
            : 0;

        container.innerHTML = `
      <div class="go-stat">
        <div class="go-stat-val">${totalGames}</div>
        <div class="go-stat-label">เกมทั้งหมด</div>
      </div>
      <div class="go-stat">
        <div class="go-stat-val">${winRate}%</div>
        <div class="go-stat-label">อัตราชนะ</div>
      </div>
      <div class="go-stat">
        <div class="go-stat-val">${stats.highScore || 0}</div>
        <div class="go-stat-label">คะแนนสูงสุด</div>
      </div>
    `;
    }

    // ========================================================
    //  #19 Announcer Voice — Text-to-Speech + Banner
    // ========================================================

    /**
     * Show announcer banner with optional TTS
     * @param {string} type - 'uno', 'reverse', 'skip', 'draw2', 'wild4'
     */
    announce(type) {
        const config = {
            uno: { text: 'UNO!', cls: 'announce-uno' },
            reverse: { text: 'REVERSE!', cls: 'announce-reverse' },
            skip: { text: 'SKIP!', cls: 'announce-skip' },
            draw2: { text: '+2!', cls: 'announce-draw' },
            wild4: { text: '+4!', cls: 'announce-draw' },
        };

        const c = config[type];
        if (!c) return;

        // Remove previous announcer
        const existing = document.querySelector('.announcer-banner');
        if (existing) existing.remove();

        // Create banner
        const banner = document.createElement('div');
        banner.className = `announcer-banner ${c.cls}`;
        banner.textContent = c.text;
        document.body.appendChild(banner);

        // Speak with Web Speech API if available
        this._speak(c.text);

        // Auto-remove
        if (this._announcerTimeout) clearTimeout(this._announcerTimeout);
        this._announcerTimeout = setTimeout(() => banner.remove(), 1300);
    }

    /**
     * Text-to-Speech using Web Speech API
     * @param {string} text
     */
    _speak(text) {
        try {
            if (!window.speechSynthesis) return;

            // Cancel any ongoing speech
            window.speechSynthesis.cancel();

            const utterance = new SpeechSynthesisUtterance(text);
            utterance.rate = 1.2;
            utterance.pitch = 1.3;
            utterance.volume = 0.6;

            // Try to find a good voice
            const voices = window.speechSynthesis.getVoices();
            const preferred = voices.find(v =>
                v.lang.startsWith('en') && v.name.includes('Google')
            ) || voices.find(v => v.lang.startsWith('en'));

            if (preferred) utterance.voice = preferred;

            window.speechSynthesis.speak(utterance);
        } catch {
            // Ignore TTS errors — banner is the primary feedback
        }
    }
}

// Global instance
window.visualPolish = new VisualPolish();
