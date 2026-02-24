'use strict';

/**
 * UNO UI Rendering Module — Authentic Card Design
 * Includes draw animation, stack indicator, challenge modal, score table,
 * profile/settings display, and player avatars.
 */
class UnoUI {
    constructor() {
        this.gameContainer = document.getElementById('game-container');
        this.startScreen = document.getElementById('start-screen');
        this.centerArea = document.getElementById('center-area');
        this.discardPile = document.getElementById('discard-pile');
        this.drawPileEl = document.getElementById('draw-pile');
        this.dirIndicator = document.getElementById('direction-indicator');
        this.currentColorEl = document.getElementById('current-color');
        this.messageEl = document.getElementById('game-message');
        this.messageText = document.getElementById('message-text');
        this.colorModal = document.getElementById('color-modal');
        this.challengeModal = document.getElementById('challenge-modal');
        this.gameOverModal = document.getElementById('game-over');
        this.settingsModal = document.getElementById('settings-modal');
        this.profileModal = document.getElementById('profile-modal');
        this.stackIndicator = document.getElementById('stack-indicator');

        this.playerAreas = [
            document.getElementById('player-bottom'),
            document.getElementById('player-left'),
            document.getElementById('player-top'),
            document.getElementById('player-right'),
        ];

        this.onCardClick = null;
        this._renderDrawPile();
    }

    showGame() {
        this.startScreen.classList.add('hidden');
        this.gameContainer.classList.remove('hidden');
    }

    render(state) {
        this._renderPlayers(state);
        this._renderDiscardPile(state.recentDiscards, state.currentColor);
        this._renderDeckCount(state.deckCount);
        this._renderDirection(state.direction);
        this._renderCurrentColor(state.currentColor);
        this._updateTurnIndicators(state);
        this._renderStackIndicator(state.stackCount, state.stackType);
    }

    // ========================================================
    //  CARD ELEMENT CREATION
    // ========================================================

    _createCardElement(card) {
        const el = document.createElement('div');
        const colorClass = card.color === 'wild' ? 'card-wild' : `card-${card.color}`;
        el.className = `card ${colorClass}`;
        el.dataset.id = card.id;

        const symbol = UnoGame.getCardSymbol(card.value);
        const isAction = ['skip', 'reverse', 'draw2', 'wild', 'wild4'].includes(card.value);

        if (card.color === 'wild') {
            const circle = document.createElement('div');
            circle.className = 'wild-circle';
            circle.innerHTML = `
                <div class="wc-q q-tl"></div>
                <div class="wc-q q-tr"></div>
                <div class="wc-q q-bl"></div>
                <div class="wc-q q-br"></div>
            `;
            el.appendChild(circle);

            const oval = document.createElement('div');
            oval.className = 'card-oval';
            const val = document.createElement('span');
            val.className = `oval-value ${card.value === 'wild4' ? 'wild4-value' : ''}`;
            val.textContent = symbol;
            oval.appendChild(val);
            el.appendChild(oval);
        } else {
            const tl = document.createElement('span');
            tl.className = 'corner tl';
            tl.textContent = symbol;
            el.appendChild(tl);

            const oval = document.createElement('div');
            oval.className = 'card-oval';
            const val = document.createElement('span');
            val.className = `oval-value${isAction ? ' action-value' : ''}`;
            val.textContent = symbol;
            oval.appendChild(val);
            el.appendChild(oval);

            const br = document.createElement('span');
            br.className = 'corner br';
            br.textContent = symbol;
            el.appendChild(br);
        }
        return el;
    }

    _createCardBack(isSmall = false) {
        const el = document.createElement('div');
        el.className = `card card-back${isSmall ? ' card-sm' : ''}`;
        const oval = document.createElement('div');
        oval.className = 'card-back-oval';
        const label = document.createElement('span');
        label.className = 'card-back-label';
        label.textContent = 'UNO';
        oval.appendChild(label);
        el.appendChild(oval);
        return el;
    }

    // ========================================================
    //  PLAYER RENDERING
    // ========================================================

