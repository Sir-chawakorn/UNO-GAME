'use strict';

/**
 * UNO App Controller — Full Game Loop
 * Integrates: Stacking, UNO Penalty, Challenge +4, Scoring,
 * BGM, Settings, Profile, Draw Animation.
 */
class UnoApp {
    constructor() {
        this.game = new UnoGame();
        this.ui = new UnoUI();
        this.sfx = new SoundFX();
        this.isProcessing = false;
        this.drawnCardCanPlay = false;
        this.profile = UnoGame.getProfile();
        this.turnTime = 15; // seconds per turn

        this._initProfile();
        this._initStats();
        this._initTheme();
        this._bindEvents();
    }

    _initProfile() {
        this.ui.updateProfileDisplay(this.profile);
    }

    _initStats() {
        const stats = UnoGame.getStats();
        this.ui.updateStatsDisplay(stats);
        // #7 Animated stats counter
        if (window.startScreenFX) {
            window.startScreenFX.setStatTargets(stats);
        }
    }

    _initTheme() {
        const theme = this.ui.getTheme();
        this.ui.setTheme(theme);
    }

    _bindEvents() {
        // Start game
        document.getElementById('start-btn').addEventListener('click', () => {
            this.sfx.init();
            this.sfx.click();
            this.startGame();
        });

        // Draw card
        document.getElementById('draw-btn').addEventListener('click', () => {
            if (!this.isProcessing) {
                this.sfx.click();
                this.handleDraw();
            }
        });

        // UNO button
        document.getElementById('uno-btn').addEventListener('click', () => {
            if (!this.isProcessing) {
                this.sfx.unoCall();
                this.game.callUno(0);
                this.ui.showActionEffect('uno');
                this.ui.showMessage('🔴 UNO!', 1200);
                // #19 Announcer voice
                if (window.visualPolish) window.visualPolish.announce('uno');
            }
        });

        // Pass button
        document.getElementById('pass-btn').addEventListener('click', () => {
            if (!this.isProcessing) {
                this.sfx.click();
                this.handlePass();
            }
        });

        // Restart game
        document.getElementById('restart-btn').addEventListener('click', () => {
            this.sfx.click();
            this.ui.hideGameOver();
            this._initStats();
            this.startGame();
        });

        // Card click handler
        this.ui.onCardClick = (card) => {
            if (!this.isProcessing) this.handleCardPlay(card);
        };

        // Settings buttons
        document.getElementById('settings-btn').addEventListener('click', () => {
            this.sfx.init();
            this.sfx.click();
            this.ui.showSettings(this.sfx);
        });

        document.getElementById('ingame-settings-btn').addEventListener('click', () => {
            this.sfx.click();
            this.ui.showSettings(this.sfx);
        });

        // Profile button
        document.getElementById('edit-profile-btn').addEventListener('click', async () => {
            this.sfx.init();
            this.sfx.click();
            const result = await this.ui.showProfileEditor(this.profile);
            this.profile = result;
            UnoGame.saveProfile(result.name, result.avatar);
            this.ui.updateProfileDisplay(result);
            this.sfx.click();
        });

        // Sort button
        document.getElementById('sort-btn').addEventListener('click', () => {
            if (!this.isProcessing) {
                this.sfx.click();
                this.game.sortHand(0);
                this.updateUI();
            }
        });
    }

    startGame() {
        this.game.start(this.profile.name, this.profile.avatar);
        this.sfx.gameStart();
        // Cleanup start screen effects
        if (window.startScreenFX) {
            window.startScreenFX.destroy();
        }
        this.sfx.startBGM();
        this.ui.showGame();
        this.ui.showPassButton(false);
        this.drawnCardCanPlay = false;

        const state = this.game.getState();
        const topCard = state.topCard;
        if (['skip', 'reverse', 'draw2'].includes(topCard.value)) {
            setTimeout(() => {
                this._playActionSound(topCard.value);
                this.ui.showActionEffect(topCard.value);
            }, 600);
        }

        this.updateUI();

        if (state.currentPlayerIndex !== 0) {
            setTimeout(() => this.processAITurns(), 2000);
        } else {
            this._startTurnTimer();
        }
    }

    updateUI() {
        this.ui.render(this.game.getState());
    }

    // ========================================================
    //  HUMAN PLAYER ACTIONS
    // ========================================================

