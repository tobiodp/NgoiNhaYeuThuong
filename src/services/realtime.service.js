import { MANAGER_ROLES, VALIDATION_LIMITS } from '../constants/index.js';

const staffClients = new Set();
const studentClients = new Map();
const anonClients = new Map();
const activeResponses = new Set();

function initSseResponse(res) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no'
  });
  if (typeof res.flushHeaders === 'function') {
    res.flushHeaders();
  }
  writeEvent(res, 'connected', { ok: true, at: new Date().toISOString() });
}

function writeEvent(res, eventName, payload) {
  if (!res || res.writableEnded || res.destroyed) return false;
  try {
    res.write(`event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`);
    return true;
  } catch {
    return false;
  }
}

function startHeartbeat(res) {
  const timer = setInterval(() => {
    if (res.writableEnded || res.destroyed) {
      clearInterval(timer);
      return;
    }
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(timer);
    }
  }, 25000);
  if (typeof timer.unref === 'function') {
    timer.unref();
  }
  return timer;
}

function addMapClient(map, key, res) {
  let set = map.get(key);
  if (!set) {
    set = new Set();
    map.set(key, set);
  }
  set.add(res);
}

function removeMapClient(map, key, res) {
  const set = map.get(key);
  if (!set) return;
  set.delete(res);
  if (set.size === 0) {
    map.delete(key);
  }
}

export const realtimeService = {
  subscribeStaff(req, res, staffUser) {
    initSseResponse(res);
    const client = {
      res,
      userId: staffUser.id,
      role: staffUser.role
    };
    staffClients.add(client);
    activeResponses.add(res);
    const heartbeat = startHeartbeat(res);

    req.on('close', () => {
      clearInterval(heartbeat);
      staffClients.delete(client);
      activeResponses.delete(res);
    });
  },

  subscribeStudent(req, res, studentUser) {
    initSseResponse(res);
    const studentId = studentUser.id;
    addMapClient(studentClients, studentId, res);
    activeResponses.add(res);
    const heartbeat = startHeartbeat(res);

    req.on('close', () => {
      clearInterval(heartbeat);
      removeMapClient(studentClients, studentId, res);
      activeResponses.delete(res);
    });
  },

  subscribeAnon(req, res, secretHashes) {
    initSseResponse(res);
    const uniqueHashes = [...new Set((secretHashes || []).filter(Boolean))].slice(
      0,
      VALIDATION_LIMITS.DEVICE_INBOX_MAX_CODES
    );

    for (const hash of uniqueHashes) {
      addMapClient(anonClients, hash, res);
    }
    activeResponses.add(res);
    const heartbeat = startHeartbeat(res);

    req.on('close', () => {
      clearInterval(heartbeat);
      for (const hash of uniqueHashes) {
        removeMapClient(anonClients, hash, res);
      }
      activeResponses.delete(res);
    });
  },

  notifyStaff(payload) {
    const safePayload = {
      ...payload,
      at: new Date().toISOString()
    };
    for (const client of staffClients) {
      const canSee =
        MANAGER_ROLES.includes(client.role) ||
        safePayload.assignedTo === undefined ||
        safePayload.assignedTo === null ||
        safePayload.assignedTo === client.userId;

      if (!canSee) continue;
      if (!writeEvent(client.res, 'update', safePayload)) {
        staffClients.delete(client);
      }
    }
  },

  notifyStudent(studentId, payload) {
    if (!studentId) return;
    const set = studentClients.get(studentId);
    if (!set) return;
    const safePayload = {
      ...payload,
      at: new Date().toISOString()
    };
    for (const res of set) {
      if (!writeEvent(res, 'update', safePayload)) {
        removeMapClient(studentClients, studentId, res);
      }
    }
  },

  notifyAnon(secretCodeHash, payload) {
    if (!secretCodeHash) return;
    const set = anonClients.get(secretCodeHash);
    if (!set) return;
    const safePayload = {
      ...payload,
      at: new Date().toISOString()
    };
    for (const res of set) {
      if (!writeEvent(res, 'update', safePayload)) {
        removeMapClient(anonClients, secretCodeHash, res);
      }
    }
  },

  closeAll() {
    for (const res of activeResponses) {
      try {
        res.end();
      } catch {}
    }
    staffClients.clear();
    studentClients.clear();
    anonClients.clear();
    activeResponses.clear();
  }
};