    _renderPlayers(state) {
        state.players.forEach((player, index) => {
            const area = this.playerAreas[index];
            const handEl = area.querySelector('.player-hand');
            const badge = area.querySelector('.card-count-badge');
            const avatar = area.querySelector('.player-avatar');
            const nameEl = area.querySelector('.player-name');

            badge.textContent = player.handCount;
            if (avatar) avatar.textContent = player.avatar || (player.isHuman ? '😎' : '🤖');
            if (nameEl) nameEl.textContent = player.name;
            handEl.innerHTML = '';

            if (player.isHuman) {
                this._renderHumanHand(handEl, player, state);
            } else {
                this._renderAIHand(handEl, player.handCount, index);
            }

            area.classList.toggle('active-player', player.isCurrent);
        });
    }

    _renderHumanHand(container, player, state) {
        const isMyTurn = state.currentPlayerIndex === 0 && !state.gameOver;
        const playableIds = new Set(
            isMyTurn
                ? player.hand.filter(c => {
                    if (state.stackType) {
                        if (state.stackType === 'draw2') return c.value === 'draw2' || c.value === 'wild4';
                        if (state.stackType === 'wild4') return c.value === 'wild4';
                        return false;
                    }
                    if (c.color === 'wild') return true;
                    if (c.color === state.currentColor) return true;
                    if (c.value === state.topCard.value) return true;
                    return false;
                }).map(c => c.id)
                : []
        );

        const total = player.hand.length;
        const vw = window.innerWidth;
        // Responsive card spread
        const spreadRatio = vw <= 480 ? 0.88 : vw <= 640 ? 0.85 : 0.65;
        const maxOverlap = vw <= 480 ? 35 : vw <= 640 ? 45 : 70;
        const maxSpreadPx = vw <= 480 ? vw - 20 : vw <= 640 ? vw - 30 : 900;
        const maxSpread = Math.min(vw * spreadRatio, maxSpreadPx);
        const cardOverlap = Math.min(maxOverlap, maxSpread / Math.max(total, 1));
        const totalWidth = (total - 1) * cardOverlap;
        const startX = -totalWidth / 2;
        const arcMult = vw <= 640 ? 0.8 : 1.2;
        const angleMult = vw <= 640 ? 0.6 : 1.2;
        const arcHeight = Math.min(total * arcMult, vw <= 640 ? 10 : 18);
        const maxAngle = Math.min(total * angleMult, vw <= 640 ? 8 : 15);

        player.hand.forEach((card, i) => {
            const cardEl = this._createCardElement(card);
            const canPlay = playableIds.has(card.id);

            if (isMyTurn && canPlay) cardEl.classList.add('playable');
            if (isMyTurn && !canPlay) cardEl.classList.add('dimmed');

            const t = total > 1 ? (i / (total - 1)) - 0.5 : 0;
            const x = startX + i * cardOverlap;
            const y = -arcHeight * (1 - 4 * t * t);
            const angle = maxAngle * (2 * t);

            cardEl.style.setProperty('--card-x', `${x}px`);
            cardEl.style.setProperty('--card-y', `${y}px`);
            cardEl.style.setProperty('--card-rot', `${angle}deg`);
            cardEl.style.transform = `translateX(var(--card-x)) translateY(var(--card-y)) rotate(var(--card-rot))`;
            cardEl.style.zIndex = i;

            if (isMyTurn && canPlay) {
                cardEl.addEventListener('click', () => {
                    if (this.onCardClick) this.onCardClick(card);
                });
            }
            container.appendChild(cardEl);
        });
    }

