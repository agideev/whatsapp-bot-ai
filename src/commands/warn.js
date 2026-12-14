import { findParticipant, isAdmin } from '../whatsapp/participants.js';
import { normalizeJid } from '../utils/jid.js';
import { addWarning, clearWarnings } from '../services/warnings.js';
import { MAX_WARNINGS } from '../config.js';

export async function handleWarnCommand({ sock, jid, message, text, participantJid }) {
  const contextInfo = message.message.extendedTextMessage?.contextInfo;
  const mentionedJids = contextInfo?.mentionedJid || [];

  if (mentionedJids.length === 0) {
    await sock.sendMessage(jid, {
      text: 'Uso: !avisar @utilizador [motivo]',
    });
    return;
  }

  // Remove o comando e as menções @<número> para isolar o motivo.
  const reason = text
    .replace(/^!avisar(?:\s+|$)/i, '')
    .replace(/@\d+/g, '')
    .trim();

  try {
    const metadata = await sock.groupMetadata(jid);
    const participants = metadata.participants;

    const sender = findParticipant(participants, participantJid);

    if (!sender || !isAdmin(sender)) {
      await sock.sendMessage(jid, {
        text: '⛔ Apenas administradores podem usar este comando.',
      });
      return;
    }

    const bot = findParticipant(participants, [
      sock.user?.id,
      sock.user?.lid,
    ]);

    if (!bot || !isAdmin(bot)) {
      await sock.sendMessage(jid, {
        text: 'Não tenho permissões de administrador neste grupo.',
      });
      return;
    }

    const targetJid = mentionedJids[0];
    const target = findParticipant(participants, targetJid);

    if (!target) {
      await sock.sendMessage(jid, {
        text: 'Não consegui identificar o participante mencionado.',
      });
      return;
    }

    if (target === bot) {
      await sock.sendMessage(jid, {
        text: 'Não posso advertir a mim próprio.',
      });
      return;
    }

    const targetId = normalizeJid(target.id);

    const list = addWarning(jid, targetId, {
      reason: reason || null,
      by: normalizeJid(participantJid),
      at: Date.now(),
    });

    const count = list.length;
    const shortId = target.id.split('@')[0];

    // Limite atingido → remover e limpar advertências.
    if (count >= MAX_WARNINGS) {
      try {
        await sock.groupParticipantsUpdate(jid, [target.id], 'remove');

        clearWarnings(jid, targetId);

        await sock.sendMessage(jid, {
          text: [
            `🚫 @${shortId} atingiu ${MAX_WARNINGS}/${MAX_WARNINGS} advertências e foi removido do grupo.`,
            reason ? `Último motivo: ${reason}` : null,
          ]
            .filter(Boolean)
            .join('\n'),
          mentions: [target.id],
        });
      } catch (error) {
        console.error('Erro ao remover participante após advertências:', error);

        await sock.sendMessage(jid, {
          text:
            `⚠️ @${shortId} atingiu ${MAX_WARNINGS}/${MAX_WARNINGS} advertências, ` +
            `mas não consegui removê-lo. Verifica as permissões do bot.`,
          mentions: [target.id],
        });
      }

      return;
    }

    // Ainda dentro do limite → aviso x/3.
    const lines = [
      `⚠️ @${shortId} foi advertido (${count}/${MAX_WARNINGS}).`,
    ];

    if (reason) {
      lines.push(`Motivo: ${reason}`);
    }

    await sock.sendMessage(jid, {
      text: lines.join('\n'),
      mentions: [target.id],
    });
  } catch (error) {
    console.error('Erro ao advertir participante:', error);

    await sock.sendMessage(jid, {
      text: 'Não foi possível advertir o participante.',
    });
  }
}
