import { z } from 'zod';
import { FoundryClient } from '../foundry-client.js';
import { Logger } from '../logger.js';
import { ErrorHandler } from '../utils/error-handler.js';

export interface ActorInventoryToolsOptions {
  foundryClient: FoundryClient;
  logger: Logger;
}

const AddItemSchema = z.object({
  actorId: z.string().min(1, 'actorId is required'),
  source: z.union([
    z.object({
      compendiumId: z.string().min(1, 'compendiumId is required'),
      itemId: z.string().min(1, 'itemId is required'),
    }),
    z.object({
      itemData: z.record(z.any()),
    }),
  ]),
  quantity: z.number().positive().default(1),
  equipped: z.boolean().optional(),
  attuned: z.boolean().optional(),
});

const RemoveItemSchema = z.object({
  actorId: z.string().min(1, 'actorId is required'),
  itemId: z.string().min(1, 'itemId is required'),
  quantity: z.number().positive().optional(),
});

const UpdateItemSchema = z.object({
  actorId: z.string().min(1, 'actorId is required'),
  itemId: z.string().min(1, 'itemId is required'),
  updates: z.object({
    equipped: z.boolean().optional(),
    attuned: z.boolean().optional(),
    quantity: z.number().nonnegative().optional(),
    name: z.string().min(1).optional(),
    description: z.string().optional(),
  }).refine((value) => Object.keys(value).length > 0, {
    message: 'updates must include at least one field',
  }),
});

const TransferItemSchema = z.object({
  sourceActorId: z.string().min(1, 'sourceActorId is required'),
  targetActorId: z.string().min(1, 'targetActorId is required'),
  itemId: z.string().min(1, 'itemId is required'),
  quantity: z.number().positive().optional(),
});

export class ActorInventoryTools {
  private foundryClient: FoundryClient;
  private logger: Logger;
  private errorHandler: ErrorHandler;

  constructor({ foundryClient, logger }: ActorInventoryToolsOptions) {
    this.foundryClient = foundryClient;
    this.logger = logger.child({ component: 'ActorInventoryTools' });
    this.errorHandler = new ErrorHandler(this.logger);
  }

  getToolDefinitions() {
    return [
      {
        name: 'actor:add-item',
        description: 'Add an item to an actor inventory from either a compendium entry or custom item data. Supports quantity, equipped state, and D&D 5e attunement when available.',
        inputSchema: {
          type: 'object',
          properties: {
            actorId: {
              type: 'string',
              description: 'Target actor ID or actor name',
            },
            source: {
              type: 'object',
              description: 'Either { compendiumId, itemId } or { itemData }',
              properties: {
                compendiumId: { type: 'string' },
                itemId: { type: 'string' },
                itemData: { type: 'object', additionalProperties: true },
              },
            },
            quantity: {
              type: 'number',
              description: 'Item quantity to create, default 1',
              default: 1,
            },
            equipped: {
              type: 'boolean',
              description: 'Whether to mark the item as equipped when the system supports it',
            },
            attuned: {
              type: 'boolean',
              description: 'Whether to mark the item as attuned when the system supports it',
            },
          },
          required: ['actorId', 'source'],
        },
      },
      {
        name: 'actor:remove-item',
        description: 'Remove an item from an actor inventory. If quantity is provided and the item is stackable, only that amount is removed.',
        inputSchema: {
          type: 'object',
          properties: {
            actorId: {
              type: 'string',
              description: 'Target actor ID or actor name',
            },
            itemId: {
              type: 'string',
              description: 'Specific embedded item instance ID on the actor',
            },
            quantity: {
              type: 'number',
              description: 'Optional partial quantity to remove. If omitted, remove the entire item.',
            },
          },
          required: ['actorId', 'itemId'],
        },
      },
      {
        name: 'actor:update-item',
        description: 'Update item properties on an actor, including equipped state, attunement, quantity, name, or description.',
        inputSchema: {
          type: 'object',
          properties: {
            actorId: {
              type: 'string',
              description: 'Target actor ID or actor name',
            },
            itemId: {
              type: 'string',
              description: 'Specific embedded item instance ID on the actor',
            },
            updates: {
              type: 'object',
              properties: {
                equipped: { type: 'boolean' },
                attuned: { type: 'boolean' },
                quantity: { type: 'number' },
                name: { type: 'string' },
                description: { type: 'string' },
              },
              additionalProperties: false,
            },
          },
          required: ['actorId', 'itemId', 'updates'],
        },
      },
      {
        name: 'actor:transfer-item',
        description: 'Transfer an item from one actor to another. Supports partial stack transfers and merges with an equivalent existing item on the target when possible.',
        inputSchema: {
          type: 'object',
          properties: {
            sourceActorId: {
              type: 'string',
              description: 'Source actor ID or name',
            },
            targetActorId: {
              type: 'string',
              description: 'Target actor ID or name',
            },
            itemId: {
              type: 'string',
              description: 'Specific embedded item instance ID on the source actor',
            },
            quantity: {
              type: 'number',
              description: 'Optional quantity to transfer. Defaults to the full stack/item.',
            },
          },
          required: ['sourceActorId', 'targetActorId', 'itemId'],
        },
      },
    ];
  }

  async handleAddItem(args: unknown): Promise<any> {
    const parsed = AddItemSchema.parse(args);

    this.logger.info('Adding item to actor', {
      actorId: parsed.actorId,
      hasCompendiumSource: 'compendiumId' in parsed.source,
      quantity: parsed.quantity,
      equipped: parsed.equipped,
      attuned: parsed.attuned,
    });

    try {
      return await this.foundryClient.query('foundry-mcp-bridge.addItemToActor', parsed);
    } catch (error) {
      return this.errorHandler.handleToolError(error, 'actor:add-item', 'actor inventory add');
    }
  }

  async handleRemoveItem(args: unknown): Promise<any> {
    const parsed = RemoveItemSchema.parse(args);

    this.logger.info('Removing item from actor', parsed);

    try {
      return await this.foundryClient.query('foundry-mcp-bridge.removeItemFromActor', parsed);
    } catch (error) {
      return this.errorHandler.handleToolError(error, 'actor:remove-item', 'actor inventory remove');
    }
  }

  async handleUpdateItem(args: unknown): Promise<any> {
    const parsed = UpdateItemSchema.parse(args);

    this.logger.info('Updating actor item', {
      actorId: parsed.actorId,
      itemId: parsed.itemId,
      updates: Object.keys(parsed.updates),
    });

    try {
      return await this.foundryClient.query('foundry-mcp-bridge.updateActorItem', parsed);
    } catch (error) {
      return this.errorHandler.handleToolError(error, 'actor:update-item', 'actor inventory update');
    }
  }

  async handleTransferItem(args: unknown): Promise<any> {
    const parsed = TransferItemSchema.parse(args);

    this.logger.info('Transferring actor item', parsed);

    try {
      return await this.foundryClient.query('foundry-mcp-bridge.transferItemBetweenActors', parsed);
    } catch (error) {
      return this.errorHandler.handleToolError(error, 'actor:transfer-item', 'actor inventory transfer');
    }
  }
}
