const warnings = new Map();

function key(jid, userJid) {
  return `${jid}:${userJid}`;
}

export function addWarning(jid, userJid, warning) {
  const k = key(jid, userJid);

  if (!warnings.has(k)) {
    warnings.set(k, []);
  }

  const list = warnings.get(k);
  list.push(warning);

  return list;
}

export function getWarnings(jid, userJid) {
  return warnings.get(key(jid, userJid)) || [];
}

export function clearWarnings(jid, userJid) {
  warnings.delete(key(jid, userJid));
}
