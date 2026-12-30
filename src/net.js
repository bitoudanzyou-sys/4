// ===== 通信: サーバーは持たず、公開MQTT中継所を複数同時に使う(1つでも生きていれば遊べる) =====
let BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
try { const o = localStorage.getItem('gl_brokers'); if (o) BROKERS = JSON.parse(o); } catch (e) {}
const TE = new TextEncoder(), TD = new TextDecoder();
const cat = (...a) => { const r = new Uint8Array(a.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of a) { r.set(x, i); i += x.length; } return r; };
const mstr = s => { const b = TE.encode(s); return cat([b.length >> 8, b.length & 255], b); };
const mpkt = (h, b) => { const l = []; let n = b.length; do { let d = n % 128; n = n >> 7; if (n) d |= 128; l.push(d); } while (n); return cat([h], l, b); };

class Mqtt { // MQTT 3.1.1 の必要最小限(QoS0)
  constructor(url, sub, onmsg, onup) { Object.assign(this, { url, sub, onmsg, onup, up: false, tries: 0, dead: false }); this.open(); }
  open() {
    if (this.dead) return; clearTimeout(this.rt); let ws; this.buf = new Uint8Array(0);
    try { ws = this.ws = new WebSocket(this.url, 'mqtt'); } catch (e) { return this.again(); }
    ws.binaryType = 'arraybuffer';
    this.ot = setTimeout(() => { if (!this.up) ws.close(); }, 9000);
    ws.onopen = () => ws.send(mpkt(0x10, cat(mstr('MQTT'), [4, 2, 0, 40], mstr('gl' + Math.random().toString(36).slice(2, 14)))));
    ws.onmessage = e => { if (ws === this.ws) { this.last = Date.now(); this.feed(new Uint8Array(e.data)); } };
    ws.onclose = () => { if (ws !== this.ws) return; const w = this.up; this.up = false; clearInterval(this.pt); clearTimeout(this.ot); if (w) this.onup(); this.again(); };
    ws.onerror = () => {};
  }
  again() { if (!this.dead) { clearTimeout(this.rt); this.rt = setTimeout(() => this.open(), Math.min(15000, 800 * 2 ** this.tries++)); } }
  kick() { // スリープ復帰時など。死んだ接続を待たずに張りなおす
    if (this.dead) return; if (this.up && this.ws.readyState == 1 && Date.now() - this.last < 30000) return;
    if (this.ws && this.ws.readyState == 0) return; const w = this.ws; this.ws = null; this.up = false; clearInterval(this.pt); clearTimeout(this.ot); if (w) w.close(); this.tries = 0; this.open();
  }
  feed(d) {
    let b = cat(this.buf, d);
    for (;;) {
      if (b.length < 2) break; let i = 1, l = 0, m = 1, c;
      do { if (i >= b.length) { this.buf = b; return; } c = b[i++]; l += (c & 127) * m; m *= 128; } while (c & 128);
      if (b.length < i + l) break; this.pkt(b[0], b.slice(i, i + l)); b = b.slice(i + l);
    } this.buf = b;
  }
  pkt(h, b) {
    const t = h >> 4;
    if (t == 2) { if (b[1]) return this.ws.close(); this.ws.send(mpkt(0x82, cat([0, 1], mstr(this.sub), [0]))); this.pt = setInterval(() => { if (Date.now() - this.last > 50000) return this.ws.close(); this.tx([0xC0, 0]); }, 18000); }
    if (t == 9) { this.up = true; this.tries = 0; clearTimeout(this.ot); this.onup(); }
    if (t == 3) { const n = b[0] << 8 | b[1]; this.onmsg(TD.decode(b.slice(2, 2 + n)), b.slice(2 + n + ((h & 6) ? 2 : 0)), !!(h & 1)); }
  }
  tx(b) { try { if (this.ws && this.ws.readyState == 1) this.ws.send(new Uint8Array(b)); } catch (e) {} }
  pub(t, b) { if (this.up) this.tx(mpkt(0x31, cat(mstr(t), b))); }
  close() { this.dead = true; clearInterval(this.pt); clearTimeout(this.rt); clearTimeout(this.ot); if (this.ws) this.ws.close(); }
}