    _renderAIHand(container, count, playerIndex) {
        const isVertical = playerIndex === 1 || playerIndex === 3;
        const maxShow = Math.min(count, 12);

        for (let i = 0; i < maxShow; i++) {
            const cardEl = this._createCardBack(true);
            if (isVertical) {
                const spread = Math.min(maxShow * 18, 200);
                const startY = -spread / 2;
                const offsetY = maxShow > 1 ? spread / (maxShow - 1) : 0;
                cardEl.style.transform = `translateY(${startY + i * offsetY}px)`;
            } else {
                const spread = Math.min(maxShow * 22, 260);
                const startX = -spread / 2;
                const offsetX = maxShow > 1 ? spread / (maxShow - 1) : 0;
                cardEl.style.transform = `translateX(${startX + i * offsetX}px)`;
            }
            cardEl.style.zIndex = i;
            container.appendChild(cardEl);
        }
    }

    // ========================================================
    //  CENTER AREA
    // ========================================================

    _renderDrawPile() {
        const existing = this.drawPileEl.querySelector('.card');
        if (existing) existing.remove();
        const cardBack = this._createCardBack(false);
        cardBack.style.position = 'relative';
        this.drawPileEl.prepend(cardBack);
    }

    _renderDiscardPile(recentDiscards, currentColor) {
        this.discardPile.innerHTML = '';
        if (!recentDiscards || recentDiscards.length === 0) return;

        const seededRandom = (seed) => {
            const x = Math.sin(seed * 9301 + 49297) * 49397;
            return x - Math.floor(x);
        };

        recentDiscards.forEach((card, i) => {
            const cardEl = this._createCardElement(card);
            const isLast = i === recentDiscards.length - 1;
            const rot = (seededRandom(card.id) - 0.5) * 30;
            const offX = (seededRandom(card.id + 100) - 0.5) * 12;
            const offY = (seededRandom(card.id + 200) - 0.5) * 10;

            cardEl.style.position = 'absolute';
            cardEl.style.transform = `translate(${offX}px, ${offY}px) rotate(${rot}deg)`;
            cardEl.style.zIndex = i;
            if (isLast) cardEl.classList.add('discard-top');
            if (isLast && card.color === 'wild' && currentColor) {
                cardEl.classList.add(`chosen-${currentColor}`);
            }
            this.discardPile.appendChild(cardEl);
        });
    }

    _renderDeckCount(count) {
        const el = this.drawPileEl.querySelector('.deck-count');
        if (el) el.textContent = count;
    }

    _renderDirection(direction) {
        const arrow = this.dirIndicator.querySelector('.dir-arrow');
        arrow.textContent = direction === 1 ? '↻' : '↺';
        this.dirIndicator.classList.toggle('reversed', direction === -1);
    }

    _renderCurrentColor(color) {
        this.currentColorEl.className = `current-color-dot ${color}`;
    }

    _updateTurnIndicators(state) {
        this.playerAreas.forEach((area, i) => {
            area.classList.toggle('active-player', state.players[i].isCurrent);
        });
    }

    _renderStackIndicator(stackCount, stackType) {
        if (!this.stackIndicator) return;
        if (stackCount > 0 && stackType) {
            this.stackIndicator.textContent = `⚡ +${stackCount}`;
            this.stackIndicator.classList.add('active');
        } else {
            this.stackIndicator.classList.remove('active');
        }
    }

    // ========================================================
    //  DRAW CARD ANIMATION
    // ========================================================

    async animateCardDraw(playerIndex, count = 1) {
        const drawRect = this.drawPileEl.getBoundingClientRect();
        const targetArea = this.playerAreas[playerIndex];
        const targetRect = targetArea.getBoundingClientRect();

        const tx = targetRect.left + targetRect.width / 2;
        const ty = targetRect.top + targetRect.height / 2;
        const sx = drawRect.left + drawRect.width / 2;
        const sy = drawRect.top + drawRect.height / 2;
        const dx = tx - sx;
        const dy = ty - sy;

        const isHuman = playerIndex === 0;
        const scale = isHuman ? 0.85 : 0.55;
        const rotations = [5, -15, 10, 15];
        const rot = rotations[playerIndex] || 0;

        const promises = [];
        for (let i = 0; i < Math.min(count, 8); i++) {
            promises.push(new Promise(resolve => {
                setTimeout(() => {
                    const cardEl = this._createCardBack(false);
                    cardEl.classList.add('card-fly');
                    cardEl.style.left = `${sx - 41}px`;
                    cardEl.style.top = `${sy - 62}px`;
                    cardEl.style.setProperty('--fly-x', `${dx + (Math.random() - 0.5) * 30}px`);
                    cardEl.style.setProperty('--fly-y', `${dy + (Math.random() - 0.5) * 20}px`);
                    cardEl.style.setProperty('--fly-rot', `${rot + (Math.random() - 0.5) * 20}deg`);
                    cardEl.style.setProperty('--fly-scale', `${scale}`);
                    cardEl.style.setProperty('--fly-duration', '0.45s');
                    document.body.appendChild(cardEl);
                    setTimeout(() => { cardEl.remove(); resolve(); }, 500);
                }, i * 180);
            }));
        }
        await Promise.all(promises);
    }

