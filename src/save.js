// ===== セーブ: 端末(localStorage)と、Claudeのページなら本人専用のクラウド領域の両方に自動保存 =====
const Saves = {
  all: {}, dead: {}, col: null, cloud: window.claude ? 'wait' : 'none', local: true, q: new Set(), busy: false, at: 0, ui: () => {},
  start(ui) {
    this.ui = ui; try { this.all = JSON.parse(localStorage.getItem('gl_saves')) || {}; } catch (e) {}
    try { const o = JSON.parse(localStorage.getItem('gl3_local')); if (o && o.st) { if (o.st.ph != 'end') this.put('old' + o.at, migrate(o.st), {}, o.at); localStorage.removeItem('gl3_local'); } } catch (e) {} // 前の版の続き
    if (this.cloud == 'wait') { const t = setTimeout(() => { if (this.cloud == 'wait') { this.cloud = 'slow'; ui(); } }, 10000); this.connect().catch(() => { this.cloud = 'none'; }).finally(() => { clearTimeout(t); ui(); }); }
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.flush(); }); addEventListener('pagehide', () => this.flush());
  },
  async connect() {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); const id = db && user && await user.id(); if (!id) { this.cloud = 'none'; return; }
    const col = db.collection('data/users/' + id), snap = await col.get(); this.col = col;
    for (const d of snap.docs) { const b = d.data(), m = this.all[d.id]; if (b && b.json && !this.dead[d.id] && (!m || b.at > m.at)) this.all[d.id] = Object.assign({}, b); }
    this.cloud = 'ok'; for (const k in this.all) { const c = snap.docs.find(d => d.id == k); if (!c || c.data().at < this.all[k].at) this.q.add(k); }
    for (const k in this.dead) if (snap.docs.some(d => d.id == k)) this.q.add(k); this.store(); this.flush();
  },
  store() { try { localStorage.setItem('gl_saves', JSON.stringify(this.all)); this.local = true; } catch (e) { this.local = false; } },
  put(gid, st, inp, at) {
    this.all[gid] = { at: at || Date.now(), names: st.pl.map(p => p.name).join('、'), round: st.round, R: st.R, done: st.ph == 'end' ? 1 : 0, json: JSON.stringify({ st, inp }) };
    Object.keys(this.all).sort((a, b) => this.all[b].at - this.all[a].at).slice(6).forEach(k => this.del(k)); // 新しい6件まで
    this.at = Date.now(); this.store(); this.q.add(gid); clearTimeout(this.t); this.t = setTimeout(() => this.flush(), 1200);
  },
  del(gid) { delete this.all[gid]; this.dead[gid] = 1; this.store(); this.q.add(gid); clearTimeout(this.t); this.t = setTimeout(() => this.flush(), 300); },
  async flush() { // 1件ずつ順番に。失敗したら残して後で再送
    if (!this.col || this.busy) return; this.busy = true; let bad = 0;
    while (this.q.size) { const k = [...this.q][0]; this.q.delete(k); try { if (this.all[k]) await this.col.doc(k).set(Object.assign({}, this.all[k])); else await this.col.doc(k).delete(); this.cloud = 'ok'; } catch (e) { this.q.add(k); this.cloud = 'err'; bad = 1; break; } }
    this.busy = false; this.ui(); if (bad) { clearTimeout(this.t); this.t = setTimeout(() => this.flush(), 15000); }
  },
  text() { if (this.cloud == 'ok') return this.q.size || this.busy ? 'セーブ中…' : 'クラウドにセーブ済み'; return this.local ? 'この端末にセーブ済み' : 'セーブできません'; },
};
