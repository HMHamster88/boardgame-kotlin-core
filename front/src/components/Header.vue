<template>
    <header class="core-topbar">
        <router-link to="/" class="brand">
            <span class="crest" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                    <rect x="2.4" y="2.4" width="8.4" height="8.4" rx="2" fill="#fff" opacity=".95" />
                    <rect x="13.2" y="2.4" width="8.4" height="8.4" rx="2" fill="#fff" opacity=".55" />
                    <rect x="2.4" y="13.2" width="8.4" height="8.4" rx="2" fill="#fff" opacity=".55" />
                    <rect x="13.2" y="13.2" width="8.4" height="8.4" rx="2" fill="#fff" opacity=".95" />
                </svg>
            </span>
            <span class="brand-text">
                <span class="brand-eyebrow">{{ t('brandTagline') }}</span>
                <span class="brand-title">Boardgames</span>
            </span>
        </router-link>

        <nav class="nav" aria-label="Основная навигация">
            <router-link to="/" class="nav-link" :class="{ active: isGamesRoute }">{{ t('games') }}</router-link>
            <router-link v-if="isAdmin" to="/admin/games" class="nav-link" :class="{ active: isAdminRoute }">
                {{ t('adminGames') }}
            </router-link>
        </nav>

        <div class="top-spacer"></div>

        <div class="connection-pill" :class="connectStatusSeverity" :title="connectStatusText">
            <span class="conn-dot"></span>
            <span class="conn-text">{{ connectStatusText }}</span>
        </div>

        <button type="button" class="atlas-icon-btn" :title="t('chat')" :aria-label="t('chat')" @click="toggleChat()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 309 309 0 0 1-4.3 0A8.5 8.5 0 0 1 4.5 16a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 .9-3.8A8.5 8.5 0 0 1 8.2 3.9a8.4 8.4 0 0 1 3.8-.9 8.5 8.5 0 0 1 3.8.9 8.5 8.5 0 0 1 4.3 4.5 8.4 8.4 0 0 1 .9 3.1Z" />
                <path d="M8 9.5h8M8 13h5" />
            </svg>
            <span v-if="chatStore.totalUnread > 0" class="unread-badge">
                {{ chatStore.totalUnread > 99 ? '99+' : chatStore.totalUnread }}
            </span>
        </button>

        <button type="button" class="atlas-icon-btn" title="Поделиться" aria-label="Поделиться" @click="showHideQrCode()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="3" y="3" width="7" height="7" rx="1.2" />
                <rect x="14" y="3" width="7" height="7" rx="1.2" />
                <rect x="3" y="14" width="7" height="7" rx="1.2" />
                <path d="M14 14h3v3h-3zM20 14v3M14 20h3M20 20h.01" />
            </svg>
        </button>

        <button type="button" class="atlas-icon-btn" :title="t('settings')" :aria-label="t('settings')" @click="settingsDialog?.open()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
            </svg>
        </button>

        <button type="button" class="user-chip" :title="t('settings')" @click="settingsDialog?.open()">
            <span class="user-avatar" :style="{ backgroundColor: userColor }">{{ userInitial }}</span>
            <span class="user-name">{{ localStore.user.name || t('playerFallback') }}</span>
        </button>
    </header>

    <SettingsDialog ref="settingsDialog"></SettingsDialog>

    <div v-if="qrCodeActive" class="atlas-overlay" @click.self="qrCodeActive = false">
        <section class="atlas-modal qr-modal" role="dialog" aria-modal="true" :aria-label="t('shareTitle')">
            <button type="button" class="atlas-modal-close" :aria-label="t('close')" @click="qrCodeActive = false">×</button>
            <div class="atlas-kicker">{{ t('shareKicker') }}</div>
            <h2>{{ t('shareTitle') }}</h2>
            <div class="qr-frame">
                <qrcode-vue :value="fullUrl" class="qr-code-svg" render-as="svg" />
            </div>
            <div class="qr-url">{{ fullUrl }}</div>
            <p class="qr-hint">{{ t('shareHint') }}</p>
        </section>
    </div>
</template>

<script setup lang="ts">
import { ConnectStatus, UserRole } from 'boardgame-web-common/back';
import QrcodeVue from 'qrcode.vue';
import { computed, ref, useTemplateRef } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import { useLocalStore, useMemoryLocalStore } from '../services/localStore';
import { useChatStore } from '../services/chatStore';
import { toggleChat } from '../services/chatService';
import { buildShareUrl, resolveShareBaseUrl } from '../services/shareUrl';
import SettingsDialog from './SettingsDialog.vue';

