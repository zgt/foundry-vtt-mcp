import { z } from 'zod';
import { FoundryClient } from '../foundry-client.js';
import { Logger } from '../logger.js';

export interface ActorAttributesToolsOptions {
  foundryClient: FoundryClient;
  logger: Logger;
}

const AttributeValueSchema = z.union([z.number(), z.string(), z.boolean()]);

export class ActorAttributesTools {
  private foundryClient: FoundryClient;
  private logger: Logger;

  constructor({ foundryClient, logger }: ActorAttributesToolsOptions) {
    this.foundryClient = foundryClient;
    this.logger = logger.child({ component: 'ActorAttributesTools' });
  }

  getToolDefinitions() {
    return [
      {
        name: 'actor:update-attributes',
        description: 'Update actor attributes such as HP, AC, abilities, spell slots, or XP. Supports set/add/subtract modes using attribute paths like "hp.value", "abilities.str.value", or "ac.value".',
        inputSchema: {
          type: 'object',
          properties: {
            actorId: {
              type: 'string',
              description: 'Actor name or ID to update',
            },
            attributes: {
              type: 'object',
              description: 'Map of attribute paths to values. Example: { "hp.value": 25, "abilities.str.value": 18 }',
              additionalProperties: {
                anyOf: [
                  { type: 'number' },
                  { type: 'string' },
                  { type: 'boolean' },
                ],
              },
            },
            mode: {
              type: 'string',
              enum: ['set', 'add', 'subtract'],
              description: 'How numeric values should be applied',
              default: 'set',
            },
          },
          required: ['actorId', 'attributes'],
        },
      },
      {
        name: 'actor:heal',
        description: 'Heal an actor by restoring HP up to max HP, or grant temporary HP when temporary=true.',
        inputSchema: {
          type: 'object',
          properties: {
            actorId: {
              type: 'string',
              description: 'Actor name or ID to heal',
            },
            amount: {
              type: 'number',
              description: 'Amount of healing',
              minimum: 0,
            },
            temporary: {
              type: 'boolean',
              description: 'If true, adds temporary HP instead of regular healing',
              default: false,
            },
          },
          required: ['actorId', 'amount'],
        },
      },
      {
        name: 'actor:damage',
        description: 'Apply damage to an actor. Temporary HP is consumed first when supported by the game system.',
        inputSchema: {
          type: 'object',
          properties: {
            actorId: {
              type: 'string',
              description: 'Actor name or ID to damage',
            },
            amount: {
              type: 'number',
              description: 'Amount of damage',
              minimum: 0,
            },
            type: {
              type: 'string',
              description: 'Optional damage type such as fire, slashing, poison, etc.',
            },
          },
          required: ['actorId', 'amount'],
        },
      },
      {
        name: 'actor:apply-effect',
        description: 'Apply a status effect or condition to an actor, using native system conditions when available.',
        inputSchema: {
          type: 'object',
          properties: {
            actorId: {
              type: 'string',
              description: 'Actor name or ID',
            },
            effectId: {
              type: 'string',
              description: 'Effect or condition ID, such as prone, poisoned, blinded, frightened, etc.',
            },
            duration: {
              type: 'object',
              description: 'Optional duration data',
              properties: {
                rounds: { type: 'number' },
                seconds: { type: 'number' },
                turns: { type: 'number' },
              },
            },
            origin: {
              type: 'string',
              description: 'Optional effect origin such as an item ID or spell name',
            },
            icon: {
              type: 'string',
              description: 'Optional custom icon path',
            },
          },
          required: ['actorId', 'effectId'],
        },
      },
      {
        name: 'actor:remove-effect',
        description: 'Remove an active effect or condition from an actor by effect ID, condition ID, or effect name.',
        inputSchema: {
          type: 'object',
          properties: {
            actorId: {
              type: 'string',
              description: 'Actor name or ID',
            },
            effectId: {
              type: 'string',
              description: 'Effect ID, condition ID, or effect name to remove',
            },
          },
          required: ['actorId', 'effectId'],
        },
      },
      {
        name: 'actor:list-effects',
        description: 'List all active effects and conditions currently applied to an actor.',
        inputSchema: {
          type: 'object',
          properties: {
            actorId: {
              type: 'string',
              description: 'Actor name or ID',
            },
          },
          required: ['actorId'],
        },
      },
    ];
  }

