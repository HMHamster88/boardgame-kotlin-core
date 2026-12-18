<template>
    <div class="lobby-page">
        <div class="lobby-head">
            <div>
                <div class="atlas-kicker">{{ t('lobbyKicker') }}</div>
                <h1>{{ t('lobbyTitle') }}</h1>
                <p class="page-sub">{{ t('lobbySubtitle') }}</p>
            </div>
            <button type="button" class="atlas-btn atlas-btn-primary create-btn" @click="createGame">
                <span class="plus">+</span>{{ t('create') }}
            </button>
        </div>

        <div class="summary-row">
            <span class="summary-pill"><span class="pill-dot live"></span><b>{{ counts.live }}</b> {{ t('summaryLive') }}</span>
            <span class="summary-pill"><b>{{ counts.waiting }}</b> {{ t('summaryWaiting') }}</span>
            <span class="summary-pill"><b>{{ counts.total }}</b> {{ t('summaryTotal') }}</span>
        </div>

        <div v-if="games.length === 0" class="atlas-card empty-card">
            <div class="empty-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="3" y="5" width="18" height="14" rx="3" />
                    <path d="M8 12h8M12 8v8" />
                </svg>
            </div>
            <h2>{{ t('noGames') }}</h2>
            <p>{{ t('emptyHint') }}</p>
            <button type="button" class="atlas-btn atlas-btn-primary" @click="createGame">{{ t('create') }}</button>
        </div>

        <div v-else class="games-grid">
            <article v-for="game in games" :key="game.id" class="game-card atlas-card">
                <div class="game-card-top">
                    <GameIcon :type="game.type" :size="42" />
                    <span class="atlas-status-badge" :class="statusKind(game.status)">{{ statusLabel(game.status) }}</span>
                </div>

                <h3>{{ game.name }}</h3>
                <div class="game-meta">
                    <span class="meta-tag">{{ gameTypeLabel(game.type) }}</span>
                    <span v-if="game.created">·</span>
                    <span v-if="game.created">{{ t('createdAt', { date: formatCreated(game.created) }) }}</span>
                </div>

                <div class="game-card-foot">
                    <div class="seats">
                        <div class="mini-avatars">
                            <span v-for="player in game.players.slice(0, 3)" :key="player.userId" class="mini-avatar" :style="{ backgroundColor: player.color }">
                                {{ playerInitial(player.name) }}
                            </span>
                            <span v-if="game.players.length > 3" class="mini-avatar more">+{{ game.players.length - 3 }}</span>
                            <span v-if="game.players.length === 0" class="mini-empty">+</span>
                        </div>
                        <span class="seat-count">{{ t('playersCount', { count: game.players.length }) }}</span>
                    </div>
                    <div class="card-actions">
                        <router-link class="atlas-btn atlas-btn-soft open-link" :to="'/games/' + game.id">
                            {{ statusKind(game.status) === 'live' ? t('go') : t('open') }}
                        </router-link>
                        <button type="button" class="atlas-icon-btn small danger" :title="t('deleteGameTitle')" :aria-label="t('deleteGameTitle')" @click="deleteTarget = game">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
                            </svg>
                        </button>
                    </div>
                </div>
            </article>
        </div>

        <div class="lobby-note">
            <span class="note-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M4 12a8 8 0 1 1 16 0c0 3-2.5 5-5.5 5H12l-4 3v-4.2A7.4 7.4 0 0 1 4 12Z" />
                </svg>
            </span>
            <span><b>{{ t('lobbyNoteTitle') }}</b> {{ t('lobbyNoteText') }}</span>
        </div>

        <CreateGameDialog ref="createGameDialog"></CreateGameDialog>

        <div v-if="deleteTarget" class="atlas-overlay" @click.self="deleteTarget = null">
            <section class="atlas-modal confirm-modal" role="dialog" aria-modal="true">
                <button type="button" class="atlas-modal-close" :aria-label="t('cancel')" @click="deleteTarget = null">×</button>
                <div class="atlas-modal-head">
                    <div class="atlas-kicker">{{ t('deleteGameTitle') }}</div>
                    <h2>{{ t('deleteGameTitle') }}</h2>
                    <p>{{ t('deleteGameMessage', { gameName: deleteTarget.name }) }}</p>
                </div>
                <div class="atlas-modal-footer">
                    <button type="button" class="atlas-btn atlas-btn-secondary" @click="deleteTarget = null">{{ t('cancel') }}</button>
                    <button type="button" class="atlas-btn atlas-btn-primary danger" @click="confirmDelete">{{ t('deleteGameTitle') }}</button>
                </div>
            </section>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef } from 'vue';
