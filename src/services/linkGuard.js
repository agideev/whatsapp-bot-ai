const LINK_REGEX =
  /(?:https?:\/\/[^\s]+)|(?:www\.[^\s]+)|(?<!@)\b[a-z0-9-]+\.(?:com|net|org|pt|br|io|dev|app|xyz|info|biz|me|tv|co|uk|us|fr|es|de|it|nl|ru|jp|cn|au|ca|in|za|ao|mz)(?:\/[^\s]*)?/i;

function containsLink(text) {
  return LINK_REGEX.test(text);
}

function normalizeJid(jid) {
  if (!jid) return null;

  return jid.replace(/:\d+(?=@)/, '');
}

async function getGroupParticipant(sock, jid, participantJid) {
  const metadata = await sock.groupMetadata(jid);
  const targetJid = normalizeJid(participantJid);

  return metadata.participants.find((participant) => {
    const identifiers = [
      participant.id,
      participant.phoneNumber,
      participant.lid,
    ];

    return identifiers.some(
      (id) => normalizeJid(id) === targetJid
    );
  });
}

async function isGroupAdmin(sock, jid, participantJid) {
  const participant = await getGroupParticipant(
    sock,
    jid,
    participantJid
  );

  return (
    participant?.admin === 'admin' ||
    participant?.admin === 'superadmin' ||
    participant?.isAdmin === true ||
    participant?.isSuperAdmin === true
  );
}

async function isBotAdmin(sock, jid) {
  const botJid = normalizeJid(sock.user?.id);
  const botLid = normalizeJid(sock.user?.lid);

  const botIds = [botJid, botLid].filter(Boolean);
  const metadata = await sock.groupMetadata(jid);

  const bot = metadata.participants.find((participant) => {
    const identifiers = [
      participant.id,
      participant.phoneNumber,
      participant.lid,
    ];

    return identifiers.some((id) =>
      botIds.includes(normalizeJid(id))
    );
  });

  return (
    bot?.admin === 'admin' ||
    bot?.admin === 'superadmin' ||
    bot?.isAdmin === true ||
    bot?.isSuperAdmin === true
  );
}

export async function handleLinkGuard({
  sock,
  jid,
  message,
  text,
  participantJid,
}) {
  if (!jid?.endsWith('@g.us') || !containsLink(text)) {
    return false;
  }

  if (!message?.key?.id || !participantJid) {
    console.error('Missing message key or participant JID.');
    return false;
  }

  try {
    const senderIsAdmin = await isGroupAdmin(
      sock,
      jid,
      participantJid
    );

    if (senderIsAdmin) {
      return false;
    }

    const botIsAdmin = await isBotAdmin(sock, jid);

    if (!botIsAdmin) {
      console.error(
        'Cannot delete link: bot is not a group administrator.'
      );
      return false;
    }
  } catch (error) {
    console.error('Error checking group permissions:', error);
    return false;
  }

  try {
    console.log('Attempting to delete message:', {
      group: jid,
      messageId: message.key.id,
      participant: message.key.participant,
    });

    await sock.sendMessage(jid, {
      delete: message.key,
    });

    console.log('Link deletion request sent successfully.');
  } catch (error) {
    console.error('Failed to delete message containing link:', error);
    return false;
  }

  try {
    await sock.sendMessage(jid, {
      text: `⚠️ @${participantJid.split('@')[0]}, links não são permitidos neste grupo. A tua mensagem foi removida.`,
      mentions: [participantJid],
    });
  } catch (error) {
    console.error('Failed to send link warning:', error);
  }

  return true;
}
