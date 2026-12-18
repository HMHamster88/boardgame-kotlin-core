<template>
    <div class="admin-page">
        <div class="lobby-head">
            <div>
                <div class="atlas-kicker">{{ t('adminKicker') }}</div>
                <h1>{{ t('adminTitle') }}</h1>
                <p class="page-sub">{{ t('adminSubtitle') }}</p>
            </div>
        </div>

        <section class="atlas-card admin-card">
            <table class="admin-table">
                <thead>
                    <tr>
                        <th>{{ t('game') }}</th>
                        <th>{{ t('type') }}</th>
                        <th>{{ t('created') }}</th>
                        <th class="actions-col">{{ t('actions') }}</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-if="games.length === 0">
                        <td colspan="4" class="empty-cell">{{ t('noGames') }}</td>
                    </tr>
                    <tr v-for="game in games" :key="game.id">
                        <td>
                            <div class="admin-game-cell">
                                <GameIcon :type="game.type" :size="30" />
                                <div>
                                    <b>{{ game.name }}</b>
                                    <small>{{ t('gameIdPlayers', { id: game.id, count: game.players.length }) }}</small>
                                </div>
                            </div>
                        </td>
                        <td>{{ gameTypeLabel(game.type) }}</td>
                        <td>{{ formatCreated(game.created) }}</td>
                        <td>
                            <div class="admin-actions">
                                <router-link class="atlas-btn atlas-btn-soft" :to="'/games/' + game.id">{{ t('open') }}</router-link>
                                <router-link class="atlas-btn atlas-btn-secondary" :to="'/admin/games/' + game.id">{{ t('edit') }}</router-link>
                                <button type="button" class="atlas-icon-btn small danger" :title="t('deleteGameTitle')" :aria-label="t('deleteGameTitle')" @click="deleteTarget = game">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                        <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
                                    </svg>
                                </button>
                            </div>
                        </td>
                    </tr>
                </tbody>
            </table>
        </section>

        <div class="admin-note">
            <span class="note-icon">i</span>
            {{ t('adminNote') }}
        </div>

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
import type { Game } from 'boardgame-web-common/back';
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import GameIcon from '../components/GameIcon.vue';
import { useMemoryLocalStore } from '../services/localStore';
import { wsService } from '../services/wsService';

const memoryLocalStore = useMemoryLocalStore();
const deleteTarget = ref<Game | null>(null);
const games = computed<Game[]>(() => memoryLocalStore.games ?? []);

const { t, locale } = useI18n({
    locale: 'en',
    messages: {
        en: {
            adminKicker: 'Administration',
            adminTitle: 'Manage games',
            adminSubtitle: 'Browse rooms, open them or go to editing game data.',
            game: 'Game',
            type: 'Type',
            created: 'Created',
            actions: 'Actions',
            open: 'Open',
            edit: 'Edit',
            noGames: 'No games',
            gameIdPlayers: 'ID {id} · {count} players',
            deleteGameTitle: 'Delete game',
            deleteGameMessage: 'Delete game "{gameName}"?',
            cancel: 'Cancel',
            adminNote: '“Edit” opens the JSON editor with game, settings and state data — just like the current admin page.',
            gameTypes: {
                carcassonne: 'Carcassonne',
                catan: 'Catan',
                cah: 'Cards Against Humanity',
                ttr: 'Ticket to Ride',
                other: 'Game'
            }
        },
        ru: {
            adminKicker: 'Администрирование',
            adminTitle: 'Управление играми',
            adminSubtitle: 'Просматривайте комнаты, открывайте их или переходите к редактированию данных.',
            game: 'Игра',
            type: 'Тип',
            created: 'Создана',
            actions: 'Действия',
            open: 'Открыть',
            edit: 'Редактировать',
            noGames: 'Нет игр',
            gameIdPlayers: 'ID {id} · {count} игроков',
            deleteGameTitle: 'Удалить игру',
            deleteGameMessage: 'Удалить игру «{gameName}»?',
            cancel: 'Отмена',
            adminNote: '«Редактировать» открывает редактор JSON с данными игры, настроек и состояния — как в текущей админке.',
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

function confirmDelete() {
    const game = deleteTarget.value;
    if (!game) return;
    wsService.deleteGame(game.id);
    deleteTarget.value = null;
}

onMounted(() => {
    wsService.getAllGames();
});
</script>

<style scoped>
.admin-page {
    width: 100%;
    max-width: 1400px;
    margin: 0 auto;
    padding: 18px 22px 22px;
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

.admin-card {
    padding: 0;
    overflow-x: auto;
}

.admin-table {
    width: 100%;
    border-collapse: collapse;
}

.admin-table th {
    text-align: left;
    padding: 11px 14px;
    font-size: 10px;
    font-weight: 800;
    letter-spacing: .09em;
    text-transform: uppercase;
    color: var(--atlas-muted);
    background: var(--atlas-surface-soft);
    border-bottom: 1px solid #e8e2d3;
    white-space: nowrap;
}

.admin-table td {
    padding: 10px 14px;
    border-bottom: 1px solid #f0ebdf;
    font-size: 11.5px;
    vertical-align: middle;
    color: var(--atlas-ink);
}

.admin-table tr:last-child td {
    border-bottom: 0;
}

.admin-table tr:hover td {
    background: #fdfbf5;
}

.actions-col {
    text-align: right;
}

.empty-cell {
    text-align: center;
    padding: 28px 14px;
    color: var(--atlas-muted);
}

.admin-game-cell {
    display: flex;
    align-items: center;
    gap: 9px;
    min-width: 190px;
}

.game-icon {
    width: 30px;
    height: 30px;
    border-radius: 9px;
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
    width: 17px;
    height: 17px;
    display: block;
}

.admin-game-cell b {
    display: block;
    font-size: 12px;
    color: var(--atlas-ink-strong);
}

.admin-game-cell small {
    display: block;
    margin-top: 1px;
    font-size: 9.5px;
    color: var(--atlas-muted);
}

.admin-actions {
    display: flex;
    gap: 6px;
    justify-content: flex-end;
    align-items: center;
}

.admin-actions .atlas-btn {
    padding: 6px 9px;
    font-size: 10.5px;
    border-radius: 9px;
    text-decoration: none;
    box-shadow: none;
}

.admin-note {
    display: flex;
    align-items: center;
    gap: 9px;
    margin-top: 13px;
    padding: 0 4px;
    font-size: 11px;
    line-height: 1.45;
    color: var(--atlas-muted);
}

.note-icon {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    flex: 0 0 auto;
    display: grid;
    place-items: center;
    background: var(--atlas-accent-soft);
    color: var(--atlas-accent);
    font-size: 10px;
    font-weight: 800;
    border: 1px solid var(--atlas-accent-border);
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
    .admin-page {
        padding: 12px 12px 14px;
    }

    .lobby-head h1 {
        font-size: 21px;
    }

    .admin-table {
        min-width: 640px;
    }
}
</style>
