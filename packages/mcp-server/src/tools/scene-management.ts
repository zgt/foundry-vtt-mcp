import { z } from 'zod';
import { FoundryClient } from '../foundry-client.js';
import { Logger } from '../logger.js';

export interface SceneManagementToolsOptions {
  foundryClient: FoundryClient;
  logger: Logger;
}

const sceneOptionsSchema = z.object({
  width: z.number().positive().optional(),
  height: z.number().positive().optional(),
  gridSize: z.number().positive().optional(),
  gridType: z.number().int().min(1).max(4).optional(),
  backgroundColor: z.string().min(1).optional(),
  backgroundImage: z.string().min(1).optional(),
  padding: z.number().min(0).optional(),
  tokenVision: z.boolean().optional(),
  fogExploration: z.boolean().optional(),
  globalLight: z.boolean().optional(),
  darkness: z.number().min(0).max(1).optional(),
  navigation: z.boolean().optional(),
}).partial();

const lightDataSchema = z.object({
  x: z.number().optional(),
  y: z.number().optional(),
  radius: z.object({
    bright: z.number().min(0).optional(),
    dim: z.number().min(0).optional(),
  }).optional(),
  color: z.string().min(1).optional(),
  intensity: z.number().min(0).max(1).optional(),
});

export class SceneManagementTools {
  private foundryClient: FoundryClient;
  private logger: Logger;

  constructor({ foundryClient, logger }: SceneManagementToolsOptions) {
    this.foundryClient = foundryClient;
    this.logger = logger.child({ component: 'SceneManagementTools' });
  }

