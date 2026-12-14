export function normalizeJid(jid = '') {
  if (!jid) return '';

  const [user, server] = jid.split('@');

  if (!server) {
    return user.split(':')[0];
  }

  return `${user.split(':')[0]}@${server}`;
}