class Room { // 全端末が同じ計算をする「ロックステップ」。親機がないので、誰のスマホが寝ても壊れない
  constructor(code, me, cb) { this.code = code; this.me = Object.assign({ j: Date.now(), n: 0, v: null, q: 0 }, me); this.cb = cb; this.peers = {}; this.st = null; this.rx = Promise.resolve(); this.tq = Promise.resolve(); this.lastS = 0; }
  async start() {
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', TE.encode('goshusho-life/8/' + this.code)));
    this.key = await crypto.subtle.importKey('raw', h.slice(0, 16), 'AES-GCM', false, ['encrypt', 'decrypt']);
    this.t = 'gsl8/' + [...h.slice(16, 28)].map(x => x.toString(16).padStart(2, '0')).join('') + '/';
    this.restore();
    this.b = BROKERS.map(u => new Mqtt(u, this.t + '#', (t, p, r) => { this.rx = this.rx.then(() => this.recv(t, p, r)).catch(() => {}); }, () => { this.hello(); if (this.st) this.sendState(true); this.cb(); }));
    this.wake();
  }
  wake() {
    this.hb = setInterval(() => { this.hello(); this.cb('tick'); }, 4000);
    this.vis = () => { if (!document.hidden) { (this.b || []).forEach(b => b.kick()); this.hello(); } };
    document.addEventListener('visibilitychange', this.vis); addEventListener('online', this.vis); addEventListener('pageshow', this.vis);
  }
  restore() { try { const s = JSON.parse(localStorage.getItem('gl8_room_' + this.code)); if (s && s.st && Date.now() - s.at < 864e5) { this.st = s.st; this.me.n = s.n; this.me.v = s.v; } } catch (e) {} }
  get up() { return this.b ? this.b.filter(b => b.up).length : 0; }
  send(t, o) { const s = TE.encode(JSON.stringify(o)); this.tq = this.tq.then(async () => { const iv = crypto.getRandomValues(new Uint8Array(12)); const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, s)); const p = cat(iv, c); this.b.forEach(b => b.pub(this.t + t, p)); }).catch(() => {}); }
  hello() { this.me.q = Math.max(Date.now(), this.me.q + 1); this.me.sn = this.st ? this.st.n : 0; this.send('p/' + this.me.id, this.me); }
  sendState(f) { if (!f && Date.now() - this.lastS < 1200) return; this.lastS = Date.now(); this.send('s', this.st); }
  save() { try { localStorage.setItem('gl8_room_' + this.code, JSON.stringify({ st: this.st, n: this.me.n, v: this.me.v, at: Date.now() })); } catch (e) {} }
  async recv(t, p, ret) {
    this.take(t.slice(this.t.length), JSON.parse(TD.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: p.slice(0, 12) }, this.key, p.slice(12)))), ret);
  }
  take(k, o, ret) { // 受け取った中身を反映する(k: s=ゲームの状態 / p/ID=参加者)
    if (k == 's') {
      if (!o || !Array.isArray(o.pl) || !(o.n > 0)) return; const c = this.st;
      if (!c || o.n > c.n || (o.n == c.n && JSON.stringify(o) < JSON.stringify(c))) { this.st = o; this.save(); this.cb('state'); this.step(); }
      else if (o.n < c.n) this.sendState();
    } else if (k.slice(0, 2) == 'p/' && o.id == k.slice(2) && o.id != this.me.id) {
      const q = this.peers[o.id]; if (q && q.q >= o.q) return; // 複数中継所からの重複・古い再送を捨てる
      if (!ret) o.at = Date.now(); else o.at = q ? q.at : 0;
      this.peers[o.id] = o; if (!q || !q.at) this.hello();
      if (this.st && !ret && (o.sn || 0) < this.st.n) this.sendState();
      this.cb('peer', o, q); this.step();
    }
  }
  online(id) { if (id == this.me.id) return true; const p = this.peers[id]; return !!p && Date.now() - p.at < 14000; }
  inputs() {
    const n = this.st.n, r = {}, all = [this.me, ...Object.values(this.peers)];
    for (const a of all) if (a.px && a.px.n == n) for (const id in a.px.m) if (!(id in r)) r[id] = a.px.m[id];
    for (const a of all) if (a.n == n) r[a.id] = a.v; return r;
  }
  step() {
    let moved = 0;
    for (let g = 0; g < 50 && this.st; g++) { const nd = need(this.st); if (!nd.length) break; const inp = this.inputs(); if (!nd.every(id => id in inp)) break; this.st = reduce(this.st, inp); moved = 1; }
    if (moved) { this.sendState(true); this.save(); this.cb('state'); } else this.cb();
  }
  submit(id, v) { const n = this.st.n; if (id == this.me.id) { this.me.n = n; this.me.v = v; } else { if (!this.me.px || this.me.px.n != n) this.me.px = { n, m: {} }; this.me.px.m[id] = v; } this.hello(); this.save(); this.step(); }
  begin(st) { this.st = st; this.sendState(true); this.save(); this.cb('state'); this.hello(); }
  lobby() { return [this.me, ...Object.values(this.peers).filter(p => this.online(p.id))].sort((a, b) => a.j - b.j || (a.id < b.id ? -1 : 1)); }
  leave() { clearInterval(this.hb); document.removeEventListener('visibilitychange', this.vis); removeEventListener('online', this.vis); removeEventListener('pageshow', this.vis); (this.b || []).forEach(b => b.close()); }
}
class LocalRoom { // 1台回し用。同じ画面から全員の入力を受ける
  constructor(cb) { this.local = true; this.cb = cb; this.inp = {}; this.me = { id: '' }; this.peers = {}; this.up = 1; }
  online() { return true; } inputs() { return this.inp; }
  save() { Saves.put(this.gid, this.st, this.inp); }
  submit(id, v) { this.inp[id] = v; const n = this.st.n; this.step(); if (this.st.n == n) this.save(); }
  step() { let moved = 0; for (let g = 0; g < 50; g++) { const nd = need(this.st); if (!nd.length || !nd.every(id => id in this.inp)) break; this.st = reduce(this.st, this.inp); this.inp = {}; moved = 1; } if (moved) this.save(); this.cb(moved ? 'state' : undefined); }
  begin(st) { this.gid = 'g' + Date.now().toString(36); this.st = st; this.inp = {}; this.save(); this.cb('state'); } leave() {}
}