import { GameStatusEnum, type Game } from 'boardgame-web-common/back';
import { useI18n } from 'vue-i18n';
import CreateGameDialog from './CreateGameDialog.vue';
import GameIcon from './GameIcon.vue';
import { useMemoryLocalStore } from '../services/localStore';
import { wsService } from '../services/wsService';

const memoryLocalStore = useMemoryLocalStore();
const i18n = useI18n({
    locale: 'en',
    messages: {
        en: {
            lobbyKicker: 'Lobby',
            lobbyTitle: 'Your games',
            lobbySubtitle: 'Create a new game or join one that is already running — everything in one place.',
            create: 'Create game',
            open: 'Open',
            go: 'Go',
            summaryLive: 'live now',
            summaryWaiting: 'waiting for players',
            summaryTotal: 'total games',
            noGames: 'No games yet',
            emptyHint: 'Create the first game room and invite your friends.',
            deleteGameTitle: 'Delete game',
            deleteGameMessage: 'Delete game "{gameName}"?',
            createdAt: 'Created {date}',
            playersCount: 'Players: {count}',
            cancel: 'Cancel',
            lobbyNoteTitle: 'Friends nearby?',
            lobbyNoteText: 'Open this same address in a browser on a phone or laptop connected to the same Wi-Fi network.',
            gameTypes: {
                carcassonne: 'Carcassonne',
                catan: 'Catan',
                cah: 'Cards Against Humanity',
                ttr: 'Ticket to Ride',
                other: 'Game'
            },
            status: {
                waiting: 'Waiting for players',
                live: 'In progress',
                finished: 'Finished'
            }
        },
        ru: {
            lobbyKicker: 'Лобби',
            lobbyTitle: 'Ваши партии',
            lobbySubtitle: 'Создайте новую игру или присоединитесь к уже идущей — всё в одном месте.',
            create: 'Создать игру',
            open: 'Открыть',
            go: 'Перейти',
            summaryLive: 'идут сейчас',
            summaryWaiting: 'ждёт игроков',
            summaryTotal: 'всего партий',
            noGames: 'Пока нет игр',
            emptyHint: 'Создайте первую комнату и позовите друзей.',
            deleteGameTitle: 'Удалить игру',
            deleteGameMessage: 'Удалить игру «{gameName}»?',
            createdAt: 'Создана {date}',
            playersCount: 'Игроков: {count}',
            cancel: 'Отмена',
            lobbyNoteTitle: 'Друзья рядом?',
            lobbyNoteText: 'Откройте этот же адрес в браузере на телефоне или ноутбуке в той же Wi-Fi сети.',
            gameTypes: {
                carcassonne: 'Каркассон',
                catan: 'Катан',
                cah: 'Карты против человечества',
                ttr: 'Ticket to Ride',
                other: 'Игра'
            },
            status: {
                waiting: 'Ожидает игроков',
                live: 'Идёт партия',
                finished: 'Завершена'
            }
        }
    }
});
const { t, locale } = i18n;

const createGameDialog = useTemplateRef('createGameDialog');
const deleteTarget = ref<Game | null>(null);

const games = computed<Game[]>(() => memoryLocalStore.games ?? []);

const counts = computed(() => {
    return {
        live: games.value.filter(game => game.status === GameStatusEnum.STARTED).length,
        waiting: games.value.filter(game => game.status === GameStatusEnum.CREATED).length,
        total: games.value.length
    };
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

function statusKind(status: string): string {
    if (status === GameStatusEnum.CREATED) return 'waiting';
    if (status === GameStatusEnum.STARTED) return 'live';
    return 'finished';
}

function statusLabel(status: string): string {
    return t(`status.${statusKind(status)}`);
}

function playerInitial(name: string): string {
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

async function loadGames() {
    wsService.getAllGames();
}

async function createGame() {
    try {
        const createGameProps = await createGameDialog.value?.open();
        if (createGameProps) {
            wsService.createGame(createGameProps);
        }
    } catch {
        // cancelled
    }
}

function confirmDelete() {
    const game = deleteTarget.value;
    if (!game) return;
    wsService.deleteGame(game.id);
    deleteTarget.value = null;
}

onMounted(() => {
    loadGames();
});
</script>

<style scoped>
.lobby-page {
    width: 100%;
    max-width: 1400px;
    margin: 0 auto;
    padding: 18px 22px 22px;
    display: flex;
    flex-direction: column;
    min-height: 100%;
}

.lobby-head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 18px;
    margin-bottom: 13px;
}

.lobby-head h1 {
    margin: 0;
    font-size: 26px;
    line-height: 1.12;
    letter-spacing: -.5px;
    color: var(--atlas-ink-strong);
    font-weight: 800;
}

.page-sub {
    margin: 6px 0 0;
    font-size: 12.5px;
    line-height: 1.45;
    color: var(--atlas-muted);
}

.create-btn .plus {
    font-size: 16px;
    line-height: 1;
}

.summary-row {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    margin-bottom: 13px;
}

.summary-pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 7px 11px;
    border-radius: 999px;
    background: var(--atlas-surface);
    border: 1px solid var(--atlas-border);
    font-size: 11px;
    color: var(--atlas-muted);
}

.summary-pill b {
    color: var(--atlas-ink-strong);
    font-weight: 800;
}

.pill-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--atlas-muted);
}

