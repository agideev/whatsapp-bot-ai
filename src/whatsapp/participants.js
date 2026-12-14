import { normalizeJid } from '../utils/jid.js';

export function findParticipant(participants, identifiers) {
  const ids = (Array.isArray(identifiers) ? identifiers : [identifiers])
    .filter(Boolean)
    .map(normalizeJid);

  return participants.find((participant) => {
    const participantIds = [
      participant.id,
      participant.phoneNumber,
      participant.lid,
    ]
      .filter(Boolean)
      .map(normalizeJid);

    return participantIds.some((id) => ids.includes(id));
  });
}

export function isAdmin(participant) {
  return Boolean(participant) &&
    ['admin', 'superadmin'].includes(participant.admin);
}
