
import { aiService } from '../services/ai.js';
import { getHistory, pushMessage } from '../services/history.js';

export async function handleBotCommand({
  sock,
  jid,
  message,
  text,
  participantJid,
}) {
  await sock.readMessages([message.key]);

  try {
    // Allow only group administrators.
    const groupMetadata = await sock.groupMetadata(jid);
    const participant = groupMetadata.participants.find(
      (item) => item.id === participantJid
    );

    const isAdmin =
      participant?.admin === 'admin' ||
      participant?.admin === 'superadmin';

    if (!isAdmin) {
      await sock.sendMessage(jid, {
        text: '⛔ Apenas administradores do grupo podem utilizar o bot.',
        mentions: [participantJid],
      });
      return;
    }

    // Extract the prompt after !bot.
    const prompt = text.replace(/^!bot(?:\s+|$)/i, '').trim();

    if (!prompt) {
      await sock.sendMessage(jid, {
        text: 'Olá! 👋 Escreve uma pergunta depois do comando !bot.',
        mentions: [participantJid],
      });
      return;
    }

    // Keep separate history for each user.
    const historyKey = `${jid}:${participantJid}`;

    pushMessage(historyKey, {
      role: 'user',
      content: prompt,
    });

    await sock.sendPresenceUpdate('composing', jid);

    const responseText = await aiService.streamCompletion(
      getHistory(historyKey)
    );

    if (responseText.trim()) {
      pushMessage(historyKey, {
        role: 'assistant',
        content: responseText,
      });

      await sock.sendMessage(jid, {
        text: responseText,
        mentions: [participantJid],
      });
    } else {
      await sock.sendMessage(jid, {
        text: 'Desculpe, não consegui gerar uma resposta.',
        mentions: [participantJid],
      });
    }
  } catch (error) {
    console.error('Error handling bot command:', error);

    await sock.sendMessage(jid, {
      text: 'Ocorreu um erro ao processar o comando. Tenta novamente.',
      mentions: [participantJid],
    });
  } finally {
    await sock.sendPresenceUpdate('paused', jid);
  }
}