.pill-dot.live {
    background: #2f9e6e;
}

.games-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
}

.game-card {
    display: flex;
    flex-direction: column;
    gap: 9px;
    padding: 14px 15px 12px;
    border-radius: 18px;
    transition: transform .18s, box-shadow .18s, border-color .18s;
}

.game-card:hover {
    transform: translateY(-2px);
    box-shadow: 0 16px 30px rgba(46, 60, 48, .1);
    border-color: var(--atlas-border-strong);
}

.game-card-top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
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

.game-card h3 {
    margin: 0;
    font-size: 16px;
    line-height: 1.2;
    letter-spacing: -.2px;
    color: var(--atlas-ink-strong);
    font-weight: 800;
}

.game-meta {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    font-size: 11px;
    color: var(--atlas-muted);
    margin-top: -4px;
}

.meta-tag {
    color: var(--atlas-accent);
    font-weight: 700;
}

.game-card-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-top: auto;
    padding-top: 3px;
}

.seats {
    display: flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
}

.mini-avatars {
    display: flex;
}

.mini-avatar {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    color: #fff;
    font-size: 9px;
    font-weight: 800;
    border: 2px solid var(--atlas-surface);
    margin-left: -6px;
}

.mini-avatar:first-child {
    margin-left: 0;
}

.mini-avatar.more {
    background: #d9d2c1;
    color: var(--atlas-ink);
}

.mini-empty {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    border: 1.5px dashed #cfc6b2;
    display: grid;
    place-items: center;
    color: #b3aa97;
    font-size: 13px;
    background: var(--atlas-surface-soft);
}

.seat-count {
    font-size: 10.5px;
    color: var(--atlas-muted);
    white-space: nowrap;
}

.card-actions {
    display: flex;
    align-items: center;
    gap: 6px;
    flex: 0 0 auto;
}

.open-link {
    text-decoration: none;
}

.empty-card {
    padding: 36px 20px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 9px;
    text-align: center;
}

.empty-icon {
    width: 46px;
    height: 46px;
    border-radius: 14px;
    display: grid;
    place-items: center;
    background: var(--atlas-accent-soft);
    color: var(--atlas-accent);
}

.empty-icon svg {
    width: 24px;
    height: 24px;
}

.empty-card h2 {
    margin: 0;
    font-size: 18px;
    color: var(--atlas-ink-strong);
}

.empty-card p {
    margin: 0 0 4px;
    font-size: 12px;
    color: var(--atlas-muted);
}

.lobby-note {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: auto;
    padding: 11px 13px;
    border-radius: 15px;
    border: 1px dashed #d3cab6;
    background: rgba(255, 253, 248, .6);
    font-size: 11.5px;
    line-height: 1.45;
    color: var(--atlas-muted);
}

.lobby-page > .lobby-note {
    margin-top: 13px;
}

.lobby-note b {
    color: #3a4d44;
}

.note-icon {
    width: 27px;
    height: 27px;
    border-radius: 8px;
    flex: 0 0 auto;
    display: grid;
    place-items: center;
    background: #eef5f0;
    color: var(--atlas-accent);
}

.note-icon svg {
    width: 14px;
    height: 14px;
}

.confirm-modal {
    width: min(420px, 100%);
}

.danger {
    background: var(--atlas-danger);
    border-color: #8f3527;
    box-shadow: 0 8px 16px rgba(179, 74, 55, .22);
}

@media (max-width: 800px) {
    .lobby-page {
        padding: 12px 12px 14px;
    }

    .lobby-head {
        flex-direction: column;
        align-items: flex-start;
        gap: 10px;
        margin-bottom: 11px;
    }

    .lobby-head h1 {
        font-size: 21px;
    }

    .create-btn {
        width: 100%;
    }

    .games-grid {
        grid-template-columns: 1fr;
        gap: 10px;
    }

    .game-card {
        padding: 12px;
    }

    .lobby-note {
        flex-wrap: wrap;
    }
}
</style>
