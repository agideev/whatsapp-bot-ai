import { isAdmin } from '../whatsapp/participants.js';

export async function handleAdminsCommand({ sock, jid }) {
  try {
    const metadata = await sock.groupMetadata(jid);
    const admins = metadata.participants.filter(isAdmin);

    if (admins.length === 0) {
      await sock.sendMessage(jid, {
        text: 'Este grupo não tem administradores registados.',
      });
      return;
    }

    const mentions = admins.map((admin) => admin.id);

    const lines = admins.map((admin) => {
      const label = admin.admin === 'superadmin' ? ' (superadmin)' : '';
      return `• @${admin.id.split('@')[0]}${label}`;
    });

    const text = [
      '👑 *Administradores do grupo*',
      '',
      ...lines,
    ].join('\n');

    await sock.sendMessage(jid, { text, mentions });
  } catch (error) {
    console.error('Erro ao listar administradores:', error);

    await sock.sendMessage(jid, {
      text: 'Não foi possível obter a lista de administradores.',
    });
  }
}
