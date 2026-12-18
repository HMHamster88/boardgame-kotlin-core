<template>
    <div v-if="showDialog" class="atlas-overlay" @click.self="close(false)">
        <section class="atlas-modal settings-modal" role="dialog" aria-modal="true" :aria-label="t('settings')">
            <button type="button" class="atlas-modal-close" :aria-label="t('cancel')" @click="close(false)">×</button>
            <div class="atlas-modal-head">
                <div class="atlas-kicker">{{ t('settingsKicker') }}</div>
                <h2>{{ t('settings') }}</h2>
                <p>{{ t('settingsHint') }}</p>
            </div>

            <div class="settings-grid">
                <div class="settings-section">
                    <h3>{{ t('profileSection') }}</h3>
                    <div class="profile-preview">
                        <div class="avatar big" :style="{ backgroundColor: userColor }">{{ previewInitial }}</div>
                        <div>
                            <b>{{ userCopy.name || t('defaultPlayerName') }}</b>
                            <small>{{ t('profilePreviewHint') }}</small>
                        </div>
                    </div>
                    <label class="field-label" for="settings-player-name">{{ t('defaultPlayerName') }}</label>
                    <input id="settings-player-name" v-model="userCopy.name" class="atlas-input">
                    <label class="field-label">{{ t('defaultPlayerColor') }}</label>
                    <div class="swatches">
                        <button v-for="color in palette" :key="color" type="button" class="swatch"
                            :class="{ selected: sameColor(userColor, color) }" :style="{ backgroundColor: color }"
                            :aria-label="color" @click="userColor = color"></button>
                    </div>
                    <div class="custom-color-row">
                        <label class="color-picker-btn" :class="{ selected: isCustomColor }" :title="t('customColor')" :aria-label="t('customColor')">
                            <input type="color" class="native-color-input" :value="normalizedColor" :aria-label="t('customColor')" @input="onColorInput">
                            <span class="rainbow-plus" aria-hidden="true">+</span>
                        </label>
                        <span class="color-preview-dot" :style="{ backgroundColor: userColor }" aria-hidden="true"></span>
                        <input class="atlas-input color-hex-input" type="text" :value="colorDraft" maxlength="7" spellcheck="false"
                            :aria-label="t('customColorHex')" :placeholder="t('customColorHex')" @input="onHexInput" @blur="resetDraft">
                    </div>
                    <p class="color-hint">{{ t('customColorHint') }}</p>
                </div>

                <div class="settings-section">
                    <h3>{{ t('interfaceSection') }}</h3>
                    <div class="field-row">
                        <span>{{ t('language') }}</span>
                        <div class="segmented">
                            <button type="button" :class="{ active: language === 'ru' }" @click="language = 'ru'">Русский</button>
                            <button type="button" :class="{ active: language === 'en' }" @click="language = 'en'">English</button>
                        </div>
                    </div>
                    <div class="field">
                        <div class="field-row" style="margin:0 0 2px">
                            <span>{{ t('soundVolume') }}</span>
                            <span class="value-badge">{{ volumePercent }}%</span>
                        </div>
                        <div class="range-row">
                            <input type="range" min="0" max="100" :value="volumePercent" :aria-label="t('soundVolume')"
                                @input="onVolumeInput">
                        </div>
                    </div>
                    <div class="toggle-row">
                        <div>
                            <b>{{ t('vibration') }}</b>
                            <small>{{ t('vibrationHint') }}</small>
                        </div>
                        <button type="button" class="switch" :class="{ on: settingsCopy.vibration }"
                            :aria-pressed="settingsCopy.vibration" @click="settingsCopy.vibration = !settingsCopy.vibration">
                            <span></span>
                        </button>
                    </div>

                    <template v-if="playerGameSettingsCopy && memoryLocalStore.gameService?.playerSettingsComponent">
                        <h3 class="section-gap">{{ t('forGame', { game: localizedGameName || '' }) }}</h3>
                        <component :is="memoryLocalStore.gameService.playerSettingsComponent" :settings="playerGameSettingsCopy" />
                    </template>
                </div>
            </div>

            <div class="atlas-modal-footer settings-footer">
                <button v-if="gameId && isAdmin" type="button" class="atlas-btn atlas-btn-secondary backup-btn" @click="createBackup">
                    {{ t('createGameStateBackup') }}
                </button>
                <span class="spacer"></span>
                <button type="button" class="atlas-btn atlas-btn-secondary" @click="close(false)">{{ t('cancel') }}</button>
                <button type="button" class="atlas-btn atlas-btn-primary" @click="close(true)">{{ t('save') }}</button>
            </div>
        </section>
    </div>
