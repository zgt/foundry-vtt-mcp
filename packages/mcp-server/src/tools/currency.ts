import { z } from 'zod';
import { FoundryClient } from '../foundry-client.js';
import { Logger } from '../logger.js';

export interface CurrencyToolsOptions {
  foundryClient: FoundryClient;
  logger: Logger;
}

const currencyAmountShape = {
  pp: z.number().nonnegative().optional(),
  gp: z.number().nonnegative().optional(),
  ep: z.number().nonnegative().optional(),
  sp: z.number().nonnegative().optional(),
  cp: z.number().nonnegative().optional(),
};

const hasPositiveCurrencyAmount = (currency: {
  pp?: number | undefined;
  gp?: number | undefined;
  ep?: number | undefined;
  sp?: number | undefined;
  cp?: number | undefined;
}): boolean => {
  return (currency.pp ?? 0) > 0 ||
    (currency.gp ?? 0) > 0 ||
    (currency.ep ?? 0) > 0 ||
    (currency.sp ?? 0) > 0 ||
    (currency.cp ?? 0) > 0;
};

const currencySchema = z.object(currencyAmountShape).refine(hasPositiveCurrencyAmount, {
  message: 'At least one currency amount greater than 0 is required'
});

export class CurrencyTools {
  private foundryClient: FoundryClient;
  private logger: Logger;

  constructor({ foundryClient, logger }: CurrencyToolsOptions) {
    this.foundryClient = foundryClient;
    this.logger = logger.child({ component: 'CurrencyTools' });
  }

  getToolDefinitions() {
    return [
      {
        name: 'actor:add-currency',
        description: 'Add currency to an actor. Supports pp, gp, ep, sp, and cp.',
        inputSchema: {
          type: 'object',
          properties: {
            actorId: {
              type: 'string',
              description: 'The actor ID or actor name to receive currency',
            },
            currency: {
              type: 'object',
              description: 'Currency amounts to add',
              properties: {
                pp: { type: 'number', description: 'Platinum pieces to add' },
                gp: { type: 'number', description: 'Gold pieces to add' },
                ep: { type: 'number', description: 'Electrum pieces to add' },
                sp: { type: 'number', description: 'Silver pieces to add' },
                cp: { type: 'number', description: 'Copper pieces to add' },
              },
            },
          },
          required: ['actorId', 'currency'],
        },
      },
      {
        name: 'actor:remove-currency',
        description: 'Remove currency from an actor. By default, prevents overdrawing. Set force=true to allow the request and clamp balances at 0.',
        inputSchema: {
          type: 'object',
          properties: {
            actorId: {
              type: 'string',
              description: 'The actor ID or actor name to remove currency from',
            },
            currency: {
              type: 'object',
              description: 'Currency amounts to remove',
              properties: {
                pp: { type: 'number', description: 'Platinum pieces to remove' },
                gp: { type: 'number', description: 'Gold pieces to remove' },
                ep: { type: 'number', description: 'Electrum pieces to remove' },
                sp: { type: 'number', description: 'Silver pieces to remove' },
                cp: { type: 'number', description: 'Copper pieces to remove' },
              },
            },
            force: {
              type: 'boolean',
              description: 'Allow overdrawing and clamp resulting balances to 0 instead of failing',
              default: false,
            },
          },
          required: ['actorId', 'currency'],
        },
      },
      {
        name: 'actor:transfer-currency',
        description: 'Transfer currency from one actor to another. Validates the source actor has enough funds unless force=true.',
        inputSchema: {
          type: 'object',
          properties: {
            fromActorId: {
              type: 'string',
              description: 'The source actor ID or name',
            },
            toActorId: {
              type: 'string',
              description: 'The destination actor ID or name',
            },
            currency: {
              type: 'object',
              description: 'Currency amounts to transfer',
              properties: {
                pp: { type: 'number', description: 'Platinum pieces to transfer' },
                gp: { type: 'number', description: 'Gold pieces to transfer' },
                ep: { type: 'number', description: 'Electrum pieces to transfer' },
                sp: { type: 'number', description: 'Silver pieces to transfer' },
                cp: { type: 'number', description: 'Copper pieces to transfer' },
              },
            },
            force: {
              type: 'boolean',
              description: 'Allow overdrawing on the source actor and clamp balances to 0',
              default: false,
            },
          },
          required: ['fromActorId', 'toActorId', 'currency'],
        },
      },
      {
        name: 'actor:get-wealth',
        description: 'Get an actor\'s currency totals and total wealth in gold-piece equivalent using standard D&D conversion rates.',
        inputSchema: {
          type: 'object',
          properties: {
            actorId: {
              type: 'string',
              description: 'The actor ID or actor name to inspect',
            },
          },
          required: ['actorId'],
        },
      },
    ];
  }

  async handleAddCurrency(args: any): Promise<any> {
    const schema = z.object({
      actorId: z.string().min(1, 'Actor identifier cannot be empty'),
      currency: currencySchema,
    });

    const { actorId, currency } = schema.parse(args);

    this.logger.info('Adding currency to actor', { actorId, currency });

    try {
      return await this.foundryClient.query('foundry-mcp-bridge.actor:add-currency', {
        actorId,
        currency,
      });
    } catch (error) {
      this.logger.error('Failed to add currency', error);
      throw new Error(`Failed to add currency to "${actorId}": ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async handleRemoveCurrency(args: any): Promise<any> {
    const schema = z.object({
      actorId: z.string().min(1, 'Actor identifier cannot be empty'),
      currency: currencySchema,
      force: z.boolean().optional(),
    });

    const { actorId, currency, force } = schema.parse(args);

    this.logger.info('Removing currency from actor', { actorId, currency, force });

    try {
      return await this.foundryClient.query('foundry-mcp-bridge.actor:remove-currency', {
        actorId,
        currency,
        force: force ?? false,
      });
    } catch (error) {
      this.logger.error('Failed to remove currency', error);
      throw new Error(`Failed to remove currency from "${actorId}": ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async handleTransferCurrency(args: any): Promise<any> {
    const schema = z.object({
      fromActorId: z.string().min(1, 'Source actor identifier cannot be empty'),
      toActorId: z.string().min(1, 'Destination actor identifier cannot be empty'),
      currency: currencySchema,
      force: z.boolean().optional(),
    });

    const { fromActorId, toActorId, currency, force } = schema.parse(args);

    this.logger.info('Transferring currency between actors', { fromActorId, toActorId, currency, force });

    try {
      return await this.foundryClient.query('foundry-mcp-bridge.actor:transfer-currency', {
        fromActorId,
        toActorId,
        currency,
        force: force ?? false,
      });
    } catch (error) {
      this.logger.error('Failed to transfer currency', error);
      throw new Error(`Failed to transfer currency from "${fromActorId}" to "${toActorId}": ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async handleGetWealth(args: any): Promise<any> {
    const schema = z.object({
      actorId: z.string().min(1, 'Actor identifier cannot be empty'),
    });

    const { actorId } = schema.parse(args);

    this.logger.info('Getting actor wealth', { actorId });

    try {
      return await this.foundryClient.query('foundry-mcp-bridge.actor:get-wealth', {
        actorId,
      });
    } catch (error) {
      this.logger.error('Failed to get wealth', error);
      throw new Error(`Failed to get wealth for "${actorId}": ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}
