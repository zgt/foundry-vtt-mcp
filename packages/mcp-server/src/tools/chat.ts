import { z } from 'zod';
import { FoundryClient } from '../foundry-client.js';
import { Logger } from '../logger.js';

export interface ChatToolsOptions {
  foundryClient: FoundryClient;
  logger: Logger;
}

export class ChatTools {
  private foundryClient: FoundryClient;
  private logger: Logger;

  constructor({ foundryClient, logger }: ChatToolsOptions) {
    this.foundryClient = foundryClient;
    this.logger = logger.child({ component: 'ChatTools' });
  }

  getToolDefinitions() {
    return [
      {
        name: 'chat:send-message',
        description: 'Send a chat message as GM, actor, token, or custom alias. Supports in-character, out-of-character, emote, whispers, optional flavor text, and optional roll association.',
        inputSchema: {
          type: 'object',
          properties: {
            content: {
              type: 'string',
              description: 'Message content. HTML is supported by Foundry chat.',
            },
            speaker: {
              type: 'object',
              description: 'Optional speaker configuration.',
              properties: {
                actor: {
                  type: 'string',
                  description: 'Actor ID or exact/partial actor name.',
                },
                alias: {
                  type: 'string',
                  description: 'Display name override.',
                },
                token: {
                  type: 'string',
                  description: 'Token ID for the speaker.',
                },
              },
            },
            type: {
              type: 'string',
              enum: ['ic', 'ooc', 'emote'],
              description: 'Chat message type. Defaults to ic.',
              default: 'ic',
            },
            whisper: {
              type: 'array',
              items: { type: 'string' },
              description: 'Optional user IDs or names to whisper to.',
            },
            flavor: {
              type: 'string',
              description: 'Optional subtitle or flavor text.',
            },
            roll: {
              type: 'object',
              description: 'Optional roll data. If provided, formula is evaluated and attached to the chat message.',
              properties: {
                formula: {
                  type: 'string',
                  description: 'Roll formula such as 1d20+5.',
                },
              },
              required: ['formula'],
            },
          },
          required: ['content'],
        },
      },
      {
        name: 'chat:send-emote',
        description: 'Send a quick emote message. Speaker can be an actor ID, actor name, or plain alias.',
        inputSchema: {
          type: 'object',
          properties: {
            content: {
              type: 'string',
              description: 'Emote text.',
            },
            speaker: {
              type: 'string',
              description: 'Optional actor ID, actor name, or alias.',
            },
          },
          required: ['content'],
        },
      },
      {
        name: 'chat:send-whisper',
        description: 'Send a private whisper to one or more specific users by ID or name.',
        inputSchema: {
          type: 'object',
          properties: {
            content: {
              type: 'string',
              description: 'Whisper content.',
            },
            recipients: {
              type: 'array',
              items: { type: 'string' },
              description: 'Recipient user IDs or names.',
              minItems: 1,
            },
            speaker: {
              type: 'string',
              description: 'Optional sender alias.',
            },
          },
          required: ['content', 'recipients'],
        },
      },
      {
        name: 'ui:show-notification',
        description: 'Display a Foundry UI toast notification to the GM client.',
        inputSchema: {
          type: 'object',
          properties: {
            message: {
              type: 'string',
              description: 'Notification text.',
            },
            type: {
              type: 'string',
              enum: ['info', 'warning', 'error'],
              description: 'Notification severity. Defaults to info.',
              default: 'info',
            },
            permanent: {
              type: 'boolean',
              description: 'Whether the notification should stay until dismissed.',
              default: false,
            },
            console: {
              type: 'boolean',
              description: 'Whether Foundry should also log to console.',
              default: true,
            },
          },
          required: ['message'],
        },
      },
      {
        name: 'chat:clear',
        description: 'Clear all chat history in the current world. GM only. Requires explicit confirmation.',
        inputSchema: {
          type: 'object',
          properties: {
            confirm: {
              type: 'boolean',
              description: 'Must be true to clear chat history.',
            },
          },
          required: ['confirm'],
        },
      },
    ];
  }

  async handleSendMessage(args: any): Promise<any> {
    const schema = z.object({
      content: z.string(),
      speaker: z.object({
        actor: z.string().optional(),
        alias: z.string().optional(),
        token: z.string().optional(),
      }).optional(),
      type: z.enum(['ic', 'ooc', 'emote']).default('ic'),
      whisper: z.array(z.string()).optional(),
      flavor: z.string().optional(),
      roll: z.object({
        formula: z.string().min(1, 'Roll formula cannot be empty'),
      }).optional(),
    });

    const input = schema.parse(args);

    this.logger.info('Sending chat message', {
      type: input.type,
      hasSpeaker: !!input.speaker,
      whisperCount: input.whisper?.length || 0,
      hasRoll: !!input.roll,
    });

    return await this.foundryClient.query('foundry-mcp-bridge.sendChatMessage', input);
  }

  async handleSendEmote(args: any): Promise<any> {
    const schema = z.object({
      content: z.string().min(1, 'Content cannot be empty'),
      speaker: z.string().optional(),
    });

    const input = schema.parse(args);

    this.logger.info('Sending emote', { hasSpeaker: !!input.speaker });

    return await this.foundryClient.query('foundry-mcp-bridge.sendChatEmote', input);
  }

  async handleSendWhisper(args: any): Promise<any> {
    const schema = z.object({
      content: z.string().min(1, 'Content cannot be empty'),
      recipients: z.array(z.string().min(1)).min(1, 'At least one recipient is required'),
      speaker: z.string().optional(),
    });

    const input = schema.parse(args);

    this.logger.info('Sending whisper', { recipientCount: input.recipients.length, hasSpeaker: !!input.speaker });

    return await this.foundryClient.query('foundry-mcp-bridge.sendChatWhisper', input);
  }

  async handleShowNotification(args: any): Promise<any> {
    const schema = z.object({
      message: z.string().min(1, 'Message cannot be empty'),
      type: z.enum(['info', 'warning', 'error']).default('info'),
      permanent: z.boolean().default(false),
      console: z.boolean().default(true),
    });

    const input = schema.parse(args);

    this.logger.info('Showing notification', { type: input.type, permanent: input.permanent });

    return await this.foundryClient.query('foundry-mcp-bridge.showNotification', input);
  }

  async handleClearChat(args: any): Promise<any> {
    const schema = z.object({
      confirm: z.literal(true),
    });

    const input = schema.parse(args);

    this.logger.warn('Clearing chat history');

    return await this.foundryClient.query('foundry-mcp-bridge.clearChat', input);
  }
}
