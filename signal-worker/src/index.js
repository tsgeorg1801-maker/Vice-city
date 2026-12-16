// Minimal PeerJS-compatible signalling server for Coastline Hustle (one Durable Object keeps every connected peer).
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' };
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (url.pathname === '/peerjs/peers') return env.HUB.get(env.HUB.idFromName('hub')).fetch(new Request(req.url.replace('/peerjs/peers', '/peers')));
    if (url.pathname === '/peerjs/id') return new Response(crypto.randomUUID().slice(0, 12), { headers: CORS });
    if (req.headers.get('Upgrade') !== 'websocket')
      return new Response(JSON.stringify({ name: 'Coastline signalling', description: 'PeerJS compatible', website: 'https://github.com/tsgeorg1801-maker/Vice-city' }), { headers: { ...CORS, 'content-type': 'application/json' } });
    return env.HUB.get(env.HUB.idFromName('hub')).fetch(req);
  },
};
export class Hub {
  constructor() { this.peers = new Map(); }
  async fetch(req) {
    const U = new URL(req.url);
    if (U.pathname === '/peers') return new Response(JSON.stringify({ peers: [...this.peers.keys()] }), { headers: { ...CORS, 'content-type': 'application/json' } });
    const id = U.searchParams.get('id');
    const pair = new WebSocketPair(), [client, server] = Object.values(pair);
    server.accept();
    if (!id || this.peers.has(id)) {
      server.send(JSON.stringify({ type: 'ID-TAKEN', payload: { msg: 'ID is taken' } }));
      server.close(1000, 'ID taken');
      return new Response(null, { status: 101, webSocket: client });
    }
    this.peers.set(id, server);
    server.send(JSON.stringify({ type: 'OPEN' }));
    server.addEventListener('message', (ev) => {
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      if (!m || m.type === 'HEARTBEAT') return;
      if (!['OFFER', 'ANSWER', 'CANDIDATE', 'LEAVE', 'EXPIRE', 'CONN', 'ACCEPT', 'DATA', 'CLOSE'].includes(m.type) || !m.dst) return;
      m.src = id;
      const t = this.peers.get(m.dst);
      if (t) { try { t.send(JSON.stringify(m)); } catch {} }
      else if (m.type === 'CONN' || m.type === 'OFFER') server.send(JSON.stringify({ type: 'EXPIRE', src: m.dst, dst: id }));
    });
    const bye = () => { if (this.peers.get(id) === server) { this.peers.delete(id); for (const t of this.peers.values()) { try { t.send(JSON.stringify({ type: 'GONE', src: id })); } catch {} } } };
    server.addEventListener('close', bye);
    server.addEventListener('error', bye);
    return new Response(null, { status: 101, webSocket: client });
  }
}
