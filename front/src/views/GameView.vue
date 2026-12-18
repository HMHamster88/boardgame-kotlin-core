<template>
    <div class="game-route">
        <div v-if="!game.type" class="atlas-card loading-card">
            <div class="loading-spinner" aria-hidden="true"></div>
            <p>{{ t('loadingGame') }}</p>
        </div>

        <!-- ------------------------------------------------------------ waiting room -->
        <div v-else-if="game.status === GameStatusEnum.CREATED" class="room-page">
            <div class="room-top">
                <router-link to="/" class="back-link">← {{ t('backToGames') }}</router-link>
                <div class="room-title-wrap">
                    <GameIcon :type="game.type" :size="40" />
                    <div>
                        <div class="room-title-line">
                            <h1>{{ game.name }}</h1>
                            <span class="atlas-status-badge waiting">{{ t('statusWaiting') }}</span>
                        </div>
                        <div class="room-sub">
                            {{ gameTypeLabel(game.type) }}
                            <template v-if="game.created"> · {{ t('createdAt', { date: formatCreated(game.created) }) }}</template>
                            <template v-if="ownerName"> · {{ t('organizer', { name: ownerName }) }}</template>
                        </div>
                    </div>
                </div>
            </div>

            <div class="room-grid">
                <section class="atlas-card settings-panel" :aria-label="t('gameSettings')">
                    <div class="settings-panel-head">
                        <div>
                            <div class="atlas-kicker">{{ t('gameSettings') }}</div>
                            <h2>{{ t('settingsTitle') }}</h2>
                            <p>{{ t('settingsSubtitle') }}</p>
                        </div>
                        <span class="owner-badge" :class="{ muted: !isGameOwner }">
                            {{ isGameOwner ? t('youOrganizer') : t('readOnly') }}
                        </span>
                    </div>

                    <div class="settings-content">
                        <component v-if="settingsComponent" :is="settingsComponent" :settings="gameSettings"
                            @performAction="peformGameAction" :canEdit="isGameOwner"></component>
                        <p v-else class="settings-placeholder">{{ t('settingsLoading') }}</p>
                    </div>

                    <div class="settings-panel-footer">
                        <p class="settings-note">{{ isGameOwner ? t('settingsNote') : t('onlyOrganizerStart') }}</p>
                        <button type="button" class="atlas-btn atlas-btn-primary start-btn" :disabled="!canStartGame" @click="startGame">
                            {{ t('startGame') }}
                        </button>
                    </div>
                </section>

                <aside class="room-side">
                    <section class="atlas-card players-card compact">
                        <div class="card-head">
                            <div>
                                <h2>{{ t('players') }}</h2>
                                <p>{{ t('playersCount', { count: game.players.length }) }}</p>
                            </div>
                            <div class="head-actions">
                                <button v-if="canJoin" type="button" class="atlas-btn atlas-btn-primary atlas-btn-small" @click="join">
                                    {{ t('join') }}
                                </button>
                                <button v-if="canAddBot" type="button" class="atlas-btn atlas-btn-primary atlas-btn-small" @click="addBot">
                                    + {{ t('addBotShort') }}
                                </button>
                            </div>
                        </div>

                        <div class="seat-list">
                            <div v-for="player in game.players" :key="player.userId" class="seat-row" :class="{ bot: player.isBot }">
                                <div class="avatar" :style="{ backgroundColor: player.color }">{{ initial(player.name) }}</div>
                                <div class="seat-info">
                                    <div class="seat-name">
                                        {{ player.name }}
                                        <span v-if="player.userId === localStore.user.id" class="chip you">{{ t('you') }}</span>
                                        <span v-if="player.userId === game.owner" class="chip host">{{ t('organizerChip') }}</span>
                                        <span v-if="player.isBot" class="chip bot">{{ t('bot') }}</span>
                                    </div>
                                    <div class="seat-meta">
                                        <span :class="player.online ? 'online-dot' : 'offline-dot'"></span>
                                        {{ player.online ? t('online') : t('offline') }}
                                    </div>
                                    <div v-if="playerComponent && gameState" class="seat-extra">
                                        <component :is="playerComponent" :player="player" :gameState="gameState" :gameSettings="gameSettings"></component>
                                    </div>
                                </div>
                                <div class="seat-actions">
                                    <button v-if="player.isBot && game.status === GameStatusEnum.CREATED" type="button"
                                        class="atlas-icon-btn small" :title="t('editBot')" :aria-label="t('editBot')" @click="editBot(player)">
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                            <path d="M4 20h4L19 9l-4-4L4 16v4Z" /><path d="M13.5 6.5 17.5 10.5" />
                                        </svg>
                                    </button>
                                    <button v-if="canKickPlayer(player)" type="button" class="atlas-icon-btn small"
                                        :class="{ danger: player.userId !== localStore.user.id }"
                                        :title="player.userId === localStore.user.id ? t('leaveGame') : t('kickPlayer')"
                                        :aria-label="player.userId === localStore.user.id ? t('leaveGame') : t('kickPlayer')"
                                        @click="kickPlayer(player)">
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                            <path d="M6 6l12 12M18 6 6 18" />
                                        </svg>
                                    </button>
                                </div>
                            </div>

                            <div v-if="game.players.length === 0" class="seat-empty">{{ t('noPlayersYet') }}</div>
                            <div v-for="seat in emptySeats" :key="'empty-' + seat" class="seat-empty">
                                <span class="plus">+</span> {{ t('emptySeat') }}
                            </div>
                        </div>
                    </section>

                    <section class="atlas-card invite-card compact">
                        <span class="invite-icon" aria-hidden="true">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M10 13a5 5 0 0 0 7.1 0l2.4-2.4a5 5 0 0 0-7.1-7.1L11 4.9" />
                                <path d="M14 11a5 5 0 0 0-7.1 0l-2.4 2.4a5 5 0 0 0 7.1 7.1l1.4-1.4" />
                            </svg>
                        </span>
                        <div class="invite-body">
                            <div class="invite-title">{{ t('inviteTitle') }}</div>
                            <div class="invite-sub">{{ t('inviteSub') }}</div>
                        </div>
                    </section>

                    <section class="atlas-card tip-card">
                        <span class="tip-icon">i</span>
                        <div>
                            <b>{{ t('tip') }}</b>
                            <p>{{ t('tipText') }}</p>
                        </div>
                    </section>
                </aside>
            </div>
        </div>

        <!-- ------------------------------------------------------------ active / finished game -->
        <div v-else-if="showGameView" class="game-page">
            <div class="game-topline">
                <div class="breadcrumb">
                    <router-link to="/" class="back-link">← {{ t('backToGames') }}</router-link>
                    <span class="slash">/</span>
                    <b>{{ game.name }}</b>
                    <span class="atlas-status-badge" :class="game.status === GameStatusEnum.FINISHED ? 'finished' : 'live'">
                        {{ game.status === GameStatusEnum.FINISHED ? t('statusFinished') : t('statusLive') }}
                    </span>
                </div>
                <div class="game-top-actions">
                    <button type="button" class="atlas-btn atlas-btn-secondary atlas-btn-small" @click="memoryLocalStore.showStatistics = true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px" aria-hidden="true">
                            <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
                        </svg>
                        {{ t('statistics') }}
                    </button>
                </div>
            </div>

            <div class="player-ribbon">
                <div v-for="(player, index) in game.players" :key="player.userId" class="ribbon-player" :class="{ active: isActivePlayer(player) }">
                    <div class="avatar" :style="{ backgroundColor: player.color }">{{ initial(player.name) }}</div>
                    <div class="rp-info">
                        <div class="rp-name">
                            {{ player.name }}
                            <span v-if="player.userId === localStore.user.id" class="chip you">{{ t('you') }}</span>
                            <span v-if="isActivePlayer(player)" class="chip">{{ t('turnChip') }}</span>
                        </div>
                        <div class="rp-meta">
                            <span :class="player.online ? 'online-dot' : 'offline-dot'"></span>
                            {{ player.online ? t('online') : t('offline') }}
                        </div>
                        <div v-if="playerComponent && gameState" class="rp-extra">
                            <component :is="playerComponent" :player="player" :gameState="gameState" :gameSettings="gameSettings"></component>
                        </div>
                    </div>
                    <div v-if="playersPoints && playersPoints[index] != null" class="rp-score">
                        <strong>{{ playersPoints[index] }}</strong>
                        <small>{{ t('pointsShort') }}</small>
                    </div>
                </div>
            </div>

            <section v-if="game.status === GameStatusEnum.FINISHED" class="atlas-card finished-banner">
                <div class="finished-head">
                    <div class="atlas-kicker">{{ t('gameFinished') }}</div>
                    <h2>{{ t('winners') }} {{ winnerNames }}</h2>
                </div>
                <div v-if="gameState?.statistics && statisticsComponent" class="finished-stats">
                    <component :is="statisticsComponent" :statistics="gameState.statistics" :game="game" :settings="gameSettings"></component>
                </div>
            </section>

            <div class="game-frame">
                <component v-if="gameState" :is="gameViewComponent" :gameSettings="gameSettings" :game="game"
                    :gameState="gameState" :playerPrivateState="playerPrivateState" :localPlayerIndex="localPlayerIndex"
                    @performAction="peformGameAction" :performActionWithResponse="performActionWithResponse"
                    :playerGameSettings="playerGameSettings" :playerGameInstaceSettings="playerGameInstaceSettings"
                    :debug="localStore.settings.debugFront"></component>
                <div v-else class="game-loading">{{ t('loadingGame') }}</div>
            </div>
        </div>

        <div v-if="memoryLocalStore.showStatistics" class="atlas-overlay" @click.self="memoryLocalStore.showStatistics = false">
            <section class="atlas-modal stats-modal" role="dialog" aria-modal="true" :aria-label="t('statistics')">
                <button type="button" class="atlas-modal-close" :aria-label="t('cancel')" @click="memoryLocalStore.showStatistics = false">×</button>
                <div class="atlas-modal-head">
                    <div class="atlas-kicker">{{ game.name }}</div>
                    <h2>{{ t('statistics') }}</h2>
                </div>
                <div class="stats-content">
                    <component v-if="statisticsComponent" :is="statisticsComponent" :statistics="gameState?.statistics" :game="game" :settings="gameSettings"></component>
                    <p v-else class="stats-empty">{{ t('noStatistics') }}</p>
                </div>
            </section>
        </div>

        <edit-bot-dialog ref="editBotDialog"></edit-bot-dialog>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, useTemplateRef, watch } from 'vue';
