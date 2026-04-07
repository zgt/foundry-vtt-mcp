import { z } from 'zod';
import { FoundryClient } from '../foundry-client.js';
import { Logger } from '../logger.js';

export interface CombatTrackerToolsOptions {
  foundryClient: FoundryClient;
  logger: Logger;
}

export class CombatTrackerTools {
  private foundryClient: FoundryClient;
  private logger: Logger;

  constructor({ foundryClient, logger }: CombatTrackerToolsOptions) {
    this.foundryClient = foundryClient;
    this.logger = logger.child({ component: 'CombatTrackerTools' });
  }

  getToolDefinitions() {
    return [
      {
        name: 'combat:create',
        description: 'Start a new combat encounter in Foundry VTT. Optionally choose a scene, add initial tokens, and auto-roll initiative.',
        inputSchema: {
          type: 'object',
          properties: {
            sceneId: {
              type: 'string',
              description: 'Optional scene ID. Defaults to the current active scene.',
            },
            tokenIds: {
              type: 'array',
              description: 'Optional token IDs to add as initial combatants.',
              items: { type: 'string' },
            },
            rollInitiative: {
              type: 'boolean',
              description: 'Whether to auto-roll initiative for initial combatants. Defaults to true.',
              default: true,
            },
          },
        },
      },
      {
        name: 'combat:add-combatant',
        description: 'Add one or more tokens to the active combat encounter. Can optionally auto-roll initiative and force hidden status.',
        inputSchema: {
          type: 'object',
          properties: {
            tokenIds: {
              type: 'array',
              description: 'Token IDs to add to the active combat encounter.',
              items: { type: 'string' },
              minItems: 1,
            },
            rollInitiative: {
              type: 'boolean',
              description: 'Whether to auto-roll initiative for new combatants. Defaults to true.',
              default: true,
            },
            hidden: {
              type: 'boolean',
              description: 'Optional hidden override for all added combatants. If omitted, token hidden state is used.',
            },
          },
          required: ['tokenIds'],
        },
      },
      {
        name: 'combat:remove-combatant',
        description: 'Remove one or more combatants from the active combat encounter by combatant ID.',
        inputSchema: {
          type: 'object',
          properties: {
            combatantIds: {
              type: 'array',
              description: 'Combatant IDs to remove from combat. These are combatant IDs, not token IDs.',
              items: { type: 'string' },
              minItems: 1,
            },
          },
          required: ['combatantIds'],
        },
      },
      {
        name: 'combat:update-initiative',
        description: 'Set manual initiative values or auto-roll initiative for one or more combatants in the active combat.',
        inputSchema: {
          type: 'object',
          properties: {
            updates: {
              type: 'array',
              description: 'List of initiative updates. Provide initiative to set manually, or omit it to roll automatically.',
              items: {
                type: 'object',
                properties: {
                  combatantId: {
                    type: 'string',
                    description: 'Combatant ID to update.',
                  },
                  initiative: {
                    type: 'number',
                    description: 'Optional initiative value. If omitted, Foundry rolls initiative for that combatant.',
                  },
                },
                required: ['combatantId'],
              },
              minItems: 1,
            },
          },
          required: ['updates'],
        },
      },
      {
        name: 'combat:next-turn',
        description: 'Advance the active combat to the next turn, progressing rounds automatically when appropriate.',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
      {
        name: 'combat:end',
        description: 'End the active combat encounter and delete the combat tracker entry.',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
    ];
  }

  async handleCreateCombat(args: any): Promise<any> {
    const schema = z.object({
      sceneId: z.string().optional(),
      tokenIds: z.array(z.string()).optional(),
      rollInitiative: z.boolean().default(true),
    });

    const params = schema.parse(args ?? {});
    this.logger.info('Creating combat encounter', params);

    try {
      const result = await this.foundryClient.query('foundry-mcp-bridge.combat:create', params);
      this.logger.debug('Combat created successfully', {
        combatId: result.combatId,
        combatantCount: result.combatants?.length || 0,
      });
      return result;
    } catch (error) {
      this.logger.error('Failed to create combat encounter', error);
      throw new Error(`Failed to create combat encounter: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async handleAddCombatant(args: any): Promise<any> {
    const schema = z.object({
      tokenIds: z.array(z.string()).min(1),
      rollInitiative: z.boolean().default(true),
      hidden: z.boolean().optional(),
    });

    const params = schema.parse(args ?? {});
    this.logger.info('Adding combatants', { count: params.tokenIds.length, ...params });

    try {
      const result = await this.foundryClient.query('foundry-mcp-bridge.combat:add-combatant', params);
      this.logger.debug('Combatants added successfully', { addedCount: result.addedCount });
      return result;
    } catch (error) {
      this.logger.error('Failed to add combatants', error);
      throw new Error(`Failed to add combatants: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async handleRemoveCombatant(args: any): Promise<any> {
    const schema = z.object({
      combatantIds: z.array(z.string()).min(1),
    });

    const params = schema.parse(args ?? {});
    this.logger.info('Removing combatants', { count: params.combatantIds.length });

    try {
      const result = await this.foundryClient.query('foundry-mcp-bridge.combat:remove-combatant', params);
      this.logger.debug('Combatants removed successfully', { removedCount: result.removedCount });
      return result;
    } catch (error) {
      this.logger.error('Failed to remove combatants', error);
      throw new Error(`Failed to remove combatants: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async handleUpdateInitiative(args: any): Promise<any> {
    const schema = z.object({
      updates: z.array(z.object({
        combatantId: z.string(),
        initiative: z.number().optional(),
      })).min(1),
    });

    const params = schema.parse(args ?? {});
    this.logger.info('Updating combat initiative', { count: params.updates.length });

    try {
      const result = await this.foundryClient.query('foundry-mcp-bridge.combat:update-initiative', params);
      this.logger.debug('Combat initiative updated successfully', { updatedCount: result.results?.length || 0 });
      return result;
    } catch (error) {
      this.logger.error('Failed to update initiative', error);
      throw new Error(`Failed to update initiative: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async handleNextTurn(args: any): Promise<any> {
    z.object({}).parse(args ?? {});
    this.logger.info('Advancing combat to next turn');

    try {
      const result = await this.foundryClient.query('foundry-mcp-bridge.combat:next-turn', {});
      this.logger.debug('Combat advanced successfully', {
        round: result.round,
        turn: result.turn,
        combatantId: result.combatant?.id,
      });
      return result;
    } catch (error) {
      this.logger.error('Failed to advance combat', error);
      throw new Error(`Failed to advance combat: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async handleEndCombat(args: any): Promise<any> {
    z.object({}).parse(args ?? {});
    this.logger.info('Ending combat encounter');

    try {
      const result = await this.foundryClient.query('foundry-mcp-bridge.combat:end', {});
      this.logger.debug('Combat ended successfully', { combatId: result.combatId });
      return result;
    } catch (error) {
      this.logger.error('Failed to end combat', error);
      throw new Error(`Failed to end combat: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}