// ===== Claudeのページの中での通信: 招待されてログインしている人どうしを、claude の room でつなぐ =====
// 自分の入力と状態を「いまの自分」として公開し合う。1人分は4KBまでなので、ゲームの状態は圧縮して最大6個の小部屋に分ける
const PART = 3400, b64 = u => { let r = ''; for (let i = 0; i < u.length; i += 8192) r += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(r); };
const pipe = async (u, T) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(T)).arrayBuffer());
class ClaudeRoom extends Room {
  constructor(code, me, cb, hub) { super(code, me, cb); this.hub = hub; this.rs = []; this.got = {}; this.gone = false; }
  get up() { return this.rs[0] && this.hub.connected() ? 1 : 0; }
  async start() { this.restore(); this.wake(); for (let i = 0; i < 7; i++) this.join(i); }
  async join(i) { // 0番=参加者、1〜6番=ゲームの状態
    if (this.gone) return;
    try {
      const r = await this.hub.join('gl8-' + this.code.toLowerCase() + '-' + i); if (this.gone) return r.leave(); this.rs[i] = r;
      const lost = e => { if (this.rs[i] !== r) return; this.rs[i] = null; if (!this.gone && e.code != 'not_permitted') setTimeout(() => this.join(i), 2000); this.cb(); };
      r.onPeers(c => { for (const p of [...c.joined, ...c.updated]) if (!p.sameTab && p.kind != 'agent') this.hear(i, p); }, lost);
      if (i) { if (this.st) this.sendState(true); } else { this.hello(); this.cb(); }
    } catch (e) { if (['not_permitted', 'not_granted', 'revoked'].includes(e && e.code)) { this.no = 1; this.cb(); } else setTimeout(() => this.join(i), 3000); }
  }
  hear(i, p) {
    const d = p.presence || {}; try {
      if (!i) { if (d.d && typeof d.d.id == 'string') this.take('p/' + d.d.id, JSON.parse(JSON.stringify(d.d))); return; }
      if (typeof d.z != 'string') return; const g = this.got[p.peer] = this.got[p.peer] || []; g[i - 1] = d;
      const h = g[0]; if (!h || !(h.c <= 6)) return; const a = []; for (let k = 0; k < h.c; k++) { if (!g[k] || g[k].t !== h.t) return; a.push(g[k].z); }
      if (g.done === h.t) return; g.done = h.t;
      this.rx = this.rx.then(async () => { let u = Uint8Array.from(atob(a.join('')), c => c.charCodeAt(0)); if (h.g) u = await pipe(u, new DecompressionStream('deflate')); this.take('s', JSON.parse(TD.decode(u))); }).catch(() => {});
    } catch (e) {}
  }
  send(t, o) {
    if (t != 's') { if (this.rs[0]) this.rs[0].presence({ d: JSON.parse(JSON.stringify(o)) }).catch(() => {}); return; }
    const j = TE.encode(JSON.stringify(o)), tag = o.n + '.' + Math.random().toString(36).slice(2, 8);
    this.tq = this.tq.then(async () => { const g = typeof CompressionStream == 'function' ? 1 : 0, z = b64(g ? await pipe(j, new CompressionStream('deflate')) : j), c = Math.ceil(z.length / PART); for (let k = 0; k < c && k < 6; k++) if (this.rs[k + 1]) this.rs[k + 1].presence({ z: z.slice(k * PART, (k + 1) * PART), t: tag, c, g }).catch(() => {}); }).catch(() => {});
  }
  leave() { this.gone = true; super.leave(); this.rs.forEach(r => r && r.leave().catch(() => {})); }
}
