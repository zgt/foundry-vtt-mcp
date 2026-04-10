import { z } from 'zod';
import { EventStreamManager, type EventSubscriptionFilters, type Subscription, SUPPORTED_EVENT_TYPES } from '../event-stream.js';
import { Logger } from '../logger.js';

export interface EventToolsOptions {
  eventStreamManager: EventStreamManager;
  logger: Logger;
}

export class EventTools {
  private readonly eventStreamManager: EventStreamManager;
  private readonly logger: Logger;

  constructor({ eventStreamManager, logger }: EventToolsOptions) {
    this.eventStreamManager = eventStreamManager;
    this.logger = logger.child({ component: 'EventTools' });
  }

  getToolDefinitions() {
    return [
      {
        name: 'events:subscribe',
        description: 'Subscribe to Foundry VTT events and deliver them to an HTTP webhook or outbound WebSocket endpoint.',
        inputSchema: {
          type: 'object',
          properties: {
            events: {
              type: 'array',
              items: { type: 'string' },
              description: 'Event patterns to subscribe to. Wildcards supported, e.g. combat:*',
            },
            filters: {
              type: 'object',
              description: 'Optional event filters such as sceneId, actorTypes, tokenIds, or combatId.',
            },
            webhook: {
              type: 'string',
              description: 'HTTP endpoint that receives POSTed events.',
            },
            websocket: {
              type: 'string',
              description: 'Outbound WebSocket URL that receives streamed events.',
            },
            ttlMs: {
              type: 'number',
              description: 'Optional subscription time-to-live in milliseconds. Default 1 hour.',
            },
          },
          required: ['events'],
        },
      },
      {
        name: 'events:unsubscribe',
        description: 'Cancel an existing event subscription.',
        inputSchema: {
          type: 'object',
          properties: {
            subscriptionId: {
              type: 'string',
              description: 'The subscription ID returned by events:subscribe.',
            },
          },
          required: ['subscriptionId'],
        },
      },
      {
        name: 'events:list',
        description: 'List active event subscriptions and supported event types.',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
    ];
  }

  async handleSubscribe(args: unknown): Promise<Record<string, unknown>> {
    const schema = z.object({
      events: z.array(z.string().min(1)).min(1),
      filters: z.object({
        sceneId: z.string().optional(),
        actorId: z.string().optional(),
        actorIds: z.array(z.string()).optional(),
        actorTypes: z.array(z.string()).optional(),
        tokenId: z.string().optional(),
        tokenIds: z.array(z.string()).optional(),
        combatId: z.string().optional(),
        userId: z.string().optional(),
        messageType: z.union([z.number(), z.string()]).optional(),
      }).optional(),
      webhook: z.string().url().optional(),
      websocket: z.string().url().optional(),
      ttlMs: z.number().int().positive().optional(),
    }).refine((value) => !!value.webhook || !!value.websocket, {
      message: 'Either webhook or websocket is required',
      path: ['webhook'],
    });

    const parsed = schema.parse(args);
    const subscription = this.eventStreamManager.subscribe({
      events: parsed.events,
      ...(parsed.filters ? { filters: parsed.filters as EventSubscriptionFilters } : {}),
      ...(parsed.webhook ? { webhook: parsed.webhook } : {}),
      ...(parsed.websocket ? { websocket: parsed.websocket } : {}),
      ...(parsed.ttlMs ? { ttlMs: parsed.ttlMs } : {}),
    });

    this.logger.info('Created event subscription', {
      subscriptionId: subscription.id,
      events: subscription.events,
    });

    return this.serializeSubscription(subscription);
  }

  async handleUnsubscribe(args: unknown): Promise<Record<string, unknown>> {
    const schema = z.object({
      subscriptionId: z.string().min(1),
    });

    const { subscriptionId } = schema.parse(args);
    const removed = this.eventStreamManager.unsubscribe(subscriptionId);

    return {
      success: removed,
      subscriptionId,
    };
  }

  async handleList(): Promise<Record<string, unknown>> {
    return {
      supportedEventTypes: [...SUPPORTED_EVENT_TYPES],
      subscriptions: this.eventStreamManager.listSubscriptions().map((subscription) => this.serializeSubscription(subscription)),
    };
  }

  private serializeSubscription(subscription: Subscription): Record<string, unknown> {
    return {
      subscriptionId: subscription.id,
      events: subscription.events,
      filters: subscription.filters,
      delivery: subscription.delivery,
      createdAt: subscription.createdAt,
      expiresAt: subscription.expiresAt,
      lastDeliveredAt: subscription.lastDeliveredAt,
      lastError: subscription.lastError,
      deliveryStats: subscription.deliveryStats,
    };
  }
}