import { useRoute } from 'vue-router';
import {
    createDeepProxy,
    deepMerge,
    GameStatusEnum,
    type Game,
    type GameAction,
    type GamePublicState,
    type GameSettings,
    type Player,
    type PlayerPrivateState
} from 'boardgame-web-common/back';
import { useLocalStore, useMemoryLocalStore } from '../services/localStore';
import { useOruga } from '@oruga-ui/oruga-next';
import type { GameFrontService } from 'boardgame-web-common/front';
import { useI18n } from 'vue-i18n';
import EditBotDialog from '../components/EditBotDialog.vue';
import GameIcon from '../components/GameIcon.vue';
import GameClient from '../services/gameClient.ts';
import { getGameService } from '../services/gameFrontServiceSelector.ts';
import { soundService } from '../services/soundService.ts';

const oruga = useOruga();

const { messages, t, locale } = useI18n({
    locale: 'en',
    messages: {
        en: {
            statistics: 'Statistics',
            noStatistics: 'Statistics will be available once the game starts.',
            playerPoints: 'Points: {points}',
            pointsShort: 'pts',
            connecting: 'Connecting...',
            connected: 'Connected',
            disconnected: 'Disconnected',
            join: 'Join',
            gameSettings: 'Game settings',
            settingsTitle: 'Field and party settings',
            settingsSubtitle: 'Configure the map and rules before the start — all players in the room see your changes.',
            settingsNote: 'Settings and the map are available before the game starts. Once started, the field cannot be changed.',
            settingsLoading: 'Loading game settings…',
            startGame: 'Start game',
            onlyOrganizerStart: 'Only the room organizer can start the game.',
            youOrganizer: 'You are the organizer',
            readOnly: 'Read only',
            backToGames: 'All games',
            statusWaiting: 'Waiting for players',
            statusLive: 'Game in progress',
            statusFinished: 'Finished',
            organizer: 'Organizer: {name}',
            organizerChip: 'Organizer',
            you: 'You',
            bot: 'Bot',
            online: 'Online',
            offline: 'Offline',
            players: 'Players',
            playersCount: 'Players: {count}',
            emptySeat: 'Free seat — waiting for a player',
            noPlayersYet: 'No players have joined yet',
            addBotShort: 'Bot',
            editBot: 'Edit bot',
            leaveGame: 'Leave game',
            kickPlayer: 'Kick player',
            inviteTitle: 'Invite friends',
            inviteSub: 'Send the link or show the QR code from the header — players will join this room.',
            tip: 'Tip',
            tipText: 'The map and settings are shared by all players. When everyone takes a seat, press “Start game”.',
            winners: 'Winners:',
            yourTurn: 'Your turn',
            addBot: 'Add Bot',
            gameFinished: 'Game finished',
            loadingGame: 'Loading game…',
            createdAt: 'created {date}',
            turnChip: 'Turn',
            gameTypes: {
                carcassonne: 'Carcassonne',
                catan: 'Catan',
                cah: 'Cards Against Humanity',
                ttr: 'Ticket to Ride',
                other: 'Game'
            }
        },
        ru: {
            statistics: 'Статистика',
            noStatistics: 'Статистика появится после начала игры.',
            playerPoints: 'Очки: {points}',
            pointsShort: 'очки',
            connecting: 'Подключение...',
            connected: 'Подключено',
            disconnected: 'Отключено',
            join: 'Присоединиться',
            gameSettings: 'Настройки игры',
            settingsTitle: 'Поле и параметры партии',
            settingsSubtitle: 'Настройте карту и правила до старта — изменения видят все игроки комнаты.',
            settingsNote: 'Настройки и карта доступны до старта партии. После начала игры изменить поле будет нельзя.',
            settingsLoading: 'Загрузка настроек игры…',
            startGame: 'Начать игру',
            onlyOrganizerStart: 'Начать игру может только организатор комнаты.',
            youOrganizer: 'Вы организатор',
            readOnly: 'Только просмотр',
            backToGames: 'Все игры',
            statusWaiting: 'Ожидание игроков',
            statusLive: 'Идёт партия',
            statusFinished: 'Завершена',
            organizer: 'Организатор: {name}',
            organizerChip: 'Организатор',
            you: 'Вы',
            bot: 'Бот',
            online: 'В сети',
            offline: 'Не в сети',
            players: 'Игроки',
            playersCount: 'Игроков: {count}',
            emptySeat: 'Свободное место — ждём игрока',
            noPlayersYet: 'Пока никто не присоединился',
            addBotShort: 'Бот',
            editBot: 'Изменить бота',
            leaveGame: 'Покинуть игру',
            kickPlayer: 'Исключить игрока',
            inviteTitle: 'Пригласить друзей',
            inviteSub: 'Отправьте ссылку или покажите QR-код из шапки — игроки подключатся к комнате.',
            tip: 'Подсказка',
            tipText: 'Карта и параметры общие для всех игроков. Когда все займут места, нажмите «Начать игру».',
            winners: 'Победители:',
            yourTurn: 'Ваш ход',
            addBot: 'Добавить бота',
            gameFinished: 'Игра завершена',
            loadingGame: 'Загрузка игры…',
            createdAt: 'создана {date}',
            turnChip: 'Ходит',
            gameTypes: {
                carcassonne: 'Каркассон',
                catan: 'Катан',
                cah: 'Карты против человечества',
                ttr: 'Ticket to Ride',
                other: 'Игра'
            }
        }
    }
});

