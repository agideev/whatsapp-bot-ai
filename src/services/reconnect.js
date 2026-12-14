import { INITIAL_RECONNECT_DELAY, MAX_RECONNECT_DELAY } from '../config.js';

let reconnectTimer = null;
let reconnectDelay = INITIAL_RECONNECT_DELAY;

export function scheduleReconnect(startBot) {
  if (reconnectTimer) return;

  const delay = reconnectDelay;

  console.log(`Nova tentativa de ligação em ${delay / 1000} segundos...`);

  reconnectDelay = Math.min(reconnectDelay * 2, MAX_RECONNECT_DELAY);

  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;

    startBot().catch((error) => {
      console.error('Erro ao reiniciar o bot:', error);
      scheduleReconnect(startBot);
    });
  }, delay);
}

export function resetReconnect() {
  reconnectDelay = INITIAL_RECONNECT_DELAY;

  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
}
