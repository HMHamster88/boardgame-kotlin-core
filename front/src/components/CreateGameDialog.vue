<template>
    <div v-if="showDialog" class="atlas-overlay" @click.self="close(false)">
        <section class="atlas-modal create-modal" role="dialog" aria-modal="true" :aria-label="t('createGame')">
            <button type="button" class="atlas-modal-close" :aria-label="t('cancel')" @click="close(false)">×</button>
            <div class="atlas-modal-head">
                <div class="atlas-kicker">{{ t('newGame') }}</div>
                <h2>{{ t('createGame') }}</h2>
                <p>{{ t('createHint') }}</p>
            </div>

            <div class="field">
                <label>{{ t('gameType') }}</label>
                <div class="game-type-grid">
                    <button v-for="gameType in gameTypes" :key="gameType.value" type="button" class="type-option"
                        :class="{ selected: type === gameType.value }" @click="selectType(gameType.value)">
                        <GameIcon :type="gameType.value" :size="30" />
                        <span class="type-text">
                            <b>{{ gameType.label }}</b>
                            <small>{{ typeDescription(gameType.value) }}</small>
                        </span>
                        <span class="radio-dot"></span>
                    </button>
                </div>
            </div>

            <div class="field">
                <label for="new-game-name">{{ t('gameName') }}</label>
                <input id="new-game-name" v-model="name" class="atlas-input" :placeholder="t('namePlaceholder')" @input="nameEdited = true">
            </div>

            <div class="atlas-modal-footer">
                <button type="button" class="atlas-btn atlas-btn-secondary" @click="close(false)">{{ t('cancel') }}</button>
                <button type="button" class="atlas-btn atlas-btn-primary" @click="close(true)">{{ t('createGame') }}</button>
            </div>
        </section>
    </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { deepMerge, type CreateGameProps } from 'boardgame-web-common/back';
import GameIcon from './GameIcon.vue';
import { useLocalStore, useMemoryLocalStore } from '../services/localStore';
import { useI18n } from 'vue-i18n';

const i18n = useI18n({
    locale: 'en',
    messages: {
        en: {
            createGame: 'Create game',
            newGame: 'New game',
            createHint: 'Choose a game and give the room a name — everything else is configured before the start.',
            gameName: 'Name',
            namePlaceholder: 'Game name',
            gameType: 'Game type',
            emptyTypes: 'No games available yet',
            typeDescriptions: {
                carcassonne: 'Classic tile-laying game',
                catan: 'Trade and resources',
                cah: 'Party game',
                ttr: 'Trains and routes',
                other: 'Board game'
            }
        },
        ru: {
            createGame: 'Создать игру',
            newGame: 'Новая партия',
            createHint: 'Выберите игру и задайте название комнаты — остальное настроится перед стартом.',
            gameName: 'Название',
            namePlaceholder: 'Название игры',
            gameType: 'Тип игры',
            emptyTypes: 'Пока нет доступных игр',
            typeDescriptions: {
                carcassonne: 'Классическая игра',
                catan: 'Торговля и ресурсы',
                cah: 'Вечеринка',
                ttr: 'Поезда и маршруты',
                other: 'Настольная игра'
            }
        }
    }
});
const { t } = i18n;
// Localization merged from the loaded game modules for type labels.
const localization = i18n.messages.value as Record<string, unknown>;

const memoryLocalStore = useMemoryLocalStore();
const localStore = useLocalStore();

const showDialog = ref(false);
const nameEdited = ref(false);

interface GameNamedType {
    value: string;
    label: string;
}

const gameTypes = ref<GameNamedType[]>([]);
const type = ref<string>('');
const name = ref<string>('');

let openPromise: Promise<CreateGameProps>;
let openPromiseResolve: (value: CreateGameProps | PromiseLike<CreateGameProps>) => void;
let openPromiseReject: (reason?: unknown) => void;

watch(type, newType => {
    if (!newType) return;
    if (!nameEdited.value) {
        name.value = t(newType);
    }
});

function gameKind(typeId: string): string {
    const upper = (typeId || '').toUpperCase();
    if (upper === 'CARCASSONNE') return 'carcassonne';
    if (upper === 'CATAN') return 'catan';
    if (upper === 'CARDS_AGAINST_HUMANITY' || upper === 'CAH') return 'cah';
    if (upper === 'TICKET_TO_RIDE') return 'ttr';
    return 'other';
}

function typeDescription(typeId: string): string {
    return t(`typeDescriptions.${gameKind(typeId)}`);
}

function selectType(value: string) {
    type.value = value;
    if (!nameEdited.value) {
        name.value = t(value);
    }
}

async function open(): Promise<CreateGameProps> {
    memoryLocalStore.gameTypes.forEach(gameType => {
        if (gameType.localizedName) {
            deepMerge(localization as object, gameType.localizedName);
        }
    });

    gameTypes.value = memoryLocalStore.gameTypes.map(gameType => ({
        value: gameType.type,
        label: t(gameType.type)
    }));

    nameEdited.value = false;
    type.value = gameTypes.value[0]?.value ?? '';
    name.value = type.value ? t(type.value) : '';

    showDialog.value = true;
    openPromise = new Promise((resolve, reject) => {
        openPromiseResolve = resolve;
        openPromiseReject = reject;
    });

    return openPromise;
}

function close(save: boolean) {
    if (save && type.value) {
        openPromiseResolve({
            name: name.value.trim() || t(type.value),
            type: type.value,
            owner: localStore.user.id
        });
        showDialog.value = false;
    } else if (!save) {
        openPromiseReject();
        showDialog.value = false;
    }
}

defineExpose({
    open
});
</script>

<style scoped>
.create-modal {
    width: min(540px, 100%);
}

.field {
    margin-top: 13px;
}

.field > label {
    display: block;
    margin-bottom: 5px;
    font-size: 10.5px;
    font-weight: 700;
    color: var(--atlas-muted);
}

.game-type-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 7px;
}

.type-option {
    display: flex;
    align-items: center;
    gap: 8px;
    text-align: left;
    padding: 8px 9px;
    border-radius: 12px;
    border: 1px solid #e5ddcb;
    background: var(--atlas-surface);
    color: var(--atlas-ink);
    transition: background .15s, border-color .15s, box-shadow .15s;
}

.type-option:hover {
    background: var(--atlas-surface-soft);
}

.type-option.selected {
    border-color: var(--atlas-accent);
    background: #f2fbf6;
    box-shadow: 0 0 0 2px rgba(31, 111, 91, .1);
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

.type-text {
    min-width: 0;
    flex: 1;
}

.type-text b {
    display: block;
    font-size: 11px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.type-text small {
    display: block;
    margin-top: 1px;
    font-size: 9px;
    color: var(--atlas-muted);
}

.radio-dot {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    border: 1.5px solid #d2c9b5;
    flex: 0 0 auto;
    background: var(--atlas-surface);
}

.type-option.selected .radio-dot {
    border-color: var(--atlas-accent);
    background: var(--atlas-accent);
    box-shadow: inset 0 0 0 3px var(--atlas-surface);
}

@media (max-width: 800px) {
    .game-type-grid {
        grid-template-columns: 1fr;
    }
}
</style>