</template>

<script setup lang="ts">
import { UserRole, type User } from 'boardgame-web-common';
import type { PlayerGameSettings } from 'boardgame-web-common/front';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import { type Settings, useLocalStore, useMemoryLocalStore } from '../services/localStore';
import { wsService } from '../services/wsService';

const localStore = useLocalStore();
const memoryLocalStore = useMemoryLocalStore();

const playerGameSettings = computed<PlayerGameSettings | undefined>(() => {
    const service = memoryLocalStore.gameService;
    if (!service) {
        return undefined;
    }
    return localStore.playerGameSettings[service.type];
});

const route = useRoute();
const gameId = computed(() => route.params['id'] as string | undefined);
const isAdmin = computed(() => localStore.user.roles.includes(UserRole.ADMIN));

const showDialog = ref(false);

const i18n = useI18n({
    locale: 'en',
    messages: {
        en: {
            settingsKicker: 'Profile and preferences',
            settingsHint: 'Your name and color are visible to other players. Game preferences are saved for this account.',
            profileSection: 'Player profile',
            interfaceSection: 'Interface',
            profilePreviewHint: 'This is how other players see you at the table',
            settings: 'Settings',
            defaultPlayerName: 'Default player name',
            defaultPlayerColor: 'Default player color',
            customColor: 'Choose any color',
            customColorHex: 'HEX',
            customColorHint: 'Pick any color or enter a HEX code like #7C3AED',
            language: 'Language',
            soundVolume: 'Sound volume',
            vibration: 'Vibration',
            vibrationHint: 'Response on your turn',
            interfaceHint: '',
            forGame: 'For {game}',
            createGameStateBackup: 'Create game state backup',
            save: 'Save',
            cancel: 'Cancel'
        },
        ru: {
            settingsKicker: 'Профиль и параметры',
            settingsHint: 'Имя и цвет видны другим игрокам за столом. Параметры игры сохраняются для этого аккаунта.',
            profileSection: 'Профиль игрока',
            interfaceSection: 'Интерфейс',
            profilePreviewHint: 'Так вас увидят за столом',
            settings: 'Настройки',
            defaultPlayerName: 'Имя игрока по умолчанию',
            defaultPlayerColor: 'Цвет игрока по умолчанию',
            customColor: 'Выбрать любой цвет',
            customColorHex: 'HEX',
            customColorHint: 'Выберите любой цвет или введите HEX-код, например #7C3AED',
            language: 'Язык',
            soundVolume: 'Громкость звуков',
            vibration: 'Вибрация',
            vibrationHint: 'Отклик при вашем ходе',
            interfaceHint: '',
            forGame: 'Для «{game}»',
            createGameStateBackup: 'Создать бэкап состояния',
            save: 'Сохранить',
            cancel: 'Отмена'
        }
    }
});

const { t } = i18n;

const localizedGameName = computed(() => {
    const service = memoryLocalStore.gameService;
    if (!service) {
        return undefined;
    }
    const localeMessages = service.localization?.[i18n.locale.value];
    const name = localeMessages?.[service.type];
    return name || service.type;
});

const palette = ['#d5543f', '#3679c9', '#d59a24', '#2f9e6e', '#8b5cf6', '#2c9aa8'];

const language = computed({
    get: () => i18n.locale.value,
    set: (newVal: 'en' | 'ru') => {
        i18n.locale.value = newVal;
        settingsCopy.value.locale = newVal;
    }
});

const userCopy = ref<User>({ id: '', color: '#d5543f', name: '', roles: [] });
const settingsCopy = ref<Settings>({ locale: 'en', soundsVolume: 0.5, vibration: true, debugFront: false });
const playerGameSettingsCopy = ref<PlayerGameSettings>();

