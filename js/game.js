'use strict';

/**
 * UNO Card Game - Core Game Logic
 * Handles deck, rules, turns, stacking, UNO penalty, challenge +4, scoring.
 */

const COLORS = ['red', 'blue', 'green', 'yellow'];
const ACTION_VALUES = ['skip', 'reverse', 'draw2'];

/** Card point values for scoring */
const CARD_POINTS = {
  '0': 0, '1': 1, '2': 2, '3': 3, '4': 4,
  '5': 5, '6': 6, '7': 7, '8': 8, '9': 9,
  'skip': 20, 'reverse': 20, 'draw2': 20,
  'wild': 50, 'wild4': 50,
};

class UnoGame {
  constructor() {
    this.reset();
  }

  reset() {
    this.players = [];
    this.deck = [];
    this.discardPile = [];
    this.currentPlayerIndex = 0;
    this.direction = 1;
    this.currentColor = null;
    this.gameOver = false;
    this.winner = null;
    this.lastAction = '';
    this._idCounter = 0;

    // Stacking
    this.stackCount = 0;
    this.stackType = null;

    // UNO penalty
    this.unoCalledBy = new Set();
    this.pendingUnoPenalty = null; // { playerIndex, checked: false }

    // Challenge Wild +4
    this.lastWild4Player = null;     // index of player who played wild4
    this.lastWild4CanChallenge = false;
    this.lastWild4PrevColor = null;  // color before wild4 was played

    // Score
    this.roundScores = [];   // scores for this round
  }

  _nextId() { return ++this._idCounter; }

  createDeck() {
    const deck = [];
    for (const color of COLORS) {
      deck.push({ id: this._nextId(), color, value: '0' });
      for (let n = 1; n <= 9; n++) {
        deck.push({ id: this._nextId(), color, value: String(n) });
        deck.push({ id: this._nextId(), color, value: String(n) });
      }
      for (const action of ACTION_VALUES) {
        deck.push({ id: this._nextId(), color, value: action });
        deck.push({ id: this._nextId(), color, value: action });
      }
    }
    for (let i = 0; i < 4; i++) {
      deck.push({ id: this._nextId(), color: 'wild', value: 'wild' });
      deck.push({ id: this._nextId(), color: 'wild', value: 'wild4' });
    }
    return deck;
  }

  shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  start(playerName = 'คุณ', playerAvatar = '😎') {
    this.reset();
    this.players = [
      { name: playerName, hand: [], isHuman: true, avatar: playerAvatar },
      { name: 'บอท 1', hand: [], isHuman: false, avatar: '🤖' },
      { name: 'บอท 2', hand: [], isHuman: false, avatar: '🤖' },
      { name: 'บอท 3', hand: [], isHuman: false, avatar: '🤖' },
    ];
    this.deck = this.shuffle(this.createDeck());

    // Deal 7 cards
    for (let i = 0; i < 7; i++) {
      for (const player of this.players) {
        player.hand.push(this.deck.pop());
      }
    }

    // Flip first card
    let firstCard = this.deck.pop();
    while (firstCard.value === 'wild4') {
      this.deck.unshift(firstCard);
      this.shuffle(this.deck);
      firstCard = this.deck.pop();
    }
    this.discardPile.push(firstCard);

    if (firstCard.color === 'wild') {
      this.currentColor = COLORS[Math.floor(Math.random() * 4)];
    } else {
      this.currentColor = firstCard.color;
    }

    // First card effects
    if (firstCard.value === 'skip') {
      this.lastAction = `${this.players[0].name} ถูกข้าม!`;
      this.advancePlayer();
    } else if (firstCard.value === 'reverse') {
      this.direction = -1;
      this.lastAction = '🔄 กลับทิศทาง!';
    } else if (firstCard.value === 'draw2') {
      this.stackCount = 2;
      this.stackType = 'draw2';
      this.lastAction = '⚡ จั่ว +2 สะสม!';
    } else if (firstCard.value === 'wild') {
      this.lastAction = `สีเริ่มต้น: ${this.currentColor}`;
    }

    return this.getState();
  }

  getTopCard() { return this.discardPile[this.discardPile.length - 1]; }

