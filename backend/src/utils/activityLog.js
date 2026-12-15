const fs = require('fs');
const path = require('path');

const LOG_PATH = path.join(__dirname, '..', '..', 'data', 'activity.log.json');

function ensureLog() {
  const dir = path.dirname(LOG_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(LOG_PATH)) fs.writeFileSync(LOG_PATH, '[]', 'utf8');
}

function readLogs() {
  ensureLog();
  try {
    const raw = fs.readFileSync(LOG_PATH, 'utf8');
    const data = JSON.parse(raw || '[]');
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function writeLogs(logs) {
  ensureLog();
  fs.writeFileSync(LOG_PATH, JSON.stringify(logs.slice(-1000), null, 2), 'utf8');
}

function addLog(entry) {
  const logs = readLogs();
  logs.unshift({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
    timestamp: new Date().toISOString(),
    ...entry,
  });
  writeLogs(logs);
}

module.exports = { addLog, readLogs };