    async handleCardPlay(card) {
        this.isProcessing = true;
        this.ui.setControlsEnabled(false);
        this.ui.stopTimer();

        let chosenColor = null;
        if (card.color === 'wild') {
            this.sfx.click();
            chosenColor = await this.ui.showColorPicker();
            this.sfx.click();
        }

        const result = this.game.playCard(0, card.id, chosenColor);
        if (!result.success) {
            this.isProcessing = false;
            this.ui.setControlsEnabled(true);
            return;
        }

        this.sfx.cardPlay();
        this.ui.showPassButton(false);
        this.drawnCardCanPlay = false;
        this.updateUI();

        await this.ui.animateCardPlay();

        // Action card effect
        const actionType = this._getActionType(result.card);
        if (actionType) {
            this._playActionSound(actionType);
            await this.ui.showActionEffect(actionType);
        }

        // Stack sound
        if (result.stacked && this.game.stackCount > 2) {
            this.sfx.stackUp();
        }

        await this.ui.showMessage(this.game.lastAction, 1200);

        // UNO Penalty Check — did player forget to call UNO?
        const penaltyResult = this.game.checkUnoPenalty(0);
        if (penaltyResult.penalized) {
            this.sfx.penalty();
            await this.ui.animateCardDraw(0, 2);
            await this.ui.showMessage(penaltyResult.message, 2000);
            this.updateUI();
        }

        // Check win
        if (this.game.gameOver) {
            this.sfx.stopBGM();
            this.ui.stopTimer();
            if (this.game.winner.isHuman) {
                this.sfx.win();
            } else {
                this.sfx.lose();
            }
            this.ui.showGameOver(this.game.winner.name, this.game.winner.isHuman, this.game.roundScores);
            this.isProcessing = false;
            await this._checkAchievements();
            return;
        }

        // Proceed to AI turns
        this.updateUI();
        await this._delay(400);
        await this.processAITurns();
        this.isProcessing = false;
        this.ui.setControlsEnabled(true);
        this.sfx.yourTurn();
        this._startTurnTimer();
    }

    async handleDraw() {
        this.isProcessing = true;
        this.ui.stopTimer();

        const state = this.game.getState();

        // If stack is active, resolve it
        if (state.stackType) {
            const count = state.stackCount;
            this.sfx.stackResolve();

            const result = this.game.drawCard(0);
            this.updateUI();

            await this.ui.animateCardDraw(0, count);
            for (let i = 0; i < Math.min(count, 6); i++) {
                setTimeout(() => this.sfx.cardDraw(), i * 150);
            }

            await this.ui.showMessage(this.game.lastAction, 1500);
            this.updateUI();
            await this._delay(400);
            await this.processAITurns();
            this.isProcessing = false;
            this.sfx.yourTurn();
            this._startTurnTimer();
            return;
        }

        // Normal draw
        this.sfx.cardDraw();
        await this.ui.animateCardDraw(0, 1);

        const result = this.game.drawCard(0);
        if (!result.success) {
            this.isProcessing = false;
            return;
        }

        this.updateUI();
        await this.ui.showMessage(this.game.lastAction, 800);

        if (result.canPlayDrawn) {
            this.drawnCardCanPlay = true;
            this.ui.showPassButton(true);
            this.isProcessing = false;
        } else {
            this.drawnCardCanPlay = false;
            this.ui.showPassButton(false);
            this.updateUI();
            await this._delay(400);
            await this.processAITurns();
            this.isProcessing = false;
            this.sfx.yourTurn();
            this._startTurnTimer();
        }
    }

    async handlePass() {
        this.isProcessing = true;
        this.sfx.click();
        this.ui.stopTimer();
        this.game.passTurn(0);
        this.drawnCardCanPlay = false;
        this.ui.showPassButton(false);
        this.updateUI();

        await this._delay(400);
        await this.processAITurns();
        this.isProcessing = false;
        this.sfx.yourTurn();
        this._startTurnTimer();
    }

    // ========================================================
    //  AI TURN PROCESSING
    // ========================================================