  canPlay(card) {
    if (this.stackType) {
      if (this.stackType === 'draw2') return card.value === 'draw2' || card.value === 'wild4';
      if (this.stackType === 'wild4') return card.value === 'wild4';
    }
    if (card.color === 'wild') return true;
    if (card.color === this.currentColor) return true;
    if (card.value === this.getTopCard().value) return true;
    return false;
  }

  getPlayableCards(playerIndex) {
    return this.players[playerIndex].hand.filter(c => this.canPlay(c));
  }

  canStack(playerIndex) {
    if (!this.stackType) return false;
    return this.getPlayableCards(playerIndex).length > 0;
  }

  _drawCards(playerIndex, count = 1) {
    const drawn = [];
    for (let i = 0; i < count; i++) {
      if (this.deck.length === 0) this._reshuffleDeck();
      if (this.deck.length === 0) break;
      const card = this.deck.pop();
      this.players[playerIndex].hand.push(card);
      drawn.push(card);
    }
    return drawn;
  }

  resolveStack(playerIndex) {
    const count = this.stackCount;
    const drawn = this._drawCards(playerIndex, count);
    this.lastAction = `💥 ${this.players[playerIndex].name} จั่ว ${count} ใบ!`;
    this.stackCount = 0;
    this.stackType = null;
    this.advancePlayer();
    return { success: true, drawn, count };
  }

  _reshuffleDeck() {
    if (this.discardPile.length <= 1) return;
    const topCard = this.discardPile.pop();
    this.deck = this.shuffle([...this.discardPile]);
    this.discardPile = [topCard];
  }

  advancePlayer() {
    this.currentPlayerIndex = ((this.currentPlayerIndex + this.direction) % 4 + 4) % 4;
  }

  // ========================================================
  //  UNO PENALTY SYSTEM
  // ========================================================

  /** Player calls UNO when they have 1 card */
  callUno(playerIndex) {
    const player = this.players[playerIndex];
    if (player.hand.length <= 2) {
      this.unoCalledBy.add(playerIndex);
      return { success: true, message: `${player.name} ตะโกน UNO!` };
    }
    return { success: false, message: 'มีไพ่มากกว่า 2 ใบ!' };
  }

  /**
   * Check UNO penalty after a card is played.
   * If a player has 1 card left but didn't call UNO, they get penalized.
   * @returns {{ penalized: boolean, playerIndex?: number, drawn?: Array }}
   */
  checkUnoPenalty(playerIndex) {
    const player = this.players[playerIndex];
    if (player.hand.length === 1 && !this.unoCalledBy.has(playerIndex)) {
      // Penalty! Draw 2 cards
      const drawn = this._drawCards(playerIndex, 2);
      this.unoCalledBy.delete(playerIndex);
      return { penalized: true, playerIndex, drawn, message: `⚠️ ${player.name} ลืมตะโกน UNO! จั่ว 2 ใบ!` };
    }
    this.unoCalledBy.delete(playerIndex);
    return { penalized: false };
  }

  // ========================================================
  //  CHALLENGE WILD +4
  // ========================================================

  /**
   * Challenge the last Wild +4 play.
   * If the challenger is right (player had a playable card), the +4 player draws instead.
   * If wrong, the challenger draws 6 (4 + 2 penalty).
   * @returns {{ challengeSuccess: boolean, drawn: Array, message: string }}
   */
  challengeWild4(challengerIndex) {
    if (!this.lastWild4CanChallenge) {
      return { challengeSuccess: false, drawn: [], message: 'ไม่สามารถท้าได้' };
    }

    const wild4Player = this.lastWild4Player;
    const prevColor = this.lastWild4PrevColor;
    const player = this.players[wild4Player];

    // Check if the wild4 player had a card of the previous color
    const hadPlayableColor = player.hand.some(c =>
      c.color === prevColor && c.color !== 'wild'
    );

    this.lastWild4CanChallenge = false;

    if (hadPlayableColor) {
      // Challenge successful! Wild4 player draws 4 instead
      const drawn = this._drawCards(wild4Player, 4);
      // Clear the stack since penalty is redirected
      this.stackCount = 0;
      this.stackType = null;
      return {
        challengeSuccess: true,
        targetPlayer: wild4Player,
        drawn,
        message: `✅ ท้าสำเร็จ! ${player.name} มีไพ่สี${prevColor} — จั่ว 4 ใบ!`
      };
    } else {
      // Challenge failed! Challenger draws 6 (4 + 2 penalty)
      const drawn = this._drawCards(challengerIndex, 6);
      this.stackCount = 0;
      this.stackType = null;
      this.advancePlayer();
      return {
        challengeSuccess: false,
        targetPlayer: challengerIndex,
        drawn,
        message: `❌ ท้าไม่สำเร็จ! ${this.players[challengerIndex].name} จั่ว 6 ใบ!`
      };
    }
  }

