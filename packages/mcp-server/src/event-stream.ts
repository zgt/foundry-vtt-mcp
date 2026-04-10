import { randomUUID } from 'crypto';
import { WebSocket } from 'ws';
import { Logger } from './logger.js';

export const SUPPORTED_EVENT_TYPES = [
  'token:move',
  'token:update',
  'combat:start',
  'combat:turn',
  'combat:end',
  'chat:message',
  'dice:roll',
  'scene:activate',
  'actor:update',
  'user:connect',
  'user:disconnect',
] as const;

export type SupportedEventType = typeof SUPPORTED_EVENT_TYPES[number];

export interface FoundryEvent {
  id: string;
  type: string;
  timestamp: number;
  source: 'foundry';
  worldId?: string;
  userId?: string;
  payload: Record<string, unknown>;
}

export interface EventSubscriptionFilters {
  sceneId?: string;
  actorId?: string;
  actorIds?: string[];
  actorTypes?: string[];
  tokenId?: string;
  tokenIds?: string[];
  combatId?: string;
  userId?: string;
  messageType?: number | string;
}

export interface SubscriptionDelivery {
  webhook?: string;
  websocket?: string;
}

export interface Subscription {
  id: string;
  events: string[];
  filters?: EventSubscriptionFilters;
  delivery: SubscriptionDelivery;
  createdAt: number;
  expiresAt: number;
  lastDeliveredAt?: number;
  lastError?: string;
  deliveryStats: {
    attempts: number;
    successes: number;
    failures: number;
  };
}

export interface CreateSubscriptionInput {
  events: string[];
  filters?: EventSubscriptionFilters;
  webhook?: string;
  websocket?: string;
  ttlMs?: number;
}

interface DeliveryPayload {
  subscriptionId: string;
  deliveredAt: number;
  event: FoundryEvent;
}

const DEFAULT_TTL_MS = 60 * 60 * 1000;
const MIN_TTL_MS = 60 * 1000;
const MAX_TTL_MS = 24 * 60 * 60 * 1000;
const DEFAULT_DEBOUNCE_MS = 100;

export class EventStreamManager {
  private readonly logger: Logger;
  private readonly subscriptions = new Map<string, Subscription>();
  private readonly websocketClients = new Map<string, WebSocket>();
  private readonly recentEventHashes = new Map<string, number>();

  constructor(logger: Logger) {
    this.logger = logger.child({ component: 'EventStreamManager' });
  }

  subscribe(input: CreateSubscriptionInput): Subscription {
    if (!input.events.length) {
      throw new Error('At least one event pattern is required');
    }

    if (!input.webhook && !input.websocket) {
      throw new Error('A webhook or websocket delivery target is required');
    }

    const now = Date.now();
    const ttlMs = Math.max(MIN_TTL_MS, Math.min(input.ttlMs ?? DEFAULT_TTL_MS, MAX_TTL_MS));
    const id = randomUUID();

    const delivery: SubscriptionDelivery = {
      ...(input.webhook ? { webhook: input.webhook } : {}),
      ...(input.websocket ? { websocket: input.websocket } : {}),
    };

    const subscription: Subscription = {
      id,
      events: input.events,
      ...(input.filters ? { filters: input.filters } : {}),
      delivery,
      createdAt: now,
      expiresAt: now + ttlMs,
      deliveryStats: {
        attempts: 0,
        successes: 0,
        failures: 0,
      },
    };

    this.subscriptions.set(id, subscription);
    this.logger.info('Created event subscription', {
      subscriptionId: id,
      events: input.events,
      hasWebhook: !!input.webhook,
      hasWebsocket: !!input.websocket,
      ttlMs,
    });

    return subscription;
  }

  unsubscribe(id: string): boolean {
    const existing = this.subscriptions.get(id);
    if (!existing) return false;

    this.subscriptions.delete(id);
    const socket = this.websocketClients.get(id);
    if (socket) {
      try {
        socket.close();
      } catch {
        // ignore close errors
      }
      this.websocketClients.delete(id);
    }

    this.logger.info('Removed event subscription', { subscriptionId: id });
    return true;
  }

  listSubscriptions(): Subscription[] {
    this.pruneExpiredSubscriptions();
    return Array.from(this.subscriptions.values()).map((subscription) => ({ ...subscription }));
  }

  async handleFoundryEvent(event: FoundryEvent): Promise<void> {
    this.pruneExpiredSubscriptions();

    if (this.isDebounced(event)) {
      this.logger.debug('Debounced duplicate event', { type: event.type, eventId: event.id });
      return;
    }

    const deliveries: Promise<void>[] = [];
    for (const subscription of this.subscriptions.values()) {
      if (!this.matchesSubscription(event, subscription)) {
        continue;
      }
      deliveries.push(this.deliverEvent(subscription, event));
    }

    await Promise.allSettled(deliveries);
  }

