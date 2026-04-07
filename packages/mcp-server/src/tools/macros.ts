import { z } from 'zod';
import { FoundryClient } from '../foundry-client.js';
import { Logger } from '../logger.js';

export interface MacroToolsOptions {
  foundryClient: FoundryClient;
  logger: Logger;
}

export class MacroTools {
  private foundryClient: FoundryClient;
  private logger: Logger;

  constructor({ foundryClient, logger }: MacroToolsOptions) {
    this.foundryClient = foundryClient;
    this.logger = logger.child({ component: 'MacroTools' });
  }

  getToolDefinitions() {
    return [
      {
        name: 'macro:create',
        description: 'Create a new Foundry macro. Script macros execute JavaScript and are GM-only sensitive. Actor-scoped macros require actorId.',
        inputSchema: {
          type: 'object',
          properties: {
            name: {
              type: 'string',
              description: 'Macro name',
            },
            type: {
              type: 'string',
              enum: ['script', 'chat'],
              description: 'Macro type',
            },
            content: {
              type: 'string',
              description: 'JavaScript code for script macros or chat text for chat macros',
            },
            scope: {
              type: 'string',
              enum: ['global', 'actor'],
              description: 'Macro scope',
              default: 'global',
            },
            actorId: {
              type: 'string',
              description: 'Required when scope is actor',
            },
            img: {
              type: 'string',
              description: 'Optional icon path',
            },
          },
          required: ['name', 'type', 'content'],
        },
      },
      {
        name: 'macro:execute',
        description: 'Execute an existing Foundry macro by ID. Script macros may accept optional args.',
        inputSchema: {
          type: 'object',
          properties: {
            macroId: {
              type: 'string',
              description: 'Macro ID to execute',
            },
            args: {
              type: 'array',
              description: 'Optional arguments passed to script macros',
              items: {},
            },
          },
          required: ['macroId'],
        },
      },
      {
        name: 'macro:list',
        description: 'List available macros, optionally filtered by scope and/or type.',
        inputSchema: {
          type: 'object',
          properties: {
            scope: {
              type: 'string',
              enum: ['global', 'actor'],
              description: 'Optional scope filter',
            },
            type: {
              type: 'string',
              enum: ['script', 'chat'],
              description: 'Optional type filter',
            },
          },
        },
      },
      {
        name: 'macro:update',
        description: 'Update an existing Foundry macro. Supports name, content, and img updates.',
        inputSchema: {
          type: 'object',
          properties: {
            macroId: {
              type: 'string',
              description: 'Macro ID to update',
            },
            updates: {
              type: 'object',
              properties: {
                name: {
                  type: 'string',
                  description: 'New macro name',
                },
                content: {
                  type: 'string',
                  description: 'New macro command/content',
                },
                img: {
                  type: 'string',
                  description: 'New icon path',
                },
              },
              additionalProperties: false,
              description: 'Fields to update',
            },
          },
          required: ['macroId', 'updates'],
        },
      },
      {
        name: 'macro:delete',
        description: 'Delete an existing Foundry macro by ID.',
        inputSchema: {
          type: 'object',
          properties: {
            macroId: {
              type: 'string',
              description: 'Macro ID to delete',
            },
          },
          required: ['macroId'],
        },
      },
    ];
  }

  async handleCreateMacro(args: any): Promise<any> {
    const schema = z.object({
      name: z.string().min(1, 'Macro name cannot be empty'),
      type: z.enum(['script', 'chat']),
      content: z.string().min(1, 'Macro content cannot be empty'),
      scope: z.enum(['global', 'actor']).default('global'),
      actorId: z.string().optional(),
      img: z.string().optional(),
    }).superRefine((data, ctx) => {
      if (data.scope === 'actor' && !data.actorId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['actorId'],
          message: 'actorId is required when scope is actor',
        });
      }
    });

    const request = schema.parse(args);

    this.logger.info('Creating macro', {
      name: request.name,
      type: request.type,
      scope: request.scope,
      hasActorId: !!request.actorId,
      hasImg: !!request.img,
    });

    try {
      return await this.foundryClient.query('foundry-mcp-bridge.createMacro', request);
    } catch (error) {
      this.logger.error('Failed to create macro', error);
      throw new Error(`Failed to create macro: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async handleExecuteMacro(args: any): Promise<any> {
    const schema = z.object({
      macroId: z.string().min(1, 'macroId is required'),
      args: z.array(z.any()).optional(),
    });

    const request = schema.parse(args);

    this.logger.info('Executing macro', {
      macroId: request.macroId,
      argCount: request.args?.length || 0,
    });

    try {
      return await this.foundryClient.query('foundry-mcp-bridge.executeMacro', request);
    } catch (error) {
      this.logger.error('Failed to execute macro', error);
      throw new Error(`Failed to execute macro: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async handleListMacros(args: any): Promise<any> {
    const schema = z.object({
      scope: z.enum(['global', 'actor']).optional(),
      type: z.enum(['script', 'chat']).optional(),
    });

    const request = schema.parse(args ?? {});

    this.logger.info('Listing macros', request);

    try {
      return await this.foundryClient.query('foundry-mcp-bridge.listMacros', request);
    } catch (error) {
      this.logger.error('Failed to list macros', error);
      throw new Error(`Failed to list macros: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async handleUpdateMacro(args: any): Promise<any> {
    const schema = z.object({
      macroId: z.string().min(1, 'macroId is required'),
      updates: z.object({
        name: z.string().min(1).optional(),
        content: z.string().min(1).optional(),
        img: z.string().min(1).optional(),
      }).refine(
        (updates) => Object.keys(updates).length > 0,
        'At least one update field is required'
      ),
    });

    const request = schema.parse(args);

    this.logger.info('Updating macro', {
      macroId: request.macroId,
      updatedFields: Object.keys(request.updates),
    });

    try {
      return await this.foundryClient.query('foundry-mcp-bridge.updateMacro', request);
    } catch (error) {
      this.logger.error('Failed to update macro', error);
      throw new Error(`Failed to update macro: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async handleDeleteMacro(args: any): Promise<any> {
    const schema = z.object({
      macroId: z.string().min(1, 'macroId is required'),
    });

    const request = schema.parse(args);

    this.logger.info('Deleting macro', { macroId: request.macroId });

    try {
      return await this.foundryClient.query('foundry-mcp-bridge.deleteMacro', request);
    } catch (error) {
      this.logger.error('Failed to delete macro', error);
      throw new Error(`Failed to delete macro: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}