const editBotDialog = useTemplateRef('editBotDialog');
const route = useRoute();
const localStore = useLocalStore();
const memoryLocalStore = useMemoryLocalStore();

const gameId = route.params['id'] as string;

const game = ref<Game>({
    id: '',
    name: '',
    owner: '',
    players: [],
    status: GameStatusEnum.CREATED,
    type: '',
    created: ''
} as Game);
const gameState = ref<GamePublicState | undefined>(undefined);
const gameSettings = ref<GameSettings>({ id: '' });

const gameClient = new GameClient(gameId, localStore.user.id);
const gameService = ref<GameFrontService>();

const playerPrivateState = ref<PlayerPrivateState>();

const playersPoints = computed(() => {
    if (!gameState.value) {
        return;
    }
    return game.value.players.map(player => {
        return gameState.value?.playersStates?.find(pl => pl.playerId == player.userId)?.points;
    });
});

const playerGameSettings = computed(() => {
    if (!gameService.value) {
        return undefined;
    }
    return localStore.playerGameSettings[gameService.value.type];
});

const playerGameInstaceSettings = computed(() => {
    if (!gameId) {
        return undefined;
    }
    return localStore.playerGameInstaceSettings[gameId];
});

const playerComponent = computed(() => {
    if (!gameState.value || !gameService.value) {
        return null;
    }
    return gameService.value.playerComponent;
});