  private pruneExpiredSubscriptions(): void {
    const now = Date.now();
    for (const [id, subscription] of this.subscriptions.entries()) {
      if (subscription.expiresAt <= now) {
        this.logger.info('Expiring event subscription', { subscriptionId: id });
        this.unsubscribe(id);
      }
    }
  }

  private isDebounced(event: FoundryEvent): boolean {
    const hash = JSON.stringify({
      type: event.type,
      payload: event.payload,
      userId: event.userId,
      worldId: event.worldId,
    });
    const now = Date.now();
    const previous = this.recentEventHashes.get(hash);
    this.recentEventHashes.set(hash, now);

    for (const [key, seenAt] of this.recentEventHashes.entries()) {
      if (now - seenAt > DEFAULT_DEBOUNCE_MS) {
        this.recentEventHashes.delete(key);
      }
    }

    return previous !== undefined && now - previous < DEFAULT_DEBOUNCE_MS;
  }

  private matchesSubscription(event: FoundryEvent, subscription: Subscription): boolean {
    const matchesEventPattern = subscription.events.some((pattern) => this.matchPattern(event.type, pattern));
    if (!matchesEventPattern) {
      return false;
    }

    return this.matchesFilters(event, subscription.filters);
  }

  private matchPattern(eventType: string, pattern: string): boolean {
    const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
    return new RegExp(`^${escaped}$`).test(eventType);
  }

  private matchesFilters(event: FoundryEvent, filters?: EventSubscriptionFilters): boolean {
    if (!filters) return true;

    const payload = event.payload as Record<string, unknown>;

    if (filters.sceneId && payload.sceneId !== filters.sceneId) return false;
    if (filters.actorId && payload.actorId !== filters.actorId) return false;
    if (filters.userId && event.userId !== filters.userId && payload.userId !== filters.userId) return false;
    if (filters.tokenId && payload.tokenId !== filters.tokenId) return false;
    if (filters.combatId && payload.combatId !== filters.combatId) return false;
    if (filters.messageType !== undefined && payload.type !== filters.messageType) return false;

    if (filters.actorIds?.length) {
      const actorId = payload.actorId;
      if (typeof actorId !== 'string' || !filters.actorIds.includes(actorId)) return false;
    }

    if (filters.tokenIds?.length) {
      const tokenId = payload.tokenId;
      if (typeof tokenId !== 'string' || !filters.tokenIds.includes(tokenId)) return false;
    }

    if (filters.actorTypes?.length) {
      const actorType = payload.actorType;
      if (typeof actorType !== 'string' || !filters.actorTypes.includes(actorType)) return false;
    }

    return true;
  }

  private async deliverEvent(subscription: Subscription, event: FoundryEvent): Promise<void> {
    subscription.deliveryStats.attempts += 1;

    const deliveredAt = Date.now();
    const payload: DeliveryPayload = {
      subscriptionId: subscription.id,
      deliveredAt,
      event,
    };

    try {
      if (subscription.delivery.webhook) {
        await this.deliverWebhook(subscription.delivery.webhook, payload);
      }

      if (subscription.delivery.websocket) {
        await this.deliverWebSocket(subscription, payload);
      }

      subscription.lastDeliveredAt = deliveredAt;
      delete subscription.lastError;
      subscription.deliveryStats.successes += 1;
    } catch (error) {
      subscription.lastError = error instanceof Error ? error.message : String(error);
      subscription.deliveryStats.failures += 1;
      this.logger.warn('Event delivery failed', {
        subscriptionId: subscription.id,
        eventType: event.type,
        error: subscription.lastError,
      });
    }
  }

  private async deliverWebhook(webhook: string, payload: DeliveryPayload): Promise<void> {
    const response = await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`Webhook delivery failed with status ${response.status}`);
    }
  }

  private async deliverWebSocket(subscription: Subscription, payload: DeliveryPayload): Promise<void> {
    const target = subscription.delivery.websocket;
    if (!target) {
      return;
    }

    let socket = this.websocketClients.get(subscription.id);

    if (!socket || socket.readyState === WebSocket.CLOSED) {
      socket = await this.openWebSocket(target);
      this.websocketClients.set(subscription.id, socket);
    }

    if (socket.readyState !== WebSocket.OPEN) {
      throw new Error(`WebSocket target not open: ${target}`);
    }

    socket.send(JSON.stringify(payload));
  }

  private openWebSocket(target: string): Promise<WebSocket> {
    return new Promise((resolve, reject) => {
      const socket = new WebSocket(target);
      socket.once('open', () => resolve(socket));
      socket.once('error', (error) => reject(error));
      socket.on('close', () => {
        for (const [subscriptionId, client] of this.websocketClients.entries()) {
          if (client === socket) {
            this.websocketClients.delete(subscriptionId);
          }
        }
      });
    });
  }
}