const { t } = useI18n({
    locale: 'en',
    messages: {
        en: {
            brandTagline: 'Game server',
            games: 'Games',
            adminGames: 'Admin',
            chat: 'Chat',
            close: 'Close',
            settings: 'Settings',
            shareKicker: 'Server access',
            shareTitle: 'Open on another device',
            shareHint: 'Open this link in a browser on your phone or computer in the same Wi-Fi network.',
            playerFallback: 'Player',
            connectStatus: {
                [ConnectStatus.CONNECTED]: 'Connected',
                [ConnectStatus.CONNECTING]: 'Connecting',
                [ConnectStatus.DISCONNECTED]: 'Disconnected',
            }
        },
        ru: {
            brandTagline: 'Игровой сервер',
            games: 'Игры',
            adminGames: 'Админка',
            chat: 'Чат',
            close: 'Закрыть',
            settings: 'Настройки',
            shareKicker: 'Доступ к серверу',
            shareTitle: 'Открыть на другом устройстве',
            shareHint: 'Откройте ссылку в браузере на телефоне или компьютере в той же Wi-Fi сети.',
            playerFallback: 'Игрок',
            connectStatus: {
                [ConnectStatus.CONNECTED]: 'Подключено',
                [ConnectStatus.CONNECTING]: 'Подключение',
                [ConnectStatus.DISCONNECTED]: 'Отключено',
            }
        }
    }
});

const localStore = useLocalStore();
const memoryLocalStore = useMemoryLocalStore();
const chatStore = useChatStore();
const route = useRoute();

const isAdmin = computed(() => localStore.user.roles.includes(UserRole.ADMIN));
const isGamesRoute = computed(() => route.name === 'home' || route.name === 'game');
const isAdminRoute = computed(() => route.name === 'admin-games' || route.name === 'admin-game');

const userInitial = computed(() => (localStore.user.name || 'И').trim().slice(0, 1).toUpperCase());
const userColor = computed(() => localStore.user.color || '#1f6f5b');

const qrCodeActive = ref(false);
const shareBaseUrl = ref(window.location.origin);

async function showHideQrCode() {
    if (qrCodeActive.value) {
        qrCodeActive.value = false;
        return;
    }
    shareBaseUrl.value = await resolveShareBaseUrl();
    qrCodeActive.value = true;
}

const settingsDialog = useTemplateRef('settingsDialog');

const fullUrl = computed(() => buildShareUrl(shareBaseUrl.value, route.fullPath));

const connectStatusText = computed(() => t('connectStatus.' + memoryLocalStore.connectStatus));
const connectStatusSeverity = computed(() => {
    switch (memoryLocalStore.connectStatus) {
        case ConnectStatus.CONNECTED:
            return 'success';
        case ConnectStatus.CONNECTING:
            return 'warning';
        case ConnectStatus.DISCONNECTED:
            return 'danger';
        default:
            return 'danger';
    }
});
</script>

<style scoped>
.core-topbar {
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 11px 22px;
    min-height: 62px;
    background: rgba(255, 253, 247, .94);
    border-bottom: 1px solid #e2dac8;
    backdrop-filter: blur(12px);
    color: var(--atlas-ink);
    position: relative;
    z-index: 20;
}

.brand {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-right: 12px;
    flex: 0 0 auto;
    text-decoration: none;
    color: inherit;
}

