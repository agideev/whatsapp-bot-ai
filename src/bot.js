import {
  makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestWaWebVersion,
} from '@whiskeysockets/baileys';
import pino from 'pino';
import 'dotenv/config';


import { AUTH_FOLDER } from './config.js';
import { extractMessageText } from './utils/message.js';
import { handleQr } from './services/qrcode.js';
import { scheduleReconnect, resetReconnect } from './services/reconnect.js';
import { routeCommand } from './commands/router.js';
import { handleLinkGuard } from './services/linkGuard.js';

export async function startBot() {
  try {
    console.log('A preparar a ligação ao WhatsApp...');

    const { state, saveCreds } = await useMultiFileAuthState(AUTH_FOLDER);

    const { version } = await fetchLatestWaWebVersion({}).catch((err) => {
    console.warn(
      'Não foi possível obter a versão mais recente do WhatsApp Web. ' +
      'A usar a versão padrão do Baileys.',
      err?.message ?? err
    );
    return { version: undefined };
  });

    console.log(`Versão do WhatsApp Web: ${version.join('.')}`);

    const sock = makeWASocket({
      version,
      auth: state,
      logger: pino({ level: 'silent' }),
      markOnlineOnConnect: false,
      keepAliveIntervalMs: 15000, // 15s (padrão: 30s)
      connectTimeoutMs: 60000,    // 60s (padrão: 20s)
      defaultQueryTimeoutMs: 60000, // 60s (padrão: 60s)
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        await handleQr(qr);
      }

      if (connection === 'connecting') {
        console.log('A ligar ao WhatsApp...');
      }

      if (connection === 'open') {
        resetReconnect();
        console.log('✅ Bot conectado ao WhatsApp!');
        console.log('🤖 O bot está online e pronto.');
      }

      if (connection === 'close') {
        const error = lastDisconnect?.error;

        const statusCode =
          error?.output?.statusCode ?? error?.data?.statusCode;

        console.error('\n❌ Ligação encerrada.');
        console.error('Código:', statusCode ?? 'desconhecido');
        console.error(
          'Detalhe:',
          error?.message ?? error ?? 'Sem detalhes'
        );

        if (statusCode === DisconnectReason.loggedOut) {
          console.error('A sessão foi terminada no WhatsApp.');
          console.error('Volta a autenticar o dispositivo.');
          return;
        }

        scheduleReconnect(startBot);
      }
    });

    sock.ev.on('messages.upsert', async ({ messages, type }) => {
      if (type !== 'notify') return;

      for (const message of messages) {
        let jid;

        try {
          if (!message.message || message.key.fromMe) continue;

          jid = message.key.remoteJid;

          if (!jid || !jid.endsWith('@g.us')) continue;

          const text = extractMessageText(message)?.trim();
          if (!text) continue;

          const participantJid =
            message.key.participant || message.participant;

          if (!participantJid) continue;

          const linkHandled = await handleLinkGuard({
            sock,
            jid,
            message,
            text,
            participantJid,
          });

          if (linkHandled) continue;

          await routeCommand({
            sock,
            jid,
            message,
            text,
            participantJid,
          });

        } catch (error) {
          console.error('Erro ao processar mensagem:', error);

          if (jid) {
            await sock.sendPresenceUpdate('paused', jid).catch(() => {});
          }
        }
      }
    });
  } catch (error) {
    console.error('Erro ao iniciar o bot:', error.message ?? error);
    scheduleReconnect(startBot);
  }
}