    // ========================================================
    //  ACTION CARD EFFECTS
    // ========================================================

    async showActionEffect(type, particles) {
        const overlay = document.getElementById('action-overlay');
        const icon = overlay.querySelector('.action-icon');
        const label = overlay.querySelector('.action-label');

        const effects = {
            skip: { icon: '⊘', label: 'ข้ามตา!', cls: 'action-skip' },
            reverse: { icon: '🔄', label: 'กลับทิศ!', cls: 'action-reverse' },
            draw2: { icon: '+2', label: 'จั่ว 2 ใบ!', cls: 'action-draw2' },
            wild4: { icon: '+4', label: 'จั่ว 4 ใบ!', cls: 'action-wild4' },
            uno: { icon: 'UNO!', label: '', cls: 'action-uno' },
        };

        const effect = effects[type];
        if (!effect) return;

        icon.textContent = effect.icon;
        label.textContent = effect.label;
        overlay.className = `${effect.cls}`;
        overlay.style.display = 'flex';

        if (type === 'draw2' || type === 'wild4' || type === 'skip') {
            this.screenShake();
        }

        if (particles) {
            setTimeout(() => {
                switch (type) {
                    case 'skip': particles.skipEffect(); break;
                    case 'reverse': particles.reverseEffect(); break;
                    case 'draw2': particles.draw2Effect(); break;
                    case 'wild4': particles.wild4Effect(); break;
                    case 'uno': particles.unoEffect(); break;
                }
            }, 200);
        }

        await this._delay(1500);
        overlay.classList.add('hidden');
        overlay.style.display = '';
    }

    screenShake() {
        const el = this.gameContainer;
        el.classList.remove('game-shake');
        void el.offsetWidth;
        el.classList.add('game-shake');
        setTimeout(() => el.classList.remove('game-shake'), 600);
    }

    // ========================================================
    //  PLAYER EMOJI REACTIONS
    // ========================================================

    tempAvatar(playerIndex, emoji, duration = 2200) {
        const area = this.playerAreas[playerIndex];
        if (!area) return;
        const avatar = area.querySelector('.player-avatar');
        if (!avatar) return;
        const original = avatar.textContent;
        avatar.textContent = emoji;
        avatar.style.transition = 'transform 0.2s';
        avatar.style.transform = 'scale(1.4)';
        setTimeout(() => { avatar.style.transform = 'scale(1)'; }, 300);
        setTimeout(() => { avatar.textContent = original; }, duration);
    }

    // ========================================================
    //  CHALLENGE WILD +4 MODAL
    // ========================================================

    showChallenge(playerName) {
        return new Promise(resolve => {
            const text = document.getElementById('challenge-text');
            text.textContent = `${playerName} เล่น Wild +4! ต้องการท้าประท้วงหรือไม่?`;
            this.challengeModal.classList.remove('hidden');

            const yesBtn = document.getElementById('challenge-yes');
            const noBtn = document.getElementById('challenge-no');

            const cleanup = () => {
                yesBtn.removeEventListener('click', onYes);
                noBtn.removeEventListener('click', onNo);
                this.challengeModal.classList.add('hidden');
            };

            const onYes = () => { cleanup(); resolve(true); };
            const onNo = () => { cleanup(); resolve(false); };

            yesBtn.addEventListener('click', onYes);
            noBtn.addEventListener('click', onNo);
        });
    }

