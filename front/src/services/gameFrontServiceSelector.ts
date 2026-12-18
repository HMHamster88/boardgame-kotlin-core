import { createInstance } from '@module-federation/enhanced/runtime';
import type { GameType } from 'boardgame-web-common';
import type { GameFrontModule, GameFrontService } from 'boardgame-web-common/front';
const vue = await import('vue')
const boardgameWebCommon = await import('boardgame-web-common')
const oruga = await import('@oruga-ui/oruga-next')

const gameServices = new Map<string, GameFrontService>()
const pendingServices = new Map<string, Promise<GameFrontService>>()

export async function getGameService(type: GameType): Promise<GameFrontService> {
    const loadedService = gameServices.get(type.type)
    if (loadedService) {
        return loadedService
    }
    const pending = pendingServices.get(type.type)
    if (pending) {
        return pending
    }
    const loading = loadGameService(type).finally(() => {
        pendingServices.delete(type.type)
    })
    pendingServices.set(type.type, loading)
    return loading
}

async function loadGameService(type: GameType): Promise<GameFrontService> {
    const lowerType = type.type.toLocaleLowerCase()
    const mf = createInstance({
        name: 'host-back-app',
        remotes: [
            {
                name: lowerType,
                entry: '/games-modules/' + type.directoryName + '/front/assets/remoteEntry.js',
                type: 'module'
            }
        ],
        shareStrategy: 'loaded-first',
        shared: {
            'vue': {
                shareConfig: {
                    singleton: true,
                    requiredVersion: "^3.5.34"
                },
                get: () => () => vue as any
            },
            'boardgame-web-common': {
                get: () => () => boardgameWebCommon as any
            },
            '@oruga-ui/oruga-next': {
                get: () => () => oruga as any
            }
        }
    });

    const module = await mf.loadRemote(lowerType + '/front') as GameFrontModule
    const service = module.getGameFrontService()
    console.log("Game service loaded", service)
    gameServices.set(type.type, service)
    return service
}
