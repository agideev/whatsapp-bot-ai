import { getGreeting } from '../utils/time.js';

export async function handleGreetingsCommand({ sock, jid }) {
  try {
    const metadata = await sock.groupMetadata(jid);
    const participants = metadata.participants;

    if (participants.length === 0) {
      await sock.sendMessage(jid, {
        text: 'Não há membros para saudar.',
      });
      return;
    }

    const greeting = getGreeting();
    const mentions = participants.map((p) => p.id);

    const text = [
      `${greeting}, pessoal! 👋`,
      '',
      ...participants.map((p) => `@${p.id.split('@')[0]}`),
    ].join('\n');

    await sock.sendMessage(jid, { text, mentions });
  } catch (error) {
    console.error('Erro ao enviar saudações:', error);

    await sock.sendMessage(jid, {
      text: 'Não foi possível enviar as saudações.',
    });
  }
}