    // ========================================================
    //  SCORE TABLE
    // ========================================================

    renderScoreTable(roundScores) {
        const table = document.getElementById('score-table');
        if (!table || !roundScores) return;
        table.innerHTML = '';

        for (const score of roundScores) {
            const row = document.createElement('div');
            row.className = `score-row${score.isWinner ? ' winner' : ''}`;

            const playerInfo = document.createElement('div');
            playerInfo.className = 'score-player';

            const av = document.createElement('span');
            av.className = 'score-player-avatar';
            av.textContent = score.avatar || '🤖';

            const name = document.createElement('span');
            name.className = 'score-player-name';
            name.textContent = score.name;

            playerInfo.appendChild(av);
            playerInfo.appendChild(name);

            const val = document.createElement('span');
            if (score.isWinner) {
                val.className = 'score-value';
                val.textContent = `+${score.earnedScore || 0}`;
            } else {
                val.className = 'score-value loser';
                val.textContent = `${score.handScore} คะแนนในมือ`;
            }

            row.appendChild(playerInfo);
            row.appendChild(val);
            table.appendChild(row);
        }
    }

    // ========================================================
    //  PROFILE & STATS DISPLAY
    // ========================================================

    updateProfileDisplay(profile) {
        const avatar = document.getElementById('profile-avatar-preview');
        const name = document.getElementById('profile-name-preview');
        if (avatar) avatar.textContent = profile.avatar || '😎';
        if (name) name.textContent = profile.name || 'คุณ';
    }

    updateStatsDisplay(stats) {
        const wins = document.getElementById('stat-wins');
        const losses = document.getElementById('stat-losses');
        const high = document.getElementById('stat-high');
        if (wins) wins.textContent = stats.wins || 0;
        if (losses) losses.textContent = stats.losses || 0;
        if (high) high.textContent = stats.highScore || 0;
    }

    // ========================================================
    //  SETTINGS MODAL
    // ========================================================

    showSettings(sfx) {
        this.settingsModal.classList.remove('hidden');

        const sfxToggle = document.getElementById('sfx-toggle');
        const sfxVol = document.getElementById('sfx-volume');
        const musicToggle = document.getElementById('music-toggle');
        const musicVol = document.getElementById('music-volume');
        const themeSelect = document.getElementById('theme-select');
        const closeBtn = document.getElementById('settings-close');

        sfxToggle.checked = sfx.enabled;
        sfxVol.value = sfx.volume * 100;
        musicToggle.checked = sfx.musicEnabled;
        musicVol.value = sfx.musicVolume * 100;
        themeSelect.value = this.getTheme();

        const onSfxToggle = () => { sfx.toggleSFX(); };
        const onSfxVol = () => { sfx.setVolume(sfxVol.value / 100); };
        const onMusicToggle = () => { sfx.toggleMusic(); };
        const onMusicVol = () => { sfx.setMusicVolume(musicVol.value / 100); };
        const onThemeChange = () => { this.setTheme(themeSelect.value); };
        const onClose = () => {
            sfxToggle.removeEventListener('change', onSfxToggle);
            sfxVol.removeEventListener('input', onSfxVol);
            musicToggle.removeEventListener('change', onMusicToggle);
            musicVol.removeEventListener('input', onMusicVol);
            themeSelect.removeEventListener('change', onThemeChange);
            closeBtn.removeEventListener('click', onClose);
            this.settingsModal.classList.add('hidden');
        };

        sfxToggle.addEventListener('change', onSfxToggle);
        sfxVol.addEventListener('input', onSfxVol);
        musicToggle.addEventListener('change', onMusicToggle);
        musicVol.addEventListener('input', onMusicVol);
        themeSelect.addEventListener('change', onThemeChange);
        closeBtn.addEventListener('click', onClose);
    }

    // ========================================================
    //  PROFILE MODAL
    // ========================================================

