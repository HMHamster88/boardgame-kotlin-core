<template>
    <component v-if="service?.gameIconComponent" :is="service.gameIconComponent" :size="size" />
    <span v-else class="game-icon-fallback" :style="fallbackStyle" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
            <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
            <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
            <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
            <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
        </svg>
    </span>
</template>

<script setup lang="ts">
import type { GameFrontService } from 'boardgame-web-common/front';
import { computed, ref, watch } from 'vue';
import { useMemoryLocalStore } from '../services/localStore';
import { getGameService } from '../services/gameFrontServiceSelector';

const props = defineProps({
    type: {
        type: String,
        required: true
    },
    size: {
        type: Number,
        default: 40
    }
});

const memoryLocalStore = useMemoryLocalStore();
const service = ref<GameFrontService | null>(null);
let resolveToken = 0;

const fallbackStyle = computed(() => ({
    width: `${props.size}px`,
    height: `${props.size}px`,
    borderRadius: `${Math.max(8, Math.round(props.size * 0.31))}px`
}));

async function resolveIcon() {
    const token = ++resolveToken;
    const gameTypes = memoryLocalStore.gameTypes ?? [];
    const gameType = gameTypes.find(item => item.type === props.type);
    if (!gameType) {
        if (token === resolveToken) {
            service.value = null;
        }
        return;
    }
    try {
        const loaded = await getGameService(gameType);
        if (token === resolveToken) {
            service.value = loaded;
        }
    } catch (error) {
        console.warn(`Failed to load icon for game ${props.type}`, error);
        if (token === resolveToken) {
            service.value = null;
        }
    }
}

watch(
    () => [props.type, memoryLocalStore.gameTypes.length],
    () => {
        resolveIcon();
    },
    { immediate: true }
);
</script>

<style scoped>
.game-icon-fallback {
    display: grid;
    place-items: center;
    flex: 0 0 auto;
    color: #fff;
    background: linear-gradient(145deg, #2b7d66, #1a5747);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, .35), 0 4px 10px rgba(31, 111, 91, .24);
}

.game-icon-fallback svg {
    width: 55%;
    height: 55%;
    display: block;
}
</style>