.crest {
    width: 36px;
    height: 36px;
    border-radius: 11px;
    flex: 0 0 auto;
    display: grid;
    place-items: center;
    background: linear-gradient(145deg, #2b7d66, #1a5747);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, .35), 0 4px 10px rgba(31, 111, 91, .24);
}

.crest svg {
    width: 23px;
    height: 23px;
    display: block;
}

.brand-text {
    display: flex;
    flex-direction: column;
}

.brand-eyebrow {
    font-size: 9px;
    font-weight: 800;
    letter-spacing: .16em;
    text-transform: uppercase;
    color: #2a7a63;
    line-height: 1;
}

.brand-title {
    font-size: 18px;
    font-weight: 800;
    line-height: 1.15;
    letter-spacing: -.3px;
    color: var(--atlas-ink-strong);
}

.nav {
    display: flex;
    align-items: center;
    gap: 2px;
}

.nav-link {
    padding: 8px 12px;
    border-radius: 10px;
    color: var(--atlas-muted);
    font-size: 12.5px;
    font-weight: 600;
    text-decoration: none;
    white-space: nowrap;
}

.nav-link:hover {
    color: var(--atlas-ink);
    background: #f0ebdf;
}

.nav-link.active {
    color: var(--atlas-accent);
    background: #e9f2ec;
}

.top-spacer {
    flex: 1;
}

.connection-pill {
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 7px 11px;
    border-radius: 999px;
    border: 1px solid #d7e7dc;
    background: #f2f8f3;
    color: #2d6a4f;
    font-size: 11px;
    font-weight: 700;
    white-space: nowrap;
}

.connection-pill .conn-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: currentColor;
    box-shadow: 0 0 0 3px rgba(47, 158, 110, .16);
}

.connection-pill.warning {
    color: var(--atlas-warm);
    background: var(--atlas-warm-soft);
    border-color: #efdcc2;
}

.connection-pill.danger {
    color: var(--atlas-danger);
    background: var(--atlas-danger-soft);
    border-color: #efd3cc;
}

.unread-badge {
    position: absolute;
    top: -5px;
    right: -5px;
    min-width: 17px;
    height: 17px;
    padding: 0 4px;
    display: grid;
    place-items: center;
    border-radius: 999px;
    background: #d5543f;
    color: #fff;
    font-size: 9px;
    font-weight: 800;
    border: 2px solid var(--atlas-surface);
}

.user-chip {
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 4px 10px 4px 4px;
    border-radius: 999px;
    border: 1px solid var(--atlas-border);
    background: var(--atlas-surface);
    color: var(--atlas-ink);
}

.user-chip:hover {
    background: #f4efe3;
}

.user-avatar {
    width: 27px;
    height: 27px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    color: #fff;
    font-size: 11px;
    font-weight: 800;
}

.user-name {
    font-size: 12px;
    font-weight: 700;
}

.qr-modal {
    width: min(350px, 100%);
    text-align: center;
    padding-bottom: 22px;
}

.qr-frame {
    display: inline-flex;
    padding: 11px;
    margin: 12px 0 10px;
    border-radius: 18px;
    background: var(--atlas-surface);
    border: 1px solid var(--atlas-border);
    box-shadow: 0 8px 18px rgba(46, 60, 48, .08);
}

.qr-code-svg {
    width: 190px;
    height: 190px;
    display: block;
}

.qr-url {
    padding: 8px 10px;
    border-radius: 10px;
    background: #f6f2e8;
    border: 1px solid #e9e2d2;
    font-family: Consolas, monospace;
    font-size: 11px;
    color: var(--atlas-accent);
    word-break: break-all;
    user-select: all;
}

.qr-hint {
    margin: 9px 0 0;
    font-size: 10.5px;
    line-height: 1.45;
    color: var(--atlas-muted);
}

@media (max-width: 800px) {
    .core-topbar {
        flex-wrap: wrap;
        padding: 9px 12px;
        gap: 7px 5px;
        min-height: 0;
    }

    .brand {
        margin-right: 0;
        gap: 8px;
    }

    .brand-eyebrow {
        font-size: 8px;
    }

    .brand-title {
        font-size: 16px;
    }

    .crest {
        width: 31px;
        height: 31px;
        border-radius: 9px;
    }

    .crest svg {
        width: 19px;
        height: 19px;
    }

    .nav {
        order: 4;
        flex: 1 0 100%;
        border-top: 1px solid #eee7d8;
        padding-top: 6px;
        overflow-x: auto;
    }

    .nav-link {
        padding: 6px 10px;
        font-size: 11.5px;
    }

    .connection-pill {
        margin-left: auto;
        padding: 5px;
        width: 26px;
        height: 26px;
        justify-content: center;
        gap: 0;
    }

    .connection-pill .conn-text {
        display: none;
    }

    .core-topbar .atlas-icon-btn {
        width: 29px;
        height: 29px;
        border-radius: 8px;
    }

    .user-chip {
        padding: 2px;
    }

    .user-avatar {
        width: 25px;
        height: 25px;
    }

    .user-name {
        display: none;
    }
}
</style>
