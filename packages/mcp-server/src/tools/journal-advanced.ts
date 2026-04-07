import { z } from 'zod';
import { FoundryClient } from '../foundry-client.js';
import { Logger } from '../logger.js';
import { ErrorHandler } from '../utils/error-handler.js';

export interface JournalAdvancedToolsOptions {
  foundryClient: FoundryClient;
  logger: Logger;
}

export class JournalAdvancedTools {
  private foundryClient: FoundryClient;
  private logger: Logger;
  private errorHandler: ErrorHandler;

  constructor(options: JournalAdvancedToolsOptions) {
    this.foundryClient = options.foundryClient;
    this.logger = options.logger;
    this.errorHandler = new ErrorHandler(this.logger);
  }

  getToolDefinitions() {
    return [
      {
        name: 'journal:create-folder',
        description: 'Create a journal folder, optionally nested under another folder.',
        inputSchema: {
          type: 'object',
          properties: {
            name: {
              type: 'string',
              description: 'Folder name'
            },
            parentFolderId: {
              type: 'string',
              description: 'Optional parent folder ID for nesting'
            },
            color: {
              type: 'string',
              description: 'Optional folder color as hex, e.g. #ff0000'
            },
            sorting: {
              type: 'string',
              enum: ['a', 'm'],
              description: 'Folder sorting: a = alphabetical, m = manual'
            }
          },
          required: ['name']
        }
      },
      {
        name: 'journal:move',
        description: 'Move one or more journal entries to a folder or back to the root.',
        inputSchema: {
          type: 'object',
          properties: {
            entryIds: {
              type: 'array',
              items: { type: 'string' },
              description: 'Journal entry IDs to move'
            },
            targetFolderId: {
              type: 'string',
              description: 'Destination folder ID. Omit to move entries to the root.'
            },
            sort: {
              type: 'number',
              description: 'Optional sort order value to assign during move'
            }
          },
          required: ['entryIds']
        }
      },
      {
        name: 'journal:delete',
        description: 'Permanently delete one or more journal entries.',
        inputSchema: {
          type: 'object',
          properties: {
            entryIds: {
              type: 'array',
              items: { type: 'string' },
              description: 'Journal entry IDs to delete'
            },
            recursive: {
              type: 'boolean',
              description: 'Reserved for compatibility; currently only journal entries are deleted.'
            }
          },
          required: ['entryIds']
        }
      },
      {
        name: 'journal:search',
        description: 'Search journal names, page names, and optionally page content across all journal entries.',
        inputSchema: {
          type: 'object',
          properties: {
            query: {
              type: 'string',
              description: 'Search text'
            },
            folderId: {
              type: 'string',
              description: 'Optional folder ID to restrict results'
            },
            includeContent: {
              type: 'boolean',
              description: 'Whether to search page content in addition to names (default: true)'
            },
            limit: {
              type: 'number',
              description: 'Maximum number of results to return (default: 20)'
            }
          },
          required: ['query']
        }
      },
      {
        name: 'journal:duplicate',
        description: 'Duplicate an existing journal entry, including its pages, into the same or another folder.',
        inputSchema: {
          type: 'object',
          properties: {
            entryId: {
              type: 'string',
              description: 'Source journal entry ID'
            },
            newName: {
              type: 'string',
              description: 'Optional new name for the duplicate'
            },
            targetFolderId: {
              type: 'string',
              description: 'Optional destination folder ID'
            }
          },
          required: ['entryId']
        }
      }
    ];
  }

  async handleCreateFolder(args: any): Promise<any> {
    try {
      const request = z.object({
        name: z.string().min(1, 'Folder name is required'),
        parentFolderId: z.string().min(1).optional(),
        color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be a 6-digit hex code').optional(),
        sorting: z.enum(['a', 'm']).default('a'),
      }).parse(args);

      const result = await this.foundryClient.query('foundry-mcp-bridge.createJournalFolder', request);
      if (!result || result.error) {
        throw new Error(result?.error || 'Failed to create journal folder');
      }
      return result;
    } catch (error) {
      return this.errorHandler.handleToolError(error, 'journal:create-folder', 'journal folder creation');
    }
  }

  async handleMove(args: any): Promise<any> {
    try {
      const request = z.object({
        entryIds: z.array(z.string().min(1)).min(1, 'At least one journal entry ID is required'),
        targetFolderId: z.string().min(1).optional(),
        sort: z.number().optional(),
      }).parse(args);

      const result = await this.foundryClient.query('foundry-mcp-bridge.moveJournals', request);
      if (!result || result.error) {
        throw new Error(result?.error || 'Failed to move journal entries');
      }
      return result;
    } catch (error) {
      return this.errorHandler.handleToolError(error, 'journal:move', 'journal move');
    }
  }

  async handleDelete(args: any): Promise<any> {
    try {
      const request = z.object({
        entryIds: z.array(z.string().min(1)).min(1, 'At least one journal entry ID is required'),
        recursive: z.boolean().optional(),
      }).parse(args);

      const result = await this.foundryClient.query('foundry-mcp-bridge.deleteJournals', request);
      if (!result || result.error) {
        throw new Error(result?.error || 'Failed to delete journal entries');
      }
      return result;
    } catch (error) {
      return this.errorHandler.handleToolError(error, 'journal:delete', 'journal deletion');
    }
  }

  async handleSearch(args: any): Promise<any> {
    try {
      const request = z.object({
        query: z.string().min(1, 'Search query is required'),
        folderId: z.string().min(1).optional(),
        includeContent: z.boolean().default(true),
        limit: z.number().int().positive().max(100).default(20),
      }).parse(args);

      const result = await this.foundryClient.query('foundry-mcp-bridge.searchJournalsAdvanced', request);
      if (!result || result.error) {
        throw new Error(result?.error || 'Failed to search journals');
      }
      return result;
    } catch (error) {
      return this.errorHandler.handleToolError(error, 'journal:search', 'journal search');
    }
  }

  async handleDuplicate(args: any): Promise<any> {
    try {
      const request = z.object({
        entryId: z.string().min(1, 'Journal entry ID is required'),
        newName: z.string().min(1).optional(),
        targetFolderId: z.string().min(1).optional(),
      }).parse(args);

      const result = await this.foundryClient.query('foundry-mcp-bridge.duplicateJournal', request);
      if (!result || result.error) {
        throw new Error(result?.error || 'Failed to duplicate journal entry');
      }
      return result;
    } catch (error) {
      return this.errorHandler.handleToolError(error, 'journal:duplicate', 'journal duplication');
    }
  }
}