    showProfileEditor(currentProfile) {
        return new Promise(resolve => {
            this.profileModal.classList.remove('hidden');

            const nameInput = document.getElementById('profile-name-input');
            const saveBtn = document.getElementById('profile-save');
            const avatarOptions = this.profileModal.querySelectorAll('.avatar-option');

            nameInput.value = currentProfile.name || 'คุณ';
            let selectedAvatar = currentProfile.avatar || '😎';

            // Highlight current avatar
            avatarOptions.forEach(opt => {
                opt.classList.toggle('selected', opt.dataset.avatar === selectedAvatar);
            });

            const onAvatarClick = (e) => {
                selectedAvatar = e.target.dataset.avatar;
                avatarOptions.forEach(opt => {
                    opt.classList.toggle('selected', opt.dataset.avatar === selectedAvatar);
                });
            };

            const onSave = () => {
                avatarOptions.forEach(opt => opt.removeEventListener('click', onAvatarClick));
                saveBtn.removeEventListener('click', onSave);
                this.profileModal.classList.add('hidden');
                resolve({
                    name: nameInput.value.trim() || 'คุณ',
                    avatar: selectedAvatar,
                });
            };

            avatarOptions.forEach(opt => opt.addEventListener('click', onAvatarClick));
            saveBtn.addEventListener('click', onSave);
        });
    }

    // ========================================================
    //  MESSAGES & MODALS
    // ========================================================

    showMessage(text, duration = 1500) {
        return new Promise(resolve => {
            this.messageText.textContent = text;
            this.messageEl.classList.remove('hidden');
            this.messageEl.classList.add('show');
            setTimeout(() => {
                this.messageEl.classList.remove('show');
                this.messageEl.classList.add('hidden');
                resolve();
            }, duration);
        });
    }

    showColorPicker() {
        return new Promise(resolve => {
            this.colorModal.classList.remove('hidden');
            const buttons = this.colorModal.querySelectorAll('.color-btn');
            const handler = (e) => {
                const color = e.target.dataset.color;
                if (!color) return;
                buttons.forEach(b => b.removeEventListener('click', handler));
                this.colorModal.classList.add('hidden');
                resolve(color);
            };
            buttons.forEach(b => b.addEventListener('click', handler));
        });
    }

    showGameOver(winner, isHuman, roundScores) {
        const icon = document.getElementById('winner-icon');
        const text = document.getElementById('winner-text');
        const sub = document.getElementById('winner-subtitle');

        if (isHuman) {
            icon.textContent = '🏆';
            text.textContent = 'คุณชนะ!';
            sub.textContent = 'ยอดเยี่ยม! คุณทิ้งไพ่หมดมือแล้ว!';
            this.gameOverModal.classList.add('win');
        } else {
            icon.textContent = '😔';
            text.textContent = `${winner} ชนะ!`;
            sub.textContent = 'โชคดีกว่าในรอบหน้านะ!';
            this.gameOverModal.classList.remove('win');
        }

        // Render score table
        this.renderScoreTable(roundScores);

        // #16 Victory confetti + stats
        if (window.visualPolish) {
            window.visualPolish.spawnVictoryConfetti(isHuman);
            window.visualPolish.renderGameOverStats();
        }

        this.gameOverModal.classList.remove('hidden');
    }

    hideGameOver() { this.gameOverModal.classList.add('hidden'); }

    async animateCardPlay() { await this._delay(350); }

    showPassButton(show) {
        document.getElementById('pass-btn').classList.toggle('hidden', !show);
    }

    setDrawEnabled(enabled) {
        document.getElementById('draw-btn').disabled = !enabled;
    }

    setControlsEnabled(enabled) {
        document.getElementById('draw-btn').disabled = !enabled;
        document.getElementById('uno-btn').disabled = !enabled;
    }

    // ========================================================
    //  TURN TIMER — SVG Circular Countdown
    // ========================================================