const statisticsComponent = computed(() => {
    if (!gameState.value || !gameService.value) {
        return null;
    }
    return gameService.value.statisticsComponent;
});

const gameViewComponent = computed(() => {
    if (!gameState.value || !gameService.value) {
        return null;
    }
    return gameService.value.gameViewComponent;
});

const showGameView = computed(() => {
    return (game.value.type && game.value.status == GameStatusEnum.STARTED) || game.value.status == GameStatusEnum.FINISHED;
});

const winners = computed(() => {
    if (!gameState.value) {
        return [];
    }
    return game.value.players.filter(player => gameState.value?.winnersIds.includes(player.userId));
});

const winnerNames = computed(() => winners.value.map(player => player.name).join(', '));

const settingsComponent = computed(() => {
    if (!game.value.type || !gameService.value) {
        return null;
    }
    return gameService.value.settingsComponent;
});

const localPlayer = computed(() => {
    return game.value.players.find(player => player.userId == localStore.user.id);
});

const localPlayerIndex = computed(() => {
    if (!localPlayer.value) {
        return undefined;
    }
    return game.value.players.indexOf(localPlayer.value);
});

const activePlayer = computed(() => {
    if (gameState.value?.activePlayerIndex == null) {
        return null;
    }
    return game.value.players[gameState.value.activePlayerIndex];
});

function isActivePlayer(player: Player): boolean {
    return activePlayer.value?.userId === player.userId;
}

const ownerName = computed(() => game.value.players.find(player => player.userId === game.value.owner)?.name ?? '');

const maxPlayers = computed(() => gameService.value?.gameStaticSettings?.maxPlayers ?? game.value.players.length);
const emptySeats = computed(() => {
    const free = Math.max(0, maxPlayers.value - game.value.players.length);
    return Array.from({ length: free }, (_, index) => index + 1);
});

watch(activePlayer, (newValue) => {
    if (!newValue) {
        return;
    }
    if (newValue.userId == localPlayer.value?.userId && game.value.status == GameStatusEnum.STARTED) {
        oruga.notification.open({
            duration: 1000,
            message: t('yourTurn')
        });
        soundService.notification();
        soundService.vibrate();
    }
});

const canJoin = computed(() => {
    return gameService.value && game.value.players.length < gameService.value.gameStaticSettings.maxPlayers && !localPlayer.value && game.value.status == GameStatusEnum.CREATED;
});

