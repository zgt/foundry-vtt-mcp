import { z } from 'zod';
import { FoundryClient } from '../foundry-client.js';
import { Logger } from '../logger.js';

export interface TokenControlToolsOptions {
  foundryClient: FoundryClient;
  logger: Logger;
}

const TokenBarConfigSchema = z.object({
  attribute: z.string(),
  visible: z.boolean(),
});

const UpdateTokenSchema = z.object({
  tokenId: z.string(),
  updates: z.object({
    hidden: z.boolean().optional(),
    width: z.number().positive().optional(),
    height: z.number().positive().optional(),
    x: z.number().optional(),
    y: z.number().optional(),
    elevation: z.number().optional(),
    rotation: z.number().min(0).max(360).optional(),
    disposition: z.union([z.literal(-1), z.literal(0), z.literal(1)]).optional(),
    name: z.string().optional(),
    alpha: z.number().min(0).max(1).optional(),
    lockRotation: z.boolean().optional(),
    lockMovement: z.boolean().optional(),
    bar1: TokenBarConfigSchema.optional(),
    bar2: TokenBarConfigSchema.optional(),
  }),
});

const DeleteMultipleSchema = z.object({
  tokenIds: z.array(z.string()).min(1),
  sceneId: z.string().optional(),
});

const ToggleVisibilitySchema = z.object({
  tokenIds: z.array(z.string()).min(1),
  visible: z.boolean().optional(),
});

const UpdateBarSchema = z.object({
  tokenId: z.string(),
  bar: z.enum(['bar1', 'bar2']),
  attribute: z.string().optional(),
  value: z.number().optional(),
  max: z.number().optional(),
  visible: z.boolean().optional(),
}).refine(
  (data) => data.attribute !== undefined || data.value !== undefined || data.max !== undefined || data.visible !== undefined,
  { message: 'At least one of attribute, value, max, or visible must be provided' }
);

const SelectTokensSchema = z.object({
  tokenIds: z.array(z.string()).min(1),
  replace: z.boolean().optional().default(true),
});

export class TokenControlTools {
  private foundryClient: FoundryClient;
  private logger: Logger;

  constructor({ foundryClient, logger }: TokenControlToolsOptions) {
    this.foundryClient = foundryClient;
    this.logger = logger.child({ component: 'TokenControlTools' });
  }

  getToolDefinitions() {
    return [
      {
        name: 'token:update',
        description: 'Update token properties including visibility, size, position, elevation, rotation, opacity, movement locks, and bar configuration.',
        inputSchema: {
          type: 'object',
          properties: {
            tokenId: { type: 'string', description: 'The token ID to update' },
            updates: {
              type: 'object',
              description: 'Properties to update on the token',
              properties: {
                hidden: { type: 'boolean' },
                width: { type: 'number' },
                height: { type: 'number' },
                x: { type: 'number' },
                y: { type: 'number' },
                elevation: { type: 'number' },
                rotation: { type: 'number', minimum: 0, maximum: 360 },
                disposition: { type: 'number', enum: [-1, 0, 1] },
                name: { type: 'string' },
                alpha: { type: 'number', minimum: 0, maximum: 1 },
                lockRotation: { type: 'boolean' },
                lockMovement: { type: 'boolean' },
                bar1: {
                  type: 'object',
                  properties: {
                    attribute: { type: 'string' },
                    visible: { type: 'boolean' },
                  },
                  required: ['attribute', 'visible'],
                },
                bar2: {
                  type: 'object',
                  properties: {
                    attribute: { type: 'string' },
                    visible: { type: 'boolean' },
                  },
                  required: ['attribute', 'visible'],
                },
              },
            },
          },
          required: ['tokenId', 'updates'],
        },
      },
      {
        name: 'token:delete-multiple',
        description: 'Delete multiple tokens by ID, optionally on a specific scene.',
        inputSchema: {
          type: 'object',
          properties: {
            tokenIds: {
              type: 'array',
              items: { type: 'string' },
              minItems: 1,
              description: 'Token IDs to delete',
            },
            sceneId: {
              type: 'string',
              description: 'Optional scene ID. Defaults to the current active scene.',
            },
          },
          required: ['tokenIds'],
        },
      },
      {
        name: 'token:toggle-visibility',
        description: 'Toggle token visibility for one or more tokens, or force them visible/hidden.',
        inputSchema: {
          type: 'object',
          properties: {
            tokenIds: {
              type: 'array',
              items: { type: 'string' },
              minItems: 1,
              description: 'Token IDs to affect',
            },
            visible: {
              type: 'boolean',
              description: 'Optional explicit visibility state. If omitted, each token toggles its current state.',
            },
          },
          required: ['tokenIds'],
        },
      },
      {
        name: 'token:update-bar',
        description: 'Update a token resource bar attribute, value, max, or visibility.',
        inputSchema: {
          type: 'object',
          properties: {
            tokenId: { type: 'string' },
            bar: { type: 'string', enum: ['bar1', 'bar2'] },
            attribute: { type: 'string' },
            value: { type: 'number' },
            max: { type: 'number' },
            visible: { type: 'boolean' },
          },
          required: ['tokenId', 'bar'],
        },
      },
      {
        name: 'token:select',
        description: 'Programmatically select one or more tokens on the current canvas.',
        inputSchema: {
          type: 'object',
          properties: {
            tokenIds: {
              type: 'array',
              items: { type: 'string' },
              minItems: 1,
              description: 'Token IDs to select',
            },
            replace: {
              type: 'boolean',
              description: 'Replace current selection. Defaults to true.',
              default: true,
            },
          },
          required: ['tokenIds'],
        },
      },
    ];
  }

