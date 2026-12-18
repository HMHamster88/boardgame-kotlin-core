<template>
    <div v-if="chatStore.open" class="chat-backdrop" @click.self="closeChat">
        <section class="chat-panel" role="dialog" aria-modal="true" :aria-label="t('chat')">
            <header class="chat-header">
                <div>
                    <div class="atlas-kicker">{{ t('chatKicker') }}</div>
                    <h2 class="chat-title">{{ t('chat') }}</h2>
                </div>
                <button type="button" class="atlas-icon-btn small plain-close" :aria-label="t('close')" @click="closeChat">×</button>
            </header>

            <nav class="chat-tabs">
                <button type="button" :class="{ active: activeTab === 'lobby' }" @click="selectLobby">
                    {{ t('lobby') }}
                </button>
                <button v-if="gameRoom" type="button" :class="{ active: activeTab === 'game' }" @click="selectGame">
                    {{ t('game') }}
                </button>
            </nav>

            <div ref="listEl" class="chat-messages" @scroll="onScroll">
                <button v-if="room.hasMore" type="button" class="chat-load-older" :disabled="room.loading"
                    @click="loadOlder(roomId)">
                    {{ t('loadOlder') }}
                </button>

                <div v-if="room.loading && messages.length === 0" class="chat-empty">{{ t('loading') }}</div>
                <div v-else-if="messages.length === 0" class="chat-empty">{{ t('noMessages') }}</div>

                <template v-for="message in messages" :key="message.id">
                    <div v-if="message.kind === 'SYSTEM'" class="chat-system">{{ message.text }}</div>
                    <div v-else class="chat-message" :class="{ self: isSelf(message), pending: message.id.startsWith('pending:') }">
                        <div class="chat-avatar" :style="{ backgroundColor: message.userColor }">{{ initial(message.userName) }}</div>
                        <div class="chat-content">
                            <div class="chat-meta">
                                <span class="chat-name">{{ message.userName }}</span>
                                <time>{{ formatTime(message.createdAt) }}</time>
                            </div>
                            <div class="chat-text">{{ message.text }}</div>
                        </div>
                    </div>
                </template>
            </div>

            <div v-if="room.error" class="chat-error">{{ room.error }}</div>

            <div class="chat-compose">
                <textarea v-model="draft" class="chat-input" rows="1" :maxlength="maxLength"
                    :placeholder="t('placeholder')" @keydown="onKeydown"></textarea>
                <button type="button" class="atlas-btn atlas-btn-primary chat-send" :disabled="!canSend" @click="send">{{ t('send') }}</button>
            </div>
            <div v-if="draft.length > 1800" class="chat-counter">{{ draft.length }}/{{ maxLength }}</div>
            <div class="chat-footnote">{{ t('footnote') }}</div>
        </section>
    </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ConnectStatus, type ChatMessage } from 'boardgame-web-common/back'
import { useLocalStore, useMemoryLocalStore } from '../services/localStore'
import { useChatStore } from '../services/chatStore'
import { LOBBY_ROOM_ID, closeChat, gameRoomId, loadOlder, sendChat, setActiveRoom } from '../services/chatService'

const maxLength = 2000

const { t, locale } = useI18n({
    messages: {
        en: {
            chat: 'Chat',
            chatKicker: 'Communication',
            close: 'Close',
            lobby: 'Lobby',
            game: 'Game',
            loadOlder: 'Load older',
            loading: 'Loading…',
            noMessages: 'No messages yet',
            placeholder: 'Write a message…',
            send: 'Send',
            footnote: 'Enter — send · Shift+Enter — new line'
        },
        ru: {
            chat: 'Чат',
            chatKicker: 'Общение',
            close: 'Закрыть',
            lobby: 'Лобби',
            game: 'Игра',
            loadOlder: 'Загрузить старые',
            loading: 'Загрузка…',
            noMessages: 'Сообщений пока нет',
            placeholder: 'Написать сообщение…',
            send: 'Отправить',
            footnote: 'Enter — отправить · Shift+Enter — новая строка'
        }
    }
})

const route = useRoute()
const localStore = useLocalStore()
const memoryLocalStore = useMemoryLocalStore()
const chatStore = useChatStore()

const draft = ref('')
const listEl = ref<HTMLElement | null>(null)
const atBottom = ref(true)

const gameId = computed(() => route.name === 'game' ? String(route.params.id) : undefined)
const gameRoom = computed(() => gameId.value ? gameRoomId(gameId.value) : undefined)
const roomId = computed(() => chatStore.activeRoomId)
const room = computed(() => chatStore.room(roomId.value))
const messages = computed(() => room.value.messages.filter(message => !message.deleted))
const activeTab = computed(() => roomId.value === gameRoom.value ? 'game' : 'lobby')
const connected = computed(() => memoryLocalStore.connectStatus === ConnectStatus.CONNECTED)
const canSend = computed(() => connected.value && draft.value.trim().length > 0 && draft.value.length <= maxLength)

function selectDefaultRoom() {
    setActiveRoom(gameRoom.value ?? LOBBY_ROOM_ID)
}

function selectLobby() {
    setActiveRoom(LOBBY_ROOM_ID)
}

function selectGame() {
    if (gameRoom.value) setActiveRoom(gameRoom.value)
}

function isSelf(message: ChatMessage): boolean {
    return message.userId === localStore.user.id
}

function initial(name: string): string {
    return (name || '?').trim().slice(0, 1).toUpperCase()
}

function formatTime(value: string): string {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return ''
    return new Intl.DateTimeFormat(locale.value, { hour: '2-digit', minute: '2-digit' }).format(date)
}

function send() {
    if (!canSend.value) return
    sendChat(draft.value)
    draft.value = ''
    nextTick(() => scrollToBottom(true))
}

function onKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
        closeChat()
        return
    }
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault()
        send()
    }
}

function onScroll() {
    const element = listEl.value
    if (!element) return
    atBottom.value = element.scrollHeight - element.scrollTop - element.clientHeight < 40
}

function scrollToBottom(force = false) {
    const element = listEl.value
    if (!element) return
    if (!force && !atBottom.value) return
    element.scrollTop = element.scrollHeight
    atBottom.value = true
}

watch(() => chatStore.open, (open) => {
    if (!open) return
    selectDefaultRoom()
    nextTick(() => scrollToBottom(true))
})

watch(gameId, () => {
    if (chatStore.open) selectDefaultRoom()
})

watch(() => messages.value.length, () => {
    nextTick(() => { if (atBottom.value) scrollToBottom(true) })
})
</script>

<style scoped>
.chat-backdrop {
    position: fixed;
    inset: 0;
    z-index: 1000;
    display: flex;
    justify-content: flex-end;
    background: rgba(22, 34, 28, .28);
}

.chat-panel {
    display: flex;
    flex-direction: column;
    width: min(390px, 100%);
    height: 100%;
    background: var(--atlas-surface);
    border-left: 1px solid var(--atlas-border);
    box-shadow: -20px 0 50px rgba(25, 45, 35, .18);
    color: var(--atlas-ink);
    animation: chatSlide .24s ease;
}

@keyframes chatSlide {
    from { transform: translateX(30px); opacity: .6; }
    to { transform: translateX(0); opacity: 1; }
}

.chat-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16px 16px 10px;
}

.chat-header .atlas-kicker {
    margin-bottom: 2px;
}

.chat-title {
    margin: 0;
    font-size: 19px;
    line-height: 1.2;
    letter-spacing: -.2px;
    color: var(--atlas-ink-strong);
    font-weight: 800;
}

.plain-close {
    border-color: transparent;
    background: transparent;
    font-size: 22px;
    line-height: 1;
}

.chat-tabs {
    display: flex;
    gap: 4px;
    padding: 0 14px 10px;
    border-bottom: 1px solid #eee7d8;
}

.chat-tabs button {
    border: 0;
    border-radius: 999px;
    padding: 6px 14px;
    font-size: 11px;
    font-weight: 700;
    background: #f4efe3;
    color: var(--atlas-muted);
}

.chat-tabs button.active {
    background: var(--atlas-accent);
    color: #fff;
}

.chat-messages {
    flex: 1;
    overflow-y: auto;
    padding: 13px 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    scrollbar-width: thin;
    scrollbar-color: #d0c7b4 transparent;
}

.chat-load-older {
    align-self: center;
    border: 0;
    background: transparent;
    color: var(--atlas-accent);
    font-size: 10.5px;
    font-weight: 700;
    cursor: pointer;
}

.chat-load-older:disabled {
    opacity: .5;
}

.chat-empty {
    padding: 16px 8px;
    color: var(--atlas-muted);
    font-size: 11.5px;
    text-align: center;
}

.chat-system {
    align-self: center;
    padding: 4px 9px;
    border-radius: 999px;
    background: #f4efe3;
    color: #8a938b;
    font-size: 9.5px;
    text-align: center;
}

.chat-message {
    display: flex;
    align-items: flex-start;
    gap: 7px;
    max-width: 92%;
}

.chat-message.self {
    align-self: flex-end;
    flex-direction: row-reverse;
}

.chat-message.pending {
    opacity: .6;
}

.chat-avatar {
    width: 25px;
    height: 25px;
    border-radius: 50%;
    flex: 0 0 auto;
    display: grid;
    place-items: center;
    color: #fff;
    font-size: 9px;
    font-weight: 800;
    margin-top: 1px;
}

.chat-content {
    min-width: 0;
}

.chat-meta {
    display: flex;
    align-items: baseline;
    gap: 5px;
    margin-bottom: 3px;
    font-size: 9.5px;
    color: #8a938b;
}

.chat-message.self .chat-meta {
    justify-content: flex-end;
}

.chat-name {
    font-size: 10px;
    font-weight: 800;
    color: #56655d;
}

.chat-text {
    padding: 8px 10px;
    border-radius: 4px 13px 13px 13px;
    background: #f6f2e8;
    color: #34473f;
    font-size: 11px;
    line-height: 1.42;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
}

.chat-message.self .chat-text {
    background: var(--atlas-accent);
    color: #fff;
    border-radius: 13px 4px 13px 13px;
}

.chat-error {
    margin: 0 14px 8px;
    color: var(--atlas-danger);
    font-size: 10.5px;
}

.chat-compose {
    display: flex;
    gap: 7px;
    align-items: flex-end;
    padding: 10px 14px 7px;
    border-top: 1px solid #eee7d8;
}

.chat-input {
    flex: 1;
    min-height: 38px;
    max-height: 86px;
    padding: 9px 10px;
    resize: none;
    border-radius: 11px;
    border: 1px solid #e0d8c6;
    background: var(--atlas-surface);
    color: var(--atlas-ink);
    font-size: 11.5px;
    line-height: 1.35;
    outline: none;
    font-family: inherit;
}

.chat-input:focus {
    border-color: var(--atlas-accent);
    box-shadow: 0 0 0 3px rgba(31, 111, 91, .1);
}

.chat-send {
    padding: 9px 12px;
    font-size: 11px;
    border-radius: 11px;
    box-shadow: none;
}

.chat-counter {
    padding: 0 14px 6px;
    color: var(--atlas-muted);
    font-size: 9.5px;
    text-align: right;
}

.chat-footnote {
    padding: 0 14px 9px;
    font-size: 9px;
    color: #9ba29a;
}

@media (max-width: 700px) {
    .chat-panel {
        width: 100%;
    }
}
</style>