const canAddBot = computed(() => {
    return gameService.value && gameService.value.canAddBot && game.value.players.length < gameService.value.gameStaticSettings.maxPlayers && isGameOwner.value && game.value.status == GameStatusEnum.CREATED;
});

const isGameOwner = computed(() => {
    return game.value.owner == localStore.user.id;
});

const canStartGame = computed(() => {
    const playerCount = game.value.players.length;
    const staticSettings = gameService.value?.gameStaticSettings;
    return isGameOwner.value && staticSettings && playerCount >= staticSettings.minPlayers && playerCount <= staticSettings.maxPlayers;
});

function gameKind(type: string): string {
    const upper = (type || '').toUpperCase();
    if (upper === 'CARCASSONNE') return 'carcassonne';
    if (upper === 'CATAN') return 'catan';
    if (upper === 'CARDS_AGAINST_HUMANITY' || upper === 'CAH') return 'cah';
    if (upper === 'TICKET_TO_RIDE') return 'ttr';
    return 'other';
}

function gameTypeLabel(type: string): string {
    const kind = gameKind(type);
    return kind === 'other' ? (type || t('gameTypes.other')) : t(`gameTypes.${kind}`);
}

function initial(name: string): string {
    return (name || '?').trim().slice(0, 1).toUpperCase();
}

function formatCreated(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat(locale.value, {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
    }).format(date);
}

function peformGameAction(message: GameAction) {
    gameClient.performGameAction(message);
}

async function performActionWithResponse(action: GameAction): Promise<any> {
    const response = await gameClient.performGameActionWithResponse(action);
    return response;
}

function startGame() {
    gameClient.startGame();
}

function canKickPlayer(player: Player): boolean {
    return (player.userId == localStore.user.id || game.value.owner == localStore.user.id) && game.value.status == GameStatusEnum.CREATED;
}

async function kickPlayer(player: Player) {
    const result = await oruga.dialog.open({
        title: t('kickPlayer'),
        content: t('kickPlayerQuestion', { player: player.name }),
        confirmButton: t('ok'),
        confirmVariant: 'success',
        cancelButton: t('cancel'),
        buttonPosition: 'right',
        closeOnConfirm: true
    }).promise;
    if (result[1] == 'confirm') {
        gameClient.kickPlayer(player.userId);
    }
}

async function addBot() {
    const bot = await editBotDialog.value?.open({
        userId: '',
        name: 'bot',
        color: '#FF0000',
        online: true,
        isBot: true
    });
    if (bot) {
        gameClient.addBot(bot);
    }
}

function join() {
    gameClient.join();
}

function translateMessageParams(messageParams: Record<string, string> | undefined): Record<string, string> | undefined {
    if (messageParams == undefined) {
        return undefined;
    }
    const result: Record<string, string> = {};
    Object.keys(messageParams).forEach((key) => {
        if (key.startsWith('t_')) {
            result[key.slice(2)] = t(messageParams[key]);
        } else {
            result[key] = messageParams[key];
        }
    });
    return result;
}

const handleVisibilityChange = () => {
    if (!document.hidden) {
        gameClient.forceUpdateGameData();
    }
};

onMounted(async () => {
    window.addEventListener('visibilitychange', handleVisibilityChange);
    gameClient.ErorrGameMessage = (message) => {
        oruga.notification.open({
            variant: 'danger',
            message: t(message.message, message.messageParams)
        });
    };

    gameClient.NotifyGameMessage = (message) => {
        const params = translateMessageParams(message.messageParams);
        oruga.notification.open({
            duration: 3000,
            message: params ? t(message.message, params) : t(message.message)
        });
        soundService.notification();
    };

    gameClient.gameObjectSync.valueSetter = (value) => {
        game.value = value;
        const gameType = memoryLocalStore.gameTypes.find(type => type.type == game.value.type)!;
        getGameService(gameType).then(loadedGameService => {
            gameService.value = loadedGameService;
            memoryLocalStore.gameService = loadedGameService;
            if (loadedGameService.createOrMigratePlayerGameSettings) {
                localStore.playerGameSettings[loadedGameService.type] = loadedGameService.createOrMigratePlayerGameSettings(localStore.playerGameSettings[loadedGameService.type]);
            }
            if (loadedGameService.createOrMigratePlayerGameInstanceSettings) {
                localStore.playerGameInstaceSettings[gameId] = loadedGameService.createOrMigratePlayerGameInstanceSettings(localStore.playerGameInstaceSettings[gameId]);
            }
            deepMerge(messages.value, gameService.value.localization);
        });
        return game.value;
    };

    gameClient.gameSettingsSync.valueSetter = (value) => {
        const gameSettingsProxy = createDeepProxy(value, (change) => {
            if (!gameClient.gameSettingsSync.changingByUpdate) {
                gameClient.gameSettingsSync.sendPropChanges([change]);
            }
        });
        gameSettings.value = gameSettingsProxy;
        return gameSettings.value;
    };

    gameClient.gamePublicStateSync.valueSetter = (value) => {
        gameState.value = value;
        return gameState.value;
    };

    gameClient.playerPrivateStateSync.valueSetter = (value) => {
        playerPrivateState.value = value;
        return playerPrivateState.value;
    };

    await gameClient.start();
});