  async handleUpdateAttributes(args: any): Promise<any> {
    const schema = z.object({
      actorId: z.string(),
      attributes: z.record(AttributeValueSchema),
      mode: z.enum(['set', 'add', 'subtract']).default('set'),
    });

    const { actorId, attributes, mode } = schema.parse(args);

    this.logger.info('Updating actor attributes', { actorId, mode, attributeCount: Object.keys(attributes).length });

    try {
      return await this.foundryClient.query('foundry-mcp-bridge.updateActorAttributes', {
        actorId,
        updates: this.buildUpdateData(attributes, mode),
      });
    } catch (error) {
      this.logger.error('Failed to update actor attributes', error);
      throw new Error(`Failed to update actor attributes: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async handleHeal(args: any): Promise<any> {
    const schema = z.object({
      actorId: z.string(),
      amount: z.number().min(0),
      temporary: z.boolean().optional().default(false),
    });

    const { actorId, amount, temporary } = schema.parse(args);

    this.logger.info('Healing actor', { actorId, amount, temporary });

    try {
      return await this.foundryClient.query('foundry-mcp-bridge.healActor', {
        actorId,
        amount,
        temporary,
      });
    } catch (error) {
      this.logger.error('Failed to heal actor', error);
      throw new Error(`Failed to heal actor: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async handleDamage(args: any): Promise<any> {
    const schema = z.object({
      actorId: z.string(),
      amount: z.number().min(0),
      type: z.string().optional(),
    });

    const { actorId, amount, type } = schema.parse(args);

    this.logger.info('Damaging actor', { actorId, amount, type });

    try {
      return await this.foundryClient.query('foundry-mcp-bridge.damageActor', {
        actorId,
        amount,
        type,
      });
    } catch (error) {
      this.logger.error('Failed to damage actor', error);
      throw new Error(`Failed to damage actor: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async handleApplyEffect(args: any): Promise<any> {
    const schema = z.object({
      actorId: z.string(),
      effectId: z.string(),
      duration: z.object({
        rounds: z.number().optional(),
        seconds: z.number().optional(),
        turns: z.number().optional(),
      }).optional(),
      origin: z.string().optional(),
      icon: z.string().optional(),
    });

    const parsed = schema.parse(args);

    this.logger.info('Applying actor effect', { actorId: parsed.actorId, effectId: parsed.effectId });

    try {
      return await this.foundryClient.query('foundry-mcp-bridge.applyActorEffect', parsed);
    } catch (error) {
      this.logger.error('Failed to apply actor effect', error);
      throw new Error(`Failed to apply actor effect: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async handleRemoveEffect(args: any): Promise<any> {
    const schema = z.object({
      actorId: z.string(),
      effectId: z.string(),
    });

    const parsed = schema.parse(args);

    this.logger.info('Removing actor effect', parsed);

    try {
      return await this.foundryClient.query('foundry-mcp-bridge.removeActorEffect', parsed);
    } catch (error) {
      this.logger.error('Failed to remove actor effect', error);
      throw new Error(`Failed to remove actor effect: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async handleListEffects(args: any): Promise<any> {
    const schema = z.object({
      actorId: z.string(),
    });

    const parsed = schema.parse(args);

    this.logger.info('Listing actor effects', parsed);

    try {
      return await this.foundryClient.query('foundry-mcp-bridge.listActorEffects', parsed);
    } catch (error) {
      this.logger.error('Failed to list actor effects', error);
      throw new Error(`Failed to list actor effects: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private buildUpdateData(attributes: Record<string, string | number | boolean>, mode: 'set' | 'add' | 'subtract') {
    const result: Record<string, any> = {};

    for (const [path, value] of Object.entries(attributes)) {
      if (mode === 'set') {
        result[path] = value;
      } else {
        result[path] = {
          __op: mode,
          value,
        };
      }
    }

    return result;
  }
}