  // ========================================================
  //  PLAY CARD (with UNO + Challenge support)
  // ========================================================

  playCard(playerIndex, cardId, chosenColor = null) {
    if (this.gameOver) return { success: false, message: 'Game is over' };
    if (playerIndex !== this.currentPlayerIndex) return { success: false, message: 'Not your turn' };

    const player = this.players[playerIndex];
    const cardIdx = player.hand.findIndex(c => c.id === cardId);
    if (cardIdx === -1) return { success: false, message: 'Card not in hand' };

    const card = player.hand[cardIdx];
    if (!this.canPlay(card)) return { success: false, message: 'Cannot play this card' };

    // Clear previous challenge state
    this.lastWild4CanChallenge = false;

    // Remove card from hand and add to discard
    player.hand.splice(cardIdx, 1);
    this.discardPile.push(card);

    // Save previous color for challenge
    const prevColor = this.currentColor;

    // Update current color
    this.currentColor = card.color === 'wild' ? (chosenColor || 'red') : card.color;

    this.lastAction = `${player.name} เล่น ${this._cardLabel(card)}`;

    // Apply effects
    const stacked = this._applyEffect(card);

    // Set up Wild +4 challenge (if not stacking on top of existing stack)
    if (card.value === 'wild4') {
      this.lastWild4Player = playerIndex;
      this.lastWild4PrevColor = prevColor;
      this.lastWild4CanChallenge = true;
    }

    // Check win
    if (player.hand.length === 0) {
      this.gameOver = true;
      this.winner = player;
      this.lastAction = `🎉 ${player.name} ชนะเกม!`;
      this._calculateScores();
    }

    return { success: true, card, message: this.lastAction, stacked };
  }

  _applyEffect(card) {
    let stacked = false;

    switch (card.value) {
      case 'skip':
        this.advancePlayer();
        this.lastAction += ` — ${this.players[this.currentPlayerIndex].name} ถูกข้าม!`;
        this.advancePlayer();
        break;

      case 'reverse':
        this.direction *= -1;
        this.lastAction += ' — กลับทิศทาง!';
        this.advancePlayer();
        break;

      case 'draw2':
        this.stackCount += 2;
        this.stackType = this.stackType === 'wild4' ? 'wild4' : 'draw2';
        stacked = true;
        if (this.stackCount > 2) {
          this.lastAction += ` — ⚡ ซ้อน! รวมจั่ว ${this.stackCount} ใบ!`;
        } else {
          this.lastAction += ` — จั่ว +${this.stackCount}!`;
        }
        this.advancePlayer();
        break;

      case 'wild4':
        this.stackCount += 4;
        this.stackType = 'wild4';
        stacked = true;
        if (this.stackCount > 4) {
          this.lastAction += ` — ⚡ ซ้อน! รวมจั่ว ${this.stackCount} ใบ!`;
        } else {
          this.lastAction += ` — จั่ว +${this.stackCount}!`;
        }
        this.advancePlayer();
        break;

      default:
        this.advancePlayer();
        break;
    }

    return stacked;
  }

  drawCard(playerIndex) {
    if (this.gameOver) return { success: false };
    if (playerIndex !== this.currentPlayerIndex) return { success: false };

    if (this.stackType) {
      const result = this.resolveStack(playerIndex);
      return { success: true, drawnCard: null, canPlayDrawn: false, stackResolved: result };
    }

    const drawn = this._drawCards(playerIndex, 1);
    if (drawn.length === 0) {
      this.advancePlayer();
      return { success: true, drawnCard: null, canPlayDrawn: false };
    }

    const drawnCard = drawn[0];
    this.lastAction = `${this.players[playerIndex].name} จั่วไพ่`;

    if (this.canPlay(drawnCard)) {
      return { success: true, drawnCard, canPlayDrawn: true };
    } else {
      this.advancePlayer();
      return { success: true, drawnCard, canPlayDrawn: false };
    }
  }

