import { z } from 'zod';
import { FoundryClient } from '../foundry-client.js';
import { Logger } from '../logger.js';

export interface RollTableToolsOptions {
  foundryClient: FoundryClient;
  logger: Logger;
}

export class RollTableTools {
  private foundryClient: FoundryClient;
  private logger: Logger;

  constructor(options: RollTableToolsOptions) {
    this.foundryClient = options.foundryClient;
    this.logger = options.logger.child({ component: 'RollTableTools' });
  }

  getToolDefinitions() {
    return [
      {
        name: 'rolltable:roll',
        description: 'Execute a roll table and return the result(s).',
        inputSchema: {
          type: 'object',
          properties: {
            tableId: { type: 'string', description: 'Roll table ID or name' },
            rolls: { type: 'number', description: 'Number of rolls (default: 1)' },
            formula: { type: 'string', description: 'Override roll formula' },
          },
          required: ['tableId'],
        },
      },
      {
        name: 'rolltable:list',
        description: 'List available roll tables with optional filtering.',
        inputSchema: {
          type: 'object',
          properties: {
            folderId: { type: 'string', description: 'Filter by folder ID' },
            search: { type: 'string', description: 'Name search substring' },
          },
        },
      },
      {
        name: 'rolltable:create',
        description: 'Create a new roll table.',
        inputSchema: {
          type: 'object',
          properties: {
            name: { type: 'string', description: 'Table name' },
            formula: { type: 'string', description: 'Roll formula (default: "1d20")' },
            description: { type: 'string', description: 'Table description' },
            results: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  range: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2, description: '[min, max] range' },
                  text: { type: 'string', description: 'Result text' },
                  weight: { type: 'number', description: 'Result weight' },
                  type: { type: 'number', description: '0=text, 1=entity' },
                  documentCollection: { type: 'string', description: 'For entity type' },
                  documentId: { type: 'string', description: 'For entity type' },
                },
                required: ['range', 'text'],
              },
              description: 'Initial results',
            },
          },
          required: ['name'],
        },
      },
      {
        name: 'rolltable:add-result',
        description: 'Add a result to an existing roll table.',
        inputSchema: {
          type: 'object',
          properties: {
            tableId: { type: 'string', description: 'Roll table ID' },
            result: {
              type: 'object',
              properties: {
                range: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 },
                text: { type: 'string' },
                weight: { type: 'number' },
                type: { type: 'number' },
                documentCollection: { type: 'string' },
                documentId: { type: 'string' },
              },
              required: ['text'],
            },
          },
          required: ['tableId', 'result'],
        },
      },
      {
        name: 'rolltable:delete',
        description: 'Remove a roll table by ID.',
        inputSchema: {
          type: 'object',
          properties: {
            tableId: { type: 'string', description: 'Roll table ID to delete' },
          },
          required: ['tableId'],
        },
      },
    ];
  }

  async handleRollTableRoll(args: any): Promise<any> {
    const schema = z.object({
      tableId: z.string(),
      rolls: z.number().optional().default(1),
      formula: z.string().optional(),
    });
    const { tableId, rolls, formula } = schema.parse(args);
    this.logger.info('Rolling table', { tableId, rolls, formula });

    try {
      const result = await this.foundryClient.query('foundry-mcp-bridge.rolltable:roll', {
        tableId,
        rolls,
        formula,
      });
      return result;
    } catch (error) {
      this.logger.error('Roll table failed', error);
      throw new Error(`Failed to roll table: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async handleRollTableList(args: any): Promise<any> {
    const schema = z.object({
      folderId: z.string().optional(),
      search: z.string().optional(),
    });
    const { folderId, search } = schema.parse(args);
    this.logger.info('Listing roll tables', { folderId, search });

    try {
      const result = await this.foundryClient.query('foundry-mcp-bridge.rolltable:list', {
        folderId,
        search,
      });
      return result;
    } catch (error) {
      this.logger.error('List roll tables failed', error);
      throw new Error(`Failed to list roll tables: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async handleRollTableCreate(args: any): Promise<any> {
    const schema = z.object({
      name: z.string(),
      formula: z.string().optional().default('1d20'),
      description: z.string().optional().default(''),
      results: z.array(
        z.object({
          range: z.array(z.number()).length(2),
          text: z.string(),
          weight: z.number().optional().default(1),
          type: z.number().optional().default(0),
          documentCollection: z.string().optional(),
          documentId: z.string().optional(),
        })
      ).optional(),
    });
    const { name, formula, description, results } = schema.parse(args);
    this.logger.info('Creating roll table', { name, formula, resultsCount: results?.length });

    try {
      const result = await this.foundryClient.query('foundry-mcp-bridge.rolltable:create', {
        name,
        formula,
        description,
        results,
      });
      return result;
    } catch (error) {
      this.logger.error('Create roll table failed', error);
      throw new Error(`Failed to create roll table: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async handleRollTableAddResult(args: any): Promise<any> {
    const schema = z.object({
      tableId: z.string(),
      result: z.object({
        range: z.array(z.number()).length(2).optional(),
        text: z.string(),
        weight: z.number().optional().default(1),
        type: z.number().optional().default(0),
        documentCollection: z.string().optional(),
        documentId: z.string().optional(),
      }),
    });
    const { tableId, result } = schema.parse(args);
    this.logger.info('Adding result to roll table', { tableId });

    try {
      const resultData = await this.foundryClient.query('foundry-mcp-bridge.rolltable:add-result', {
        tableId,
        result,
      });
      return resultData;
    } catch (error) {
      this.logger.error('Add roll table result failed', error);
      throw new Error(`Failed to add result: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async handleRollTableDelete(args: any): Promise<any> {
    const schema = z.object({
      tableId: z.string(),
    });
    const { tableId } = schema.parse(args);
    this.logger.info('Deleting roll table', { tableId });

    try {
      const result = await this.foundryClient.query('foundry-mcp-bridge.rolltable:delete', {
        tableId,
      });
      return result;
    } catch (error) {
      this.logger.error('Delete roll table failed', error);
      throw new Error(`Failed to delete roll table: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}