  getToolDefinitions() {
    return [
      {
        name: 'scene:create',
        description: 'Create a new Foundry scene with dimensions, grid, background, vision, and lighting configuration.',
        inputSchema: {
          type: 'object',
          properties: {
            name: { type: 'string', description: 'Scene name' },
            options: {
              type: 'object',
              properties: {
                width: { type: 'number', description: 'Scene width in pixels', default: 3000 },
                height: { type: 'number', description: 'Scene height in pixels', default: 2000 },
                gridSize: { type: 'number', description: 'Grid size in pixels', default: 100 },
                gridType: { type: 'number', description: '1=square, 2=hex odd, 3=hex even, 4=gridless', default: 1 },
                backgroundColor: { type: 'string', description: 'Background color hex', default: '#999999' },
                backgroundImage: { type: 'string', description: 'Optional background image path' },
                padding: { type: 'number', description: 'Scene padding', default: 0.25 },
                tokenVision: { type: 'boolean', description: 'Enable token vision', default: true },
                fogExploration: { type: 'boolean', description: 'Enable fog exploration', default: true },
                globalLight: { type: 'boolean', description: 'Enable global illumination', default: false },
                darkness: { type: 'number', description: 'Darkness level 0-1', default: 0 },
                navigation: { type: 'boolean', description: 'Show in navigation', default: true },
              },
            },
          },
          required: ['name'],
        },
      },
      {
        name: 'scene:update',
        description: 'Update an existing Foundry scene. Supports name, dimensions, grid, background, navigation, vision, and darkness changes.',
        inputSchema: {
          type: 'object',
          properties: {
            sceneId: { type: 'string', description: 'Scene ID to update' },
            updates: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                width: { type: 'number' },
                height: { type: 'number' },
                gridSize: { type: 'number' },
                gridType: { type: 'number' },
                backgroundColor: { type: 'string' },
                backgroundImage: { type: 'string' },
                padding: { type: 'number' },
                tokenVision: { type: 'boolean' },
                fogExploration: { type: 'boolean' },
                globalLight: { type: 'boolean' },
                darkness: { type: 'number' },
                navigation: { type: 'boolean' },
              },
            },
          },
          required: ['sceneId', 'updates'],
        },
      },
      {
        name: 'scene:delete',
        description: 'Delete a scene. If the scene is active, confirm must be true.',
        inputSchema: {
          type: 'object',
          properties: {
            sceneId: { type: 'string', description: 'Scene ID to delete' },
            confirm: { type: 'boolean', description: 'Required for deleting an active scene', default: false },
          },
          required: ['sceneId'],
        },
      },
      {
        name: 'scene:duplicate',
        description: 'Duplicate an existing scene, including embedded documents like tokens, lights, walls, notes, sounds, templates, and tiles.',
        inputSchema: {
          type: 'object',
          properties: {
            sceneId: { type: 'string', description: 'Source scene ID' },
            newName: { type: 'string', description: 'Optional name for the duplicated scene' },
          },
          required: ['sceneId'],
        },
      },
      {
        name: 'scene:add-token',
        description: 'Add a token for an actor to a specific scene at a given pixel position.',
        inputSchema: {
          type: 'object',
          properties: {
            sceneId: { type: 'string', description: 'Target scene ID' },
            actorId: { type: 'string', description: 'Actor ID to place' },
            position: {
              type: 'object',
              properties: {
                x: { type: 'number', description: 'X coordinate in pixels' },
                y: { type: 'number', description: 'Y coordinate in pixels' },
              },
              required: ['x', 'y'],
            },
            options: {
              type: 'object',
              properties: {
                hidden: { type: 'boolean', default: false },
                elevation: { type: 'number', default: 0 },
                size: { type: 'number', description: 'Token width/height in grid units' },
              },
            },
          },
          required: ['sceneId', 'actorId', 'position'],
        },
      },
      {
        name: 'scene:configure-lights',
        description: 'Add, update, or remove an ambient light in a scene.',
        inputSchema: {
          type: 'object',
          properties: {
            sceneId: { type: 'string', description: 'Target scene ID' },
            action: { type: 'string', enum: ['add', 'update', 'remove'], description: 'Light operation' },
            lightId: { type: 'string', description: 'Required for update/remove' },
            lightData: {
              type: 'object',
              properties: {
                x: { type: 'number' },
                y: { type: 'number' },
                radius: {
                  type: 'object',
                  properties: {
                    bright: { type: 'number' },
                    dim: { type: 'number' },
                  },
                },
                color: { type: 'string' },
                intensity: { type: 'number' },
              },
            },
          },
          required: ['sceneId', 'action'],
        },
      },
    ];
  }

  async handleCreateScene(args: any): Promise<any> {
    const schema = z.object({
      name: z.string().min(1),
      options: sceneOptionsSchema.optional(),
    });

    const { name, options } = schema.parse(args);
    this.logger.info('Creating scene', { name, options });
    return await this.foundryClient.query('foundry-mcp-bridge.createScene', { name, options });
  }

  async handleUpdateScene(args: any): Promise<any> {
    const schema = z.object({
      sceneId: z.string().min(1),
      updates: sceneOptionsSchema.extend({
        name: z.string().min(1).optional(),
      }).refine((value) => Object.keys(value).length > 0, {
        message: 'At least one update field is required',
      }),
    });

    const { sceneId, updates } = schema.parse(args);
    this.logger.info('Updating scene', { sceneId, updates });
    return await this.foundryClient.query('foundry-mcp-bridge.updateScene', { sceneId, updates });
  }

  async handleDeleteScene(args: any): Promise<any> {
    const schema = z.object({
      sceneId: z.string().min(1),
      confirm: z.boolean().optional().default(false),
    });

    const { sceneId, confirm } = schema.parse(args);
    this.logger.info('Deleting scene', { sceneId, confirm });
    return await this.foundryClient.query('foundry-mcp-bridge.deleteScene', { sceneId, confirm });
  }

  async handleDuplicateScene(args: any): Promise<any> {
    const schema = z.object({
      sceneId: z.string().min(1),
      newName: z.string().min(1).optional(),
    });

    const { sceneId, newName } = schema.parse(args);
    this.logger.info('Duplicating scene', { sceneId, newName });
    return await this.foundryClient.query('foundry-mcp-bridge.duplicateScene', { sceneId, newName });
  }

  async handleAddToken(args: any): Promise<any> {
    const schema = z.object({
      sceneId: z.string().min(1),
      actorId: z.string().min(1),
      position: z.object({
        x: z.number(),
        y: z.number(),
      }),
      options: z.object({
        hidden: z.boolean().optional(),
        elevation: z.number().optional(),
        size: z.number().positive().optional(),
      }).optional(),
    });

    const { sceneId, actorId, position, options } = schema.parse(args);
    this.logger.info('Adding token to scene', { sceneId, actorId, position, options });
    return await this.foundryClient.query('foundry-mcp-bridge.addTokenToScene', { sceneId, actorId, position, options });
  }

  async handleConfigureLights(args: any): Promise<any> {
    const schema = z.object({
      sceneId: z.string().min(1),
      action: z.enum(['add', 'update', 'remove']),
      lightId: z.string().optional(),
      lightData: lightDataSchema.optional(),
    }).superRefine((value, ctx) => {
      if ((value.action === 'update' || value.action === 'remove') && !value.lightId) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'lightId is required for update/remove', path: ['lightId'] });
      }
      if ((value.action === 'add' || value.action === 'update') && !value.lightData) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'lightData is required for add/update', path: ['lightData'] });
      }
      if (value.action === 'add') {
        if (typeof value.lightData?.x !== 'number') ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'lightData.x is required for add', path: ['lightData', 'x'] });
        if (typeof value.lightData?.y !== 'number') ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'lightData.y is required for add', path: ['lightData', 'y'] });
      }
    });

    const payload = schema.parse(args);
    this.logger.info('Configuring scene lights', payload);
    return await this.foundryClient.query('foundry-mcp-bridge.configureLights', payload);
  }
}