onUnmounted(() => {
    window.removeEventListener('visibilitychange', handleVisibilityChange);
    memoryLocalStore.gameService = undefined;
});

async function editBot(player: Player) {
    if (player.isBot) {
        const bot = await editBotDialog.value?.open(player);
        if (bot) {
            gameClient.updateBot(bot);
        }
    }
}
</script>

<style scoped>
.game-route {
    width: 100%;
    min-height: 100%;
    padding: 15px 22px 20px;
    max-width: 1460px;
    margin: 0 auto;
}

.loading-card {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    padding: 28px;
    color: var(--atlas-muted);
    font-size: 12px;
}

.loading-spinner {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    border: 2px solid var(--atlas-accent-border);
    border-top-color: var(--atlas-accent);
    animation: spin 0.8s linear infinite;
}

@keyframes spin {
    to { transform: rotate(360deg); }
}

.game-icon {
    width: 42px;
    height: 42px;
    border-radius: 13px;
    flex: 0 0 auto;
    display: grid;
    place-items: center;
    color: #fff;
    background: linear-gradient(145deg, #2b7d66, #1a5747);
}

.game-icon.carcassonne {
    background: linear-gradient(145deg, #2c8a70, #1c5f4f);
}

.game-icon.catan {
    background: linear-gradient(145deg, #d59043, #b16c2b);
}

.game-icon.cah {
    background: linear-gradient(145deg, #8a62c7, #6342a1);
}

.game-icon.ttr {
    background: linear-gradient(145deg, #3d7fb8, #2c5d8a);
}

.game-icon svg {
    width: 23px;
    height: 23px;
    display: block;
}

/* ------------------------------------------------------------ waiting room */
.room-page {
    display: flex;
    flex-direction: column;
    min-height: calc(100dvh - 125px);
}

.room-top {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 13px;
    flex: 0 0 auto;
}

.back-link {
    display: inline-flex;
    align-items: center;
    padding: 7px 11px;
    border-radius: 10px;
    border: 1px solid #e0d8c6;
    background: var(--atlas-surface);
    color: #56655d;
    font-size: 11.5px;
    font-weight: 700;
    text-decoration: none;
    white-space: nowrap;
}

.back-link:hover {
    background: #f4efe3;
    color: var(--atlas-ink);
}

.room-title-wrap {
    display: flex;
    align-items: center;
    gap: 11px;
    min-width: 0;
    flex: 1;
}

.room-title-line {
    display: flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
    flex-wrap: wrap;
}

.room-title-line h1 {
    margin: 0;
    font-size: 21px;
    line-height: 1.15;
    letter-spacing: -.35px;
    color: var(--atlas-ink-strong);
    font-weight: 800;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 420px;
}

.room-sub {
    margin-top: 2px;
    font-size: 11px;
    color: var(--atlas-muted);
}

.room-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 292px;
    gap: 14px;
    flex: 1 1 auto;
    min-height: 0;
}

.settings-panel {
    display: flex;
    flex-direction: column;
    min-height: 0;
    min-width: 0;
    padding: 14px 15px 13px;
    overflow: hidden;
}

.settings-panel-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 10px;
    flex: 0 0 auto;
}

.settings-panel-head .atlas-kicker {
    margin-bottom: 3px;
}

.settings-panel-head h2 {
    margin: 0;
    font-size: 18px;
    line-height: 1.2;
    letter-spacing: -.2px;
    color: var(--atlas-ink-strong);
    font-weight: 800;
}

.settings-panel-head p {
    margin: 3px 0 0;
    font-size: 10.5px;
    line-height: 1.4;
    color: var(--atlas-muted);
}

.owner-badge {
    display: inline-flex;
    align-items: center;
    flex: 0 0 auto;
    padding: 5px 9px;
    border-radius: 999px;
    font-size: 10px;
    font-weight: 800;
    background: #f2f8f3;
    border: 1px solid #d7e7dc;
    color: var(--atlas-accent);
    white-space: nowrap;
}

.owner-badge.muted {
    color: var(--atlas-muted);
    background: #f6f2e8;
    border-color: #e8e0cf;
}

.settings-content {
    flex: 1 1 auto;
    min-height: 0;
    overflow: auto;
    padding-right: 2px;
    scrollbar-width: thin;
    scrollbar-color: #d0c7b4 transparent;
}

.settings-content :deep(> div) {
    width: 100%;
}

.settings-placeholder {
    margin: 0;
    font-size: 11.5px;
    color: var(--atlas-muted);
}

.settings-panel-footer {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-top: 10px;
    padding-top: 10px;
    border-top: 1px solid #efe9dc;
    flex: 0 0 auto;
}

.settings-note {
    flex: 1;
    margin: 0;
    font-size: 10px;
    line-height: 1.4;
    color: var(--atlas-muted);
}

.start-btn {
    flex: 0 0 auto;
    padding: 10px 18px;
}

.room-side {
    display: flex;
    flex-direction: column;
    gap: 11px;
    min-height: 0;
}

.players-card.compact {
    padding: 13px 13px 12px;
}

.card-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 9px;
    margin-bottom: 8px;
}

.card-head h2 {
    margin: 0;
    font-size: 17px;
    line-height: 1.2;
    color: var(--atlas-ink-strong);
    font-weight: 800;
}

.card-head p {
    margin: 2px 0 0;
    font-size: 10.5px;
    color: var(--atlas-muted);
}

.head-actions {
    display: flex;
    gap: 6px;
    align-items: center;
}

.seat-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.seat-row {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 7px 8px;
    border-radius: 12px;
    background: var(--atlas-surface-soft);
    border: 1px solid #eee7d8;
}

.seat-row.bot {
    background: #fbf7fb;
    border-color: #ece2f0;
}

.avatar {
    width: 29px;
    height: 29px;
    border-radius: 50%;
    flex: 0 0 auto;
    display: grid;
    place-items: center;
    color: #fff;
    font-size: 11px;
    font-weight: 800;
    box-shadow: inset 0 0 0 2px rgba(255, 255, 255, .25);
}

.seat-info {
    min-width: 0;
    flex: 1;
}

.seat-name {
    display: flex;
    align-items: center;
    gap: 5px;
    flex-wrap: wrap;
    font-size: 11.5px;
    font-weight: 800;
    color: var(--atlas-ink);
}

.chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 6px;
    border-radius: 999px;
    font-size: 9px;
    font-weight: 800;
    background: var(--atlas-accent-soft);
    color: var(--atlas-accent);
}

.chip.host {
    background: var(--atlas-warm-soft);
    color: var(--atlas-warm);
}

.chip.bot {
    background: #f1e9f7;
    color: #7a4aa8;
}

.chip.you {
    background: #e9f2ec;
    color: var(--atlas-accent);
}

.seat-meta {
    display: flex;
    align-items: center;
    gap: 5px;
    margin-top: 1px;
    font-size: 9.5px;
    color: var(--atlas-muted);
}

.online-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #2f9e6e;
}

