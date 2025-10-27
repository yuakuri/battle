'use strict';

document.addEventListener('DOMContentLoaded', () => {
    // --- DOM要素 ---
    const elements = {
        turnEndButton: document.getElementById('turn-end-button'),
        turnInfo: document.querySelector('.turn-info p'),
        player: { stats: document.getElementById('player-stats'), hp: document.querySelector('#player-stats .hp-value'), cost: document.querySelector('#player-stats .cost-display'), hand: document.querySelector('.player-field.player .hand'), field: document.querySelector('.player-field.player') },
        opponent: { stats: document.getElementById('opponent-stats'), hp: document.querySelector('#opponent-stats .hp-value'), cost: document.querySelector('#opponent-stats .cost-display'), hand: document.querySelector('.player-field.opponent .hand'), field: document.querySelector('.player-field.opponent') },
        loadPlayerDeckBtn: document.getElementById('load-player-deck-btn'),
        loadOpponentDeckBtn: document.getElementById('load-opponent-deck-btn'),
        zipUpload: document.getElementById('zip-upload'),
        cardViewerModal: document.getElementById('card-viewer-modal'),
        cardViewerImage: document.getElementById('card-viewer-image'),
        pileViewerModal: document.getElementById('pile-viewer-modal'),
        pileViewerTitle: document.getElementById('pile-viewer-title'),
        pileViewerList: document.getElementById('pile-viewer-list'),
        pileViewerControls: document.getElementById('pile-viewer-controls'),
        hpAdjustControls: document.getElementById('hp-adjust-controls'),
        mulliganModal: document.getElementById('mulligan-modal'),
        mulliganTitle: document.getElementById('mulligan-title'),
        mulliganHand: document.getElementById('mulligan-hand'),
        confirmMulliganButton: document.getElementById('confirm-mulligan'),
        skillChargeButton: document.getElementById('skill-charge-button'),
        leaderSkillButton: document.getElementById('leader-skill-button'),
        setTrapModal: document.getElementById('set-trap-modal'),
        setTrapHand: document.getElementById('set-trap-hand'),
        confirmSetTrapButton: document.getElementById('confirm-set-trap'),
        skipSetTrapButton: document.getElementById('skip-set-trap'),
        discardModal: document.getElementById('discard-modal'),
        discardTitle: document.getElementById('discard-title'),
        discardMessage: document.getElementById('discard-message'),
        discardHand: document.getElementById('discard-hand'),
        confirmDiscardButton: document.getElementById('confirm-discard'),
        graveyardSelectorModal: document.getElementById('graveyard-selector-modal'),
        graveyardSelectorTitle: document.getElementById('graveyard-selector-title'),
        graveyardSelectorMessage: document.getElementById('graveyard-selector-message'),
        graveyardSelectorList: document.getElementById('graveyard-selector-list'),
        confirmGraveyardSelectionButton: document.getElementById('confirm-graveyard-selection'),
        cancelGraveyardSelectionButton: document.getElementById('cancel-graveyard-selection'),
        trapListModal: document.getElementById('trap-list-modal'),
        trapList: document.getElementById('trap-list'),
        cancelTrapListButton: document.getElementById('cancel-trap-list'),
        buildingContextMenu: document.getElementById('building-context-menu'),
        closeBuildingContextMenuButton: document.getElementById('close-building-context-menu'),
        cardContextMenu: document.getElementById('card-context-menu'),
        floatingContextMenu: document.getElementById('floating-context-menu'),
        myPeerId: document.getElementById('my-peer-id'),
        opponentPeerId: document.getElementById('opponent-peer-id'),
        connectBtn: document.getElementById('connect-btn'),
        connectionStatus: document.getElementById('connection-status'),
        bannedCardSelectionModal: document.getElementById('banned-card-selection-modal'),
        bannedCardOptions: document.getElementById('banned-card-options'),
        confirmBannedCardSelection: document.getElementById('confirm-banned-card-selection'),
        loadingIndicator: document.getElementById('loading-indicator'),
        turnPreferenceModal: document.getElementById('turn-preference-modal'),
        preferFirstBtn: document.getElementById('prefer-first-btn'),
        preferSecondBtn: document.getElementById('prefer-second-btn'),
        debugInfo: document.getElementById('debug-info'),
    };

    // --- ゲーム状態 ---
    const state = {
        gameSeed: null, turn: 1, currentPlayer: 'player', phase: 'main', selectedCard: null, selectedAttacker: null, isGameOver: false,
        peer: null, conn: null, myPeerId: null, myRole: null, // ネットワーク関連
        myTurnPreference: null, opponentTurnPreference: null, // 先攻後攻選択
        resolveOpponentBan: null, // 禁止カード選択の待機用
        opponentBanAnnounced: false, // 相手の禁止カード選択アナウンスを受け取ったか
        contextMenuTarget: null,
        isProcessingAction: false, actionQueue: [],
        tempDecks: null, tempHands: null,
        pileViewer: { isOpen: false, player: null, pile: null, selectedCardIndex: -1 },
        hpAdjust: { target: null, visible: false },
        mulligan: { isActive: false, player: null, selectedIndices: new Set() },
        touchDragState: { isDragging: false, cardInfo: null, ghostElement: null },
        deckToLoad: { player: null }, // Temp storage for loading deck
        players: {
            player: { hp: 20, maxCost: 1, currentCost: 1, deck: [], hand: [], field: { 'player-unit-1': null, 'player-unit-2': null, 'player-unit-3': null, 'player-unit-4': null, 'player-unit-5': null, 'player-unit-6': null, 'player-trap': [], 'player-equip-1': null, 'player-equip-2': null, 'player-building': null }, graveyard: [], lostZone: [], bannedZone: [], leaderCard: null, bannedCardName: null, skillCharge: 0, hasUsedSkillChargeThisTurn: false, hasUsedLeaderSkillThisTurn: false, hasSetTrapThisTurn: false, isDeckLoaded: false, hasMulliganed: false },
            opponent: { hp: 20, maxCost: 1, currentCost: 1, deck: [], hand: [], field: { 'opponent-unit-1': null, 'opponent-unit-2': null, 'opponent-unit-3': null, 'opponent-unit-4': null, 'opponent-unit-5': null, 'opponent-unit-6': null, 'opponent-trap': [], 'opponent-equip-1': null, 'opponent-equip-2': null, 'opponent-building': null }, graveyard: [], lostZone: [], bannedZone: [], leaderCard: null, bannedCardName: null, skillCharge: 0, hasUsedSkillChargeThisTurn: false, hasUsedLeaderSkillThisTurn: false, hasSetTrapThisTurn: false, isDeckLoaded: false, hasMulliganed: false },
        },
    };

    // --- Utility Functions ---
    function createSeededRandom(seed) {
        let state = seed;
        return function() {
            state = (state * 1103515245 + 12345) & 0x7FFFFFFF;
            return state / 0x7FFFFFFF;
        };
    }
    function shuffleArray(array, seed) {
        const random = createSeededRandom(seed);
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    }
    function showNotification(message, type = 'info', position = 'bottom') {
        const container = document.getElementById('notification-container');
        if (!container) return;
        const notification = document.createElement('div');
        notification.className = `notification ${type} ${position}`;
        notification.textContent = message;
        container.appendChild(notification);
        setTimeout(() => { notification.remove(); }, 3000);
    }

    // --- Deck Loading and Parsing (ZIP) ---
    const handleZipUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const player = state.deckToLoad.player;
        if (!player) return;

        showNotification(`ZIPファイル「${file.name}」を読込中...`);

        try {
            const jszip = new JSZip();
            const zip = await jszip.loadAsync(file);

            // 1. Find and parse deck.json
            const deckJsonFile = zip.file('deck.json');
            if (!deckJsonFile) {
                throw new Error('ZIP内にdeck.jsonが見つかりません。');
            }
            const deckData = JSON.parse(await deckJsonFile.async('string'));

            // 2. Validate that all required images exist in the zip
            const requiredImages = new Set([deckData.leader, ...deckData.main.map(item => item[0])]);
            
            const zipImageFiles = new Map();
            // Search for images in the root of the zip
            zip.forEach((relativePath, zipEntry) => {
                if (zipEntry.dir || !/\.png|\.jpg|\.jpeg|\.gif/i.test(relativePath)) {
                    return; // Skip directories and non-image files
                }
                // Improved card name extraction
                const fileNameWithoutExt = relativePath.split('/').pop().replace(/\.png|\.jpg|\.jpeg|\.gif/i, '');
                const parts = fileNameWithoutExt.split('_');
                const nameParts = parts.filter((part, index) => {
                    if (index === 0) return false; // Skip type
                    if (part.endsWith('コスト')) return false;
                    if (part.startsWith('ATK')) return false;
                    if (part.startsWith('HP')) return false;
                    return true;
                });
                const cardName = nameParts.join(' '); // Use space as separator
                if (cardName) { // Ensure we don't add empty names
                    zipImageFiles.set(cardName, zipEntry);
                }
            });

            const missingFiles = [];
            for (const cardName of requiredImages) {
                 // Use a more direct match
                if (!zipImageFiles.has(cardName)) {
                    // As a fallback, check if any filename contains the card name, for robustness
                    const found = [...zipImageFiles.keys()].some(zipCardName => zipCardName.includes(cardName));
                    if (!found) {
                        missingFiles.push(cardName);
                    }
                }
            }

            if (missingFiles.length > 0) {
                throw new Error(`カード画像が不足しています: ${missingFiles.join(', ')}`);
            }

            // 3. Build deck if validation passes
            const cardLibrary = [];
            for (const [cardNameFromFile, zipEntry] of zipImageFiles.entries()) {
                const base64 = await zipEntry.async('base64');
                const mimeType = zipEntry.name.endsWith('.png') ? 'image/png' : 'image/jpeg';
                const imageUrl = `data:${mimeType};base64,${base64}`;
                
                const fileNameWithoutExt = zipEntry.name.split('/').pop().replace(/\.png|\.jpg|\.jpeg|\.gif/i, '');
                const parts = fileNameWithoutExt.split('_');
                const type = parts[0] || '不明';
                let cost = 0, atk = 0, hp = 0;
                
                parts.forEach(part => {
                    if (part.endsWith('コスト')) { cost = parseInt(part, 10) || 0; }
                    else if (part.startsWith('ATK')) { atk = parseInt(part.substring(3), 10) || 0; }
                    else if (part.startsWith('HP')) { hp = parseInt(part.substring(2), 10) || 0; }
                });

                const name = cardNameFromFile;
                if (type === 'リーダー') { hp = 20; }

                cardLibrary.push({ name, type, cost, atk, hp, imageUrl });
            }

            buildDeckFromLoadedData(player, deckData, cardLibrary);

        } catch (error) {
            showNotification(error.message, 'error');
            console.error("Error loading ZIP file:", error);
        }
    };

    function buildDeckFromLoadedData(player, deckData, cardLibrary) {
        const cardMap = new Map(cardLibrary.map(card => [card.name, card]));
        const finalDeck = [];

        // Set leader
        const leaderCard = cardMap.get(deckData.leader);
        // stateの更新はhandleReceivedActionに集約

        // Set main deck
        for (const [cardName, count] of deckData.main) {
            const card = cardMap.get(cardName);
            if (card) {
                for (let i = 0; i < count; i++) {
                    finalDeck.push(JSON.parse(JSON.stringify(card)));
                }
            }
        }

        // stateの更新はhandleReceivedActionに集約
        const playerName = player === 'player' ? '自分' : '相手';
        showNotification(`${playerName}のデッキが設定されました。`, 'success');

        // 相手にデッキ情報を送信
        sendAction({ type: 'DECK_LOADED', payload: { deck: finalDeck, leader: leaderCard } });

        updateUI();
    };

    function checkReadyToStart() {
        if (state.players.player.isDeckLoaded && state.players.opponent.isDeckLoaded) {
            const deckLoadControls = document.getElementById('deck-load-controls');
            if (deckLoadControls) deckLoadControls.style.display = 'none';

            // ゲーム開始ボタンは先攻プレイヤー(player)にのみ表示
            if (state.myRole === 'player') {
                const startGameControls = document.getElementById('start-game-controls');
                if (startGameControls) startGameControls.style.display = 'flex';
            } else {
                showNotification('相手がゲームを開始するのを待っています...');
            }
        }
    }

    // --- Core Game Logic (UI Updates, Combat, Game Flow) ---
    function openCardContextMenu(element, card, context) {
        closeContextMenu();

        state.contextMenuTarget = { card, ...context };

        const menu = elements.floatingContextMenu;
        const ul = menu.querySelector('ul');
        ul.innerHTML = '';

        const actions = [];

        // 1. Always add 'View' action
        actions.push({ action: 'view-card', text: '拡大表示' });

        // 2. Add actions based on context (only for the player's own cards)
        if (context.player === 'player' && state.currentPlayer === state.myRole) {
            if (context.location === 'hand') {
                actions.push({ action: 'hand-to-graveyard', text: '墓地に置く' });
                if (card.type === 'スキル') {
                    actions.push({ action: 'use-skill', text: '使用する' });
                }
            } else if (context.location === 'field') {
                actions.push({ action: 'move-card', destination: 'hand', text: '手札へ' });
                actions.push({ action: 'move-card', destination: 'graveyard', text: '墓地へ' });
                actions.push({ action: 'move-card', destination: 'lostZone', text: 'ロストへ' });
            }
        }

        // If only 'View' is available, maybe open it directly? For now, always show menu.
        if (actions.length === 0) return; 

        actions.forEach(act => {
            const li = document.createElement('li');
            const dest = act.destination ? `data-destination="${act.destination}"` : '';
            li.innerHTML = `<button data-action="${act.action}" ${dest}>${act.text}</button>`;
            ul.appendChild(li);
        });

        const cardRect = element.getBoundingClientRect();
        const wrapperRect = document.getElementById('game-wrapper').getBoundingClientRect();
        menu.style.display = 'flex';

        setTimeout(() => {
            const menuHeight = menu.offsetHeight;
            const menuWidth = menu.offsetWidth;
            const wrapperWidth = wrapperRect.width;

            let top = cardRect.top - wrapperRect.top - menuHeight - 5;
            menu.style.top = `${top}px`;

            let left = cardRect.left - wrapperRect.left + (cardRect.width / 2) - (menuWidth / 2);
            if (left < 5) left = 5;
            else if (left + menuWidth > wrapperWidth - 5) left = wrapperWidth - menuWidth - 5;
            menu.style.left = `${left}px`;
        }, 0);
    }

    function addContextMenuLongPress(element, card, context) {
        let pressTimer;
        let longPressTriggered = false;

        const startPress = (e) => {
            if (e.button === 2) return;
            longPressTriggered = false;
            clearTimeout(pressTimer);
            pressTimer = setTimeout(() => {
                longPressTriggered = true;
                openCardContextMenu(element, card, context);
            }, 500);
        };

        const endPress = () => {
            clearTimeout(pressTimer);
        };

        const clickBlocker = (e) => {
            if (longPressTriggered) {
                e.preventDefault();
                e.stopPropagation();
            }
        };

        element.addEventListener('mousedown', startPress);
        element.addEventListener('mouseup', endPress);
        element.addEventListener('mouseleave', endPress);
        element.addEventListener('touchstart', startPress, { passive: true });
        element.addEventListener('touchend', endPress);
        element.addEventListener('touchmove', endPress);
        element.addEventListener('click', clickBlocker, true);
        element.addEventListener('contextmenu', e => e.preventDefault());
    }

    function addDeckInteractionListener(element, player) {
        let timer;
        let longPressTriggered = false;
        const startPress = (e) => {
            if (e.button === 2) return;
            longPressTriggered = false;
            timer = setTimeout(() => {
                longPressTriggered = true;
                openPileViewer(player, 'deck');
            }, 500);
        };
        const cancelPress = () => { clearTimeout(timer); };
        const clickAction = (e) => {
            if (longPressTriggered) {
                e.preventDefault();
                e.stopPropagation();
                return;
            }
            if (player !== state.currentPlayer) {
                showNotification('相手の山札は引けません。', 'error');
                return;
            }
            const playerState = state.players[player];
            if (playerState.deck.length > 0) {
                playerState.hand.push(playerState.deck.pop());
                updateUI();
                showNotification('山札からカードを1枚引きました。');
            } else {
                showNotification('山札がありません。', 'error');
            }
        };
        element.addEventListener('mousedown', startPress);
        element.addEventListener('mouseup', cancelPress);
        element.addEventListener('mouseleave', cancelPress);
        element.addEventListener('touchstart', startPress, { passive: true });
        element.addEventListener('touchend', cancelPress);
        element.addEventListener('click', clickAction);
    }

    function openPileViewer(player, pile) {
        const listEl = elements.pileViewerList;
        const titleEl = elements.pileViewerTitle;
        const controlsEl = elements.pileViewerControls;
        state.pileViewer.player = player;
        state.pileViewer.pile = pile;
        state.pileViewer.selectedCardIndex = -1;

        if (player === 'player' && pile === 'deck') {
            const shuffleSeed = Math.floor(Math.random() * 1000000);
            state.players.player.deck = shuffleArray(state.players.player.deck, shuffleSeed);
            showNotification('山札をシャッフルしました。');
    
            // Send action to opponent without self-applying
            if (state.conn && state.conn.open) {
                const action = { type: 'SHUFFLE_DECK', payload: { shuffleSeed } };
                state.conn.send({ ...action, sender: state.myPeerId });
            }
        }

        const pileState = state.players[player][pile];
        if (!pileState) return;
        const pileName = { deck: '山札', graveyard: '墓地', lostZone: 'ロスト', bannedZone: '禁止カード' }[pile] || 'Unknown';
        titleEl.textContent = pileName;
        listEl.innerHTML = '';
        pileState.forEach((card, index) => {
            const cardItem = document.createElement('div');
            cardItem.className = 'deck-list-item pile-card-item';
            cardItem.dataset.index = index;
            cardItem.innerHTML = `<img src="${card.imageUrl || ''}" alt="${card.name}"><span>${card.name}</span>`;
            listEl.appendChild(cardItem);
        });
        controlsEl.innerHTML = '<button data-action="close">閉じる</button>';
        // Only add controls for the local player's piles
        if (player === 'player') {
            if (pile === 'deck') {
                controlsEl.innerHTML += '<button data-action="move_to_hand" disabled>選択したカードを手札へ</button>';
            }
            if (pile === 'graveyard') {
                controlsEl.innerHTML += '<button data-action="move_to_hand" disabled>選択したカードを手札へ</button>';
                controlsEl.innerHTML += '<button data-action="move_to_lost" disabled>選択したカードをロストへ</button>';
            }
        }
        state.pileViewer.isOpen = true;
        elements.pileViewerModal.style.display = 'flex';
    }

    function closePileViewer() { elements.pileViewerModal.style.display = 'none'; state.pileViewer.isOpen = false; }

    function handlePileViewerAction(action) {
        const { player, pile, selectedCardIndex } = state.pileViewer;

        if (action === 'close') {
            closePileViewer();
            return;
        }

        // Actions are only for the local player and require a selection
        if (player !== 'player' || selectedCardIndex < 0) {
            closePileViewer();
            return;
        }

        const playerState = state.players.player;
        if (!pile || !playerState[pile] || !playerState[pile][selectedCardIndex]) {
            closePileViewer();
            return;
        }
        const card = playerState[pile][selectedCardIndex];

        // Determine destination from action
        let destinationPile = '';
        if (action === 'move_to_hand') {
            destinationPile = 'hand';
        } else if (action === 'move_to_lost') {
            destinationPile = 'lostZone';
        }

        if (destinationPile) {
            sendAction({
                type: 'MOVE_FROM_PILE',
                payload: {
                    sourcePile: pile,
                    destinationPile: destinationPile,
                    cardId: card.id
                }
            });
        }

        closePileViewer();
    }

    function startGame(isPlayerFirst) {
        // Hide setup controls
        const deckLoadControls = document.getElementById('deck-load-controls');
        const startGameControls = document.getElementById('start-game-controls');
        if (deckLoadControls) deckLoadControls.style.display = 'none';
        if (startGameControls) startGameControls.style.display = 'none';

        state.firstPlayer = isPlayerFirst ? 'player' : 'opponent';
        state.currentPlayer = state.firstPlayer;
        ['player', 'opponent'].forEach(playerName => {
            const playerState = state.players[playerName];
            if (playerState.deck.length > 0) {
                const bannedCard = playerState.deck.pop();
                playerState.bannedCardName = bannedCard.name;
                playerState.bannedZone.push(bannedCard);

            }
        });
        const secondPlayer = state.firstPlayer === 'player' ? 'opponent' : 'player';
        for (let i = 0; i < 3; i++) { if(state.players[state.firstPlayer].deck.length > 0) state.players[state.firstPlayer].hand.push(state.players[state.firstPlayer].deck.pop()); }
        for (let i = 0; i < 4; i++) { if(state.players[secondPlayer].deck.length > 0) state.players[secondPlayer].hand.push(state.players[secondPlayer].deck.pop()); }
        updateUI();
        openMulliganModal('player');
    }

    function openMulliganModal(playerName) {
        state.mulligan.isActive = true;
        state.mulligan.player = playerName;
        state.mulligan.selectedIndices.clear();
        const playerState = state.players[playerName];
        const opponentName = playerName === 'player' ? 'opponent' : 'player';
        const opponentState = state.players[opponentName];

        const playerDisplayName = playerName === 'player' ? 'あなた' : '相手';
        elements.mulliganTitle.textContent = `${playerDisplayName}のマリガン`;
        elements.mulliganHand.innerHTML = '';

        // Update button text based on selection
        const updateMulliganButton = () => {
            if (state.mulligan.selectedIndices.size === 0) {
                elements.confirmMulliganButton.textContent = '引き直さない';
            } else {
                elements.confirmMulliganButton.textContent = '引き直す';
            }
        };

        playerState.hand.forEach((card, index) => {
            const cardEl = document.createElement('div');
            cardEl.className = 'card';
            cardEl.dataset.handIndex = index;
            cardEl.style.backgroundImage = `url(${card.imageUrl})`;
            cardEl.style.backgroundSize = 'cover';
            cardEl.addEventListener('click', () => {
                if (state.mulligan.selectedIndices.has(index)) {
                    state.mulligan.selectedIndices.delete(index);
                    cardEl.classList.remove('selected');
                } else {
                    state.mulligan.selectedIndices.add(index);
                    cardEl.classList.add('selected');
                }
                updateMulliganButton(); // Update button text on selection change
            });
            addContextMenuLongPress(cardEl, card, { player: playerName, location: 'mulligan' });
            elements.mulliganHand.appendChild(cardEl);
        });

        // Display banned cards with images
        const bannedCardInfoEl = document.getElementById('banned-card-info');
        if (bannedCardInfoEl) {
            bannedCardInfoEl.innerHTML = ''; // Clear previous content
            const playerBannedCard = playerState.bannedZone[0];
            const opponentBannedCard = opponentState.bannedZone[0];

            const createBannedCardHTML = (title, card) => {
                if (!card) return `<div class="banned-card-item"><p>${title}</p><span>なし</span></div>`;
                return `
                    <div class="banned-card-item">
                        <p>${title}</p>
                        <div class="card-image-wrapper">
                            <img src="${card.imageUrl}" alt="${card.name}">
                        </div>
                        <span>${card.name}</span>
                    </div>
                `;
            };

            bannedCardInfoEl.innerHTML = createBannedCardHTML('あなたの禁止カード', playerBannedCard) + createBannedCardHTML('相手の禁止カード', opponentBannedCard);
            
            // Add long-press listeners to banned cards in modal
            if (playerBannedCard) {
                const playerBannedImg = bannedCardInfoEl.querySelectorAll('img')[0];
                if(playerBannedImg) addContextMenuLongPress(playerBannedImg, playerBannedCard, { player: playerName, location: 'bannedZone' });
            }
            if (opponentBannedCard) {
                const opponentBannedImg = bannedCardInfoEl.querySelectorAll('img')[1];
                if(opponentBannedImg) addContextMenuLongPress(opponentBannedImg, opponentBannedCard, { player: opponentName, location: 'bannedZone' });
            }
        }
        
        updateMulliganButton(); // Initial button text setup
        elements.mulliganModal.style.display = 'flex';
    }

    function handleMulliganConfirmation() {
        if (!state.mulligan.isActive) return;
        const returnedIndices = Array.from(state.mulligan.selectedIndices);
        sendAction({ type: 'EXECUTE_MULLIGAN', payload: { returnedIndices } });
        elements.mulliganModal.style.display = 'none';
        state.mulligan.isActive = false;
    }

    function finalizeGameStart() {
        // `startGame`から移動してきた後攻チャージ処理など
        state.firstPlayer = 'player'; // 役割名'player'が先攻
        const secondPlayerRole = 'opponent';

        // state.players.player は自分、 opponent は相手を指すので、
        // 自分が後攻(myRole === 'opponent')の場合、自分のskillChargeを増やす
        if (state.myRole === secondPlayerRole) {
            state.players.player.skillCharge += 2;
        } else {
            // 自分が先攻の場合、相手のskillChargeを増やす
            state.players.opponent.skillCharge += 2;
        }

        ['player', 'opponent'].forEach(playerName => {
            const leaderCard = state.players[playerName].leaderCard;
            if (leaderCard) {
                const leaderSlot = elements[playerName].field.querySelector('.leader');
                leaderSlot.innerHTML = '';
                const cardInField = document.createElement('div');
                cardInField.className = 'card-in-field';
                cardInField.style.backgroundImage = `url(${leaderCard.imageUrl})`;
                const statsOverlay = document.createElement('div');
                statsOverlay.className = 'card-stats-overlay';
                statsOverlay.textContent = leaderCard.hp;
                cardInField.appendChild(statsOverlay);
                leaderSlot.appendChild(cardInField);
                state.players[playerName].hp = leaderCard.hp || 20;
                state.players[playerName].field[leaderSlot.dataset.zone] = leaderCard;
            }
        });

        // First player draws a card for their first turn.
        const firstPlayerState = state.players[state.firstPlayer];
        if (firstPlayerState && firstPlayerState.deck.length > 0) {
            firstPlayerState.hand.push(firstPlayerState.deck.pop());
        }

        if (state.myRole === state.firstPlayer) {
            showNotification('あなたのターンです。カードを1枚引きました。', 'success');
        } else {
            showNotification("オープン！", "success", "center");
        }
        updateUI();

        // Add a final sync step to prevent race conditions from the setup phase
        if (state.myRole === 'player') { // If I am the first player
            showNotification('最終状態を同期中...', 'info');
            const playersStateForSync = JSON.parse(JSON.stringify(state.players));
            for (const playerKey in playersStateForSync) {
                const player = playersStateForSync[playerKey];
                ['deck', 'hand', 'graveyard', 'lostZone', 'bannedZone'].forEach(pileName => {
                    player[pileName]?.forEach(card => { if (card) delete card.imageUrl; });
                });
                for (const zone in player.field) {
                    const cardOrPile = player.field[zone];
                    if (Array.isArray(cardOrPile)) {
                        cardOrPile.forEach(card => { if (card) delete card.imageUrl; });
                    } else if (cardOrPile) {
                        delete cardOrPile.imageUrl;
                    }
                }
                if (player.leaderCard) delete player.leaderCard.imageUrl;
            }

            const payload = {
                turn: state.turn,
                currentPlayer: state.currentPlayer,
                players: playersStateForSync,
                phase: state.phase,
                isGameOver: state.isGameOver,
            };
            sendAction({ type: 'SYNC_STATE', payload }, false);
        }
    }

    function renderHands() {
        ['player', 'opponent'].forEach(playerName => {
            const playerHandEl = elements[playerName].hand;
            const playerHand = state.players[playerName].hand;
            playerHandEl.innerHTML = '';
            playerHand.forEach((card, index) => {
                if (!card) return;
                const cardEl = document.createElement('div');
                cardEl.className = 'card';
                cardEl.dataset.handIndex = index;
                cardEl.dataset.player = playerName;
                cardEl.draggable = true;

                if (playerName === 'player') { // My hand
                    cardEl.style.backgroundImage = `url(${card.imageUrl})`;
                    cardEl.style.backgroundSize = 'cover';
                    cardEl.style.backgroundPosition = 'center';
                    // Add click listener for selection
                    cardEl.addEventListener('click', handleHandCardClick);
                } else { // Opponent's hand
                    cardEl.style.backgroundColor = '#555';
                }

                // Add the unified long-press context menu to all hand cards
                addContextMenuLongPress(cardEl, card, { player: playerName, location: 'hand', handIndex: index });

                playerHandEl.appendChild(cardEl);
            });
        });
    }

    function updateUI() {
        if (elements.turnInfo) elements.turnInfo.textContent = `Turn: ${state.turn}`;
        ['player', 'opponent'].forEach(playerName => {
            const playerState = state.players[playerName];
            const playerElements = elements[playerName];
            if (!playerState || !playerElements) return;
            if (playerElements.hp) playerElements.hp.textContent = `HP: ${playerState.hp}`;
            if (playerElements.cost) playerElements.cost.textContent = `Cost: ${playerState.currentCost}/${playerState.maxCost}`;
            if (playerElements.stats) {
                const skillChargeEl = playerElements.stats.querySelector('.skill-charge-display');
                if (skillChargeEl) {
                    const leaderCost = playerState.leaderCard ? playerState.leaderCard.cost : '-';
                    skillChargeEl.textContent = `Charge: ${playerState.skillCharge}/${leaderCost}`;
                }
            }
            const deckEl = playerElements.field.querySelector('.deck');
            if (deckEl) deckEl.textContent = `山札 (${playerState.deck.length})`;
            if (playerElements.field) {
                const graveyardEl = playerElements.field.querySelector('.graveyard');
                if(graveyardEl && graveyardEl.firstChild) graveyardEl.firstChild.textContent = `墓地 (${playerState.graveyard.length})`;
                const lostEl = playerElements.field.querySelector('.lost');
                if(lostEl) lostEl.textContent = `ロスト (${playerState.lostZone.length})`;
                const bannedSlot = playerElements.field.querySelector('[data-zone$="-banned"]');
                if (bannedSlot) {
                    if (playerState.bannedZone.length > 0) {
                        const bannedCard = playerState.bannedZone[0];
                        bannedSlot.innerHTML = '';
                        const cardInFieldEl = document.createElement('div');
                        cardInFieldEl.className = 'card-in-field';
                        cardInFieldEl.style.backgroundImage = `url(${bannedCard.imageUrl})`;
                        cardInFieldEl.style.filter = 'grayscale(100%)';
                        bannedSlot.appendChild(cardInFieldEl);
                        addContextMenuLongPress(cardInFieldEl, bannedCard, { player: playerName, location: 'bannedZone' });
                    } else {
                        bannedSlot.innerHTML = '禁止';
                    }
                }
            }
            if (playerElements.stats) {
                const isMyTurn = state.currentPlayer === state.myRole;
                const shouldHighlight = (playerName === 'player' && isMyTurn) || (playerName === 'opponent' && !isMyTurn);
                playerElements.stats.style.border = shouldHighlight ? '2px solid yellow' : 'none';
            }
        });
        // ターン終了ボタンの有効/無効を切り替え
        elements.turnEndButton.disabled = state.isGameOver || state.currentPlayer !== state.myRole;

        const isMyTurn = state.currentPlayer === state.myRole;
        const myPlayerState = state.players.player; // Buttons are in my UI, based on my state
        if (myPlayerState) {
            elements.skillChargeButton.disabled = !isMyTurn || state.phase !== 'main' || myPlayerState.hasUsedSkillChargeThisTurn || myPlayerState.currentCost < 1 || (myPlayerState.leaderCard && myPlayerState.skillCharge >= myPlayerState.leaderCard.cost);
            elements.leaderSkillButton.disabled = !isMyTurn || state.phase !== 'main' || myPlayerState.hasUsedLeaderSkillThisTurn || !myPlayerState.leaderCard || myPlayerState.skillCharge < myPlayerState.leaderCard.cost;
        }
        renderHands();
        ['player', 'opponent'].forEach(playerName => {
            const playerField = state.players[playerName].field;
            for (const zone in playerField) {
                const card = playerField[zone];
                const slotEl = elements[playerName].field.querySelector(`[data-zone="${zone}"]`);
                if (!slotEl) continue;
                if (zone.endsWith('-trap')) {
                    slotEl.innerHTML = '';
                    const trapCards = playerField[zone];
                    if (trapCards.length > 0) {
                        slotEl.classList.add('has-cards');
                        const badge = document.createElement('div');
                        badge.className = 'card-count-badge';
                        badge.textContent = trapCards.length;
                        slotEl.appendChild(badge);
                        trapCards.forEach(trap => {
                            const cardInFieldEl = document.createElement('div');
                            cardInFieldEl.className = 'card-in-field';
                            cardInFieldEl.innerHTML = '<div class="card-back"></div>';
                            slotEl.appendChild(cardInFieldEl);
                        });
                    } else {
                        slotEl.classList.remove('has-cards');
                        slotEl.textContent = 'トラップ';
                    }
                    continue;
                }
                if (card) {
                    const cardInFieldEl = document.createElement('div');
                    cardInFieldEl.className = 'card-in-field';

                    if (card.imageUrl) {
                        cardInFieldEl.style.backgroundImage = `url(${card.imageUrl})`;
                    } else {
                        cardInFieldEl.classList.add('missing-image');
                        cardInFieldEl.textContent = `${card.name}\n(画像なし)`;
                        cardInFieldEl.style.whiteSpace = 'pre-wrap';
                        cardInFieldEl.style.textAlign = 'center';
                        cardInFieldEl.style.fontSize = '10px';
                        cardInFieldEl.addEventListener('click', () => {
                            if (playerName === 'opponent') {
                                showNotification(`「${card.name}」の画像を要求中...`, 'info');
                                sendAction({ type: 'REQUEST_IMAGE_DATA', payload: { cardId: card.id } }, false);
                            }
                        });
                    }

                    cardInFieldEl.draggable = true;
                    cardInFieldEl.addEventListener('dragstart', (e) => {
                        if (cardInFieldEl.longPressTimer) {
                            clearTimeout(cardInFieldEl.longPressTimer);
                        }
                        e.dataTransfer.setData('application/json', JSON.stringify({ type: 'field', player: playerName, zone }));
                        e.dataTransfer.effectAllowed = 'move';
                    });
                    
                    addContextMenuLongPress(cardInFieldEl, card, { player: playerName, location: 'field', zone: zone });

                    slotEl.innerHTML = '';
                    slotEl.appendChild(cardInFieldEl);
                    if (card.type === 'ユニット' || card.type === '武器') {
                        if (card.canAttack === false) cardInFieldEl.classList.add('exhausted');
                        else cardInFieldEl.classList.remove('exhausted');
                    }
                    if (card.type === '建物' && card.hasBeenUsedThisTurn) {
                        cardInFieldEl.classList.add('exhausted');
                    } else if (card.type === '建物') {
                        cardInFieldEl.classList.remove('exhausted');
                    }
                    const statsOverlay = document.createElement('div');
                    statsOverlay.className = 'card-stats-overlay';
                    if (card.type === '防具' || card.type === 'リーダー') {
                        statsOverlay.textContent = card.hp;
                    } else if (card.type !== '建物' && card.hasOwnProperty('atk') && card.hasOwnProperty('hp')) {
                        statsOverlay.textContent = `${card.atk}/${card.hp}`;
                    }
                    cardInFieldEl.appendChild(statsOverlay);
                } else {
                    let slotName = '';
                    if (zone.includes('unit')) { slotName = 'ユニット'; }
                    else if (zone.includes('building')) { slotName = '建物'; }
                    else if (zone.includes('deck')) { slotName = '山札'; }
                    else if (zone.includes('graveyard')) { slotName = '墓地'; }
                    else if (zone.includes('lost')) { slotName = 'ロスト'; }
                    else if (zone.includes('trap')) { slotName = 'トラップ'; }
                    else if (zone.includes('leader')) { slotName = 'リーダー'; }
                    else if (zone.includes('equip-1')) { slotName = '武器'; }
                    else if (zone.includes('equip-2')) { slotName = '防具'; }
                    else if (zone.includes('banned')) { slotName = '禁止'; }
                    slotEl.innerHTML = slotName;
                }
            }
        });
        updateDebugInfo(); // デバッグ情報を更新
    }

    function updateDebugInfo() {
        if (!elements.debugInfo) return;
        const debugData = {
            peerId: state.myPeerId,
            opponentId: state.conn ? state.conn.peer : 'N/A',
            myRole: state.myRole,
            currentPlayer: state.currentPlayer,
            isMyTurn: state.currentPlayer === state.myRole,
            myPref: state.myTurnPreference,
            opPref: state.opponentTurnPreference,
        };
        elements.debugInfo.innerHTML = Object.entries(debugData)
            .map(([key, value]) => `<strong>${key}:</strong> ${value}`)
            .join('<br>');
    }

    function startNewTurn() {
        // Switch current player
        state.currentPlayer = state.currentPlayer === 'player' ? 'opponent' : 'player';

        // If it's the new player's turn and they are the first player,
        // it's the start of a new game turn. Update costs for BOTH players.
        if (state.currentPlayer === state.firstPlayer) {
            state.turn++;
            // Player 1 (First Player)
            state.players.player.maxCost = Math.min(10, state.turn);
            state.players.player.currentCost = state.players.player.maxCost;
            // Player 2 (Second Player)
            state.players.opponent.maxCost = Math.min(10, state.turn);
            state.players.opponent.currentCost = state.players.opponent.maxCost;
        }

        const newPlayerState = state.players[state.currentPlayer];

        // Reset turn-based flags for the new player
        newPlayerState.hasUsedSkillChargeThisTurn = false;
        newPlayerState.hasUsedLeaderSkillThisTurn = false;
        newPlayerState.hasSetTrapThisTurn = false;

        // Ready all units and buildings for the new player
        for (const zone in newPlayerState.field) {
            const card = newPlayerState.field[zone];
            if (card) {
                if (card.type === 'ユニット' || card.type === '武器') {
                    card.canAttack = true;
                }
                if (card.type === '建物') {
                    card.hasBeenUsedThisTurn = false;
                }
            }
        }
        
        // New player draws a card
        if (newPlayerState.deck.length > 0) {
            newPlayerState.hand.push(newPlayerState.deck.pop());
        } else {
            // Deck out
            const winner = state.currentPlayer === 'player' ? 'opponent' : 'player';
            sendAction({ type: 'GAME_OVER', payload: { winner } });
        }
    }

    // advancePhase function removed and replaced by specific END_PHASE actions.

    async function initiateTurnEndSequence() {

        elements.turnEndButton.disabled = true;

        showNotification('ターン終了処理中...', 'info');



        // 1. Set Trap Phase (local)

        const playerState = state.players.player;

        const trapCardsInHand = playerState.hand.filter(card => card.type === 'トラップ');

        if (trapCardsInHand.length > 0 && !playerState.hasSetTrapThisTurn) {

            const selectedCardId = await openSetTrapModal();

            if (selectedCardId) {

                const handIndex = playerState.hand.findIndex(c => c.id === selectedCardId);

                if (handIndex !== -1) {

                    playerState.hasSetTrapThisTurn = true;

                    const [playedCard] = playerState.hand.splice(handIndex, 1);

                    playedCard.isFaceDown = true;

                    playerState.field['player-trap'].push(playedCard);

                }

            }

        }



        // 2. Discard Phase (local)

        if (playerState.hand.length > 6) {

            const cardIdsToDiscard = await openDiscardModal();

            const sortedIds = cardIdsToDiscard.sort((a, b) => {

                const indexA = playerState.hand.findIndex(c => c.id === a);

                const indexB = playerState.hand.findIndex(c => c.id === b);

                return indexB - indexA;

            });

            sortedIds.forEach(cardId => {

                const handIndex = playerState.hand.findIndex(c => c.id === cardId);

                if (handIndex !== -1) {

                    const [discardedCard] = playerState.hand.splice(handIndex, 1);

                    playerState.graveyard.push(discardedCard);

                }

            });

        }



        // 3. Transition to the next turn locally
        startNewTurn();

        // 4. Send the new authoritative state to the opponent (WITHOUT IMAGES)
        const playersStateForSync = JSON.parse(JSON.stringify(state.players));
        for (const playerKey in playersStateForSync) {
            const player = playersStateForSync[playerKey];
            ['deck', 'hand', 'graveyard', 'lostZone', 'bannedZone'].forEach(pileName => {
                player[pileName]?.forEach(card => { if (card) delete card.imageUrl; });
            });
            for (const zone in player.field) {
                const cardOrPile = player.field[zone];
                if (Array.isArray(cardOrPile)) {
                    cardOrPile.forEach(card => { if (card) delete card.imageUrl; });
                } else if (cardOrPile) {
                    delete cardOrPile.imageUrl;
                }
            }
            if (player.leaderCard) delete player.leaderCard.imageUrl;
        }

        const payload = {
            turn: state.turn,
            currentPlayer: state.currentPlayer,
            players: playersStateForSync,
            phase: state.phase,
            isGameOver: state.isGameOver,
        };
        sendAction({ type: 'SYNC_STATE', payload }, false); // selfApply is false

        // 5. Update local UI and show notification
        updateUI();
        showNotification('相手のターンです。', 'info');
    }



    function openSetTrapModal() {

        return new Promise(resolve => {

            const playerState = state.players.player;

            const trapCards = playerState.hand.filter(card => card.type === 'トラップ');

            elements.setTrapHand.innerHTML = '';

            let selectedCardId = null;



            elements.confirmSetTrapButton.disabled = true;



            trapCards.forEach(card => {

                const cardEl = document.createElement('div');

                cardEl.className = 'card';

                cardEl.dataset.cardId = card.id;

                cardEl.style.backgroundImage = `url(${card.imageUrl})`;

                cardEl.style.backgroundSize = 'cover';

                cardEl.addEventListener('click', () => {

                    if (cardEl.classList.contains('selected')) {

                        selectedCardId = null;

                        cardEl.classList.remove('selected');

                        elements.confirmSetTrapButton.disabled = true;

                    } else {

                        elements.setTrapHand.querySelectorAll('.card').forEach(c => c.classList.remove('selected'));

                        selectedCardId = card.id;

                        cardEl.classList.add('selected');

                        elements.confirmSetTrapButton.disabled = false;

                    }

                });

                elements.setTrapHand.appendChild(cardEl);

            });



            elements.confirmSetTrapButton.onclick = () => {

                elements.setTrapModal.style.display = 'none';

                resolve(selectedCardId);

            };



            elements.skipSetTrapButton.onclick = () => {

                elements.setTrapModal.style.display = 'none';

                resolve(null);

            };



            elements.setTrapModal.style.display = 'flex';

        });

    }



    function openDiscardModal() {

        return new Promise(resolve => {

            const playerState = state.players.player;

            const toDiscardCount = playerState.hand.length - 6;

            let selectedIndices = new Set();



            elements.discardMessage.textContent = `手札が6枚になるように、${toDiscardCount}枚のカードを選択して捨ててください。`;

            elements.discardHand.innerHTML = '';

            elements.confirmDiscardButton.disabled = true;



            playerState.hand.forEach((card, index) => {

                const cardEl = document.createElement('div');

                cardEl.className = 'card';

                cardEl.dataset.handIndex = index;

                cardEl.style.backgroundImage = `url(${card.imageUrl})`;

                cardEl.style.backgroundSize = 'cover';

                cardEl.addEventListener('click', () => {

                    if (selectedIndices.has(index)) {

                        selectedIndices.delete(index);

                        cardEl.classList.remove('selected');

                    } else {

                        selectedIndices.add(index);

                        cardEl.classList.add('selected');

                    }

                    elements.confirmDiscardButton.disabled = selectedIndices.size !== toDiscardCount;

                });

                elements.discardHand.appendChild(cardEl);

            });



            elements.confirmDiscardButton.onclick = () => {

                const cardIds = Array.from(selectedIndices).map(i => playerState.hand[i].id);

                elements.discardModal.style.display = 'none';

                resolve(cardIds);

            };

            elements.discardModal.style.display = 'flex';

        });

    }



    function openTrapListModal(player) {
        const playerState = state.players[player];
        const trapZone = `${player}-trap`;
        const trapCards = playerState.field[trapZone];
        elements.trapList.innerHTML = '';
        trapCards.forEach((card, index) => {
            const cardItem = document.createElement('div');
            cardItem.className = 'deck-list-item pile-card-item';
            if (player === 'player') {
                cardItem.innerHTML = `<img src="${card.imageUrl}" alt="${card.name}"><span>${card.name}</span>`;
            } else {
                cardItem.innerHTML = `<span>セットされたトラップ ${index + 1}</span>`;
            }
            cardItem.addEventListener('click', () => activateTrap(player, index));
            elements.trapList.appendChild(cardItem);
        });
        elements.trapListModal.style.display = 'flex';
    }

    function activateTrap(player, trapIndex) {
        // Player can only activate their own trap.
        if (player !== 'player') return;
        
        elements.trapListModal.style.display = 'none';
        sendAction({ type: 'ACTIVATE_TRAP', payload: { trapIndex } });
    }

    function openGraveyardSelectorModal(player, trapIndex, trapCard, unitsInGraveyard, costToPay) {
        let selectedIndices = new Set();
        elements.graveyardSelectorMessage.textContent = `「${trapCard.name}」のコストとして、墓地から ${costToPay}枚のユニットを選択してください。`;
        elements.graveyardSelectorList.innerHTML = '';
        elements.confirmGraveyardSelectionButton.disabled = true;
        unitsInGraveyard.forEach((card, index) => {
            const cardEl = document.createElement('div');
            cardEl.className = 'deck-list-item pile-card-item';
            cardEl.dataset.index = index;
            cardEl.innerHTML = `<img src="${card.imageUrl}" alt="${card.name}"><span>${card.name}</span>`;
            cardEl.addEventListener('click', () => {
                if (selectedIndices.has(index)) {
                    selectedIndices.delete(index);
                    cardEl.classList.remove('selected');
                } else {
                    selectedIndices.add(index);
                    cardEl.classList.add('selected');
                }
                elements.confirmGraveyardSelectionButton.disabled = selectedIndices.size !== costToPay;
            });
            elements.graveyardSelectorList.appendChild(cardEl);
        });
        elements.confirmGraveyardSelectionButton.onclick = () => handleGraveyardSelectionConfirmation(player, trapIndex, selectedIndices, unitsInGraveyard);
        elements.cancelGraveyardSelectionButton.onclick = () => { elements.graveyardSelectorModal.style.display = 'none'; };
        elements.graveyardSelectorModal.style.display = 'flex';
    }

    function handleGraveyardSelectionConfirmation(player, trapIndex, selectedUnitIndices, graveyardUnits) {
        // This function is now only called by the ACTIVATE_TRAP action handler for the local player.
        // It sends the names of the selected cards to be sacrificed.
        const graveyardUnitNames = Array.from(selectedUnitIndices).map(i => graveyardUnits[i].name);
        sendAction({ type: 'PAY_TRAP_COST', payload: { trapIndex, graveyardUnitNames } });
        elements.graveyardSelectorModal.style.display = 'none';
    }



    function gameOver(winner) { state.isGameOver = true; setTimeout(() => showNotification(`${winner === 'player' ? 'あなた' : '相手'}の勝利！`), 100); elements.turnEndButton.disabled = true; }

    function handleSkillCharge() {
        if (state.phase !== 'main' || state.currentPlayer !== state.myRole) return;
        const playerState = state.players.player;
        if (playerState.hasUsedSkillChargeThisTurn) {
            showNotification('スキルチャージはターンに1度しかできません。', 'error');
            return;
        }
        if (playerState.currentCost < 1) {
            showNotification('コストが足りません。', 'error');
            return;
        }
        if (!playerState.leaderCard || playerState.skillCharge >= playerState.leaderCard.cost) {
            showNotification('これ以上チャージできません。', 'error');
            return;
        }
        sendAction({ type: 'SKILL_CHARGE' });
    }

    function handleLeaderSkill() {
        if (state.phase !== 'main' || state.currentPlayer !== state.myRole) return;
        const playerState = state.players.player;
        if (playerState.hasUsedLeaderSkillThisTurn) {
            showNotification('リーダースキルはターンに1度しか使用できません。', 'error');
            return;
        }
        if (!playerState.leaderCard || playerState.skillCharge < playerState.leaderCard.cost) {
            showNotification('チャージが足りません。', 'error');
            return;
        }
        sendAction({ type: 'LEADER_SKILL' });
    }

    function handlePlayAttempt(player, handIndex, targetZone) {
        // 自分の手札からのプレイのみを許可
        if (player !== 'player') return;
        const card = state.players.player.hand[handIndex];
        if (!card) return;

        // サーバーサイド（今回は各クライアント）での検証を信頼し、ここではアクションを送信するだけ
        sendAction({ type: 'PLAY_CARD', payload: { cardId: card.id, zone: targetZone } });
    }

    function moveGhostElement(x, y) {
        if (!state.touchDragState.ghostElement) return;
        // Center the ghost element on the touch point
        state.touchDragState.ghostElement.style.left = `${x - state.touchDragState.ghostElement.offsetWidth / 2}px`;
        state.touchDragState.ghostElement.style.top = `${y - state.touchDragState.ghostElement.offsetHeight / 2}px`;
    }

    function handleTouchStart(e) {
        const cardEl = e.target.closest('.card');
        if (!cardEl || !cardEl.dataset.handIndex) return;

        const player = cardEl.dataset.player;
        if (player !== state.currentPlayer) return;

        // Prevent long press from firing
        if (cardEl.longPressTimer) {
            clearTimeout(cardEl.longPressTimer);
        }
        // Prevent default to avoid scrolling and other gestures
        e.preventDefault();

        const handIndex = parseInt(cardEl.dataset.handIndex, 10);
        const card = state.players[player].hand[handIndex];
        if (!card) return;

        state.touchDragState.isDragging = true;
        state.touchDragState.cardInfo = { player, handIndex, card };

        const ghostEl = cardEl.cloneNode(true);
        ghostEl.style.position = 'fixed';
        ghostEl.style.zIndex = '1000';
        ghostEl.style.pointerEvents = 'none'; // So it doesn't interfere with touchmove events on elements below it
        ghostEl.style.width = cardEl.offsetWidth + 'px';
        ghostEl.style.height = cardEl.offsetHeight + 'px';
        document.body.appendChild(ghostEl);
        state.touchDragState.ghostElement = ghostEl;

        const touch = e.touches[0];
        moveGhostElement(touch.clientX, touch.clientY);
    }

    function handleTouchMove(e) {
        if (!state.touchDragState.isDragging) return;
        e.preventDefault(); // Prevent scrolling while dragging

        const touch = e.touches[0];
        moveGhostElement(touch.clientX, touch.clientY);

        // Highlight drop target
        const targetEl = document.elementFromPoint(touch.clientX, touch.clientY);
        const slot = targetEl ? targetEl.closest('.card-slot') : null;

        // Remove previous highlights
        document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));

        if (slot) {
            slot.classList.add('drag-over');
        }
    }

    function handleTouchEnd(e) {
        if (!state.touchDragState.isDragging) return;
        e.preventDefault();

        // Clean up ghost element
        if (state.touchDragState.ghostElement) {
            state.touchDragState.ghostElement.remove();
        }
        document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));

        const touch = e.changedTouches[0];
        const targetEl = document.elementFromPoint(touch.clientX, touch.clientY);
        const slot = targetEl ? targetEl.closest('.card-slot') : null;

        if (slot) {
            const targetZone = slot.dataset.zone;
            const { player, handIndex } = state.touchDragState.cardInfo;
            handlePlayAttempt(player, handIndex, targetZone);
        }

        // Reset drag state
        state.touchDragState.isDragging = false;
        state.touchDragState.cardInfo = null;
        state.touchDragState.ghostElement = null;
    }

    function handleFieldDoubleClick(e) {
        const slot = e.target.closest('.card-slot');
        if (!slot) return;
        const zone = slot.dataset.zone;
        const player = zone.startsWith('player') ? 'player' : 'opponent';

        // Only allow local player to initiate the action on their own cards
        if (player !== 'player' || state.currentPlayer !== state.myRole) return;

        const card = state.players.player.field[zone];
        if (!card) return;

        // Send action for valid card types
        if (card.type === 'ユニット' || card.type === '武器' || card.type === '建物') {
            sendAction({ type: 'TOGGLE_EXHAUST', payload: { zone } });
        }
    }

    function useSkill(player, card, handIndex) {
        const playerState = state.players[player];
        if (card.name === playerState.bannedCardName) {
            showNotification(`「${card.name}」は使用禁止カードです。`, 'error');
            return;
        }
        if (playerState.currentCost < card.cost) {
            showNotification('コストが足りません。');
            return;
        }
        playerState.currentCost -= card.cost;
        const [usedCard] = playerState.hand.splice(handIndex, 1);
        playerState.graveyard.push(usedCard);
        showNotification(`スキル「${card.name}」を使用！`);
        state.selectedCard = null;
        document.querySelectorAll('.card.selected').forEach(c => c.classList.remove('selected'));
        updateUI();
    }

    function showHpControls(player, zone, slotElement) {
        const rect = slotElement.getBoundingClientRect();
        const gameWrapperRect = document.getElementById('game-wrapper').getBoundingClientRect();
        state.hpAdjust.target = { player, zone };
        state.hpAdjust.visible = true;
        const controls = elements.hpAdjustControls;
        controls.style.display = 'flex';
        controls.style.top = `${rect.top - gameWrapperRect.top - controls.offsetHeight - 10}px`;
        controls.style.left = `${rect.left - gameWrapperRect.left + (rect.width / 2) - (controls.offsetWidth / 2)}px`;
    }

    function hideHpControls() {
        if (!state.hpAdjust.visible) return;
        state.hpAdjust.visible = false;
        state.hpAdjust.target = null;
        elements.hpAdjustControls.style.display = 'none';
    }

    function handleFieldClick(e) {
        const slot = e.target.closest('.card-slot');
        if (e.target.closest('#hp-adjust-controls')) {
            return;
        }
        closeContextMenu();
        if (state.contextMenuTarget) {
            closeContextMenu();
        }
        if (!slot) {
            hideHpControls();
            // If a card is selected, deselect it when clicking outside a slot
            if (state.selectedCard) {
                state.selectedCard = null;
                document.querySelectorAll('.card.selected').forEach(c => c.classList.remove('selected'));
            }
            return;
        }
        const zone = slot.dataset.zone;
        const player = zone.startsWith('player') ? 'player' : 'opponent';
        const card = state.players[player].field[zone];
        if (card && card.hasOwnProperty('hp')) {
            if (state.hpAdjust.visible && state.hpAdjust.target.zone === zone) {
                hideHpControls();
            } else {
                showHpControls(player, zone, slot);
            }
            return;
        }
        hideHpControls();
        if (zone.endsWith('-trap')) {
            if (state.players[player].field[zone].length > 0) {
                openTrapListModal(player);
            }
            return;
        }
        if (zone.endsWith('-building')) {
            if (state.players[player].field[zone]) {
                openBuildingContextMenu(player, zone);
            }
        }
        // If no card is in the slot, treat it as a potential drop target for a selected card
        if (!card) {
            handleSlotClick(e);
        }
    }

    function openBuildingContextMenu(player, zone) {
        const building = state.players[player].field[zone];
        if (!building) return;
        const activateButton = elements.buildingContextMenu.querySelector('[data-action="activate_building"]');
        activateButton.disabled = state.currentPlayer !== building.owner || building.hasBeenUsedThisTurn;
        elements.buildingContextMenu.style.display = 'block';
        state.contextMenuTarget = { player, zone };
    }

    function handleBuildingEffectActivation() {
        const { player, zone } = state.contextMenuTarget;
        // Basic validation: only the local player can initiate this action.
        if (player !== 'player') return;
        sendAction({ type: 'ACTIVATE_BUILDING', payload: { zone } });
        closeContextMenu();
    }

    function openFieldContextMenu(player, zone, cardEl) {
        const card = state.players[player].field[zone];
        if (!card) return;

        closeContextMenu();

        state.contextMenuTarget = { player, zone, card };

        const menu = elements.floatingContextMenu;
        const ul = menu.querySelector('ul');
        ul.innerHTML = ''; // Clear previous items

        const actions = [
            { action: 'move-card', destination: 'hand', text: '手札へ' },
            { action: 'move-card', destination: 'graveyard', text: '墓地へ' },
            { action: 'move-card', destination: 'lostZone', text: 'ロストへ' },
        ];

        actions.forEach(act => {
            const li = document.createElement('li');
            li.innerHTML = `<button data-action="${act.action}" data-destination="${act.destination}">${act.text}</button>`;
            ul.appendChild(li);
        });

        const cardRect = cardEl.getBoundingClientRect();
        const wrapperRect = document.getElementById('game-wrapper').getBoundingClientRect();
        menu.style.display = 'flex';

        setTimeout(() => {
            const menuHeight = menu.offsetHeight;
            const menuWidth = menu.offsetWidth;
            const wrapperWidth = wrapperRect.width;

            let top = cardRect.top - wrapperRect.top - menuHeight - 5;
            menu.style.top = `${top}px`;

            let left = cardRect.left - wrapperRect.left + (cardRect.width / 2) - (menuWidth / 2);
            if (left < 5) left = 5;
            else if (left + menuWidth > wrapperWidth - 5) left = wrapperWidth - menuWidth - 5;
            menu.style.left = `${left}px`;
        }, 0);
    }

    function openHandCardContextMenu(player, handIndex, cardEl) {
        const card = state.players[player].hand[handIndex];
        if (!card) return;

        closeContextMenu(); // Close any other open menus first

        state.contextMenuTarget = { player, handIndex, card };

        const menu = elements.floatingContextMenu;
        const ul = menu.querySelector('ul');
        ul.innerHTML = ''; // Clear previous items

        const actions = [
            { action: 'view-card', text: '拡大表示' },
            { action: 'hand-to-graveyard', text: '墓地に置く' }
        ];

        if (card.type === 'スキル') {
            actions.push({ action: 'use-skill', text: '使用する' });
        }

        actions.forEach(act => {
            const li = document.createElement('li');
            li.innerHTML = `<button data-action="${act.action}">${act.text}</button>`;
            ul.appendChild(li);
        });

        // Position and show menu
        const cardRect = cardEl.getBoundingClientRect();
        const wrapperRect = document.getElementById('game-wrapper').getBoundingClientRect();
        menu.style.display = 'flex';

        // Defer positioning to allow the DOM to update and get correct dimensions
        setTimeout(() => {
            const menuHeight = menu.offsetHeight;
            const menuWidth = menu.offsetWidth;
            const wrapperWidth = wrapperRect.width;

            // Vertical position (place above card)
            let top = cardRect.top - wrapperRect.top - menuHeight - 5; // 5px gap
            menu.style.top = `${top}px`;

            // Horizontal position (center on card, then apply boundary checks)
            let left = cardRect.left - wrapperRect.left + (cardRect.width / 2) - (menuWidth / 2);

            if (left < 5) {
                left = 5; // Prevent moving off left edge
            } else if (left + menuWidth > wrapperWidth - 5) {
                left = wrapperWidth - menuWidth - 5; // Prevent moving off right edge
            }
            menu.style.left = `${left}px`;
        }, 0);
    }

    function closeContextMenu() {
        if (elements.floatingContextMenu) elements.floatingContextMenu.style.display = 'none';
        if (elements.buildingContextMenu) elements.buildingContextMenu.style.display = 'none';
        if (elements.cardContextMenu) elements.cardContextMenu.style.display = 'none'; // Just in case
        state.contextMenuTarget = null;
    }

    function handleHandCardClick(e) {
        e.stopPropagation();
        const cardEl = e.target.closest('.card');
        if (!cardEl) return;

        const player = cardEl.dataset.player;
        if (player !== 'player') return;

        if (state.currentPlayer !== state.myRole) {
            showNotification('相手のターンです。', 'error');
            return;
        }

        const handIndex = parseInt(cardEl.dataset.handIndex, 10);
        const card = state.players.player.hand[handIndex];
        if (!card) return;

        // Restore selection logic
        if (state.selectedCard && state.selectedCard.handIndex === handIndex) {
            state.selectedCard = null;
            cardEl.classList.remove('selected');
        } else {
            document.querySelectorAll('.card.selected').forEach(c => c.classList.remove('selected'));
            state.selectedCard = { player, handIndex, card };
            cardEl.classList.add('selected');
        }
    }

    function handleSlotClick(e) {
        const slot = e.target.closest('.card-slot');
        // Only proceed if a card is selected and a slot is clicked
        if (state.selectedCard && slot) {
            const { player, handIndex } = state.selectedCard;
            const targetZone = slot.dataset.zone;
            handlePlayAttempt(player, handIndex, targetZone);
        }
    }

    function handleDragStart(e) {
        const cardEl = e.target.closest('.card');
        if (!cardEl) { e.preventDefault(); return; }

        if (cardEl.longPressTimer) {
            clearTimeout(cardEl.longPressTimer);
        }

        const player = cardEl.dataset.player;

        // 相手のカード（UI上部）はドラッグ不可
        if (player === 'opponent') {
            e.preventDefault();
            return;
        }

        // 自分のカード（UI下部）だが、自分のターンでなければドラッグ不可
        if (state.currentPlayer !== state.myRole) {
            e.preventDefault();
            return;
        }

        const handIndex = parseInt(cardEl.dataset.handIndex, 10);
        // 自分の手札からカード情報を取得
        const card = state.players.player.hand[handIndex];
        if (card) {
            e.dataTransfer.setData('application/json', JSON.stringify({ type: 'hand', player: 'player', handIndex }));
            e.dataTransfer.effectAllowed = 'move';
        } else {
            e.preventDefault();
        }
    }

    function handleDragOver(e) {
        e.preventDefault();
        const slot = e.target.closest('.card-slot');
        if (slot) {
            slot.classList.add('drag-over');
        }
    }

    function handleDragLeave(e) {
        const slot = e.target.closest('.card-slot');
        if (slot) {
            slot.classList.remove('drag-over');
        }
    }

    function handleDrop(e) {
        e.preventDefault();
        const slot = e.target.closest('.card-slot');
        if (slot) {
            slot.classList.remove('drag-over');
        }

        let data;
        try {
            data = JSON.parse(e.dataTransfer.getData('application/json'));
        } catch (error) {
            return; // Exit if data is not valid JSON
        }

        if (!data) return;

        // Handle playing cards from hand
        if (data.type === 'hand') {
            const { player, handIndex } = data;
            // This should only be for the local player
            if (player !== 'player') return;

            const card = state.players[player].hand[handIndex];
            if (!card) return;

            // Handle Skill Cards specifically
            if (card.type === 'スキル') {
                // If dropped on graveyard, just discard it
                if (slot && slot.dataset.zone.endsWith('-graveyard')) {
                    sendAction({ type: 'DISCARD_CARD', payload: { cardId: card.id } });
                } else {
                    // Otherwise, use it
                    sendAction({ type: 'USE_SKILL', payload: { cardId: card.id } });
                }
                return;
            }

            // Playing other cards requires a slot
            if (!slot) return;
            const targetZone = slot.dataset.zone;
            handlePlayAttempt(player, handIndex, targetZone);
            return;
        }

        // Handle moving cards on the field (requires a slot)
        if (data.type === 'field') {
            if (!slot) return;
            const targetZone = slot.dataset.zone;
            const { player: sourcePlayer, zone: sourceZone } = data;

            // Player can only move their own cards on their turn
            if (sourcePlayer !== 'player' || state.currentPlayer !== state.myRole) return;

            sendAction({ type: 'MOVE_CARD', payload: { sourceZone, targetZone } });
        }
    }


    // --- 初期化 ---
    function init() {
        // Deck Load Listeners
        if (elements.loadPlayerDeckBtn) {
            elements.loadPlayerDeckBtn.addEventListener('click', () => {
                state.deckToLoad.player = 'player';
                elements.zipUpload.value = null;
                elements.zipUpload.click();
            });
        }
        if (elements.loadOpponentDeckBtn) {
            elements.loadOpponentDeckBtn.addEventListener('click', () => {
                state.deckToLoad.player = 'opponent';
                elements.zipUpload.value = null;
                elements.zipUpload.click();
            });
        }
        elements.zipUpload.addEventListener('change', handleZipUpload);

        // Game Listeners
        document.getElementById('start-as-first-player').addEventListener('click', () => {
            // 先攻プレイヤーがゲームの初期状態をすべて決定する
            if (state.myRole !== 'player') return;

            // 0. ゲームシードを生成
            const gameSeed = Math.floor(Math.random() * 1000000);

            // 1. 両プレイヤーのデッキをシャッフル (シードを使用)
            const playerDeck = shuffleArray([...state.players.player.deck], gameSeed);
            const opponentDeck = shuffleArray([...state.players.opponent.deck], gameSeed + 1);

            // 2.【新】禁止カード候補を2枚ずつ決定
            const playerBannedChoice = [playerDeck.pop(), playerDeck.pop()];
            const opponentBannedChoice = [opponentDeck.pop(), opponentDeck.pop()];

            // 3.【新】初期手札を決定 (先攻2枚、後攻3枚)
            const playerHand = [];
            const opponentHand = [];
            for (let i = 0; i < 2; i++) { if(playerDeck.length > 0) playerHand.push(playerDeck.pop()); }
            for (let i = 0; i < 3; i++) { if(opponentDeck.length > 0) opponentHand.push(opponentDeck.pop()); }

            // 4. START_GAME アクションを送信
            const payload = {
                gameSeed,
                playerDeck,
                opponentDeck,
                playerBannedChoice,
                opponentBannedChoice,
                playerHand,
                opponentHand
            };
            sendAction({ type: 'START_GAME', payload });
        });
        // document.getElementById('start-as-second-player').addEventListener('click', () => startGame(false)); // 不要になった
        elements.turnEndButton.addEventListener('click', () => {
            if (state.currentPlayer === state.myRole) {
                initiateTurnEndSequence();
            } else {
                showNotification('相手のターンです。', 'error');
            }
        });
        elements.skillChargeButton.addEventListener('click', handleSkillCharge);
        elements.leaderSkillButton.addEventListener('click', handleLeaderSkill);
        elements.confirmMulliganButton.addEventListener('click', handleMulliganConfirmation);

        // HP Adjust Controls Listener
        elements.hpAdjustControls.addEventListener('click', e => {
            if (e.target.tagName !== 'BUTTON' || !state.hpAdjust.target) return;
            const amount = parseInt(e.target.dataset.amount, 10);
            const { player, zone } = state.hpAdjust.target;
            // Send the action with absolute player and zone context
            sendAction({ type: 'ADJUST_HP', payload: { player, zone, amount } });
            hideHpControls(); // Hide controls after sending action
        });

        // Pile Viewer Listeners
        elements.pileViewerControls.addEventListener('click', e => { if (e.target.tagName === 'BUTTON') handlePileViewerAction(e.target.dataset.action); });
        elements.pileViewerList.addEventListener('click', e => {
            const item = e.target.closest('.pile-card-item');
            if (item) {
                const currentlySelected = elements.pileViewerList.querySelector('.selected');
                if (currentlySelected) currentlySelected.classList.remove('selected');
                item.classList.add('selected');
                state.pileViewer.selectedCardIndex = parseInt(item.dataset.index, 10);
                const moveButton = elements.pileViewerControls.querySelector('[data-action="move_to_hand"]');
                if (moveButton) moveButton.disabled = false;
                const moveToLostButton = elements.pileViewerControls.querySelector('[data-action="move_to_lost"]');
                if (moveToLostButton) moveToLostButton.disabled = false;
            }
        });

        // Context Menu Listeners
        elements.buildingContextMenu.querySelector('[data-action="activate_building"]').addEventListener('click', handleBuildingEffectActivation);
        elements.closeBuildingContextMenuButton.addEventListener('click', closeContextMenu);
        elements.cancelTrapListButton.addEventListener('click', () => { elements.trapListModal.style.display = 'none'; });
        elements.cardViewerModal.addEventListener('click', () => { elements.cardViewerModal.style.display = 'none'; });

        // Hand Card Context Menu Listener
        elements.floatingContextMenu.addEventListener('click', (e) => {
            const button = e.target.closest('button');
            if (!button) return;

            const action = button.dataset.action;
            const { player, card, zone, handIndex } = state.contextMenuTarget || {};
            
            if (!action || !card) {
                closeContextMenu();
                return;
            }

            if (action === 'view-card') {
                elements.cardViewerImage.src = card.imageUrl;
                elements.cardViewerModal.style.display = 'flex';
            } else if (action === 'hand-to-graveyard') {
                sendAction({ type: 'DISCARD_CARD', payload: { cardId: card.id } });
            } else if (action === 'use-skill') {
                sendAction({ type: 'USE_SKILL', payload: { cardId: card.id } });
            } else if (action === 'move-card') {
                const destination = button.dataset.destination;
                sendAction({ type: 'MOVE_FIELD_CARD_TO_PILE', payload: { sourceZone: zone, destinationPile: destination } });
            }
            
            closeContextMenu();
        });

        // Manual Cost Control Listeners
        document.querySelectorAll('.cost-adjust').forEach(button => {
            button.addEventListener('click', e => {
                const targetPlayer = e.target.dataset.player; // 'player' or 'opponent'
                const amount = parseInt(e.target.dataset.amount, 10);
                sendAction({ type: 'ADJUST_COST', payload: { targetPlayer, amount } });
            });
        });

        // Game Board Listeners
        const gameWrapper = document.getElementById('game-wrapper');
        gameWrapper.addEventListener('touchstart', handleTouchStart, { passive: false });
        gameWrapper.addEventListener('touchmove', handleTouchMove, { passive: false });
        gameWrapper.addEventListener('touchend', handleTouchEnd, { passive: false });

        ['player', 'opponent'].forEach(p => {
            if (!elements[p] || !elements[p].field) return;
            addDeckInteractionListener(elements[p].field.querySelector('.deck'), p);
            elements[p].field.querySelector('.graveyard').addEventListener('click', () => openPileViewer(p, 'graveyard'));
            elements[p].field.querySelector('.lost').addEventListener('click', () => openPileViewer(p, 'lostZone'));
            elements[p].field.querySelector('[data-zone$="-banned"]').addEventListener('click', () => openPileViewer(p, 'bannedZone'));
            // elements[p].hand.addEventListener('click', handleHandCardClick); // This is now handled in renderHands
            elements[p].hand.addEventListener('dragstart', handleDragStart);
            elements[p].field.addEventListener('click', handleFieldClick);
            elements[p].field.addEventListener('dblclick', handleFieldDoubleClick);
            elements[p].field.addEventListener('dragover', handleDragOver);
            elements[p].field.addEventListener('dragleave', handleDragLeave);
            elements[p].field.addEventListener('drop', handleDrop);
        });

        // Initial Render
        updateUI();
        initNetwork(); // ネットワーク初期化を追加
    }

    function initNetwork() {
        state.peer = new Peer();

        state.peer.on('open', (id) => {
            console.log('My peer ID is: ' + id);
            state.myPeerId = id;
            elements.myPeerId.textContent = id;

            // IDコピー機能を追加
            elements.myPeerId.parentElement.addEventListener('click', () => {
                navigator.clipboard.writeText(id).then(() => {
                    showNotification('IDをコピーしました！', 'success');
                }).catch(err => {
                    showNotification('コピーに失敗しました', 'error');
                    console.error('Failed to copy ID: ', err);
                });
            });
        });

        elements.connectBtn.addEventListener('click', () => {
            const opponentId = elements.opponentPeerId.value;
            if (opponentId) {
                elements.loadingIndicator.style.display = 'block'; // 接続中に表示
                console.log('Connecting to peer: ' + opponentId);
                const conn = state.peer.connect(opponentId);
                setupConnection(conn);
            }
        });

        state.peer.on('connection', (conn) => {
            console.log('Incoming connection from: ' + conn.peer);
            setupConnection(conn);
        });

        state.peer.on('error', (err) => {
            elements.loadingIndicator.style.display = 'none'; // エラー時にも非表示
            console.error('PeerJS error:', err);
            showNotification(`接続エラー: ${err.type}`, 'error');
        });
    }

    function setupConnection(conn) {
        state.conn = conn;
        elements.connectionStatus.textContent = '接続中...';

        conn.on('open', () => {
            elements.loadingIndicator.style.display = 'none'; // 接続成功で非表示
            elements.connectionStatus.textContent = '接続済み';
            showNotification(`ID: ${conn.peer} と接続しました。`, 'success');

            // 接続UIを非表示にし、先攻後攻選択モーダルを開く
            document.getElementById('network-controls').style.display = 'none';
            openTurnPreferenceModal();
        });

        conn.on('data', (data) => {
            console.log('Received data:', data);
            // 受信したデータに基づいてゲーム状態を更新する
            handleReceivedAction(data);
        });

        conn.on('close', () => {
            elements.connectionStatus.textContent = '切断';
            showNotification('接続が切れました。', 'error');
            state.conn = null;
        });
    }

    function openTurnPreferenceModal() {
        elements.turnPreferenceModal.style.display = 'flex';
        
        const handleSelection = (preference) => {
            elements.turnPreferenceModal.style.display = 'none';
            showNotification('あなたの希望を送信しました。相手の選択を待っています...', 'success');
            sendAction({ type: 'CHOOSE_TURN_PREFERENCE', payload: { preference } });
        };

        elements.preferFirstBtn.addEventListener('click', () => handleSelection('first'), { once: true });
        elements.preferSecondBtn.addEventListener('click', () => handleSelection('second'), { once: true });
    }

    function determineRoles() {
        const myPref = state.myTurnPreference;
        const opPref = state.opponentTurnPreference;

        if (myPref !== opPref) {
            // 希望が被らなかった場合
            state.myRole = (myPref === 'first') ? 'player' : 'opponent';
            showDeckLoadUI();
        } else {
            // 希望が被った場合、IDが小さい方が決定権を持つ
            if (state.myPeerId < state.conn.peer) {
                showNotification('希望が重複したため、ランダムで決定します...', 'success');
                const isFirst = Math.random() < 0.5;
                state.myRole = isFirst ? 'player' : 'opponent';
                const opponentRole = isFirst ? 'opponent' : 'player';
                // 相手にだけ通知するため、selfApplyをfalseに設定
                sendAction({ type: 'SET_ROLES', payload: { role: opponentRole } }, false);
                showDeckLoadUI();
            } else {
                // 相手の決定を待つ
                showNotification('希望が重複しました。相手が役割を決定するのを待っています...');
            }
        }
    }

    function showDeckLoadUI() {
        if (state.myRole) {
            const roleText = state.myRole === 'player' ? '先攻(Player)' : '後攻(Opponent)';
            showNotification(`あなたは ${roleText} です。`, 'success');
            document.getElementById('deck-load-controls').style.display = 'flex';
        }
    }

    // アクションを相手に送信し、自分でも実行する
    function sendAction(action, selfApply = true) {
        const actionWithSender = { ...action, sender: state.myPeerId }; // senderをmyPeerIdに変更
        if (state.conn && state.conn.open) {
            state.conn.send(actionWithSender);
        }
        // 自分にも適用する場合のみ、自分のゲーム状態も更新
        if (selfApply) {
            handleReceivedAction(actionWithSender);
        }
    }

    // 受信したアクションを処理する
    async function handleReceivedAction(action) {
        state.actionQueue.push(action);
        if (state.isProcessingAction) return;

        state.isProcessingAction = true;

        while (state.actionQueue.length > 0) {
            const currentAction = state.actionQueue.shift();
            console.log('Handling action:', currentAction);

            // The original switch statement
            switch (currentAction.type) {
                case 'CHOOSE_TURN_PREFERENCE': {
                    const { preference } = currentAction.payload;
                    const isMyChoice = currentAction.sender === state.myPeerId;

                    if (isMyChoice) {
                        state.myTurnPreference = preference;
                    } else {
                        state.opponentTurnPreference = preference;
                    }

                    // 両方の選択が揃ったら役割を決定
                    if (state.myTurnPreference && state.opponentTurnPreference) {
                        determineRoles();
                    }
                    updateUI(); // Update debug info
                    break;
                }
                case 'SET_ROLES': {
                    const { role } = currentAction.payload;
                    // This action is only received by the other player
                    state.myRole = role;
                    showDeckLoadUI();
                    updateUI(); // Update debug info
                    break;
                }
                case 'SKILL_CHARGE': {
                    const playerKey = currentAction.sender === state.myPeerId ? 'player' : 'opponent';
                    const playerState = state.players[playerKey];
                
                    if (playerState.currentCost >= 1 && playerState.leaderCard && playerState.skillCharge < playerState.leaderCard.cost) {
                        playerState.currentCost -= 1;
                        playerState.skillCharge += 1;
                        playerState.hasUsedSkillChargeThisTurn = true;
                
                        if (currentAction.sender !== state.myPeerId) {
                            showNotification(`相手がスキルチャージしました。`);
                        }
                    }
                    updateUI();
                    break;
                }
                case 'DISCARD_CARD': {
                    const { cardId } = currentAction.payload;
                    const playerKey = currentAction.sender === state.myPeerId ? 'player' : 'opponent';
                    const playerState = state.players[playerKey];
                
                    const handIndex = playerState.hand.findIndex(c => c.id === cardId);
                    if (handIndex > -1) {
                        const [discardedCard] = playerState.hand.splice(handIndex, 1);
                        playerState.graveyard.push(discardedCard);
                
                        if (currentAction.sender === state.myPeerId) {
                            showNotification(`手札から「${discardedCard.name}」を捨てました。`);
                        } else {
                            showNotification(`相手が手札からカードを1枚捨てました。`); // Do not reveal card name
                        }
                    }
                    updateUI();
                    break;
                }
                case 'START_GAME': {
                    // This is a new action that replaces the old startGame() calls
                    handleStartGame(currentAction.payload);
                    break;
                }
                case 'DECK_LOADED': {
                    const { deck, leader } = currentAction.payload;
                    const isMyDeck = currentAction.sender === state.myPeerId;
                    const playerToUpdate = isMyDeck ? state.players.player : state.players.opponent;
                    const idPrefix = currentAction.sender; // Use peerId as prefix
    
                    let cardIdCounter = 0;
                    const finalDeck = deck.map(card => ({
                        ...card,
                        id: `${idPrefix}-card-${cardIdCounter++}`
                    }));
                    if (leader) {
                        leader.id = `${idPrefix}-leader-${cardIdCounter++}`;
                    }
    
                    playerToUpdate.deck = finalDeck;
                    playerToUpdate.leaderCard = leader;
                    playerToUpdate.isDeckLoaded = true;
    
                    if (isMyDeck) {
                        showNotification('あなたのデッキが読み込まれました。', 'success');
                    } else {
                        showNotification('相手のデッキが読み込まれました。', 'success');
                    }
    
                    checkReadyToStart();
                    updateUI();
                    break;
                }
                case 'ANNOUNCE_BAN_CHOICE': {
                    const { bannedCard, handCard } = currentAction.payload;
                    const isMyChoice = currentAction.sender === state.myPeerId;

                    if (!isMyChoice) {
                        // This is the opponent's choice
                        const opponent = state.players.opponent;
                        opponent.bannedZone.push(bannedCard);
                        opponent.bannedCardName = bannedCard.name;
                        opponent.hand.push(handCard);
                        
                        state.opponentBanAnnounced = true;
                        if (state.resolveOpponentBan) {
                            state.resolveOpponentBan();
                            state.resolveOpponentBan = null;
                        }
                        showNotification('相手が禁止カードを決定しました。', 'success');
                    }
                    updateUI();
                    break;
                }
                case 'SHUFFLE_DECK': {
                    // This action is only ever processed by the opponent
                    const { shuffleSeed } = currentAction.payload;
                    const playerState = state.players.opponent;
                    playerState.deck = shuffleArray(playerState.deck, shuffleSeed);
                    showNotification('相手が山札をシャッフルしました。');
                    updateUI();
                    break;
                }
                case 'MOVE_FROM_PILE': {
                    const { sourcePile, destinationPile, cardId } = currentAction.payload;
                    const playerKey = currentAction.sender === state.myPeerId ? 'player' : 'opponent';
                    const playerState = state.players[playerKey];

                    const cardIndex = playerState[sourcePile].findIndex(c => c.id === cardId);
                    if (cardIndex > -1) {
                        const [movedCard] = playerState[sourcePile].splice(cardIndex, 1);
                        playerState[destinationPile].push(movedCard);

                        if (currentAction.sender === state.myPeerId) {
                             const pileName = { deck: '山札', graveyard: '墓地' }[sourcePile];
                             const destName = { hand: '手札', lostZone: 'ロスト' }[destinationPile];
                             showNotification(`${pileName}から${destName}へカードを移動しました。`);
                        }
                    }
                    updateUI();
                    break;
                }
                                                case 'SYNC_STATE': {
                    if (currentAction.sender === state.myPeerId) {
                        break;
                    }

                    const { turn, currentPlayer, players: receivedPlayers, phase, isGameOver } = currentAction.payload;

                    const cardImageMap = new Map();
                    const collectImageUrls = (card) => {
                        if (card && card.id && card.imageUrl) {
                            cardImageMap.set(card.id, card.imageUrl);
                        }
                    };

                    for (const playerKey in state.players) {
                        const player = state.players[playerKey];
                        ['deck', 'hand', 'graveyard', 'lostZone', 'bannedZone'].forEach(pileName => {
                            player[pileName]?.forEach(collectImageUrls);
                        });
                        for (const zone in player.field) {
                            const cardOrPile = player.field[zone];
                            if (Array.isArray(cardOrPile)) {
                                cardOrPile.forEach(collectImageUrls);
                            } else if (cardOrPile) {
                                collectImageUrls(cardOrPile);
                            }
                        }
                        if (player.leaderCard) collectImageUrls(player.leaderCard);
                    }

                    state.turn = turn;
                    state.currentPlayer = currentPlayer;
                    state.phase = phase;
                    state.isGameOver = isGameOver;

                    const initialPlayerField = { 'player-unit-1': null, 'player-unit-2': null, 'player-unit-3': null, 'player-unit-4': null, 'player-unit-5': null, 'player-unit-6': null, 'player-trap': [], 'player-equip-1': null, 'player-equip-2': null, 'player-building': null, 'player-leader': null };
                    const initialOpponentField = { 'opponent-unit-1': null, 'opponent-unit-2': null, 'opponent-unit-3': null, 'opponent-unit-4': null, 'opponent-unit-5': null, 'opponent-unit-6': null, 'opponent-trap': [], 'opponent-equip-1': null, 'opponent-equip-2': null, 'opponent-building': null, 'opponent-leader': null };

                    const myNewState = receivedPlayers.opponent;
                    const myNewField = JSON.parse(JSON.stringify(initialPlayerField));
                    if (myNewState && myNewState.field) {
                        for (const key in myNewState.field) {
                            const newKey = key.replace('opponent-', 'player-');
                            if (myNewField.hasOwnProperty(newKey)) {
                                myNewField[newKey] = myNewState.field[key];
                            }
                        }
                    }
                    if(myNewState) myNewState.field = myNewField;
                    state.players.player = myNewState;

                    const opponentNewState = receivedPlayers.player;
                    const opponentNewField = JSON.parse(JSON.stringify(initialOpponentField));
                    if (opponentNewState && opponentNewState.field) {
                        for (const key in opponentNewState.field) {
                            const newKey = key.replace('player-', 'opponent-');
                            if (opponentNewField.hasOwnProperty(newKey)) {
                                opponentNewField[newKey] = opponentNewState.field[key];
                            }
                        }
                    }
                    if(opponentNewState) opponentNewState.field = opponentNewField;
                    state.players.opponent = opponentNewState;

                    const restoreImageUrl = (card) => {
                        if (card && card.id && !card.imageUrl && cardImageMap.has(card.id)) {
                            card.imageUrl = cardImageMap.get(card.id);
                        }
                    };

                    for (const playerKey in state.players) {
                        const player = state.players[playerKey];
                        if (!player) continue;
                        ['deck', 'hand', 'graveyard', 'lostZone', 'bannedZone'].forEach(pileName => {
                            player[pileName]?.forEach(restoreImageUrl);
                        });
                        for (const zone in player.field) {
                            const cardOrPile = player.field[zone];
                            if (Array.isArray(cardOrPile)) {
                                cardOrPile.forEach(restoreImageUrl);
                            } else if (cardOrPile) {
                                restoreImageUrl(cardOrPile);
                            }
                        }
                        if (player.leaderCard) restoreImageUrl(player.leaderCard);
                    }

                    showNotification('あなたのターンです。', 'success');
                    updateUI();
                    break;
                }
                                
                                                case 'GAME_OVER': {                    const { winner } = currentAction.payload;
                    gameOver(winner);
                    break;
                }                case 'EXECUTE_MULLIGAN': {
                    const { returnedIndices } = currentAction.payload;
                    const isMyMulligan = currentAction.sender === state.myPeerId;
                    const player = isMyMulligan ? state.players.player : state.players.opponent;

                    // 1. Return cards to deck
                    const returnedCards = [];
                    // Sort indices descending to avoid messing up indices during splice
                    const sortedIndices = [...returnedIndices].sort((a, b) => b - a);
                    for (const index of sortedIndices) {
                        returnedCards.push(player.hand.splice(index, 1)[0]);
                    }
                    player.deck.push(...returnedCards);

                    // 2. Shuffle deck
                    player.deck = shuffleArray(player.deck, state.gameSeed + (isMyMulligan ? 2 : 3));


                    // 3. Draw new cards
                    const drawCount = returnedIndices.length;
                    for (let i = 0; i < drawCount; i++) {
                        if (player.deck.length > 0) {
                            player.hand.push(player.deck.pop());
                        }
                    }

                    player.hasMulliganed = true;

                    if (isMyMulligan) {
                        showNotification(`${drawCount}枚のカードを交換しました。`);
                    } else {
                        showNotification(`相手が${drawCount}枚のカードを交換しました。`);
                    }

                    // Check if both players are done
                    if (state.players.player.hasMulliganed && state.players.opponent.hasMulliganed) {
                        finalizeGameStart();
                    } else if (isMyMulligan) {
                        showNotification('相手のマリガンを待っています...');
                    }

                    updateUI();
                    break;
                }
                case 'PLAY_CARD': {
                    let { cardId, zone } = currentAction.payload; // zoneを再代入可能にする
                    const isMyPlay = currentAction.sender === state.myPeerId;
                    const player = isMyPlay ? state.players.player : state.players.opponent;

                    // 相手のアクションの場合、ゾーン名を変換する
                    if (!isMyPlay) {
                        if (zone.startsWith('player-')) {
                            zone = zone.replace('player-', 'opponent-');
                        } else if (zone.startsWith('opponent-')) {
                            zone = zone.replace('opponent-', 'player-');
                        }
                    }

                    const handIndex = player.hand.findIndex(c => c.id === cardId);
                    if (handIndex === -1) {
                        if (isMyPlay) showNotification('プレイしようとしたカードが手札に見つかりません。', 'error');
                        break; 
                    }
                    const card = player.hand[handIndex];

                    // --- ここから playCard 関数のロジックを移植・改変 ---
                    if (card.name === player.bannedCardName) {
                        if (isMyPlay) showNotification(`「${card.name}」は使用禁止カードです。`, 'error');
                        break;
                    }

                    // 建物カードの処理
                    if (card.type === '建物') {
                        if (!zone.endsWith('-building')) {
                            if (isMyPlay) showNotification('建物は建物のゾーンにのみ配置できます。', 'error');
                            break;
                        }
                        if (player.currentCost < card.cost) {
                            if (isMyPlay) showNotification(`コストが足りません。(${player.currentCost}/${card.cost})`, 'error');
                            break;
                        }

                        // Validation passed
                        if (!isMyPlay) {
                            showNotification(`相手が「${card.name}」をプレイしました。`);
                        }

                        if (player.field[zone]) { // 既に建物がある場合
                            const oldBuilding = player.field[zone];
                            player.graveyard.push(oldBuilding);
                        }
                        player.currentCost -= card.cost;
                        const [newBuilding] = player.hand.splice(handIndex, 1);
                        newBuilding.owner = currentAction.sender; // ownerをPeerIDで管理
                        newBuilding.hasBeenUsedThisTurn = false;
                        player.field[zone] = newBuilding;
                    } else {
                        // 建物以外のカードの処理
                        if (player.field[zone]) { 
                            if (isMyPlay) showNotification('その場所には既にカードがあります。', 'error');
                            break; 
                        }
                        const zoneType = zone.split('-')[1];
                        const cardType = card.type;
                        let isValidPlacement = false;
                        if (cardType === 'ユニット' && zoneType === 'unit') { isValidPlacement = true; }
                        else if (cardType === '武器' && zone.endsWith('equip-1')) { isValidPlacement = true; }
                        else if (cardType === '防具' && zone.endsWith('equip-2')) { isValidPlacement = true; }

                        if (cardType === 'トラップ') {
                            if (isMyPlay) showNotification('トラップカードはターン終了時にセットします。', 'error');
                            break;
                        }
                        if (!isValidPlacement) {
                            if (isMyPlay) showNotification(`その場所には配置できません。(カードタイプ: ${cardType}, ゾーンタイプ: ${zoneType})`, 'error');
                            break;
                        }
                        if (player.currentCost < card.cost) { 
                            if (isMyPlay) showNotification(`コストが足りません。(${player.currentCost}/${card.cost})`, 'error'); 
                            break; 
                        }

                        // All validation passed, notify opponent
                        if (!isMyPlay) {
                            showNotification(`相手が「${card.name}」をプレイしました。`);
                        }

                        player.currentCost -= card.cost;
                        const [playedCard] = player.hand.splice(handIndex, 1);
                        if (playedCard.type === 'ユニット' || playedCard.type === '武器') playedCard.canAttack = false;
                        player.field[zone] = playedCard;
                    }
                    
                    // 自分が行ったアクションの場合のみ、選択を解除
                    if (isMyPlay) {
                        state.selectedCard = null;
                        document.querySelectorAll('.card.selected').forEach(c => c.classList.remove('selected'));
                    }

                    updateUI();
                    break;
                }
                case 'SKILL_CHARGE': {
                    const isMySkillCharge = currentAction.sender === state.myPeerId;
                    const chargePlayer = isMySkillCharge ? state.players.player : state.players.opponent;
                    chargePlayer.currentCost -= 1;
                    chargePlayer.skillCharge += 1;
                    chargePlayer.hasUsedSkillChargeThisTurn = true;
                    if (isMySkillCharge) {
                        showNotification('スキルチャージ！', 'success');
                    }
                    updateUI();
                    break;
                }
                case 'LEADER_SKILL': {
                    const isMyLeaderSkill = currentAction.sender === state.myPeerId;
                    const skillPlayer = isMyLeaderSkill ? state.players.player : state.players.opponent;
                    if (skillPlayer.leaderCard) {
                        if(!isMyLeaderSkill){
                            showNotification(`相手がリーダースキル「${skillPlayer.leaderCard.name}」を発動！`, 'success');
                        } else {
                            showNotification(`リーダースキル「${skillPlayer.leaderCard.name}」発動！`, 'success');
                        }
                        skillPlayer.skillCharge = 0;
                        skillPlayer.hasUsedLeaderSkillThisTurn = true;
                    }
                    updateUI();
                    break;
                }
                case 'ADJUST_COST': {
                    const { targetPlayer, amount } = currentAction.payload;
                    const isMyCostAction = currentAction.sender === state.myPeerId;

                    const playerToAdjust = isMyCostAction ? 
                        state.players[targetPlayer] :
                        (targetPlayer === 'player' ? state.players.opponent : state.players.player);

                    if (playerToAdjust) {
                        playerToAdjust.currentCost = Math.max(0, playerToAdjust.currentCost + amount);
                    }
                    updateUI();
                    break;
                }
                case 'USE_SKILL': {
                    const { cardId } = currentAction.payload;
                    const isMySkillUse = currentAction.sender === state.myPeerId;
                    const useSkillPlayer = isMySkillUse ? state.players.player : state.players.opponent;

                    const skillHandIndex = useSkillPlayer.hand.findIndex(c => c.id === cardId);
                    if (skillHandIndex === -1) break; 

                    const skillCard = useSkillPlayer.hand[skillHandIndex];

                    // Validation
                    if (skillCard.name === useSkillPlayer.bannedCardName) {
                        if (isMySkillUse) showNotification(`「${skillCard.name}」は使用禁止カードです。`, 'error');
                        break;
                    }
                    if (useSkillPlayer.currentCost < skillCard.cost) {
                        if (isMySkillUse) showNotification('コストが足りません。', 'error');
                        break;
                    }

                    // All validation passed, notify opponent
                    if (!isMySkillUse) {
                        showNotification(`相手がスキル「${skillCard.name}」を使用しました。`);
                    }

                    // Execution
                    useSkillPlayer.currentCost -= skillCard.cost;
                    const [usedCard] = useSkillPlayer.hand.splice(skillHandIndex, 1);
                    useSkillPlayer.graveyard.push(usedCard);
                    
                    if (isMySkillUse) {
                        showNotification(`スキル「${usedCard.name}」を使用！`);
                        state.selectedCard = null;
                        document.querySelectorAll('.card.selected').forEach(c => c.classList.remove('selected'));
                    }
                    updateUI();
                    break;
                }
                case 'DISCARD_CARD': {
                    const { cardId } = currentAction.payload;
                    const isMyDiscard = currentAction.sender === state.myPeerId;
                    const discardPlayer = isMyDiscard ? state.players.player : state.players.opponent;

                    const handIndex = discardPlayer.hand.findIndex(c => c.id === cardId);
                    if (handIndex === -1) break;

                    const [discardedCard] = discardPlayer.hand.splice(handIndex, 1);
                    discardPlayer.graveyard.push(discardedCard);

                    if (isMyDiscard) {
                        showNotification(`「${discardedCard.name}」を捨てました。`);
                    }
                    updateUI();
                    break;
                }
                case 'TOGGLE_EXHAUST': {
                    const { zone: exhaustZone } = currentAction.payload;
                    const isMyToggle = currentAction.sender === state.myPeerId;
                    const togglePlayerKey = isMyToggle ? 'player' : 'opponent';
                    const finalExhaustZone = isMyToggle ? exhaustZone : exhaustZone.replace('player-', 'opponent-');

                    const cardToToggle = state.players[togglePlayerKey].field[finalExhaustZone];
                    if (cardToToggle) {
                        if (cardToToggle.type === 'ユニット' || cardToToggle.type === '武器') {
                            cardToToggle.canAttack = !cardToToggle.canAttack;
                            if (isMyToggle) showNotification(cardToToggle.canAttack ? '攻撃可能' : '行動済み');
                        } else if (cardToToggle.type === '建物') {
                            cardToToggle.hasBeenUsedThisTurn = !cardToToggle.hasBeenUsedThisTurn;
                            if (isMyToggle) showNotification(cardToToggle.hasBeenUsedThisTurn ? `建物「${cardToToggle.name}」を使用！` : `建物「${cardToToggle.name}」を未使用に戻しました。`);
                        }
                    }
                    updateUI();
                    break;
                }
                case 'ADJUST_HP': {
                    const { player: hpPlayer, zone: hpZone, amount: hpAmount } = currentAction.payload;
                    const isMyHpAction = currentAction.sender === state.myPeerId;
                    const hpTargetPlayerKey = isMyHpAction ? hpPlayer : (hpPlayer === 'player' ? 'opponent' : 'player');
                    const hpTargetZone = isMyHpAction ? hpZone : hpZone.replace(hpPlayer, hpTargetPlayerKey);

                    const cardToAdjust = state.players[hpTargetPlayerKey]?.field[hpTargetZone];
                    if (cardToAdjust && cardToAdjust.hasOwnProperty('hp')) {
                        cardToAdjust.hp = Math.max(0, cardToAdjust.hp + hpAmount);

                        if (cardToAdjust.hp <= 0) {
                            if (cardToAdjust.type === 'ユニット') {
                                state.players[hpTargetPlayerKey].graveyard.push(cardToAdjust);
                                state.players[hpTargetPlayerKey].field[hpTargetZone] = null;
                                showNotification(`「${cardToAdjust.name}」が破壊され墓地に置かれた。`);
                            } else if (cardToAdjust.type === 'リーダー') {
                                state.players[hpTargetPlayerKey].hp = 0;
                                const winner = hpTargetPlayerKey === 'player' ? 'opponent' : 'player';
                                sendAction({ type: 'GAME_OVER', payload: { winner } });
                            }
                        } else if (cardToAdjust.type === 'リーダー') {
                            state.players[hpTargetPlayerKey].hp = cardToAdjust.hp;
                        }
                    }
                    updateUI();
                    break;
                }
                case 'MOVE_CARD': {
                    const { sourceZone, targetZone } = currentAction.payload;
                    const isMyMove = currentAction.sender === state.myPeerId;
                    const movePlayerKey = isMyMove ? 'player' : 'opponent';
                    
                    const finalSourceZone = isMyMove ? sourceZone : sourceZone.replace('player-', 'opponent-');
                    const finalTargetZone = isMyMove ? targetZone : targetZone.replace('player-', 'opponent-');

                    const sourceCard = state.players[movePlayerKey].field[finalSourceZone];
                    if (!sourceCard) break;

                    // Moving to graveyard
                    if (finalTargetZone.endsWith('-graveyard')) {
                        state.players[movePlayerKey].graveyard.push(sourceCard);
                        state.players[movePlayerKey].field[finalSourceZone] = null;
                    } else {
                        // Moving to another field slot
                        if (state.players[movePlayerKey].field[finalTargetZone]) break; // Slot occupied

                        const sourceCardType = sourceCard.type;
                        const targetZoneType = finalTargetZone.split('-')[1];
                        let isValidPlacement = false;
                        if (sourceCardType === 'ユニット' && targetZoneType === 'unit') isValidPlacement = true;
                        if (sourceCardType === '武器' && finalTargetZone.endsWith('equip-1')) isValidPlacement = true;
                        if (sourceCardType === '防具' && finalTargetZone.endsWith('equip-2')) isValidPlacement = true;

                        if (isValidPlacement) {
                            state.players[movePlayerKey].field[finalTargetZone] = sourceCard;
                            state.players[movePlayerKey].field[finalSourceZone] = null;
                        } else {
                            if (isMyMove) showNotification('その場所には移動できません。', 'error');
                        }
                    }
                    updateUI();
                    break;
                }
                case 'MOVE_FIELD_CARD_TO_PILE': {
                    const { sourceZone, destinationPile } = currentAction.payload;
                    const isMyAction = currentAction.sender === state.myPeerId;
                    const playerKey = isMyAction ? 'player' : 'opponent';
                    const finalSourceZone = isMyAction ? sourceZone : sourceZone.replace('player-', 'opponent-');

                    const playerState = state.players[playerKey];
                    const card = playerState.field[finalSourceZone];

                    if (card && playerState[destinationPile]) {
                        playerState[destinationPile].push(card);
                        playerState.field[finalSourceZone] = null;
                        if (isMyAction) {
                            const pileName = { hand: '手札', graveyard: '墓地', lostZone: 'ロスト' }[destinationPile] || '不明な場所';
                            showNotification(`「${card.name}」を${pileName}に移動しました。`);
                        }
                    }
                    updateUI();
                    break;
                }

                case 'ACTIVATE_BUILDING': {
                    const { zone } = currentAction.payload;
                    const isMyAction = currentAction.sender === state.myPeerId;
                    const playerKey = isMyAction ? 'player' : 'opponent';
                    const buildingZone = isMyAction ? zone : zone.replace('player-', 'opponent-');
                    
                    const building = state.players[playerKey].field[buildingZone];

                    // Validation: can only be activated on the owner's turn.
                    const isMyTurn = state.currentPlayer === state.myRole;
                    if (!building || building.hasBeenUsedThisTurn || (isMyAction && !isMyTurn)) break;

                    building.hasBeenUsedThisTurn = true;
                    showNotification(`「${building.name}」の効果が発動しました。`);
                    updateUI();
                    break;
                }
                case 'ACTIVATE_TRAP': {
                    const { trapIndex } = currentAction.payload;
                    const isMyAction = currentAction.sender === state.myPeerId;
                    const player = isMyAction ? state.players.player : state.players.opponent;
                    const trapZone = isMyAction ? 'player-trap' : 'opponent-trap';

                    if (!player.field[trapZone] || !player.field[trapZone][trapIndex]) break;

                    const trapCard = player.field[trapZone][trapIndex];
                    const unitsInGraveyard = player.graveyard.filter(c => c.type === 'ユニット');
                    const costToPay = Math.min(trapCard.cost, unitsInGraveyard.length);

                    if (isMyAction) {
                        if (costToPay < trapCard.cost) {
                            showNotification(`コストを支払うためのユニットが墓地に足りませんが、トラップを発動します。`, 'info');
                            handleGraveyardSelectionConfirmation('player', trapIndex, new Set(), []);
                        } else if (costToPay === 0) {
                            handleGraveyardSelectionConfirmation('player', trapIndex, new Set(), []);
                        } else {
                            openGraveyardSelectorModal('player', trapIndex, trapCard, unitsInGraveyard, costToPay);
                        }
                    } // For the opponent, we just wait for the PAY_TRAP_COST action
                    break;
                }
                                case 'PAY_TRAP_COST': {
                                    const { trapIndex, graveyardUnitNames } = currentAction.payload;
                                    const isMyAction = currentAction.sender === state.myPeerId;
                                    const player = isMyAction ? state.players.player : state.players.opponent;
                                    const trapZone = isMyAction ? 'player-trap' : 'opponent-trap';
                
                                    if (!player.field[trapZone] || !player.field[trapZone][trapIndex]) break;
                
                                    // Remove sacrificed cards from graveyard
                                    let sacrificedCount = 0;
                                    const remainingGraveyard = player.graveyard.filter(card => {
                                        if (sacrificedCount < graveyardUnitNames.length && card.type === 'ユニット' && graveyardUnitNames.includes(card.name)) {
                                            player.lostZone.push(card);
                                            sacrificedCount++;
                                            return false; // Remove from graveyard
                                        }
                                        return true;
                                    });
                                    player.graveyard = remainingGraveyard;
                
                                    // Move trap to lost zone
                                    const [activatedTrap] = player.field[trapZone].splice(trapIndex, 1);
                                    player.lostZone.push(activatedTrap);
                
                                    showNotification(`「${activatedTrap.name}」が発動！`);
                                    updateUI();
                                    break;
                                }
                                case 'REQUEST_IMAGE_DATA': {
                                    const { cardId } = currentAction.payload;
                                    let foundCard = null;
                                    const myPlayerState = state.players.player;
                                    const findCard = (card) => {
                                        if (card && card.id === cardId) foundCard = card;
                                    };
                                    ['deck', 'hand', 'graveyard', 'lostZone', 'bannedZone'].forEach(pileName => {
                                        if (!foundCard) myPlayerState[pileName]?.forEach(findCard);
                                    });
                                    if (!foundCard) {
                                        for (const zone in myPlayerState.field) {
                                            const cardOrPile = myPlayerState.field[zone];
                                            if (Array.isArray(cardOrPile)) {
                                                if (!foundCard) cardOrPile.forEach(findCard);
                                            } else if (cardOrPile && !foundCard) {
                                                findCard(cardOrPile);
                                            }
                                        }
                                    }
                                    if (!foundCard && myPlayerState.leaderCard) findCard(myPlayerState.leaderCard);
                
                                    if (foundCard && foundCard.imageUrl) {
                                        sendAction({ type: 'PROVIDE_IMAGE_DATA', payload: { cardId: foundCard.id, imageUrl: foundCard.imageUrl } }, false);
                                    }
                                    break;
                                }
                                case 'PROVIDE_IMAGE_DATA': {
                                    const { cardId, imageUrl } = currentAction.payload;
                                    let cardToUpdate = null;
                                    const opponentPlayerState = state.players.opponent;
                                    const findCardToUpdate = (card) => {
                                        if (card && card.id === cardId) cardToUpdate = card;
                                    };
                                    ['deck', 'hand', 'graveyard', 'lostZone', 'bannedZone'].forEach(pileName => {
                                        if (!cardToUpdate) opponentPlayerState[pileName]?.forEach(findCardToUpdate);
                                    });
                                    if (!cardToUpdate) {
                                        for (const zone in opponentPlayerState.field) {
                                            const cardOrPile = opponentPlayerState.field[zone];
                                            if (Array.isArray(cardOrPile)) {
                                                if (!cardToUpdate) cardOrPile.forEach(findCardToUpdate);
                                            } else if (cardOrPile && !cardToUpdate) {
                                                findCardToUpdate(cardOrPile);
                                            }
                                        }
                                    }
                                    if (!cardToUpdate && opponentPlayerState.leaderCard) findCardToUpdate(opponentPlayerState.leaderCard);
                
                                    if (cardToUpdate) {
                                        cardToUpdate.imageUrl = imageUrl;
                                        showNotification(`「${cardToUpdate.name}」の画像を受信しました。`, 'success');
                                        updateUI();
                                    }
                                    break;
                                }
                                default: {
                                    console.log('Unknown action type:', action.type);
                                }                            }
                        }
                
                        state.isProcessingAction = false;
                    }
                
                    function handleStartGame(payload) {
                        const { gameSeed, playerDeck, opponentDeck, playerBannedChoice, opponentBannedChoice, playerHand, opponentHand } = payload;
                        state.gameSeed = gameSeed;
                
                        const startGameControls = document.getElementById('start-game-controls');
                        if (startGameControls) startGameControls.style.display = 'none';
                
                        state.opponentBanAnnounced = false;
                
                        // Store the hands and decks temporarily
                        state.tempDecks = { playerDeck, opponentDeck };
                        state.tempHands = { playerHand, opponentHand };
                
                        const myChoiceCards = state.myRole === 'player' ? playerBannedChoice : opponentBannedChoice;
                
                        openBannedCardSelectionModal(myChoiceCards).then(selection => {
                            // This part runs after the user has made a selection.
                            handleBanSelection(selection);
                        });
                    }

    async function handleBanSelection(selection) {
        const { bannedCard, handCard } = selection;
        const { playerDeck, opponentDeck } = state.tempDecks;
        const { playerHand, opponentHand } = state.tempHands;

        // Apply the selection to the state
        if (state.myRole === 'player') {
            state.players.player.deck = playerDeck;
            state.players.player.bannedZone.push(bannedCard);
            state.players.player.bannedCardName = bannedCard.name;
            state.players.player.hand = [...playerHand, handCard];
            state.players.opponent.deck = opponentDeck;
            state.players.opponent.hand = opponentHand;
        } else {
            state.players.player.deck = opponentDeck;
            state.players.player.bannedZone.push(bannedCard);
            state.players.player.bannedCardName = bannedCard.name;
            state.players.player.hand = [...opponentHand, handCard];
            state.players.opponent.deck = playerDeck;
            state.players.opponent.hand = playerHand;
        }
        updateUI();

        // Announce the choice
        sendAction({ type: 'ANNOUNCE_BAN_CHOICE', payload: { bannedCard, handCard } });

        // Wait for the opponent
        showNotification('相手の禁止カード選択を待っています...');
        if (!state.opponentBanAnnounced) {
            await new Promise(resolve => { state.resolveOpponentBan = resolve; });
        }
        showNotification('両者の準備が整いました。');

        // Proceed to mulligan
        openMulliganModal('player');
    }

    function openBannedCardSelectionModal(cards) {
        return new Promise((resolve) => {
            const optionsContainer = elements.bannedCardOptions;
            const confirmButton = elements.confirmBannedCardSelection;
            let selectedCard = null;

            optionsContainer.innerHTML = '';
            confirmButton.disabled = true;

            cards.forEach(card => {
                const cardEl = document.createElement('div');
                cardEl.className = 'card';
                cardEl.style.backgroundImage = `url(${card.imageUrl})`;
                cardEl.style.backgroundSize = 'cover';

                cardEl.addEventListener('click', () => {
                    // すべての選択を解除
                    optionsContainer.querySelectorAll('.card').forEach(c => c.classList.remove('selected'));
                    // クリックしたカードを選択
                    cardEl.classList.add('selected');
                    selectedCard = card;
                    confirmButton.disabled = false;
                });
                addContextMenuLongPress(cardEl, card, { location: 'banned-selection' });
                optionsContainer.appendChild(cardEl);
            });

            const handleClickConfirm = () => {
                if (!selectedCard) return;

                const handCard = cards.find(c => c !== selectedCard);
                
                // モーダルを閉じる
                elements.bannedCardSelectionModal.style.display = 'none';
                
                // イベントリスナーをクリーンアップ
                confirmButton.removeEventListener('click', handleClickConfirm);

                // 選択結果を解決
                resolve({ bannedCard: selectedCard, handCard });
            };

            confirmButton.addEventListener('click', handleClickConfirm);

            elements.bannedCardSelectionModal.style.display = 'flex';
        });
    }




    init();
});