    async processAITurns() {
        while (this.game.currentPlayerIndex !== 0 && !this.game.gameOver) {
            const playerIndex = this.game.currentPlayerIndex;
            this.updateUI();
            await this._delay(700 + Math.random() * 400);

            // Check if AI needs to resolve Wild +4 challenge first
            if (this.game.lastWild4CanChallenge && playerIndex === this.game.currentPlayerIndex) {
                // AI decides whether to challenge
                if (UnoAI.shouldChallenge(this.game, playerIndex)) {
                    this.sfx.challenge();
                    await this.ui.showMessage(`${this.game.players[playerIndex].name} ท้าประท้วง Wild +4!`, 1500);

                    const challengeResult = this.game.challengeWild4(playerIndex);

                    if (challengeResult.challengeSuccess) {
                        this.sfx.challengeSuccess();
                        this.ui.tempAvatar(challengeResult.targetPlayer, '😱', 2500);
                        await this.ui.animateCardDraw(challengeResult.targetPlayer, 4);
                    } else {
                        this.sfx.challengeFail();
                        this.ui.tempAvatar(playerIndex, '😤', 2500);
                        await this.ui.animateCardDraw(challengeResult.targetPlayer, 6);
                    }

                    await this.ui.showMessage(challengeResult.message, 2000);
                    this.updateUI();
                    continue;
                } else {
                    // AI doesn't challenge — clear the flag
                    this.game.lastWild4CanChallenge = false;
                }
            }

            // AI calls UNO before playing
            if (UnoAI.shouldCallUno(this.game, playerIndex)) {
                this.game.callUno(playerIndex);
                this.sfx.unoCall();
                this.ui.tempAvatar(playerIndex, '🔴', 1500);
                await this.ui.showMessage(`${this.game.players[playerIndex].name} ตะโกน UNO!`, 1000);
            }

            const decision = UnoAI.chooseCard(this.game, playerIndex);

            if (decision) {
                const result = this.game.playCard(playerIndex, decision.cardId, decision.chosenColor);
                if (result.success) {
                    this.sfx.cardPlay();
                    this.updateUI();
                    await this.ui.animateCardPlay();

                    const actionType = this._getActionType(result.card);
                    if (actionType) {
                        this._playActionSound(actionType);
                        await this.ui.showActionEffect(actionType);
                        // AI chat — action card
                        const chatMsg = UnoAI.getChatMessage('playAction');
                        this.ui.showChatBubble(playerIndex, chatMsg);
                    } else {
                        // AI chat — normal play
                        const chatMsg = UnoAI.getChatMessage('playCard');
                        this.ui.showChatBubble(playerIndex, chatMsg);
                    }

                    if (result.stacked && this.game.stackCount > 2) {
                        this.sfx.stackUp();
                    }

                    await this.ui.showMessage(this.game.lastAction, 1000);

                    // Check UNO penalty for AI
                    const penaltyResult = this.game.checkUnoPenalty(playerIndex);
                    if (penaltyResult.penalized) {
                        this.sfx.penalty();
                        this.ui.tempAvatar(playerIndex, '😰', 2000);
                        await this.ui.animateCardDraw(playerIndex, 2);
                        await this.ui.showMessage(penaltyResult.message, 1500);
                        this.updateUI();
                    }

                    // Wild +4 challenge for human player
                    if (result.card.value === 'wild4' && this.game.lastWild4CanChallenge &&
                        this.game.currentPlayerIndex === 0) {
                        // Ask human if they want to challenge
                        const wantsChallenge = await this.ui.showChallenge(this.game.players[playerIndex].name);

                        if (wantsChallenge) {
                            this.sfx.challenge();
                            const challengeResult = this.game.challengeWild4(0);

                            if (challengeResult.challengeSuccess) {
                                this.sfx.challengeSuccess();
                                this.ui.tempAvatar(challengeResult.targetPlayer, '😱', 2500);
                                await this.ui.animateCardDraw(challengeResult.targetPlayer, 4);
                            } else {
                                this.sfx.challengeFail();
                                this.ui.tempAvatar(0, '😤', 2500);
                                await this.ui.animateCardDraw(challengeResult.targetPlayer, 6);
                            }

                            await this.ui.showMessage(challengeResult.message, 2000);
                            this.updateUI();
                        } else {
                            this.game.lastWild4CanChallenge = false;
                        }
                    }

                    if (this.game.gameOver) {
                        this.sfx.stopBGM();
                        this.ui.stopTimer();
                        if (this.game.winner.isHuman) {
                            this.sfx.win();
                        } else {
                            this.sfx.lose();
                        }
                        this.ui.showGameOver(this.game.winner.name, this.game.winner.isHuman, this.game.roundScores);
                        await this._checkAchievements();
                        return;
                    }
                }
            } else {
                // AI cannot play or chose not to stack
                if (this.game.stackType) {
                    const count = this.game.stackCount;
                    this.sfx.stackResolve();
                    this.game.drawCard(playerIndex);
                    this.updateUI();

                    // AI chat — forced draw
                    const chatMsg = UnoAI.getChatMessage('getHit');
                    this.ui.showChatBubble(playerIndex, chatMsg);

                    await this.ui.animateCardDraw(playerIndex, count);
                    for (let i = 0; i < Math.min(count, 6); i++) {
                        setTimeout(() => this.sfx.cardDraw(), i * 150);
                    }
                    await this.ui.showMessage(this.game.lastAction, 1200);
                } else {
                    this.sfx.cardDraw();
                    await this.ui.animateCardDraw(playerIndex, 1);

                    // AI chat — drawing
                    const chatMsg = UnoAI.getChatMessage('drawCard');
                    this.ui.showChatBubble(playerIndex, chatMsg);
                    const drawResult = this.game.drawCard(playerIndex);
                    this.updateUI();

                    if (drawResult.success && drawResult.canPlayDrawn) {
                        await this._delay(400);
                        const card = drawResult.drawnCard;
                        let color = null;
                        if (card.color === 'wild') {
                            color = UnoAI._chooseBestColor(this.game.players[playerIndex].hand);
                        }
                        const playResult = this.game.playCard(playerIndex, card.id, color);
                        if (playResult.success) {
                            this.sfx.cardPlay();
                            this.updateUI();
                            await this.ui.animateCardPlay();

                            const actionType = this._getActionType(playResult.card);
                            if (actionType) {
                                this._playActionSound(actionType);
                                await this.ui.showActionEffect(actionType);
                            }

                            if (playResult.stacked && this.game.stackCount > 2) {
                                this.sfx.stackUp();
                            }

                            await this.ui.showMessage(this.game.lastAction, 1000);

                            if (this.game.gameOver) {
                                this.sfx.stopBGM();
                                if (this.game.winner.isHuman) {
                                    this.sfx.win();
                                } else {
                                    this.sfx.lose();
                                }
                                this.ui.showGameOver(this.game.winner.name, this.game.winner.isHuman, this.game.roundScores);
                                return;
                            }
                        }
                    } else {
                        await this.ui.showMessage(this.game.lastAction, 800);
                    }
                }
            }

            this.updateUI();
            await this._delay(300);
        }

        this.updateUI();
    }

