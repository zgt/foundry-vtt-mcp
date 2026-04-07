import { z } from 'zod';
import { FoundryClient } from '../foundry-client.js';
import { Logger } from '../logger.js';
import { detectGameSystem, type GameSystem } from '../utils/system-detection.js';

export interface LevelUpToolsOptions {
  foundryClient: FoundryClient;
  logger: Logger;
}

const ASISchema = z.record(z.number().int().min(0).max(2));

const LevelUpSchema = z.object({
  actorId: z.string().min(1),
  classId: z.string().min(1).optional(),
  options: z.object({
    chooseSubclass: z.string().min(1).optional(),
    chooseASI: ASISchema.optional(),
    chooseSpells: z.array(z.string().min(1)).optional(),
    chooseFeatures: z.array(z.string().min(1)).optional(),
  }).optional(),
});

const GrantXPSchema = z.object({
  actorId: z.string().min(1),
  amount: z.number().int().positive(),
  reason: z.string().optional(),
  autoLevelUp: z.boolean().optional().default(false),
  classId: z.string().min(1).optional(),
  options: LevelUpSchema.shape.options.optional(),
});

const AddClassFeatureSchema = z.object({
  actorId: z.string().min(1),
  featureId: z.string().min(1).optional(),
  featureUuid: z.string().min(1).optional(),
  featureName: z.string().min(1).optional(),
  classId: z.string().min(1).optional(),
  source: z.enum(['uuid', 'compendium', 'actor']).optional().default('uuid'),
}).refine(data => !!(data.featureId || data.featureUuid || data.featureName), {
  message: 'One of featureId, featureUuid, or featureName is required',
});

const LearnSpellSchema = z.object({
  actorId: z.string().min(1),
  spellId: z.string().min(1).optional(),
  spellUuid: z.string().min(1).optional(),
  spellName: z.string().min(1).optional(),
  classId: z.string().min(1).optional(),
  preparationMode: z.string().optional(),
  source: z.enum(['uuid', 'compendium', 'actor']).optional().default('uuid'),
}).refine(data => !!(data.spellId || data.spellUuid || data.spellName), {
  message: 'One of spellId, spellUuid, or spellName is required',
});

export class LevelUpTools {
  private foundryClient: FoundryClient;
  private logger: Logger;
  private cachedGameSystem: GameSystem | null = null;

  constructor({ foundryClient, logger }: LevelUpToolsOptions) {
    this.foundryClient = foundryClient;
    this.logger = logger.child({ component: 'LevelUpTools' });
  }

  private async getGameSystem(): Promise<GameSystem> {
    if (!this.cachedGameSystem) {
      this.cachedGameSystem = await detectGameSystem(this.foundryClient, this.logger);
    }
    return this.cachedGameSystem;
  }

