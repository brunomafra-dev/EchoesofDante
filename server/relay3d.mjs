import { WebSocketServer, WebSocket } from 'ws';

// Rooms of the new 3D (3d.html): up to four players share a room code and see each other move, fight and wear their
// equipment, each one rendered by the other's own game. The relay only forwards what it receives, after checking its
// shape; progress, missions and backpacks stay on each player's device. It lives beside the 2D rooms (relay.mjs,
// protocol 16) on its own path and never touches them.
const CLASSES = new Set(['warrior', 'hunter', 'astral', 'xenobinder']);
const BIOMES = new Set(['camp', 'domain', 'dunes', 'frost', 'caldera', 'springs', 'valley']);
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MAX = 4, RATE = 80;
// a keeper that stops answering this long loses the region (a hidden tab says so at once, with 'away')
const STALE = Number(process.env.COOP3D_STALE) || 5000;
// how far from its region's centre a player, a creature or a fight can be: the region and, in the continuous world
// (3d.html?mundo), the trails out of it up to where the next region begins (the Profundezas to the Siroco is ~300 m)
const SPAN = 400;
const num = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0;
const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';

// what a player shows: name, class, look and the tier worn on each part (no backpack, no progress)
function cleanProfile(p) {
  if (!p || typeof p !== 'object' || !CLASSES.has(p.cls)) return null;
  const name = str(p.name, 24).trim() || 'Explorador';
  const look = p.look && typeof p.look === 'object' ? p.look : {};
  const keep = {};
  for (const k of ['sex', 'hair', 'brows', 'outfit', 'weapon', 'tint', 'garb']) if (typeof look[k] === 'string') keep[k] = look[k].slice(0, 32);
  for (const k of ['skin', 'hairColor', 'cloth']) if (Number.isInteger(look[k])) keep[k] = Math.max(0, Math.min(20, look[k]));
  if (typeof look.helmet === 'boolean') keep.helmet = look.helmet;
  const armour = {};
  for (const k of ['helmet', 'torso', 'legs', 'boots', 'gloves', 'accessory']) if ([1, 2, 3].includes(p.armour?.[k])) armour[k] = p.armour[k];
  return { name, cls: p.cls, look: keep, armour, pet: str(p.pet, 16), level: Math.round(num(p.level, 1, 10)) || 1 };
}
// one moment of a player: place, facing, animation, region and life
function cleanState(s) {
  if (!s || typeof s !== 'object' || !BIOMES.has(s.b)) return null;
  const out = { x: num(s.x, -SPAN, SPAN), z: num(s.z, -SPAN, SPAN), h: num(s.h, -100, 100), a: str(s.a, 24), b: s.b, hp: num(s.hp, 0, 1), t: num(s.t, 0, 1e12) };
  // the tamer's beast, drawn beside its owner on the other screens
  if (s.p && typeof s.p === 'object') out.p = { x: num(s.p.x, -SPAN, SPAN), z: num(s.p.z, -SPAN, SPAN), h: num(s.p.h, -100, 100), y: num(s.p.y, 0, 4), a: str(s.p.a, 12) };
  return out;
}
// a moment worth seeing on the other screens: an attack, a skill, a hit, a fall
function cleanEvent(e) {
  if (!e || typeof e !== 'object') return null;
  const kind = str(e.k, 16);
  if (!['attack', 'skill', 'dash', 'down', 'up', 'emote', 'shot', 'slash', 'beam', 'field', 'twist', 'pet'].includes(kind)) return null;
  // shots carry height, kind, speed and life; fields their element and delay; the whirl its radius and length
  const out = { k: kind, x: num(e.x, -SPAN, SPAN), z: num(e.z, -SPAN, SPAN), h: num(e.h, -100, 100) };
  if (typeof e.y === 'number') out.y = num(e.y, 0, 4);
  if (typeof e.w === 'string') out.w = str(e.w, 12);
  if (typeof e.r === 'number') out.r = num(e.r, 0, 10);
  if (typeof e.v === 'number') out.v = num(e.v, 0, 60);
  if (typeof e.l === 'number') out.l = num(e.l, 0, 3);
  return out;
}