function normalizeColor(value: string): string {
    const match = /^#?([0-9a-f]{6})$/i.exec((value || '').trim());
    return match ? `#${match[1].toUpperCase()}` : '#D5543F';
}

const userColor = computed({
    get: () => normalizeColor(userCopy.value.color),
    set: (newValue: string) => {
        userCopy.value.color = normalizeColor(newValue);
    }
});

const normalizedColor = computed(() => normalizeColor(userColor.value));
const isCustomColor = computed(() => !palette.some(color => sameColor(userColor.value, color)));
const colorDraft = ref(normalizedColor.value);

watch(normalizedColor, color => {
    colorDraft.value = color;
});

function onColorInput(event: Event) {
    const target = event.target as HTMLInputElement;
    userColor.value = target.value;
}

function onHexInput(event: Event) {
    const target = event.target as HTMLInputElement;
    const raw = target.value.trim();
    colorDraft.value = raw;
    if (/^#?[0-9a-f]{6}$/i.test(raw)) {
        userColor.value = raw.startsWith('#') ? raw : `#${raw}`;
    }
}

function resetDraft() {
    colorDraft.value = normalizedColor.value;
}

const previewInitial = computed(() => (userCopy.value.name || 'И').trim().slice(0, 1).toUpperCase());
const volumePercent = computed(() => Math.round((settingsCopy.value.soundsVolume ?? 0.5) * 100));

function sameColor(first: string, second: string): boolean {
    return (first || '').toLowerCase() === second.toLowerCase();
}

function onVolumeInput(event: Event) {
    const target = event.target as HTMLInputElement;
    settingsCopy.value.soundsVolume = Number(target.value) / 100;
}

async function createBackup() {
    wsService.createGameBackup();
}

function open() {
    userCopy.value = { ...localStore.user };
    settingsCopy.value = { ...localStore.settings };
    playerGameSettingsCopy.value = playerGameSettings.value ? { ...playerGameSettings.value } as PlayerGameSettings : undefined;
    colorDraft.value = normalizeColor(userCopy.value.color);
    showDialog.value = true;
}

function close(save: boolean) {
    if (save) {
        localStore.user = userCopy.value;
        localStore.settings = settingsCopy.value;
        wsService.updateUser(localStore.user);
        if (memoryLocalStore.gameService && playerGameSettingsCopy.value) {
            localStore.playerGameSettings[memoryLocalStore.gameService.type] = playerGameSettingsCopy.value;
        }
    }
    showDialog.value = false;
}

defineExpose({
    open
});
</script>

<style scoped>
.settings-modal {
    width: min(660px, 100%);
}

.settings-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 20px;
    margin-top: 14px;
}

.settings-section h3 {
    margin: 0 0 9px;
    padding-bottom: 7px;
    border-bottom: 1px solid #efe9dc;
    font-size: 12px;
    font-weight: 800;
    color: var(--atlas-ink-strong);
}

.settings-section h3.section-gap {
    margin-top: 14px;
}

.profile-preview {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 11px;
}

.avatar.big {
    width: 42px;
    height: 42px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    color: #fff;
    font-size: 15px;
    font-weight: 800;
}

.profile-preview b {
    display: block;
    font-size: 12.5px;
    color: var(--atlas-ink);
}

.profile-preview small {
    display: block;
    margin-top: 1px;
    font-size: 10px;
    color: var(--atlas-muted);
}

.field-label {
    display: block;
    margin: 10px 0 5px;
    font-size: 10.5px;
    font-weight: 700;
    color: var(--atlas-muted);
}

.swatches {
    display: flex;
    gap: 7px;
    flex-wrap: wrap;
}

.swatch {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    border: 2px solid var(--atlas-surface);
    padding: 0;
    box-shadow: 0 0 0 1px #ddd5c2;
}

.swatch.selected {
    box-shadow: 0 0 0 2px var(--atlas-accent);
}

.custom-color-row {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 10px;
}