  getToolDefinitions() {
    return [
      {
        name: 'actor:level-up',
        description: 'Advance a D&D 5e character by one level. Supports multiclass selection, subclass choice, ASI application, spell learning, and feature choices.',
        inputSchema: {
          type: 'object',
          properties: {
            actorId: { type: 'string', description: 'Actor ID or exact actor name' },
            classId: { type: 'string', description: 'Class item ID for multiclass characters' },
            options: {
              type: 'object',
              properties: {
                chooseSubclass: { type: 'string' },
                chooseASI: {
                  type: 'object',
                  additionalProperties: { type: 'number' },
                  description: 'Ability score improvements, e.g. {"str":2} or {"wis":1,"con":1}',
                },
                chooseSpells: { type: 'array', items: { type: 'string' } },
                chooseFeatures: { type: 'array', items: { type: 'string' } },
              },
            },
          },
          required: ['actorId'],
        },
      },
      {
        name: 'actor:grant-xp',
        description: 'Grant XP to a D&D 5e character. Can optionally auto-level the actor if the new XP total crosses the next threshold.',
        inputSchema: {
          type: 'object',
          properties: {
            actorId: { type: 'string', description: 'Actor ID or exact actor name' },
            amount: { type: 'number', description: 'XP amount to grant' },
            reason: { type: 'string', description: 'Optional audit reason' },
            autoLevelUp: { type: 'boolean', description: 'If true, immediately attempt one level-up when threshold is reached' },
            classId: { type: 'string', description: 'Optional class item ID used when autoLevelUp is true' },
            options: {
              type: 'object',
              properties: {
                chooseSubclass: { type: 'string' },
                chooseASI: { type: 'object', additionalProperties: { type: 'number' } },
                chooseSpells: { type: 'array', items: { type: 'string' } },
                chooseFeatures: { type: 'array', items: { type: 'string' } },
              },
            },
          },
          required: ['actorId', 'amount'],
        },
      },
      {
        name: 'actor:add-class-feature',
        description: 'Add a class feature item to a D&D 5e actor from a UUID, compendium item id, or matching name.',
        inputSchema: {
          type: 'object',
          properties: {
            actorId: { type: 'string', description: 'Actor ID or exact actor name' },
            featureId: { type: 'string', description: 'Feature item id for source=compendium or source=actor' },
            featureUuid: { type: 'string', description: 'Document UUID for source=uuid' },
            featureName: { type: 'string', description: 'Feature name to search when id/uuid is not provided' },
            classId: { type: 'string', description: 'Optional owning class item ID for metadata tagging' },
            source: { type: 'string', enum: ['uuid', 'compendium', 'actor'], description: 'Lookup source type', default: 'uuid' },
          },
          required: ['actorId'],
        },
      },
      {
        name: 'actor:learn-spell',
        description: 'Add a spell item to a D&D 5e actor from a UUID, compendium item id, or matching name.',
        inputSchema: {
          type: 'object',
          properties: {
            actorId: { type: 'string', description: 'Actor ID or exact actor name' },
            spellId: { type: 'string', description: 'Spell item id for source=compendium or source=actor' },
            spellUuid: { type: 'string', description: 'Document UUID for source=uuid' },
            spellName: { type: 'string', description: 'Spell name to search when id/uuid is not provided' },
            classId: { type: 'string', description: 'Optional class item ID for source tagging' },
            preparationMode: { type: 'string', description: 'Optional D&D 5e preparation mode override (prepared, always, pact, innate, atwill)' },
            source: { type: 'string', enum: ['uuid', 'compendium', 'actor'], description: 'Lookup source type', default: 'uuid' },
          },
          required: ['actorId'],
        },
      },
    ];
  }

  async handleLevelUp(args: unknown): Promise<any> {
    const { actorId, classId, options } = LevelUpSchema.parse(args);
    const system = await this.getGameSystem();

    this.logger.info('Leveling up actor', { actorId, classId, system, options });

    try {
      return await this.foundryClient.query('foundry-mcp-bridge.levelUp', {
        actorId,
        classId,
        options,
        system,
      });
    } catch (error) {
      this.logger.error('Failed to level up actor', error);
      throw new Error(`Failed to level up actor "${actorId}": ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async handleGrantXP(args: unknown): Promise<any> {
    const { actorId, amount, reason, autoLevelUp, classId, options } = GrantXPSchema.parse(args);
    const system = await this.getGameSystem();

    this.logger.info('Granting XP', { actorId, amount, autoLevelUp, classId, system });

    try {
      return await this.foundryClient.query('foundry-mcp-bridge.grantXP', {
        actorId,
        amount,
        reason,
        autoLevelUp,
        classId,
        options,
        system,
      });
    } catch (error) {
      this.logger.error('Failed to grant XP', error);
      throw new Error(`Failed to grant XP to actor "${actorId}": ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async handleAddClassFeature(args: unknown): Promise<any> {
    const parsed = AddClassFeatureSchema.parse(args);
    const system = await this.getGameSystem();

    this.logger.info('Adding class feature', { actorId: parsed.actorId, source: parsed.source, system });

    try {
      return await this.foundryClient.query('foundry-mcp-bridge.addClassFeature', {
        ...parsed,
        system,
      });
    } catch (error) {
      this.logger.error('Failed to add class feature', error);
      throw new Error(`Failed to add class feature to actor "${parsed.actorId}": ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async handleLearnSpell(args: unknown): Promise<any> {
    const parsed = LearnSpellSchema.parse(args);
    const system = await this.getGameSystem();

    this.logger.info('Learning spell', { actorId: parsed.actorId, source: parsed.source, system });

    try {
      return await this.foundryClient.query('foundry-mcp-bridge.learnSpell', {
        ...parsed,
        system,
      });
    } catch (error) {
      this.logger.error('Failed to learn spell', error);
      throw new Error(`Failed to learn spell for actor "${parsed.actorId}": ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}