// shared creatures, from the keeper of a region: moments, who they are (complete list) and events
const rows = (v, n) => Array.isArray(v) ? v.slice(0, n) : [];
function cleanMobs(m) {
  if (!m || typeof m !== 'object') return null;
  const out = { l: rows(m.l, 90).filter(Array.isArray).map(r => [num(r[0], 0, 1e6), num(r[1], -SPAN, SPAN), num(r[2], -SPAN, SPAN), num(r[3], -100, 100), num(r[4], 0, 3), num(r[5], 0, 1e5), num(r[6], 0, 15)]) };
  if (Array.isArray(m.d)) out.d = rows(m.d, 90).filter(Array.isArray).map(r => [num(r[0], 0, 1e6), str(r[1], 20), num(r[2], -1, 999), num(r[3], -SPAN, SPAN), num(r[4], -SPAN, SPAN)]);
  const e = rows(m.e, 24).filter(x => x && typeof x === 'object' && (x.k === 'wind' || x.k === 'die')).map(x => x.k === 'die' ? { k: 'die', i: num(x.i, 0, 1e6) }
    : { k: 'wind', i: num(x.i, 0, 1e6), m: num(x.m, 0, 20), x: num(x.x, -SPAN, SPAN), z: num(x.z, -SPAN, SPAN), h: num(x.h, -100, 100), g: num(x.g, 0, 20), t: rows(x.t, 24).map(v => num(v, -SPAN, SPAN)) });
  if (e.length) out.e = e;
  return out;
}
// what the other players ask of the keeper: a hit that landed, the guardian to wake, residents around a discovery
function cleanAsk(a) {
  return rows(a, 24).filter(x => x && typeof x === 'object' && ['hit', 'boss', 'spawn'].includes(x.k)).map(x => ({ k: x.k, i: num(x.i, 0, 1e6), d: num(x.d, 0, 600),
    x: num(x.x, -SPAN, SPAN), z: num(x.z, -SPAN, SPAN), p: num(x.p, 0, 20), q: x.q ? 1 : 0, s: num(x.s, 0, 5), w: str(x.w, 20) }));
}