.color-picker-btn {
    position: relative;
    width: 38px;
    height: 30px;
    border-radius: 9px;
    flex: 0 0 auto;
    display: grid;
    place-items: center;
    cursor: pointer;
    overflow: hidden;
    border: 1px solid #ddd5c2;
    background: conic-gradient(from 0deg, #ff5b4d, #ffc24a, #7fd66b, #45c8c4, #5a7dff, #b56bff, #ff5bb5, #ff5b4d);
    box-shadow: 0 1px 3px rgba(46, 60, 48, .12);
}

.color-picker-btn.selected {
    box-shadow: 0 0 0 2px var(--atlas-accent), 0 1px 3px rgba(46, 60, 48, .12);
}

.native-color-input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    padding: 0;
    border: 0;
    opacity: 0;
    cursor: pointer;
}

.rainbow-plus {
    position: relative;
    width: 15px;
    height: 15px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: #fffdf8;
    color: #30463d;
    font-size: 13px;
    font-weight: 800;
    line-height: 1;
    pointer-events: none;
    box-shadow: 0 1px 3px rgba(0, 0, 0, .2);
}

.color-preview-dot {
    width: 22px;
    height: 22px;
    border-radius: 50%;
    flex: 0 0 auto;
    border: 2px solid #fffdf8;
    box-shadow: 0 0 0 1px #ddd5c2;
}

.color-hex-input {
    flex: 1;
    min-width: 0;
    padding: 6px 8px;
    font-family: Consolas, monospace;
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    border-radius: 9px;
}

.color-hint {
    margin: 5px 0 0;
    font-size: 9.5px;
    line-height: 1.35;
    color: var(--atlas-muted);
}

.field-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin: 8px 0;
    font-size: 11.5px;
    color: #3d5148;
}

.segmented {
    display: inline-flex;
    padding: 3px;
    border-radius: 999px;
    background: #f1ebdf;
    border: 1px solid #e5ddcc;
}

.segmented button {
    border: 0;
    background: transparent;
    padding: 4px 10px;
    border-radius: 999px;
    font-size: 10.5px;
    font-weight: 700;
    color: var(--atlas-muted);
}

.segmented button.active {
    background: var(--atlas-surface);
    color: var(--atlas-accent);
    box-shadow: 0 2px 5px rgba(46, 60, 48, .1);
}

.field {
    margin-top: 8px;
}

.range-row {
    display: flex;
    align-items: center;
    gap: 9px;
}

.range-row input[type=range] {
    flex: 1;
    accent-color: var(--atlas-accent);
    height: 4px;
}

.value-badge {
    min-width: 36px;
    text-align: right;
    font-size: 10.5px;
    font-weight: 800;
    color: var(--atlas-accent);
}

.toggle-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 8px 0;
}

.toggle-row + .toggle-row {
    border-top: 1px solid #f1ece1;
    margin-top: 3px;
}

.toggle-row b {
    display: block;
    font-size: 11px;
    font-weight: 700;
    color: #30463d;
}

.toggle-row small {
    display: block;
    margin-top: 2px;
    font-size: 9.5px;
    color: var(--atlas-muted);
    line-height: 1.35;
}

.switch {
    width: 38px;
    height: 22px;
    border-radius: 999px;
    border: 0;
    padding: 3px;
    background: #dbd4c4;
    display: flex;
    align-items: center;
    flex: 0 0 auto;
    transition: background .15s;
}

.switch span {
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: var(--atlas-surface);
    box-shadow: 0 1px 3px rgba(0, 0, 0, .2);
    transition: transform .15s;
}

.switch.on {
    background: var(--atlas-accent);
}

.switch.on span {
    transform: translateX(16px);
}

.settings-footer {
    margin-top: 14px;
}

.settings-footer .spacer {
    flex: 1;
}

.settings-footer .atlas-btn {
    padding: 8px 12px;
    font-size: 11.5px;
}

.settings-footer .backup-btn {
    font-size: 11px;
}

@media (max-width: 800px) {
    .settings-grid {
        grid-template-columns: 1fr;
        gap: 13px;
    }

    .settings-footer {
        flex-wrap: wrap;
    }

    .settings-footer .spacer {
        display: none;
    }

    .backup-btn {
        width: 100%;
    }
}
</style>