  passTurn(playerIndex) {
    if (playerIndex !== this.currentPlayerIndex) return;
    this.lastAction = `${this.players[playerIndex].name} ข้ามตา`;
    this.advancePlayer();
  }

  // ========================================================
  //  SCORING SYSTEM
  // ========================================================

  /** Calculate scores when a player wins. Winner gets points from all other hands. */
  _calculateScores() {
    if (!this.winner) return;

    let winnerScore = 0;
    this.roundScores = this.players.map((player, i) => {
      let handScore = 0;
      for (const card of player.hand) {
        handScore += CARD_POINTS[card.value] || 0;
      }
      if (player !== this.winner) {
        winnerScore += handScore;
      }
      return {
        name: player.name,
        avatar: player.avatar,
        handScore,
        isWinner: player === this.winner,
      };
    });

    // Set winner's score
    const winnerEntry = this.roundScores.find(s => s.isWinner);
    if (winnerEntry) winnerEntry.earnedScore = winnerScore;

    // Save to localStorage
    this._saveStats(winnerScore);
    this._updateStreaks();
  }

  /** Save game stats to localStorage */
  _saveStats(winnerScore) {
    try {
      const stats = JSON.parse(localStorage.getItem('uno_stats') || '{}');
      if (!stats.totalGames) stats.totalGames = 0;
      if (!stats.wins) stats.wins = 0;
      if (!stats.losses) stats.losses = 0;
      if (!stats.totalScore) stats.totalScore = 0;
      if (!stats.highScore) stats.highScore = 0;
      if (!stats.history) stats.history = [];

      stats.totalGames++;
      if (this.winner.isHuman) {
        stats.wins++;
        stats.totalScore += winnerScore;
        if (winnerScore > stats.highScore) stats.highScore = winnerScore;
      } else {
        stats.losses++;
      }

      stats.history.unshift({
        date: new Date().toISOString(),
        winner: this.winner.name,
        score: winnerScore,
        won: this.winner.isHuman,
      });
      // Keep last 50 games
      if (stats.history.length > 50) stats.history = stats.history.slice(0, 50);

      localStorage.setItem('uno_stats', JSON.stringify(stats));
    } catch (e) { /* ignore storage errors */ }
  }

  /** Get saved player stats */
  static getStats() {
    try {
      return JSON.parse(localStorage.getItem('uno_stats') || '{}');
    } catch { return {}; }
  }

  /** Get saved player profile */
  static getProfile() {
    try {
      return JSON.parse(localStorage.getItem('uno_profile') || '{"name":"คุณ","avatar":"😎"}');
    } catch { return { name: 'คุณ', avatar: '😎' }; }
  }

  /** Save player profile */
  static saveProfile(name, avatar) {
    try {
      localStorage.setItem('uno_profile', JSON.stringify({ name, avatar }));
    } catch { /* ignore */ }
  }

  _cardLabel(card) {
    const labels = { skip: 'Skip', reverse: 'Reverse', draw2: '+2', wild: 'Wild', wild4: 'Wild +4' };
    return labels[card.value] || card.value;
  }

  static getCardSymbol(value) {
    const symbols = { skip: '⊘', reverse: '⇄', draw2: '+2', wild: 'W', wild4: '+4' };
    return symbols[value] || value;
  }

  // ========================================================
  //  HAND SORT
  // ========================================================

  /** Sort a player's hand by color then value */
  sortHand(playerIndex) {
    const colorOrder = { red: 0, blue: 1, green: 2, yellow: 3, wild: 4 };
    const valueOrder = {
      '0': 0, '1': 1, '2': 2, '3': 3, '4': 4, '5': 5,
      '6': 6, '7': 7, '8': 8, '9': 9,
      'skip': 10, 'reverse': 11, 'draw2': 12,
      'wild': 13, 'wild4': 14,
    };
    this.players[playerIndex].hand.sort((a, b) => {
      const ca = colorOrder[a.color] ?? 9;
      const cb = colorOrder[b.color] ?? 9;
      if (ca !== cb) return ca - cb;
      const va = valueOrder[a.value] ?? 99;
      const vb = valueOrder[b.value] ?? 99;
      return va - vb;
    });
  }

  // ========================================================
  //  ACHIEVEMENT SYSTEM
  // ========================================================