    // ========================================================
    //  HELPERS
    // ========================================================

    _getActionType(card) {
        if (card.value === 'skip') return 'skip';
        if (card.value === 'reverse') return 'reverse';
        if (card.value === 'draw2') return 'draw2';
        if (card.value === 'wild4') return 'wild4';
        return null;
    }

    _playActionSound(type) {
        switch (type) {
            case 'skip': this.sfx.skip(); break;
            case 'reverse': this.sfx.reverse(); break;
            case 'draw2': this.sfx.drawTwo(); break;
            case 'wild4': this.sfx.wildFour(); break;
        }
        // #19 Announcer voice
        if (window.visualPolish) {
            window.visualPolish.announce(type);
        }
    }

    // ========================================================
    //  TURN TIMER
    // ========================================================

    _startTurnTimer() {
        if (this.game.gameOver || this.game.currentPlayerIndex !== 0) return;
        this.ui.startTimer(this.turnTime, () => {
            // Auto-draw on timeout
            if (!this.isProcessing) {
                this.sfx.click();
                this.handleDraw();
            }
        });
    }

    // ========================================================
    //  ACHIEVEMENTS — Check after game over
    // ========================================================

    async _checkAchievements() {
        const stats = UnoGame.getStats();
        const newAchievements = UnoGame.checkAchievements(stats);
        if (newAchievements.length > 0) {
            this.sfx.win();
            await this.ui.showAchievements(newAchievements);
        }
    }

    _delay(ms) { return new Promise(r => setTimeout(r, ms)); }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    window.app = new UnoApp();
});