    startTimer(seconds, onTimeout) {
        this.stopTimer();
        const timerEl = document.getElementById('turn-timer');
        const progress = timerEl.querySelector('.timer-progress');
        const text = timerEl.querySelector('.timer-text');
        const circumference = 2 * Math.PI * 20; // r=20

        timerEl.classList.remove('hidden');
        progress.classList.remove('urgent');
        text.classList.remove('urgent');

        let remaining = seconds;
        text.textContent = remaining;
        progress.style.strokeDashoffset = '0';

        this._timerInterval = setInterval(() => {
            remaining--;
            text.textContent = Math.max(0, remaining);

            const fraction = 1 - (remaining / seconds);
            progress.style.strokeDashoffset = `${circumference * fraction}`;

            if (remaining <= 5) {
                progress.classList.add('urgent');
                text.classList.add('urgent');
            }

            if (remaining <= 0) {
                this.stopTimer();
                if (onTimeout) onTimeout();
            }
        }, 1000);
    }

    stopTimer() {
        if (this._timerInterval) {
            clearInterval(this._timerInterval);
            this._timerInterval = null;
        }
        const timerEl = document.getElementById('turn-timer');
        if (timerEl) timerEl.classList.add('hidden');
    }

    // ========================================================
    //  CHAT BUBBLES — AI speech
    // ========================================================

    showChatBubble(playerIndex, text, duration = 2500) {
        if (!text) return;

        const bubble = document.getElementById('chat-bubble');
        const chatText = bubble.querySelector('.chat-text');
        chatText.textContent = text;

        // Position near the player area
        const area = this.playerAreas[playerIndex];
        if (!area) return;
        const rect = area.getBoundingClientRect();

        // Adjust position based on player location
        switch (playerIndex) {
            case 1: // left
                bubble.style.left = `${rect.right + 8}px`;
                bubble.style.top = `${rect.top + 10}px`;
                break;
            case 2: // top
                bubble.style.left = `${rect.left + rect.width / 2 - 60}px`;
                bubble.style.top = `${rect.bottom + 8}px`;
                break;
            case 3: // right
                bubble.style.left = `${rect.left - 190}px`;
                bubble.style.top = `${rect.top + 10}px`;
                break;
            default:
                bubble.style.left = `${rect.left}px`;
                bubble.style.top = `${rect.top - 50}px`;
        }

        bubble.classList.remove('hidden');
        // Force re-trigger animation
        bubble.style.animation = 'none';
        void bubble.offsetWidth;
        bubble.style.animation = '';

        // Clear previous timeout
        if (this._chatTimeout) clearTimeout(this._chatTimeout);
        this._chatTimeout = setTimeout(() => {
            bubble.classList.add('hidden');
        }, duration);
    }

    // ========================================================
    //  ACHIEVEMENT TOAST
    // ========================================================

    async showAchievement(achievement) {
        const toast = document.getElementById('achievement-toast');
        if (!toast) return;

        toast.querySelector('.ach-icon').textContent = achievement.icon;
        toast.querySelector('.ach-name').textContent = achievement.name;
        toast.querySelector('.ach-desc').textContent = achievement.desc;

        toast.classList.remove('hidden');
        // Trigger the slide-in
        await this._delay(50);
        toast.classList.add('show');

        // Keep visible for 3.5 seconds
        await this._delay(3500);
        toast.classList.remove('show');
        await this._delay(500);
        toast.classList.add('hidden');
    }

    async showAchievements(achievements) {
        for (const ach of achievements) {
            await this.showAchievement(ach);
            await this._delay(300);
        }
    }

    // ========================================================
    //  THEME SYSTEM
    // ========================================================

    setTheme(themeName) {
        if (themeName === 'dark') {
            document.documentElement.removeAttribute('data-theme');
        } else {
            document.documentElement.setAttribute('data-theme', themeName);
        }
        try { localStorage.setItem('uno_theme', themeName); } catch { /* ignore */ }
    }

    getTheme() {
        try { return localStorage.getItem('uno_theme') || 'dark'; } catch { return 'dark'; }
    }

    _delay(ms) { return new Promise(r => setTimeout(r, ms)); }
}
