import { SocketBridge } from './socket-bridge.js';
import { MODULE_ID } from './constants.js';

interface FoundryEventEnvelope {
  id: string;
  type: string;
  timestamp: number;
  source: 'foundry';
  worldId?: string;
  userId?: string;
  payload: Record<string, unknown>;
}

export class EventHooks {
  private readonly hooks: Array<{ event: string; fn: (...args: any[]) => void | Promise<void> }> = [];

  constructor(private readonly socketBridge: SocketBridge) {}

  register(): void {
    this.unregister();

    const updateToken = (token: any, changes: any, _options: any, userId: string) => {
      this.emit('token:update', userId, {
        tokenId: token.id,
        sceneId: token.parent?.id ?? token.parent?.scene?.id,
        actorId: token.actor?.id,
        actorType: token.actor?.type,
        changes,
        position: { x: token.x, y: token.y },
      });

      if (changes?.x !== undefined || changes?.y !== undefined) {
        this.emit('token:move', userId, {
          tokenId: token.id,
          sceneId: token.parent?.id ?? token.parent?.scene?.id,
          actorId: token.actor?.id,
          actorType: token.actor?.type,
          position: { x: token.x, y: token.y },
          previous: {
            x: changes?.x,
            y: changes?.y,
          },
        });
      }
    };

    const createCombat = (combat: any, _options: any, userId: string) => {
      this.emit('combat:start', userId, {
        combatId: combat.id,
        sceneId: combat.scene?.id,
        combatants: combat.combatants?.map((combatant: any) => ({
          id: combatant.id,
          name: combatant.name,
          tokenId: combatant.tokenId,
          actorId: combatant.actor?.id,
        })) ?? [],
      });
    };

    const updateCombat = (combat: any, changes: any, _options: any, userId: string) => {
      if (changes?.turn === undefined && changes?.round === undefined) {
        return;
      }

      this.emit('combat:turn', userId, {
        combatId: combat.id,
        sceneId: combat.scene?.id,
        round: combat.round,
        turn: combat.turn,
        combatant: combat.combatant
          ? {
              id: combat.combatant.id,
              name: combat.combatant.name,
              tokenId: combat.combatant.tokenId,
              actorId: combat.combatant.actor?.id,
            }
          : null,
      });
    };

    const deleteCombat = (combat: any, _options: any, userId: string) => {
      this.emit('combat:end', userId, {
        combatId: combat.id,
        sceneId: combat.scene?.id,
      });
    };

    const createChatMessage = (message: any, _options: any, userId: string) => {
      this.emit('chat:message', userId, {
        messageId: message.id,
        sceneId: message.speaker?.scene,
        actorId: message.speaker?.actor,
        tokenId: message.speaker?.token,
        speaker: message.speaker,
        alias: message.alias,
        type: message.type,
        content: message.content,
        rollCount: Array.isArray(message.rolls) ? message.rolls.length : 0,
      });

      if (Array.isArray(message.rolls) && message.rolls.length > 0) {
        this.emit('dice:roll', userId, {
          messageId: message.id,
          sceneId: message.speaker?.scene,
          actorId: message.speaker?.actor,
          tokenId: message.speaker?.token,
          rolls: message.rolls.map((roll: any) => ({
            formula: roll.formula,
            total: roll.total,
          })),
        });
      }
    };

    const updateScene = (scene: any, changes: any, _options: any, userId: string) => {
      if (changes?.active === true) {
        this.emit('scene:activate', userId, {
          sceneId: scene.id,
          sceneName: scene.name,
        });
      }
    };

    const updateActor = (actor: any, changes: any, _options: any, userId: string) => {
      this.emit('actor:update', userId, {
        actorId: actor.id,
        actorType: actor.type,
        actorName: actor.name,
        changes,
      });
    };

    const userConnected = (user: any) => {
      this.emit('user:connect', user?.id, {
        userId: user?.id,
        userName: user?.name,
        isGM: user?.isGM,
        active: user?.active,
      });
    };

    const userDisconnected = (user: any) => {
      this.emit('user:disconnect', user?.id, {
        userId: user?.id,
        userName: user?.name,
        isGM: user?.isGM,
        active: false,
      });
    };

    this.addHook('updateToken', updateToken);
    this.addHook('createCombat', createCombat);
    this.addHook('updateCombat', updateCombat);
    this.addHook('deleteCombat', deleteCombat);
    this.addHook('createChatMessage', createChatMessage);
    this.addHook('updateScene', updateScene);
    this.addHook('updateActor', updateActor);
    this.addHook('userConnected', userConnected);
    this.addHook('userDisconnected', userDisconnected);
  }

  unregister(): void {
    const hooksApi = Hooks as typeof Hooks & {
      off?: (event: string, fn: (...args: any[]) => void | Promise<void>) => void;
    };

    for (const { event, fn } of this.hooks.splice(0)) {
      hooksApi.off?.(event, fn);
    }
  }

  private addHook(event: string, fn: (...args: any[]) => void | Promise<void>): void {
    Hooks.on(event, fn);
    this.hooks.push({ event, fn });
  }

  private emit(type: string, userId: string | undefined, payload: Record<string, unknown>): void {
    const worldId = game.world?.id;
    const event: FoundryEventEnvelope = {
      id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      type,
      timestamp: Date.now(),
      source: 'foundry',
      payload,
      ...(worldId !== undefined ? { worldId } : {}),
      ...(userId !== undefined ? { userId } : {}),
    };

    try {
      this.socketBridge.emitFoundryEvent(event);
    } catch (error) {
      console.warn(`[${MODULE_ID}] Failed to emit event ${type}:`, error);
    }
  }
}
