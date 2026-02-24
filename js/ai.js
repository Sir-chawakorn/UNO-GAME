'use strict';

/**
 * UNO AI Player Logic
 * Strategic AI: prioritizes action cards, handles stacking, challenges +4, and calls UNO.
 */
class UnoAI {
    /**
     * Choose the best card to play from the AI's hand.
     * @param {UnoGame} game
     * @param {number} playerIndex
     * @returns {{ cardId: number, chosenColor: string|null } | null}
     */
    static chooseCard(game, playerIndex) {
        const playable = game.getPlayableCards(playerIndex);
        if (playable.length === 0) return null;

        // If stack is active, try to stack
        if (game.stackType) {
            if (Math.random() < 0.7 || playable.length > 1) {
                const sorted = [...playable].sort((a, b) => {
                    if (a.value === 'draw2' && b.value === 'wild4') return -1;
                    if (a.value === 'wild4' && b.value === 'draw2') return 1;
                    return 0;
                });
                const card = sorted[0];
                let chosenColor = null;
                if (card.color === 'wild') {
                    chosenColor = UnoAI._chooseBestColor(game.players[playerIndex].hand);
                }
                return { cardId: card.id, chosenColor };
            }
            return null;
        }

        // Normal play: sort by priority
        const sorted = [...playable].sort((a, b) => {
            return UnoAI._cardPriority(a) - UnoAI._cardPriority(b);
        });

        const card = sorted[0];
        let chosenColor = null;

        if (card.color === 'wild') {
            chosenColor = UnoAI._chooseBestColor(game.players[playerIndex].hand);
        }

        return { cardId: card.id, chosenColor };
    }

    /**
     * Decide whether AI should challenge a Wild +4.
     * AI challenges if it has many cards (nothing to lose) or randomly.
     */
    static shouldChallenge(game, playerIndex) {
        if (!game.lastWild4CanChallenge) return false;

        const hand = game.players[playerIndex].hand;
        // Higher chance to challenge if AI has many cards (desperation)
        if (hand.length >= 8) return Math.random() < 0.6;
        if (hand.length >= 5) return Math.random() < 0.35;
        return Math.random() < 0.15;
    }

    /**
     * Decide if AI should call UNO when they have 2 cards and are about to play one.
     * AI has a small chance of "forgetting" (for gameplay variety).
     */
    static shouldCallUno(game, playerIndex) {
        const hand = game.players[playerIndex].hand;
        if (hand.length === 2) {
            // 85% chance AI remembers to call UNO
            return Math.random() < 0.85;
        }
        return false;
    }

    static _cardPriority(card) {
        switch (card.value) {
            case 'draw2': return 1;
            case 'skip': return 2;
            case 'reverse': return 3;
            default:
                if (card.color === 'wild') {
                    return card.value === 'wild4' ? 10 : 9;
                }
                return 5;
        }
    }

    static _chooseBestColor(hand) {
        const counts = { red: 0, blue: 0, green: 0, yellow: 0 };
        for (const card of hand) {
            if (card.color !== 'wild') counts[card.color]++;
        }
        let bestColor = 'red';
        let maxCount = 0;
        for (const [color, count] of Object.entries(counts)) {
            if (count > maxCount) {
                maxCount = count;
                bestColor = color;
            }
        }
        return bestColor;
    }

    // ========================================================
    //  AI CHAT BUBBLES — Contextual comments
    // ========================================================

    static CHAT_MESSAGES = {
        playCard: [
            'ไปเลย! 😄', 'รับไปเลย~', 'ง่ายจัง!', '😏 เล่นยังไง?',
            'ตาฉัน~', 'ได้เลย!', 'ฮ่าๆ', '🎵', 'เอาไป!',
        ],
        drawCard: [
            'โอ๊ย... 😩', 'ไม่มีเล่น 😅', 'อืม...', 'เฮ้อ~',
            'ต้องจั่วเหรอ 😭', 'แย่จัง', 'หมดหนทาง...',
        ],
        playAction: [
            'รับนี่ไป! 😈', 'สนุกจัง~', 'โดนแล้ว!', 'เซอร์ไพรซ์! 🎉',
            '💥 รับไป!', 'ขอโทษนะ~ 😜', 'จัดไป!',
        ],
        getHit: [
            'เฮ้ย! 😤', 'ทำไมฉัน?!', 'อย่ามาเลย! 😠', 'โหดร้าย!',
            'เดี๋ยวได้เจอ... 😑', 'โอ๊ย!', 'ไม่ยุติธรรม!',
        ],
        fewCards: [
            'เหลือน้อยแล้ว!', 'ระวังนะ 😏', 'ใกล้จะชนะ~', 'เกือบแล้ว!',
        ],
        stack: [
            'ซ้อนเลย! 😈', '⚡ เพิ่มอีก!', 'ส่งต่อไป~', 'รับไปเลย!',
        ],
        challenged: [
            'ท้าเหรอ?! 😱', 'กล้าดีนะ!', 'เอาเลย!',
        ],
        uno: [
            'UNO! 🔴', 'เหลือใบเดียว!', 'ใกล้ชนะ!',
        ],
    };

    /**
     * Get a contextual chat message for AI.
     * @param {'playCard'|'drawCard'|'playAction'|'getHit'|'fewCards'|'stack'|'challenged'|'uno'} context
     * @returns {string|null}
     */
    static getChatMessage(context) {
        // 60% chance to chat (not every turn)
        if (Math.random() > 0.6) return null;
        const messages = UnoAI.CHAT_MESSAGES[context];
        if (!messages || messages.length === 0) return null;
        return messages[Math.floor(Math.random() * messages.length)];
    }
}