export function attachCoop3d(server, { path = '/coop3d' } = {}) {
  const rooms = new Map();
  let nextId = 1;
  // the same allowed origins as the 2D rooms (COOP_ORIGINS on the room service)
  const origins = (process.env.COOP_ORIGINS ?? '').split(',').filter(Boolean);
  const wss = new WebSocketServer({ noServer: true, maxPayload: 16384, perMessageDeflate: false,
    verifyClient: ({ origin }, done) => done(!origins.length || origins.includes(origin)) });
  const upgrade = (request, socket, head) => {
    let pathname; try { pathname = new URL(request.url, 'http://localhost').pathname; } catch { return; }
    if (pathname !== path) return;
    wss.handleUpgrade(request, socket, head, ws => wss.emit('connection', ws, request));
  };
  server.on('upgrade', upgrade);
  const send = (ws, m) => { if (ws?.readyState === WebSocket.OPEN && ws.bufferedAmount < 262144) ws.send(JSON.stringify(m)); };
  const others = (room, me) => [...room.members.values()].filter(m => m !== me);
  const roster = room => [...room.members.values()].map(m => ({ id: m.id, profile: m.profile }));
  const newCode = () => { for (;;) { let c = ''; for (let i = 0; i < 4; i++) c += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]; if (!rooms.has(c)) return c; } };
  function leave(me) {
    const room = rooms.get(me.room); if (!room) return;
    room.members.delete(me.id); me.room = undefined;
    if (!room.members.size) { rooms.delete(room.code); return; }
    for (const o of room.members.values()) send(o.ws, { type: 'left', id: me.id });
    keepers(room);
  }
  // one keeper per region: it stays while it is there and answering; otherwise whoever has been there longest takes over
  function keepers(room) {
    const now = Date.now(), fit = (m, b) => m && m.v >= 2 && m.b === b && now - m.seen < STALE;
    for (const b of BIOMES) {
      const cur = room.keepers[b] ?? '';
      if (fit(room.members.get(cur), b)) continue;
      const next = [...room.members.values()].filter(m => fit(m, b)).sort((x, y) => x.since - y.since)[0]?.id ?? '';
      if (next === cur) continue;
      room.keepers[b] = next;
      // COOP3D_LOG=1: why a region changed keeper (diagnosis of rooms)
      if (process.env.COOP3D_LOG) { const o = room.members.get(cur); console.log(`[coop3d] ${room.code} ${b}: ${cur || '-'} -> ${next || '-'}`, o ? `(antigo: regiao ${o.b}, sem estado ha ${now - o.seen} ms)` : '(antigo saiu)'); }
      for (const o of room.members.values()) send(o.ws, { type: 'keeper', b, id: next });
    }
  }
  const watch = setInterval(() => { for (const room of rooms.values()) keepers(room); }, 1000); watch.unref?.();
  wss.on('connection', ws => {
    const me = { id: String(nextId++), ws, profile: null, room: undefined, window: 0, count: 0, v: 1, b: '', seen: 0, since: 0 };
    ws.on('message', data => {
      // a small budget per second keeps one client from flooding the room
      const now = Date.now(); if (now - me.window > 1000) { me.window = now; me.count = 0; } if (++me.count > RATE) return;
      let m; try { m = JSON.parse(String(data)); } catch { return; }
      if (!m || typeof m !== 'object') return;
      if (m.type === 'host' || m.type === 'join') {
        const profile = cleanProfile(m.profile); if (!profile) return send(ws, { type: 'error', message: 'Personagem inválido para a sala.' });
        if (me.room) leave(me);
        let room;
        if (m.type === 'host') { room = { code: newCode(), members: new Map(), keepers: {} }; rooms.set(room.code, room); }
        else {
          room = rooms.get(str(m.code, 8).toUpperCase());
          if (!room) return send(ws, { type: 'error', message: 'Sala não encontrada. Confira o código.' });
          if (room.members.size >= MAX) return send(ws, { type: 'error', message: 'A sala já tem quatro exploradores.' });
        }
        me.profile = profile; me.room = room.code; me.v = num(m.v, 1, 99) || 1; me.b = ''; room.members.set(me.id, me);
        send(ws, { type: 'room', code: room.code, id: me.id, members: roster(room), keepers: room.keepers });
        for (const o of others(room, me)) send(o.ws, { type: 'joined', id: me.id, profile });
        return;
      }
      const room = rooms.get(me.room); if (!room) return;
      if (m.type === 'profile') { const p = cleanProfile(m.profile); if (!p) return; me.profile = p; for (const o of others(room, me)) send(o.ws, { type: 'profile', id: me.id, profile: p }); }
      else if (m.type === 'state') {
        const s = cleanState(m.s); if (!s) return;
        // back from another region or from a sleeping tab: the time in the region starts again
        if (me.b !== s.b || now - me.seen > STALE) { me.b = s.b; me.since = now; me.seen = now; keepers(room); }
        me.seen = now;
        for (const o of others(room, me)) send(o.ws, { type: 'state', id: me.id, s });
      }
      else if (m.type === 'mobs') { if (room.keepers[me.b] !== me.id) return; const x = cleanMobs(m.m); if (x) for (const o of others(room, me)) if (o.b === me.b) send(o.ws, { type: 'mobs', id: me.id, m: x }); }
      else if (m.type === 'ask') { const k = room.members.get(room.keepers[me.b]); if (!k || k === me) return; const a = cleanAsk(m.a); if (a.length) send(k.ws, { type: 'ask', id: me.id, a }); }
      else if (m.type === 'event') { const e = cleanEvent(m.e); if (e) for (const o of others(room, me)) send(o.ws, { type: 'event', id: me.id, e }); }
      else if (m.type === 'away') { me.seen = 0; keepers(room); }
      else if (m.type === 'leave') leave(me);
    });
    ws.on('close', () => leave(me));
    ws.on('error', () => leave(me));
  });
  return {
    status: () => ({ service: 'Dante 3D rooms', rooms: rooms.size, players: [...rooms.values()].reduce((n, r) => n + r.members.size, 0), capacity: MAX, creatures: 'shared' }),
    close: () => { clearInterval(watch); server.off('upgrade', upgrade); wss.close(); },
  };
}
