import { MAX_HISTORY } from '../config.js';

const chatHistories = new Map();

export function getHistory(key) {
  if (!chatHistories.has(key)) {
    chatHistories.set(key, []);
  }
  return chatHistories.get(key);
}

export function pushMessage(key, message) {
  const history = getHistory(key);
  history.push(message);

  if (history.length > MAX_HISTORY) {
    history.splice(0, history.length - MAX_HISTORY);
  }
}
