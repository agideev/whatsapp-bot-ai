import { handleRemoveCommand } from './remove.js';
import { handleAdminsCommand } from './admins.js';
import { handleGreetingsCommand } from './greetings.js';
import { handleWarnCommand } from './warn.js';
import { handleBotCommand } from './bot.js';

export async function routeCommand(ctx) {
  const { text } = ctx;

  if (/^!remover(?:\s|$)/i.test(text)) {
    return handleRemoveCommand(ctx);
  }

  if (/^!admins(?:\s|$)/i.test(text)) {
    return handleAdminsCommand(ctx);
  }

  if (/^!saudacoes(?:\s|$)/i.test(text)) {
    return handleGreetingsCommand(ctx);
  }

  if (/^!avisar(?:\s|$)/i.test(text)) {
    return handleWarnCommand(ctx);
  }

  if (/^!bot(?:\s|$)/i.test(text)) {
    return handleBotCommand(ctx);
  }
}