.offline-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #c0b7a4;
}

.seat-extra {
    margin-top: 2px;
    font-size: 9.5px;
    color: var(--atlas-muted);
}

.seat-actions {
    display: flex;
    gap: 5px;
    align-items: center;
}

.seat-empty {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    padding: 8px 9px;
    border-radius: 12px;
    border: 1.5px dashed #d7cebb;
    background: rgba(255, 253, 248, .45);
    color: #9aa198;
    font-size: 10.5px;
    text-align: center;
}

.seat-empty .plus {
    width: 19px;
    height: 19px;
    border-radius: 50%;
    background: var(--atlas-surface);
    border: 1px solid #e1d9c8;
    display: grid;
    place-items: center;
    color: var(--atlas-muted);
    font-size: 12px;
    flex: 0 0 auto;
}

.invite-card.compact {
    padding: 11px 12px;
    display: flex;
    align-items: center;
    gap: 9px;
}

.invite-icon {
    width: 31px;
    height: 31px;
    border-radius: 9px;
    flex: 0 0 auto;
    display: grid;
    place-items: center;
    background: #eef5f0;
    color: var(--atlas-accent);
}

.invite-icon svg {
    width: 16px;
    height: 16px;
    display: block;
}

.invite-body {
    min-width: 0;
    flex: 1;
}

.invite-title {
    font-size: 11.5px;
    font-weight: 800;
    color: var(--atlas-ink);
}

.invite-sub {
    margin-top: 2px;
    font-size: 9.5px;
    line-height: 1.35;
    color: var(--atlas-muted);
}

.tip-card {
    padding: 11px 12px;
    display: flex;
    gap: 9px;
}

.tip-icon {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    flex: 0 0 auto;
    display: grid;
    place-items: center;
    background: var(--atlas-accent-soft);
    color: var(--atlas-accent);
    font-size: 11px;
    font-weight: 800;
    border: 1px solid var(--atlas-accent-border);
}

.tip-card b {
    display: block;
    margin-bottom: 1px;
    font-size: 10.5px;
    font-weight: 800;
}

.tip-card p {
    margin: 0;
    font-size: 10px;
    line-height: 1.4;
    color: var(--atlas-muted);
}

/* ------------------------------------------------------------ active game */
.game-page {
    display: flex;
    flex-direction: column;
    height: calc(100dvh - 112px);
    min-height: 480px;
}

.game-topline {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 9px;
    flex: 0 0 auto;
}

.breadcrumb {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    font-size: 11.5px;
    color: var(--atlas-muted);
}