  static ACHIEVEMENTS = [
    { id: 'first_win', icon: '🏅', name: 'ชนะครั้งแรก', desc: 'ชนะเกมครั้งแรก', check: s => s.wins >= 1 },
    { id: 'win_5', icon: '🏆', name: 'แชมป์มือใหม่', desc: 'ชนะ 5 เกม', check: s => s.wins >= 5 },
    { id: 'win_10', icon: '👑', name: 'ราชา UNO', desc: 'ชนะ 10 เกม', check: s => s.wins >= 10 },
    { id: 'win_25', icon: '💎', name: 'ตำนาน', desc: 'ชนะ 25 เกม', check: s => s.wins >= 25 },
    { id: 'score_100', icon: '💯', name: 'หลักร้อย', desc: 'ได้คะแนน 100+ ในเกมเดียว', check: s => s.highScore >= 100 },
    { id: 'score_200', icon: '🔥', name: 'ร้อนแรง!', desc: 'ได้คะแนน 200+ ในเกมเดียว', check: s => s.highScore >= 200 },
    { id: 'games_10', icon: '🎮', name: 'นักเล่นตัวยง', desc: 'เล่น 10 เกม', check: s => s.totalGames >= 10 },
    { id: 'games_50', icon: '🎯', name: 'เล่นไม่เลิก', desc: 'เล่น 50 เกม', check: s => s.totalGames >= 50 },
    { id: 'streak_3', icon: '⚡', name: 'ชนะ 3 ติด', desc: 'ชนะติดต่อกัน 3 เกม', check: s => (s.winStreak || 0) >= 3 },
    { id: 'comeback', icon: '🦅', name: 'กลับมาสู้', desc: 'ชนะหลังแพ้ 3 ติด', check: s => s.comebackWin === true },
  ];

  /** Check which achievements are newly unlocked */
  static checkAchievements(stats) {
    try {
      const unlocked = JSON.parse(localStorage.getItem('uno_achievements') || '[]');
      const newlyUnlocked = [];

      for (const ach of UnoGame.ACHIEVEMENTS) {
        if (!unlocked.includes(ach.id) && ach.check(stats)) {
          newlyUnlocked.push(ach);
          unlocked.push(ach.id);
        }
      }

      localStorage.setItem('uno_achievements', JSON.stringify(unlocked));
      return newlyUnlocked;
    } catch { return []; }
  }

  /** Get all achievements with unlock status */
  static getAllAchievements() {
    try {
      const unlocked = JSON.parse(localStorage.getItem('uno_achievements') || '[]');
      return UnoGame.ACHIEVEMENTS.map(a => ({
        ...a,
        unlocked: unlocked.includes(a.id),
      }));
    } catch { return []; }
  }

  /** Update streak tracking in stats */
  _updateStreaks() {
    try {
      const stats = JSON.parse(localStorage.getItem('uno_stats') || '{}');
      if (!stats.winStreak) stats.winStreak = 0;
      if (!stats.lossStreak) stats.lossStreak = 0;

      if (this.winner && this.winner.isHuman) {
        stats.winStreak = (stats.winStreak || 0) + 1;
        if (stats.lossStreak >= 3) stats.comebackWin = true;
        stats.lossStreak = 0;
      } else {
        stats.lossStreak = (stats.lossStreak || 0) + 1;
        stats.winStreak = 0;
      }

      localStorage.setItem('uno_stats', JSON.stringify(stats));
    } catch { /* ignore */ }
  }

  getState() {
    const recentCount = Math.min(5, this.discardPile.length);
    const recentDiscards = this.discardPile.slice(-recentCount);

    return {
      players: this.players.map((p, i) => ({
        name: p.name,
        hand: p.hand,
        handCount: p.hand.length,
        isHuman: p.isHuman,
        avatar: p.avatar,
        isCurrent: i === this.currentPlayerIndex,
      })),
      topCard: this.getTopCard(),
      recentDiscards,
      currentColor: this.currentColor,
      direction: this.direction,
      currentPlayerIndex: this.currentPlayerIndex,
      gameOver: this.gameOver,
      winner: this.winner,
      lastAction: this.lastAction,
      deckCount: this.deck.length,
      stackCount: this.stackCount,
      stackType: this.stackType,
      canChallenge: this.lastWild4CanChallenge,
      roundScores: this.roundScores,
    };
  }
}

