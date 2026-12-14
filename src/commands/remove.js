import { findParticipant, isAdmin } from '../whatsapp/participants.js';

export async function handleRemoveCommand({ sock, jid, message, participantJid }) {
  const contextInfo = message.message.extendedTextMessage?.contextInfo;
  const mentionedJids = contextInfo?.mentionedJid || [];

  if (mentionedJids.length === 0) {
    await sock.sendMessage(jid, {
      text: 'Uso: !remover @utilizador',
    });
    return;
  }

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

    console.log('Bot JID:', sock.user?.id);
    console.log('Bot admin status:', bot?.admin);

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
        text: 'Não posso remover a mim próprio.',
      });
      return;
    }

    await sock.groupParticipantsUpdate(jid, [target.id], 'remove');

    await sock.sendMessage(jid, {
      text: '✅ Pedido de remoção executado.',
    });
  } catch (error) {
    console.error('Erro ao remover participante:', error);

    await sock.sendMessage(jid, {
      text: 'Não foi possível remover o participante. Verifica as permissões e tenta novamente.',
    });
  }
}