.breadcrumb .back-link {
    padding: 5px 9px;
    font-size: 11px;
    border-radius: 9px;
}

.breadcrumb .slash {
    opacity: .45;
}

.breadcrumb b {
    color: #30463d;
    font-weight: 700;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.game-top-actions {
    display: flex;
    align-items: center;
    gap: 7px;
    flex: 0 0 auto;
}

.game-top-actions .atlas-btn svg {
    display: block;
}

.player-ribbon {
    display: flex;
    align-items: stretch;
    gap: 9px;
    margin-bottom: 9px;
    flex: 0 0 auto;
    overflow-x: auto;
    scrollbar-width: none;
}

.player-ribbon::-webkit-scrollbar {
    display: none;
}

.ribbon-player {
    flex: 1 1 0;
    min-width: 155px;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    border-radius: 14px;
    background: var(--atlas-surface);
    border: 1px solid var(--atlas-border);
    box-shadow: 0 6px 14px rgba(46, 60, 48, .05);
}

.ribbon-player.active {
    background: linear-gradient(180deg, #f2fbf6 0%, #e7f5ee 100%);
    border-color: var(--atlas-accent);
    box-shadow: 0 0 0 2px rgba(31, 111, 91, .12), 0 8px 16px rgba(31, 111, 91, .1);
}

.ribbon-player .avatar {
    width: 30px;
    height: 30px;
}

.rp-info {
    min-width: 0;
    flex: 1;
}

.rp-name {
    display: flex;
    align-items: center;
    gap: 5px;
    flex-wrap: wrap;
    font-size: 11.5px;
    font-weight: 800;
    color: var(--atlas-ink);
}

.rp-name .chip {
    font-size: 8px;
    padding: 1px 5px;
}

.rp-meta {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-top: 1px;
    font-size: 9.5px;
    color: var(--atlas-muted);
}

.rp-extra {
    margin-top: 1px;
    font-size: 9.5px;
    color: var(--atlas-muted);
}

.rp-extra :deep(> div) {
    text-align: left !important;
    font-size: 9.5px;
}

.rp-score {
    text-align: right;
    line-height: 1;
    flex: 0 0 auto;
}

.rp-score strong {
    display: block;
    font-size: 17px;
    font-weight: 800;
    color: var(--atlas-ink-strong);
}

.rp-score small {
    display: block;
    margin-top: 2px;
    font-size: 8px;
    text-transform: uppercase;
    letter-spacing: .06em;
    color: var(--atlas-muted);
}

.finished-banner {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: space-between;
    gap: 14px;
    padding: 12px 16px;
    margin-bottom: 9px;
    flex: 0 0 auto;
}

.finished-head h2 {
    margin: 0;
    font-size: 17px;
    color: var(--atlas-ink-strong);
}

.finished-stats {
    font-size: 11px;
    color: var(--atlas-muted);
}

.game-frame {
    position: relative;
    flex: 1 1 auto;
    min-height: 0;
    overflow: auto;
    scrollbar-width: thin;
    scrollbar-color: #cfc6b2 transparent;
    border-radius: 20px;
    border: 1px solid var(--atlas-border);
    background: var(--atlas-shell);
    box-shadow: 0 14px 30px rgba(46, 60, 48, .1), 0 0 0 7px rgba(255, 253, 246, .65);
}

.game-loading {
    display: grid;
    place-items: center;
    height: 100%;
    color: var(--atlas-muted);
    font-size: 12px;
}

/* ------------------------------------------------------------ statistics modal */
.stats-modal {
    width: min(680px, 100%);
}

.stats-content {
    margin-top: 13px;
    padding: 12px 14px;
    border-radius: 15px;
    background: var(--atlas-surface-soft);
    border: 1px solid var(--atlas-border);
    max-height: 60dvh;
    overflow: auto;
    font-size: 12px;
}

.stats-empty {
    margin: 0;
    color: var(--atlas-muted);
    font-size: 11.5px;
}

@media (max-width: 900px) {
    .game-route {
        padding: 12px 12px 14px;
    }

    .room-page {
        min-height: 0;
    }

    .room-top {
        flex-wrap: wrap;
        gap: 8px;
    }

    .room-title-wrap {
        flex: 1 0 100%;
        order: 3;
    }

    .room-title-line h1 {
        max-width: 220px;
        font-size: 18px;
    }

    .room-grid {
        grid-template-columns: 1fr;
    }

    .settings-panel {
        overflow: visible;
        min-height: 320px;
    }

    .settings-content {
        overflow: visible;
    }

    .settings-panel-footer {
        flex-wrap: wrap;
    }

    .start-btn {
        width: 100%;
    }

    .game-page {
        height: auto;
        min-height: calc(100dvh - 160px);
    }

    .game-topline {
        flex-wrap: wrap;
    }

    .game-frame {
        flex: 1 1 auto;
        min-height: 62dvh;
        border-radius: 16px;
        box-shadow: none;
    }
}
</style>