  async handleUpdateToken(args: unknown): Promise<any> {
    const { tokenId, updates } = UpdateTokenSchema.parse(args);

    this.logger.info('Updating token via token:update', { tokenId, updates });

    const result = await this.foundryClient.query('foundry-mcp-bridge.update-token', {
      tokenId,
      updates,
    });

    return {
      success: result.success,
      tokenId,
      updatedFields: result.updatedProperties ?? Object.keys(updates),
      appliedUpdates: updates,
    };
  }

  async handleDeleteMultiple(args: unknown): Promise<any> {
    const { tokenIds, sceneId } = DeleteMultipleSchema.parse(args);

    this.logger.info('Deleting multiple tokens', { tokenIds, sceneId });

    const result = await this.foundryClient.query('foundry-mcp-bridge.delete-multiple-tokens', {
      tokenIds,
      sceneId,
    });

    return {
      success: result.success,
      deletedCount: result.deletedCount,
      failed: result.failed ?? [],
      sceneId: result.sceneId,
    };
  }

  async handleToggleVisibility(args: unknown): Promise<any> {
    const { tokenIds, visible } = ToggleVisibilitySchema.parse(args);

    this.logger.info('Toggling token visibility', { tokenIds, visible });

    const result = await this.foundryClient.query('foundry-mcp-bridge.toggle-token-visibility', {
      tokenIds,
      visible,
    });

    return {
      success: result.success,
      results: result.results,
    };
  }

  async handleUpdateBar(args: unknown): Promise<any> {
    const { tokenId, bar, attribute, value, max, visible } = UpdateBarSchema.parse(args);

    this.logger.info('Updating token bar', { tokenId, bar, attribute, value, max, visible });

    const result = await this.foundryClient.query('foundry-mcp-bridge.update-token-bar', {
      tokenId,
      bar,
      attribute,
      value,
      max,
      visible,
    });

    return {
      success: result.success,
      tokenId,
      bar,
      newValues: result.newValues,
    };
  }

  async handleSelectTokens(args: unknown): Promise<any> {
    const { tokenIds, replace } = SelectTokensSchema.parse(args);

    this.logger.info('Selecting tokens', { tokenIds, replace });

    const result = await this.foundryClient.query('foundry-mcp-bridge.select-tokens', {
      tokenIds,
      replace,
    });

    return {
      success: result.success,
      selectedCount: result.selectedCount,
      selectedIds: result.selectedIds,
      missingIds: result.missingIds ?? [],
    };
  }
}
