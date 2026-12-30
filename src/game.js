// ===== ゲーム本体(純粋関数)。同じ状態と同じ入力なら、どの端末でも同じ結果になる =====
const clone = o => JSON.parse(JSON.stringify(o));
function rnd(st) { // mulberry32
  let t = st.seed = (st.seed + 0x6D2B79F5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ri = (st, n) => Math.floor(rnd(st) * n);
function shuf(st, n) { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = ri(st, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function draw(st, key, n, ok) { let d = st.dk[key]; if (!Array.isArray(d)) d = []; d = d.filter(x => x >= 0 && x < n); const us = st.us[key] = st.us[key] || []; if (!d.length) { d = shuf(st, n); d = [...d.filter(x => us.includes(x)), ...d.filter(x => !us.includes(x))]; } let at = d.length - 1; if (ok) { while (at >= 0 && !ok(d[at])) at--; if (at < 0) { const e = shuf(st, n).filter(ok); if (!e.length) at = d.length - 1; else { const z = e.filter(x => !us.includes(x)); d.push((z.length ? z : e)[0]); at = d.length - 1; } } } const x = d.splice(at, 1)[0]; st.dk[key] = d; us.push(x); return x; } // 山札は次のゲームにも引きつぐので、見ていないカードが先に出る
const fit = (st, D) => { const p = st.pl[st.cur]; return i => { const f = NEED[D[i][1]]; return !f || f(st, p); }; };
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
const int = (v, a, b) => cl(Math.floor(Number(v)) || 0, a, b);

const MODES = { long:{secs:[2, 3, 2, 2], R:12, name:'じっくり(約60分)'}, short:{secs:[2, 3], R:6, name:'早死に(約30分)'} };

// 行事の並び: 書いて投票する行事と、それ以外を交互に。中身は毎回ちがう
function schedule(st, n, N) {
  const pick = (a, k) => { const o = shuf(st, a.length).map(i => a[i]); const r = []; for (let i = 0; i < k; i++) r.push(o[i % o.length]); return r; };
  const W = N > 2 ? ['ogiri', 'meibo', 'dare', 'saiban', 'choji', 'ogiri'] : ['saiban', 'yosou', 'saiban', 'yosou'];
  const X = [...pick(['tap', 'stop', 'react', 'odd', 'hold'], 2), ...pick(['dilemma', 'koden', 'minor', 'unique', 'auction', 'pot', 'wire', 'maj'], 1), ...(N > 2 ? ['vote', 'yosou'] : pick(['odd', 'hold', 'auction', 'wire'], 2))];
  const w = pick(W, Math.ceil(n / 2)), x = pick(X, Math.floor(n / 2)), o = []; for (let i = 0; i < n; i++) o.push(i % 2 ? x[i >> 1] : w[i >> 1]);
  return o;
}
// ===== 盤面: 分かれ道のある地図。w=[災,福,選,転,絡,札]の出やすさ run=1マスの歩合 k=通ると変わる徳 short=近道 =====
const ROUTES = [
  { n: '堅実通り', x: '災いが少なく福が多い。歩合は半分', c: '#2f9e62', w: [.08, .34, .28, .20, .07, .03], run: 5 },
  { n: '一攫千金坂', x: '近道。災いと福だらけで、歩合は2倍', c: '#e59a00', w: [.38, .34, .10, .10, .05, .03], run: 20, short: 1 },
  { n: '波乱横丁', x: '転機だらけ。就職も結婚も破局もここ', c: '#d3261c', w: [.10, .06, .16, .58, .06, .04], run: 10 },
  { n: 'しがらみ銀座', x: '他人の巻き込みと、札が多い', c: '#1760b5', w: [.10, .08, .14, .12, .32, .24], run: 10 },
  { n: '善人街道', x: '通ると徳+1。そのかわり歩合なし', c: '#e277a5', w: [.16, .20, .34, .20, .06, .04], run: 0, k: 1 },
  { n: '裏街道', x: '近道で歩合3倍。通ると徳-1', c: '#4d2d80', w: [.26, .16, .20, .20, .14, .04], run: 30, k: -1, short: 1 },
];
const TRUNK = { w: [.22, .14, .24, .25, .10, .05], run: 10 };
// マス = [列, 段, 進み具合, 道(-1は本道), 種類, 次のマス[]]
function buildMap(st) {
  const secs = (MODES[st.mode] || MODES.long).secs, nd = st.nd = []; let y = 0, prev = -1, pool = [];
  const kind = R => { let x = rnd(st); for (let i = 0; i < 6; i++) if ((x -= R.w[i]) < 0) return 'bgcLpi'[i]; return 'c'; };
  const add = (sec, c, row, r, t) => { nd.push([sec % 2 ? 9 - c : c, row, sec * 10 + c, r, t || kind(r < 0 ? TRUNK : ROUTES[r]), []]); return nd.length - 1; };
  secs.forEach((k, s) => {
    const mid = y + (k - 1) / 2, f = add(s, 0, mid, -1, s ? '' : 's'); if (prev >= 0) nd[prev][5].push(f);
    const rs = []; while (rs.length < k) { if (!pool.length) pool = shuf(st, ROUTES.length); const i = pool.findIndex(x => !rs.includes(x)); if (i < 0) pool = shuf(st, ROUTES.length); else rs.push(pool.splice(i, 1)[0]); }
    const ends = rs.map((R, l) => { const n = ROUTES[R].short ? 5 : 8; let q = f; for (let i = 0; i < n; i++) { const z = add(s, 1 + i * 7 / (n - 1), y + l, R); nd[q][5].push(z); q = z; } return q; });
    prev = add(s, 9, mid, -1, s == secs.length - 1 ? 'x' : ''); ends.forEach(e => nd[e][5].push(prev)); y += k;
  });
  st.rows = y; st.goal = prev; st.L = nd[prev][2]; st.sb = [.17, .36, .62, .81].map(x => Math.round(x * st.L)); st.op = [0, prev]; delete st.bd; st.v = 4;
}
function migrate(o) { // 分かれ道のなかった版のセーブを、いまの地図に載せかえる
  if (o.v == 4) { o.al = o.al || []; o.pl.forEach(p => { for (const k of ['lv', 'pg', 'gk']) p[k] = p[k] || 0; p.recs = p.recs || []; p.jl = p.jl || 0; if (p.mt === undefined) p.mt = -1; }); return dflt(o); }
  const st = clone(o), L = o.L; buildMap(st); st.mv = null; st.gi = []; st.al = []; st.pl.forEach(p => { p.lv = p.pg = p.gk = p.jl = 0; p.mt = -1; p.recs = []; }); dflt(st);
  st.pl.forEach(p => { if (p.dead || p.pos >= L) { p.pos = st.goal; return; } const d = p.pos / L * st.L; let b = 0; st.nd.forEach((n, i) => { if (i != st.goal && Math.abs(n[2] - d) < Math.abs(st.nd[b][2] - d)) b = i; }); p.pos = b; }); return st;
}

function newGame(players, mode, seed, n, dk) {
  const M = MODES[mode] || MODES.long;
  const st = { n: n || 1, seed: seed | 0, mode, L: 0, R: M.R, round: 1, cur: 0, tn: 1, ph: 'intro', dk: {}, dead: 0, used: 0, note: null, mv: null, c: null, r: null, g: null, go: [], first: [0, 1, 1, 1, 1], fin: 0, us: {}, al: [] };
  if (dk && typeof dk == 'object' && !Array.isArray(dk)) st.dk = clone(dk);
  buildMap(st);
  const pa = shuf(st, PARENTS.length), mi = shuf(st, MISSIONS.length);
  st.pl = players.map((p, i) => ({ id: p.id, name: p.name, av: p.av, cpu: !!p.cpu, m: 0, k: 0, h: 6, pos: 0, kid: 0, sp: 0, div: 0, rec: 0, house: 0, ins: 0, uni: 0, job: -1, it: [ri(st, ITEMS.length)], skip: 0, dead: 0, cause: '', atk: 0, win: 0, par: pa[i], mo: [mi[(i * 2) % 11], mi[(i * 2 + 1) % 11], mi[(i * 2 + 9) % 11]], ms: -1, log: [] }));
  dflt(st); st.pl.forEach((p, i) => { p.mo = [...new Set(p.mo)]; p.lf = []; p.lv = p.pg = p.gk = p.jl = 0; p.mt = -1; p.recs = []; p.tc = 0; p.last = ''; eff(st, i, PARENTS[p.par][2], -1, []); });
  st.go = schedule(st, M.R - 1, players.length);
  return st;
}

// 後から足した項目の初期値。古いセーブもここで補う
function dflt(st) {
  st.nw = st.nw || []; st.cr = st.cr || []; st.did = st.did || {}; st.px = st.px || STOCKS.map(() => 100);
  st.pl.forEach(p => { p.ib = p.ib || []; p.sk = p.sk || STOCKS.map(() => 0); p.hd = p.hd || [0, 0, 0]; if (p.sc === undefined) p.sc = 2; }); return st;
}
const stageOf = (st, p) => p.dead ? 5 : st.sb.filter(x => st.nd[p.pos][2] >= x).length;
const age = (st, p) => Math.round(st.nd[p.pos][2] / st.L * 85);

// 裏の時間にやられた人への知らせ。犯人の名前は kn が付くまで画面に出さない。みんなで見る番のできごとは知らせない
function mail(st, to, by, nt, d, more, h, kn) {
  if (st.ph != 'ura') return; const q = st.pl[to];
  q.ib.push({ x: nt.tt || 'できごと', by, d, a: more.map(z => typeof z == 'string' ? z : z[2]), h: h ? 1 : 0, kn: kn ? 1 : 0 }); if (q.ib.length > 8) q.ib.shift();
  if (h) { q.sc = Math.min(PLOT_MAX, q.sc + 1); st.cr.push([by, to, nt.tt || 'できごと']); if (st.cr.length > 60) st.cr.shift(); }
}
function eff(st, i, e, tg, nt) {
  const p = st.pl[i], P = st.pl;
  if (e.zero) { if (p.m < 0) p.m = 0; }
  if (e.m) {
    let d = e.m;
    if (d <= -100 && p.ins) { p.ins = 0; d = Math.ceil(d / 2); nt.push(p.name + 'の保険がおりて、損失は半分になった'); }
    p.m += d;
  }
  if (e.mx && p.m > 0) p.m = Math.round(p.m * e.mx / 10) * 10;
  if (e.k) p.k = cl(p.k + e.k, -20, 20);
  if (e.h) p.h = Math.min(10, p.h + e.h);
  const al = (k, t) => { (st.al = st.al || []).push([i, k, t, nt.why || '']); if (!nt.sec) st.nw.push([i, k, t]); log(p, st, t); }; // 人生の大きな変化。理由つきで全員に見せる
  const mate = () => { if (!MATES[p.mt]) { const a = MATES.map((_, j) => j).filter(j => stageOf(st, p) >= 2 || MATES[j][8]); p.mt = a[ri(st, a.length)]; } return MATES[p.mt]; };
  if (e.lv > 0 && !p.lv && !p.sp) { const M = mate(); p.lv = 1; al('恋', M[1] + 'の' + M[0] + 'が彼女になった'); }
  if (e.lv < 0 && p.lv) { const M = mate(); p.lv = 0; p.mt = -1; al('別', M[0] + 'と別れた'); }
  if (e.sp > 0 && !p.sp) { const M = mate(); p.sp = 1; p.lv = 0; al('婚', M[1] + 'の' + M[0] + 'と結婚した'); const w = nt.why; nt.why = M[6]; al('裏', M[0] + 'の裏の顔が判明'); eff(st, i, M[7], -1, nt); nt.why = w; }
  if (e.sp < 0 && p.sp) { const M = mate(); p.sp = 0; p.mt = -1; p.div++; al('離', M[0] + 'と離婚した'); }
  if (e.pg && !p.pg) { p.pg = 1; al('宿', '子どもを授かった。次に進んだ時に生まれる'); }
  if (e.kid) { p.kid += e.kid; al('産', '子どもが増えた(いま' + p.kid + '人)'); }
  if (e.gk) { p.gk = (p.gk || 0) + e.gk; al('孫', '孫ができた(いま' + p.gk + '人)'); }
  if (e.rec) { p.rec += e.rec; (p.recs = p.recs || []).push(nt.why || ''); const J = p.job; if (!p.dead) { p.jl = 1; p.job = -1; }
    al('罪', '逮捕。前科' + p.rec + '犯' + (J >= 0 && !p.dead ? '、「' + JOBS[J][0] + '」はクビ' : '')); }
  if (e.jl) p.jl = Math.min(2, (p.jl || 0) + e.jl);
  if (e.see) { const x = p.ib.find(z => z.h && !z.kn); if (x) { x.kn = 1; nt.push(x.x + 'の犯人は、' + P[x.by].name + 'だった'); } else nt.push('映っていたのは、夜中に冷蔵庫をあさる自分だけだった'); }
  if (e.free) { p.jl = 0; st.re = 1; }
  if (e.house) p.house = e.house;
  if (e.ins) p.ins = 1;
  if (e.uni) p.uni = 1;
  if (e.skip) { p.skip = 1; nt.push(p.name + 'は次の番を休む'); }
  if (e.job === -1 && p.job >= 0) { p.job = -1; al('職', '仕事を失った'); }
  if (e.item) for (let j = 0; j < e.item; j++) { st.gi = st.gi || []; if (p.it.length < 3) { const x = ri(st, ITEMS.length); p.it.push(x); st.gi.push([i, x, nt.why || '']); } else st.gi.push([i, -1, nt.why || '']); } // gi=今回手に入れた札と理由
  if (e.ea) P.forEach((q, j) => { if (j != i) { q.m -= e.ea; p.m += e.ea; mail(st, j, i, nt, [-e.ea, 0, 0], [], 1); } });
  if (e.o) P.forEach((q, j) => { if (j != i) { const b = [q.m, q.k, q.h], a0 = st.al.length; eff(st, j, e.o, -1, nt); const d = [q.m - b[0], q.k - b[1], q.h - b[2]]; mail(st, j, i, nt, d, st.al.slice(a0), mood(d) < 0); } });
  if ((e.t || e.s || e.swap) && P[tg] && tg != i) {
    const q = P[tg], hostile = e.s || e.swap || ((e.t.m || 0) / 50 + (e.t.h || 0) + (e.t.k || 0) < 0) || e.t.rec || e.t.job === -1 || e.t.sp < 0 || e.t.lv < 0 || e.t.skip;
    const sh = q.it.findIndex(x => ITEMS[x][2] == 2);
    if (hostile) p.atk++;
    if (hostile && sh >= 0) { q.it.splice(sh, 1); nt.bl = 1; nt.push(q.name + 'は「示談書」で攻撃を無効にした'); mail(st, tg, i, nt, [0, 0, 0], ['「示談書」が1枚、身代わりになった'], 1); }
    else {
      const b = [q.m, q.k, q.h], a0 = (st.al = st.al || []).length, mo = [];
      if (e.s) { q.m -= e.s; p.m += e.s; }
      if (e.t) eff(st, tg, e.t, -1, nt);
      if (e.swap) { if (q.dead || p.dead) nt.push('死者とは入れかわれなかった'); else { [p.pos, q.pos] = [q.pos, p.pos]; mo.push('いる場所を入れかえられた'); } }
      if (e.t && e.t.skip) mo.push('次の番は休み');
      mail(st, tg, i, nt, [q.m - b[0], q.k - b[1], q.h - b[2]], st.al.slice(a0).concat(mo), hostile); if (hostile && st.ph == 'ura') st.nw.push([tg, '謎', '何者かの' + (nt.tt || '仕業') + 'にやられた']);
    }
  }
}
function breaks(st, nt) { st.pl.forEach(p => { if (p.h <= 0) { p.h = 4; if (p.dead) nt.push(p.name + 'は死後なのに心が折れた(心4に回復)'); else { p.skip = 1; p.m -= 80; st.nw.push([st.pl.indexOf(p), '折', '心が折れて強制休養。次の番は休み']); nt.push(p.name + 'は心が折れて強制休養。次の番は休み、-80万(心4に回復)'); } } }); }
// fn を実行し、前後の差分つきの結果画面を作る
function result(st, k, t, x, fn, extra) {
  const b = st.pl.map(p => [p.m, p.k, p.h]), nt = [];
  nt.why = nt.why0 = '「' + (extra && extra.src || t) + '」' + (extra && extra.pick ? 'で「' + extra.pick + '」を選んだ結果' : ''); nt.tt = '「' + (extra && extra.src || t) + '」'; fn(nt); breaks(st, nt);
  return Object.assign({ k, t, x, nt, d: st.pl.map((p, i) => [p.m - b[i][0], p.k - b[i][1], p.h - b[i][2]]) }, extra);
}
const mood = d => d[0] / 60 + d[1] * .7 + d[2] * .8;

// 金額は毎回ゆらぐ。たまに桁はずれになる
function jit(st, e, nt) {
  const big = rnd(st) < .1, f = big ? 2.2 : .65 + rnd(st) * .75; let hit = 0;
  const go = o => { const q = Object.assign({}, o); for (const k of ['m', 's', 'ea']) if (Math.abs(q[k]) >= 20) { q[k] = Math.round(q[k] * f / 10) * 10; hit = 1; } if (q.t) q.t = go(q.t); if (q.o) q.o = go(q.o); return q; };
  const q = go(e); if (big && hit) nt.push('相場を大きく外れた。金額は通常の2倍以上'); return q;
}
const deckOf = c => c.s === 'jail' ? JAIL : c.s === 'life' ? LIFE : c.s === 'pvp' ? PVP : CHO[c.s];
function cardOf(st) { // 現在の選択カード。選択肢の顔ぶれと並びは引くたびに変わる
  const c = st.c; if (!c) return null;
  if (c.s === 'mate') return [...c.q, [...c.m.map(j => [MATES[j][0], [], 0]), [c.w == 'wed' ? 'まだ決めない' : '今回は見送る', [], 0]]];
  const S = deckOf(c)[c.i];
  if (c.jobs) return [S[0], S[1], S[2], c.jobs.map(j => [JOBS[j][0], [[1, JOBS[j][2], {}]], 0, JOBS[j][2] + '(日当' + JOBS[j][1] + '万)'])];
  return [S[0], S[1], S[2], c.o.map(j => j < 0 ? WILD[-j - 1] : S[3][j])];
}
function deal(st, s, i) {
  const c = st.c = { s, i }, S = deckOf(c)[i], p = st.pl[st.cur];
  if (!S[3]) { c.jobs = shuf(st, JOBS.length).filter(j => j != p.job && (p.uni || !JOBS[j][6])).slice(0, (p.uni ? 4 : 3) - (p.rec ? 1 : 0)); return; }
  let o = shuf(st, S[3].length); if (s !== 'life' && s !== 'jail') o = o.slice(0, 2);
  if (s !== 'jail' && (s !== 'life' || (!S[4].tag && rnd(st) < .5))) o.splice(ri(st, o.length + 1), 0, -1 - draw(st, 'wild', WILD.length));
  c.o = o;
}
// 家族の次の段階。彼女→結婚→子→孫の順にしか進まない
const famStep = (p, sg) => p.pg ? '' : p.kid && !p.gk && sg >= 3 ? 'gk' : p.sp ? (p.kid < 2 && sg >= 2 && sg <= 3 ? 'baby' : '') : p.lv ? (sg >= 2 ? 'wed' : '') : sg >= 1 ? 'love' : '';
// 相手選び w: love=彼女 / omiai=その場で結婚 / wed=妻を決める(先頭は今の彼女)
function dealMate(st, p, sg, w) {
  const pool = shuf(st, MATES.length).filter(j => j != p.mt && (sg >= 2 || MATES[j][8])), m = w == 'wed' ? [p.mt] : []; // 顔が重ならない3人を並べる
  for (const j of pool) if (m.length < 3 && !m.some(q => MATES[q][9] == MATES[j][9])) m.push(j);
  const Q = MEET[sg >= 4 ? 4 : sg >= 2 ? 2 : 1];
  const q = w == 'wed' ? ['選', '嫁を決める', '隣には' + MATES[p.mt][0] + '。なのに今夜にかぎって、別の女2人からも連絡が来た。誰と人生を終える?'] : w == 'omiai' ? ['見', 'お見合い', '釣書が3通。選べば、そのまま結婚する。写真はすべて10年前のもの。'] : Q[draw(st, 'meet' + (sg >= 4 ? 4 : sg >= 2 ? 2 : 1), Q.length)];
  st.c = { s: 'mate', w, m, q };
}
const mateP = (st, c, j) => c.w == 'wed' && !j ? 1 : [.5, .75, .95][MATES[c.m[j]][5]];
function pickMate(st, v) {
  const c = st.c, i = st.cur, p = st.pl[i], j = int(v.o, 0, c.m.length), M = MATES[c.m[j]], pk = a => a[ri(st, a.length)], lab = M ? M[0] : c.w == 'wed' ? 'まだ決めない' : '見送る';
  if (!M) { st.r = result(st, c.q[0], c.q[1], c.w == 'wed' ? '「もう少し考えたい」。' + MATES[p.mt][0] + 'は笑っていたが、目は笑っていなかった。' : '理想を下げるくらいなら、孤独を選ぶ。理想は今夜も画面の中で待っている。', nt => eff(st, i, { h: c.w == 'wed' ? -1 : 1 }, -1, nt), { pick: lab }); return lab; }
  const ok = rnd(st) < mateP(st, c, j), swap = c.w == 'wed' && j > 0;
  const x = ok ? (swap ? pk(MATE_SWAP) : c.w == 'love' ? pk(MATE_OK) : pk(MATE_WED)) : swap ? '乗りかえに失敗。' + MATES[p.mt][0] + 'にもばれ、両方を同じ晩に失った。' : pk(MATE_NG);
  st.r = result(st, c.q[0], ok ? (c.w == 'love' ? '彼女ができた' : '結婚') : 'ふられた', x, nt => {
    if (ok) { if (swap) { p.lv = 0; eff(st, i, { k: -3 }, -1, nt); } p.mt = c.m[j]; eff(st, i, c.w == 'love' ? { lv: 1, h: 2 } : { sp: 1, h: 3, m: -80 }, -1, nt); }
    else eff(st, i, swap ? { lv: -1, h: -4, k: -2 } : { h: -2 }, -1, nt);
  }, { pick: lab, src: c.q[1] }); return lab;
}
function drawLife(st, p, sg, only) {
  let a = LIFE.map((_, i) => i).filter(i => { const w = LIFE[i][4]; return sg >= w.min && sg <= w.max && !p.lf.includes(i) && (!w.if || w.if(p)); });
  const by = t => a.filter(i => LIFE[i][4].tag == t), want = famStep(p, sg), fam = want ? by(want) : [];
  const jb = p.job < 0 && sg >= 1 && sg <= 3 ? a.filter(i => LIFE[i][4].jobs) : [];
  const F = () => rnd(st) < .85, jbf = jb.length && !only && rnd(st) < .45;
  if (!jbf && want == 'love' && F()) { dealMate(st, p, sg, sg >= 2 && rnd(st) < .3 ? 'omiai' : 'love'); return -2; }
  if (!jbf && want == 'wed' && MATES[p.mt] && rnd(st) < .6) { dealMate(st, p, sg, 'wed'); return -2; }
  if (jbf) a = jb; else if (only) a = fam; else if (fam.length && rnd(st) < .85) a = fam;
  if (!a.length) return -1;
  const u = st.dk.life = Array.isArray(st.dk.life) ? st.dk.life : [], c = i => u[i] || 0, mn = Math.min(...a.map(c)); // 出た回数が少ないものから
  a = a.filter(i => c(i) == mn); const i = a[ri(st, a.length)]; for (let k = u.length; k <= i; k++) u[k] = 0; u[i]++; p.lf.push(i); return i;
}
function need(st) {
  switch (st.ph) {
    case 'group': { const g = st.g, all = st.pl.map(p => p.id), T = g.tg >= 0 ? all[g.tg] : null; if (g.id == 'saiban') return g.s ? all.filter(x => x != T) : [T]; if (g.id == 'choji') return g.s ? [T] : all.filter(x => x != T); return all; }
    case 'intro': case 'gres': case 'news': case 'ura': return st.pl.map(p => p.id);
    case 'turn': case 'fork': case 'card': case 'res': return [st.pl[st.cur].id];
    case 'court': return [st.pl[st.co[st.ci]].id];
  } return [];
}
const log = (p, st, s) => { p.log.push([age(st, p), s]); if (p.log.length > 30) p.log.splice(1, 1); };

function settleBets(st, r) {
  const m = mood(r.d[st.cur]); r.b = [];
  (st.bets || []).forEach(([i, v]) => { const ok = m && (m > 0) == (v > 0); if (!m) return; const g = ok ? (v > 0 ? 40 : 30) : -20; st.pl[i].m += g; r.b.push([i, v, g]); });
  st.bets = [];
}
const drawDeath = (st, p) => draw(st, 'death', DEATHS.length, i => Object.keys(DNEED).every(k => !DEATHS[i].includes(k) || DNEED[k](st, p)));
function die(st, p) {
  p.pos = st.goal; p.cause = DEATHS[drawDeath(st, p)]; if (p.pg) { p.pg = 0; p.kid++; st.al.push([st.cur, '産', '忘れ形見が生まれた(子ども' + p.kid + '人)', '死のまぎわに授かっていた命']); } p.dead = ++st.dead; p.jl = 0;
  const g = [300, 200, 100, 0][p.dead - 1] || 0; p.m += g; log(p, st, '死去。' + p.cause); st.nw.push([st.pl.indexOf(p), '死', '死去。' + p.cause]); return g;
}
function spin(st) {
  const i = st.cur, p = st.pl[i]; let pay = 0, jt = '';
  if (p.jl && !p.dead) { p.skip = 0; st.mv = null; deal(st, 'jail', draw(st, 'jail', JAIL.length)); st.ph = 'card'; return; }
  if (p.skip) { p.skip = 0; st.mv = null; st.r = result(st, '休', '一回休み', '天井を見ていたら一日が終わった。天井にもシミがある。人生にも。', () => { p.h = Math.min(10, p.h + 1); }); settleBets(st, st.r); st.ph = 'res'; return; }
  if (p.dead) { st.mv = null; deal(st, 5, draw(st, 'c5', CHO[5].length, fit(st, CHO[5]))); st.ph = 'card'; return; }
  st.mv = { roll: 1 + ri(st, 5), from: p.pos, path: [], seg: 0 }; advance(st);
}
// 裏の時間: 全員が1人ずつ、陥れる・名指し・何もしない、から1つ選ぶ。名指しを先に処理する
function resolveUra(st, V) {
  st.pl.forEach((p, i) => { const v = V[i] || {}; if (v.a == 'acc') accuse(st, i, p, v); }); st.pl.forEach(p => { p.ib = []; });
  st.pl.forEach((p, i) => { const v = V[i] || {}; if (v.a == 'plot') plot(st, i, p, v); }); breaks(st, []); news(st);
}
function plot(st, i, p, v) {
  const T = PLOTS[int(v.k, 0, PLOTS.length - 1)], tg = int(v.tg, 0, st.pl.length - 1), q = st.pl[tg]; if (p.sc < 1 || p.jl || tg == i || !T[3](st, p, q)) return;
  const nt = []; nt.why = nt.tt = '「' + T[1] + '」'; p.sc--;
  if (rnd(st) >= T[4](p, q)) { p.atk++; eff(st, i, T[8], -1, nt); mail(st, tg, i, nt, [0, 0, 0], ['失敗したので無傷。犯人は' + p.name], 0, 1); st.nw.push([i, '露', '悪だくみ「' + T[1] + '」に失敗。標的は' + q.name + 'だった。' + T[9]]); return; }
  if (T[5].ntr) { const mt = q.mt; eff(st, i, { t: q.sp ? { sp: -1, h: -3 } : { lv: -1, h: -3 } }, tg, nt); if (!nt.bl && !p.sp && !p.lv && !p.dead) { nt.sec = 1; p.mt = mt; eff(st, i, { lv: 1 }, -1, nt); } }
  else if (T[5].burn) { p.atk++; const j = q.it.findIndex(x => ITEMS[x][2] == 2), x = q.it.splice(j >= 0 ? j : ri(st, q.it.length), 1)[0]; mail(st, tg, i, nt, [0, 0, 0], ['札「' + ITEMS[x][0] + '」が灰になった'], 1); st.nw.push([tg, '謎', '何者かに札を燃やされた']); }
  else eff(st, i, T[5], tg, nt);
  ['m', 'k', 'h'].forEach((z, n) => { p.hd[n] += T[6][z] || 0; });
}
function accuse(st, i, p, v) { // 犯人の名指し
  const tg = int(v.tg, 0, st.pl.length - 1), q = st.pl[tg], hit = p.ib.filter(x => x.h && !x.kn && x.by == tg); if (tg == i || !p.ib.some(x => x.h && !x.kn)) return;
  if (hit.length) { hit.forEach(x => { x.kn = 1; }); p.m += 200; q.m -= 200; q.h -= 1; } else { p.m -= 100; q.m += 100; p.k = cl(p.k - 1, -20, 20); }
  st.nw.push([i, '暴', hit.length ? q.name + 'の' + hit.map(x => x.x).join('') + 'を見破り、慰謝料200万を取った' : q.name + 'を犯人と決めつけたが、人違い。100万を払った']);
}
// 輪を回す前にできること。どれも1番に1回(株だけ何度でも)
const canDeal = (st, p) => !p.dead && !p.jl, adultNow = (st, p) => canDeal(st, p) && stageOf(st, p) >= 2;
const wares = st => { const o = []; for (let j = 0; o.length < 3; j++) { const x = (st.tn * 5 + st.round * 3 + j * 7) % ITEMS.length; if (!o.includes(x)) o.push(x); } return o; };
const TURN = {
  shop(st, i, p, v) {
    const x = wares(st)[int(v.i, 0, 2)]; if (st.did.shop || !canDeal(st, p) || p.it.length > 2 || p.m < PRICE[x]) return;
    st.did.shop = 1; st.note = result(st, '市', '闇市で「' + ITEMS[x][0] + '」を購入', '領収書は出ない。返品もできない。店主の顔も、もう思い出せない。', () => { p.m -= PRICE[x]; p.it.push(x); });
  },
  buy(st, i, p, v) { const k = int(v.k, 0, STOCKS.length - 1), n = int(v.n, 1, 5), c = st.px[k] * n; if (!adultNow(st, p) || p.m < c || p.sk[k] + n > 20) return; st.note = result(st, '株', STOCKS[k][0] + 'を' + n + '株購入', '「長期で持つつもり」。全員、最初はそう言う。', () => { p.m -= c; p.sk[k] += n; }); },
  sell(st, i, p, v) { const k = int(v.k, 0, STOCKS.length - 1), n = p.sk[k]; if (!adultNow(st, p) || !n) return; st.note = result(st, '株', STOCKS[k][0] + 'を' + n + '株売却', '売った翌日に上がるのが、株の作法である。', () => { p.m += st.px[k] * n; p.sk[k] = 0; }); },
  gam(st, i, p, v) {
    const G = GAMBLES[int(v.k, 0, GAMBLES.length - 1)], b = STAKES[int(v.n, 0, STAKES.length - 1)]; if (st.did.gam || !adultNow(st, p) || p.m < b) return;
    st.did.gam = 1; const raid = rnd(st) < G[5], w = rnd(st) < G[3];
    st.note = result(st, G[0], G[1] + (raid ? 'に警察' : w ? 'で大勝ち' : 'で負け'), raid ? '「動くな」。賭け金は没収、手には手錠。' : w ? G[6] : G[7], nt => { nt.why = '「' + G[1] + '」の現場に警察'; p.m += !raid && w ? b * (G[4] - 1) : -b; if (raid) eff(st, i, { rec: 1 }, -1, nt); }, { src: G[1] });
  },
};
// 出た目の分だけ進む。分かれ道に来たら残りの歩数を持ったまま止まり、本人が道を選ぶ
function advance(st, pick) {
  const m = st.mv, p = st.pl[st.cur]; let n = p.pos;
  while (m.path.length < m.roll && n != st.goal) {
    const nx = st.nd[n][5];
    if (nx.length > 1 && pick === undefined) { p.pos = n; st.ph = 'fork'; if (!st.op.includes(n)) st.op.push(n); return; }
    n = nx.length > 1 ? nx[int(pick, 0, nx.length - 1)] : nx[0]; pick = undefined; m.path.push(n);
  }
  finish(st);
}
function finish(st) {
  const i = st.cur, p = st.pl[i], { roll, from, path, seg } = st.mv, to = path[path.length - 1]; let pay = 0, jt = '';
  p.pos = from; const m0 = p.m, stg = stageOf(st, p), nt = [];
  if (stg == 4) { pay = 25; jt = '年金'; }
  else if (p.job >= 0) { const J = JOBS[p.job]; pay = p.rec ? Math.round(J[1] * .07) * 10 : J[1]; jt = J[0] + (p.rec ? '(前科で3割減)' : ''); if (rnd(st) < J[5]) { nt.why = '仕事「' + J[0] + '」の最中に。' + J[4]; eff(st, i, J[3], -1, nt); jt += '。' + J[4]; } }
  if ((p.sp || p.lv) && MATES[p.mt]) { const M = MATES[p.mt], a = p.sp ? M[3] : Math.round(M[3] / 20) * 10; pay += a; jt += (jt ? '・' : '') + (p.sp ? '妻の' : '彼女の') + M[0]; if (M[4] && rnd(st) < .5) { p.h = Math.min(10, p.h + M[4]); nt.push(M[0] + (M[4] > 0 ? 'に癒やされて心+1' : 'とけんかして心-1')); } }
  if (p.kid && stg < 4) { pay -= 12 * p.kid; jt += (jt ? '・' : '') + '養育費'; }
  if (stg >= 2) { pay -= 50; jt += (jt ? '・' : '無職・') + '生活費'; }
  p.m += pay;
  // 出目の意味: 進むほど歩合、小さい目は拾い物、追い抜きは通行料、一番乗りは祝い金
  const run = path.reduce((a, n) => a + (st.nd[n][3] < 0 ? TRUNK : ROUTES[st.nd[n][3]]).run, 0); p.m += run; nt.push('歩合: ' + path.length + 'マス分で+' + run + '万');
  [...new Set(path.map(n => st.nd[n][3]))].forEach(q => { if (q >= 0 && ROUTES[q].k) { p.k = cl(p.k + ROUTES[q].k, -20, 20); nt.push(ROUTES[q].n + 'を通って徳' + (ROUTES[q].k > 0 ? '+1' : '-1')); } });
  if (roll == 5) { p.h = Math.min(10, p.h + 1); nt.push('最大の目。気分がよくて心+1'); }
  nt.why = '「1」の目が出た';
  if (roll == 1) { if (p.it.length < 3) eff(st, i, { item: 1 }, -1, nt); else { p.m += 50; nt.push('下を向いて歩いていたら50万拾った'); } }
  st.pl.forEach((q, j) => { if (j != i && !q.dead && q.pos != from && q.pos != to && path.includes(q.pos)) { q.m -= 40; p.m += 40; nt.push(q.name + 'を追い抜き、通行料40万をせしめた'); } });
  p.pos = to;
  const ns = stageOf(st, p); for (let s = stg + 1; s <= ns; s++) if (st.first[s]) { st.first[s] = 0; p.m += 100; nt.push(STAGES[s] + 'に一番乗り。祝い金+100万'); }
  if (ns >= 4 && p.job >= 0) { nt.push(JOBS[p.job][0] + 'を引退した'); p.job = -1; }
  const hit = to != st.goal ? st.pl.findIndex((q, j) => j != i && !q.dead && q.pos == to) : -1;
  if (hit >= 0) { const q = st.pl[hit], w = rnd(st) < .5; p.m += w ? 80 : -80; q.m += w ? -80 : 80; nt.push(q.name + 'と鉢合わせ。にらみ合いの末、' + (w ? p : q).name + 'が80万を巻き上げた'); }
  pay = p.m - m0;
  st.mv = { roll, from, path, seg, pay, jt, nt }; if (!st.op.includes(to)) st.op.push(to);
  if (to == st.goal) { const x0 = p.name + '、享年' + (78 + ri(st, 20)) + '。死因は——'; st.r = result(st, '死', 'ご臨終', x0, nn => { const g = die(st, p); if (g) nn.push(st.dead + '番目に逝ったので、逃げ切り賞+' + g + '万'); }, { death: p.cause || '' }); st.r.death = p.cause; settleBets(st, st.r); st.ph = 'res'; return; }
  if (p.jl) { st.r = result(st, '捕', '仕事中に逮捕', '手錠は、思っていたより冷たい。止まったマスの出来事は、本人不在のため中止になった。', () => {}); settleBets(st, st.r); st.ph = 'res'; return; }
  const ty = st.nd[to][4], sg = stageOf(st, p);
  let life = -1;
  if (p.pg) { p.pg = 0; const b = LIFE.map((_, i) => i).filter(i => LIFE[i][4].tag == 'birth'); life = b[ri(st, b.length)]; } // 授かった子は、次に進んだ時に生まれる
  else if (ty == 'L') life = drawLife(st, p, sg);
  else if (sg >= 1 && 'gcp'.includes(ty) && rnd(st) < .7) life = drawLife(st, p, sg, 1);
  if (life == -2) st.ph = 'card';
  else if (life >= 0) { deal(st, 'life', life); st.ph = 'card'; }
  else if (ty == 'c' || ty == 'L') { deal(st, sg, draw(st, 'c' + sg, CHO[sg].length, fit(st, CHO[sg]))); st.ph = 'card'; }
  else if (ty == 'p') { deal(st, 'pvp', draw(st, 'pvp', PVP.length, fit(st, PVP))); st.ph = 'card'; }
  else {
    const C = ty == 'i' ? [...ITEMTXT[draw(st, 'it', 3)], { item: 1 }] : ty == 'b' ? BAD[sg][draw(st, 'b' + sg, BAD[sg].length, fit(st, BAD[sg]))] : GOOD[sg][draw(st, 'g' + sg, GOOD[sg].length, fit(st, GOOD[sg]))];
    st.r = result(st, C[0], C[1], C[2], nn => { if (ty == 'i') nn.why = '「札」マスに止まった'; eff(st, i, jit(st, C[3], nn), -1, nn); }); log(p, st, C[1]); settleBets(st, st.r); st.ph = 'res';
  }
}
function nextTurn(st) {
  st.used = 0; st.note = null; st.c = st.r = st.mv = null; st.tn++;
  st.did = {}; if (st.re) { st.re = 0; st.ph = 'turn'; return; }
  if (st.pl.every(p => p.dead)) return ura(st, 'jisei');
  if (++st.cur < st.pl.length) { st.ph = 'turn'; return; }
  st.cur = 0;
  ura(st, st.round >= st.R || !st.go.length ? 'jisei' : st.go.shift());
}
const ura = (st, next) => { st.nx = next; st.nw = []; st.ph = 'ura'; };
// 裏の時間のあとに、みんなで見る新聞。成功した犯人の名前はのらない
function news(st) {
  const px = st.px.map((x, k) => { const S = STOCKS[k], n = Math.max(10, Math.min(1500, Math.round(x * (1 + (rnd(st) * 2 - 1) * S[2] + S[3]) / 5) * 5)); return [x, n]; });
  st.px = px.map(x => x[1]); st.nv = { l: st.nw.slice(-14), px }; st.nw = [];
  st.pl.forEach(p => { p.sc = Math.min(PLOT_MAX, p.sc + (st.round % 2 ? 0 : 1)); }); st.ph = 'news';
}
function nextRound(st) {
  st.g = null; st.r = null; st.cur = 0;
  if (st.fin) return court(st);
  st.round++; st.ph = 'turn';
}
const PL = { meibo: () => NAME_Q, dare: () => DARE_Q, saiban: () => CRIMES, yosou: () => DILEMMAS, maj: () => MAJ, minor: () => MINORS, ogiri: () => GROUPS.ogiri.q, vote: () => GROUPS.vote.q };
function startGroup(st, id) {
  const g = st.g = { id, s: 0, tg: -1 };
  if (id == 'jisei') st.fin = 1;
  if (PL[id]) g.q = draw(st, 'q_' + id, PL[id]().length);
  if (['meibo', 'saiban', 'choji', 'yosou'].includes(id)) { // 主役は人間を優先し、回数が均等になるように選ぶ
    let a = st.pl.map((p, i) => i).filter(i => !st.pl[i].cpu); if (!a.length) a = st.pl.map((p, i) => i);
    const mn = Math.min(...a.map(i => st.pl[i].tc)); a = a.filter(i => st.pl[i].tc == mn); g.tg = a[ri(st, a.length)]; st.pl[g.tg].tc++;
  }
  if (id == 'react') g.w = 2500 + ri(st, 4500);
  if (id == 'hold') g.w = 3000 + ri(st, 9000);
  st.ph = 'group';
}
// kind: write=書く pick=答えに投票 people=人に投票 opts=選択肢 mini=操作
function groupInfo(st) {
  const g = st.g, G = GROUPS[g.id], q = PL[g.id] ? PL[g.id]()[g.q] : null, nm = g.tg >= 0 ? st.pl[g.tg].name : '';
  const I = { k: G.k, t: G.t, x: G.x, o: G.o, kind: G.o ? 'opts' : 'mini' };
  switch (g.id) {
    case 'ogiri': I.t = q; I.kind = g.s ? 'pick' : 'write'; break;
    case 'jisei': I.t = JISEI[0]; I.kind = g.s ? 'pick' : 'write'; break;
    case 'meibo': I.t = q.split('{p}').join(nm); I.kind = g.s ? 'pick' : 'write'; break;
    case 'dare': I.t = g.s ? '「' + g.a[g.or[g.s - 1]] + '」' : q; I.kind = g.s ? 'people' : 'write'; if (g.s) I.x = 'お題は「' + q + '」。これを書いたのは誰?(' + g.s + '問目 / 全2問)\n書いた本人は、ばれないように適当な人を選ぶこと。'; break;
    case 'saiban': I.t = nm + '被告、' + q; I.kind = g.s ? 'opts' : 'write'; if (g.s) { I.o = ['有罪', '無罪']; I.x = '被告人の言い訳:\n「' + g.a + '」'; } break;
    case 'choji': I.t = nm + 'さんへの弔辞'; I.kind = g.s ? 'pick' : 'write'; break;
    case 'yosou': I.t = nm + 'さんならどっち?'; I.kind = 'opts'; I.o = q; break;
    case 'maj': I.t = q[0]; I.kind = 'opts'; I.o = q[1]; break;
    case 'minor': I.kind = 'opts'; I.o = q; break;
    case 'vote': I.t = 'この中で「' + q[0] + '」は?'; I.kind = 'people'; I.x += '\n最多票の人を当てた人には、目利き料+50万。'; break;
  }
  return I;
}
const ans = v => String(v == null ? '' : v).slice(0, 60) || '(無言。それもまた答え)';
function resolveGroup(st, V) {
  const g = st.g, P = st.pl, N = P.length, I = groupInfo(st), id = g.id;
  let E = P.map(() => ({})), x = '', rows = [];
  const o = I.kind == 'opts' ? V.map(v => int(v, 0, I.o.length - 1)) : null; if (o) rows = o.map(v => I.o[v]);
  const rank = (score, fmt) => { rows = score.map(fmt); const mx = Math.max(...score), mn = Math.min(...score); if (mx == mn) { x = '全員同着。争いは、同じレベルの者同士でしか起きない。'; return; } score.forEach((s, i) => { if (s == mx) E[i] = { m: 200 }; if (s == mn) E[i] = { m: -150 }; }); };
  if (id == 'dilemma') {
    const b = o.filter(v => v == 1).length;
    if (!b) { E.forEach(e => e.m = 120); x = '全員が黙秘。友情は美しい。罪は重い。'; }
    else if (b == N) { E.forEach(e => e.m = -150); x = '全員が全員を売った。取調室で最も早い解決として、教科書にのった。'; }
    else { o.forEach((v, i) => E[i] = v ? { m: 250, k: -2 } : { m: -180, k: 1 }); x = '裏切り者が出た。顔をよく覚えておこう。'; }
  } else if (id == 'koden') {
    const a = o.map(v => [0, 50, 100, 250][v]), mx = Math.max(...a), mn = Math.min(...a);
    a.forEach((v, i) => { E[i] = { m: -v }; if (mx != mn) { if (v == mx) E[i].k = 4; if (v == mn) { E[i].k = -3; E[i].h = -2; } } });
    x = mx == mn ? '示し合わせたように同額。遺族は「相談したな」と思った。' : '香典袋は、その場で開封されて読み上げられた。';
  } else if (id == 'minor') {
    const a = o.filter(v => v == 1).length, b = N - a;
    if (a == b) { E.forEach(e => e.h = -1); x = '同数。世界は分断された。'; }
    else if (!a || !b) { E.forEach(e => e.m = -80); x = '全員一致。個性とは何だったのか。'; }
    else { const w = a < b ? 1 : 0; o.forEach((v, i) => E[i].m = v == w ? 200 : -80); x = '少数派「' + I.o[w] + '」の勝ち。多数派は安心と引きかえに金を失った。'; }
  } else if (id == 'unique') {
    const u = [0, 1, 2, 3, 4].find(n => o.filter(v => v == n).length == 1);
    o.forEach((v, i) => { if (v === u) E[i].m = 300; else if (o.filter(q => q == v).length > 1) E[i].h = -1; });
    x = u === undefined ? '全員かぶった。窓口は本日の営業を終了した。' : (u + 1) + '番の方、どうぞ。残りの方は明日また来てください。';
  } else if (id == 'auction') {
    const a = o.map(v => [0, 100, 250, 400][v]), mx = Math.max(...a);
    const val = [-200, 0, 100, 300, 500, 900][ri(st, 6)];
    if (!mx) x = '誰も入札しなかった。中身は' + (val > 0 ? val + '万円だった。' : 'ただの呪いだった。賢明である。');
    else { a.forEach((v, i) => { if (v == mx) E[i].m = val - mx; }); x = '金庫の中身は' + (val > 0 ? '現金' + val + '万円。' : val ? '故人の借用書(-200万)。相続おめでとうございます。' : '金庫の鍵。') + '落札額は' + mx + '万円。'; }
  } else if (id == 'pot') {
    const a = o.map(v => v * 100), s = a.reduce((p, q) => p + q, 0), each = Math.floor(s * 2 / N);
    a.forEach((v, i) => { E[i].m = each - v; E[i].k = v ? v / 100 : -1; });
    x = s ? '募金総額' + s + '万円。一人あたり' + each + '万円が配られた。出さなかった人が一番いい笑顔をしている。' : '募金箱は空だった。箱も盗まれていた。';
  } else if (id == 'wire') {
    const b = ri(st, 5); o.forEach((v, i) => E[i] = v == b ? { m: -250, h: -2 } : { m: 100 });
    x = '爆発したのは「' + I.o[b] + '」。' + (b == 4 ? '説明書自体が爆弾だった。' : '研修動画では触れられていなかった。');
  } else if (id == 'tap') { x = '誠意は数値化された。最下位は「反省の色が見えない」と報じられる。'; rank(V.map(v => int(v, 0, 200)), v => v + '回'); }
  else if (id == 'stop') { x = '早退も残業も、日本では罪である。'; const t = V.map(v => int(v, 0, 60000)); rank(t.map(v => -Math.abs(v - 10000)), (v, i) => (t[i] / 1000).toFixed(2) + '秒'); }
  else if (id == 'react') { x = '最下位の画面は、上司にしっかり見られた。'; const t = V.map(v => int(v, 0, 9999)); rank(t.map(v => -v), (v, i) => t[i] >= 9999 ? 'フライング' : t[i] + 'ミリ秒'); }
  else if (id == 'odd') { x = '最下位は、知らない家の墓に手を合わせていた。'; const t = V.map(v => int(v, 1, 99999)); rank(t.map(v => -v), (v, i) => (t[i] / 1000).toFixed(2) + '秒'); }
  else if (id == 'hold') { x = '火の玉は' + (g.w / 1000).toFixed(2) + '秒で落ちる運命だった。人の寿命も、だいたいそういう仕組みである。'; rank(V.map(v => { v = int(v, 0, 60000); return v >= g.w ? 0 : v; }), v => v ? (v / 1000).toFixed(2) + '秒' : '落とした'); }
  else {
    const tg = g.tg, c = P.map(() => 0);
    const tally = () => V.forEach((v, i) => { if (v === undefined) return; v = int(v, 0, N - 1); if (v == i) v = (i + 1) % N; V[i] = v; c[v]++; });
    if (id == 'vote') {
      const Q = GROUPS.vote.q[g.q]; tally(); const mx = Math.max(...c);
      rows = c.map((v, i) => v + '票(' + P[V[i]].name + 'に投票)'); E = P.map((_, i) => Object.assign({}, c[i] == mx ? Q[1] : {})); V.forEach((v, i) => { if (c[v] == mx) E[i].m = (E[i].m || 0) + 50; }); x = Q[2];
    } else if (id == 'ogiri' || id == 'meibo' || id == 'jisei') {
      if (!g.s) { g.s = 1; g.a = V.map(ans); g.or = shuf(st, N); if (id == 'jisei') P.forEach((p, i) => p.last = g.a[i]); return; }
      tally(); const mx = Math.max(...c), u = id == 'jisei' ? 200 : 120, b = id == 'jisei' ? 200 : 100;
      rows = c.map((v, i) => g.a[i] + '(' + v + '票)'); c.forEach((v, i) => { E[i].m = v * u + (v == mx ? b : 0); if (v == mx) { E[i].h = 1; P[i].win++; } }); if (id == 'meibo') E[tg].m += 80;
      x = ['笑いは世界を救わないが、金にはなる。', '審査員全員が、素人である。', '笑った人から地獄に落ちます。', 'この才能を、なぜ仕事に使わなかったのか。'][ri(st, 4)];
    } else if (id == 'dare') {
      if (!g.s) { g.s = 1; g.a = V.map(ans); g.sc = P.map(() => 0); const o = shuf(st, N); g.or = [...o.filter(i => !P[i].cpu), ...o.filter(i => P[i].cpu)].slice(0, 2); g.nt = []; return; }
      tally(); const au = g.or[g.s - 1]; let miss = 0; V.forEach((v, i) => { if (i == au) return; if (v == au) g.sc[i] += 100; else miss++; }); g.sc[au] += miss * 120;
      g.nt.push('「' + g.a[au] + '」を書いたのは' + P[au].name + '。見破ったのは' + (N - 1 - miss) + '人');
      if (g.s < g.or.length) { g.s++; return; }
      E = g.sc.map(m => ({ m })); rows = g.a; x = g.nt.join('\n') + '\n人は、わかり合えないようにできている。';
    } else if (id == 'saiban') {
      if (!g.s) { g.s = 1; g.a = ans(V[tg]); return; }
      const j = P.map((_, i) => i).filter(i => i != tg), gu = j.filter(i => o[i] == 0).length, bad = gu * 2 > j.length;
      j.forEach(i => { if (bad) E[i].m = 60; }); E[tg] = bad ? { m: -200, h: -1 } : { m: 250, h: 1 };
      rows = P.map((_, i) => i == tg ? '被告人「' + g.a + '」' : I.o[o[i]]); x = '判決: ' + (bad ? '有罪。' : '無罪。') + (bad ? '傍聴席から拍手が起きた。日当が出たからである。' : '正義は死んだが、話は面白かった。');
    } else if (id == 'choji') {
      if (!g.s) { g.s = 1; g.a = V.map((v, i) => i == tg ? '' : ans(v)); g.or = shuf(st, N).filter(i => i != tg); return; }
      let w = int(V[tg], 0, N - 1); if (w == tg) w = (tg + 1) % N; E[w] = { m: 300, h: 1 }; E[tg] = { m: 100 }; P[w].win++;
      rows = P.map((_, i) => i == tg ? '故人(化けて出て審査)' : g.a[i] + (i == w ? '(採用)' : '')); x = '故人は「' + g.a[w] + '」を聞いて成仏した。ほかの弔辞では、まだ迷っていた。';
    } else if (id == 'yosou') {
      const t = o[tg]; let miss = 0; o.forEach((v, i) => { if (i == tg) return; if (v == t) E[i].m = 120; else miss++; }); E[tg] = { m: miss * 100 };
      rows = o.map((v, i) => i == tg ? '本人: ' + I.o[v] : '予想: ' + I.o[v]); x = P[tg].name + 'が選んだのは「' + I.o[t] + '」。' + (miss ? '理解されていない人がいる。それが財産になった。' : '全員に見抜かれていた。底が浅いとも言う。');
    } else if (id == 'maj') {
      const n = I.o.map((_, a) => o.filter(v => v == a).length), mx = Math.max(...n);
      if (mx == 1) { E.forEach(e => e.h = -1); x = '全員ばらばら。この集まりは、なぜ続いているのか。'; }
      else { o.forEach((v, i) => E[i] = n[v] == mx ? { m: 150 } : n[v] == 1 ? { h: -2 } : {}); x = '空気を読めた者だけが、空気で飯を食える。'; }
    }
  }
  st.r = result(st, I.k, id == 'dare' ? DARE_Q[g.q] : I.t, x, nt => E.forEach((e, i) => eff(st, i, e, -1, nt)), { rows });
  st.ph = 'gres';
}

function score(st, p) {
  const L = [['遺産', p.m], ['徳(' + p.k + ')×60', p.k * 60], ['心(' + p.h + ')×30', p.h * 30]];
  if (p.kid) L.push(p.k >= 0 ? ['子どもの涙 ' + p.kid + '人', p.kid * 100] : ['子どもの相続争い ' + p.kid + '人', -p.kid * 50]);
  if (p.gk) L.push(['孫の作文「天国の人へ」 ' + p.gk + '人', p.gk * 80]);
  if (p.atk) L.push(['人を陥れた報い ' + p.atk + '件' + (p.atk > 3 ? '(やりすぎ)' : ''), -30 * p.atk - 60 * Math.max(0, p.atk - 3)]);
  const vic = st.cr.filter(c => c[1] == st.pl.indexOf(p)).length; if (vic) L.push(['陥れられた見舞い ' + vic + '件', 25 * vic]);
  if (p.house) L.push(p.house == 2 ? ['タワマン売却', 400] : ['持ち家(ほぼ土地代)', 200]);
  if (p.sp) L.push([(MATES[p.mt] ? MATES[p.mt][0] : '妻') + 'の弔辞', 80]);
  if (p.rec) L.push(['前科 ' + p.rec + '犯', -150 * p.rec]);
  const M = MISSIONS[p.ms]; if (M) L.push(M[2](p) ? ['裏の人生目標「' + M[0] + '」達成', 500] : ['裏の人生目標「' + M[0] + '」失敗', 0]);
  return { L, sum: L.reduce((a, b) => a + b[1], 0) };
}
function kaimyo(p) {
  return (p.m < 0 ? '借金院' : p.m < 600 ? '薄給院' : p.m < 1800 ? '小金院' : '強欲院') + (p.rec ? '逮捕' : p.kid > 1 ? '子沢山' : p.div ? '破婚' : p.sp ? '尻敷' : '孤高') + (p.k < -4 ? '外道' : p.k < 4 ? '凡庸' : '偽善') + (p.h < 4 ? '疲弊' : p.h < 8 ? '平熱' : '能天気') + '之霊';
}
function court(st) {
  st.c = st.r = st.mv = st.g = null;
  const nt = []; st.pl.forEach(p => { if (!p.dead) { p.cause = '時間切れ。' + DEATHS[drawDeath(st, p)]; p.dead = ++st.dead; log(p, st, '死去。' + p.cause); } });
  st.pl.forEach(p => { const H = p.hd; if (H.some(Boolean)) { p.m += H[0]; p.k = cl(p.k + H[1], -20, 20); p.h = Math.max(1, Math.min(10, p.h + H[2])); log(p, st, '悪だくみの清算: ' + H[0] + '万、徳' + H[1]); p.hd = [0, 0, 0]; } });
  st.pl.forEach(p => { const v = p.sk.reduce((a, n, k) => a + n * st.px[k], 0); if (v) { p.m += v; log(p, st, '持ち株を清算して+' + v + '万'); } p.sk = p.sk.map(() => 0); });
  st.co = st.pl.map((p, i) => i).sort((a, b) => score(st, st.pl[a]).sum - score(st, st.pl[b]).sum || a - b); st.ci = 0; st.ph = 'court';
}
function awards(st) {
  const P = st.pl, top = f => { const v = P.map(f), m = Math.max(...v); return m > 0 ? P[v.indexOf(m)].name : null; };
  return [['人災賞', 'いちばん他人をひどい目にあわせた', top(p => p.atk)], ['座布団賞', 'いちばん笑いを取った', top(p => p.win)], ['外道賞', 'いちばん徳が低い', top(p => -p.k)], ['お勤めご苦労さま賞', 'いちばん前科が多い', top(p => p.rec)], ['負債王賞', 'いちばん借金が多い', top(p => -p.m)]].filter(a => a[2]);
}

function reduce(s0, inp) { // inp: {pid: 値}
  const st = clone(s0); st.n++; st.gi = []; st.al = [];
  const P = st.pl, V = P.map(p => inp[p.id]), i = st.cur, p = P[i], v = V[i] || {};
  switch (st.ph) {
    case 'intro': P.forEach((q, j) => { q.ms = q.mo[int(V[j], 0, q.mo.length - 1)]; log(q, st, '誕生。親は' + PARENTS[q.par][0]); }); st.ph = 'turn'; break;
    case 'turn': {
      if (v.a == 'use' && !st.used && p.it[v.i] !== undefined && ITEMS[p.it[v.i]][2] != 2) {
        const T = ITEMS[p.it[v.i]]; let tg = int(v.tg, 0, P.length - 1); if (tg == i) tg = (i + 1) % P.length;
        p.it.splice(v.i, 1); st.used = 1;
        st.note = result(st, '札', p.name + 'は「' + T[0] + '」を使った' + (T[2] ? '→' + P[tg].name : ''), T[4], nt => eff(st, i, T[3], tg, nt), { src: T[0] }); break;
      }
      if (TURN[v.a]) { TURN[v.a](st, i, p, v); break; }
      st.note = null; st.bets = (Array.isArray(v.bets) ? v.bets : []).filter((b, j, a) => Array.isArray(b) && P[b[0]] && b[0] != i && a.findIndex(q => q[0] == b[0]) == j).map(b => [b[0], b[1] > 0 ? 1 : -1]);
      spin(st); break;
    }
    case 'fork': { st.mv.seg = st.mv.path.length; const nx = st.nd[p.pos][5], c = int(v.r, 0, nx.length - 1); log(p, st, ROUTES[st.nd[nx[c]][3]].n + 'へ進む'); advance(st, c); break; }
    case 'card': {
      if (st.c.s === 'mate') { const t = st.c.q[1], l = pickMate(st, v); log(p, st, t + '→' + l); settleBets(st, st.r); st.c = null; st.ph = 'res'; break; }
      const jail = st.c.s === 'jail';
      const C = cardOf(st), oi = int(v.o, 0, C[3].length - 1), O = C[3][oi]; let tg = -1;
      if (O[2]) { tg = int(v.tg, 0, P.length - 1); if (tg == i) tg = (i + 1) % P.length; }
      let R = O[1][0], tot = O[1].reduce((a, b) => a + b[0], 0), x = rnd(st) * tot; for (const q of O[1]) { if ((x -= q[0]) < 0) { R = q; break; } }
      st.r = result(st, C[0], C[1], R[1], nt => { if (st.c.jobs) { p.job = st.c.jobs[oi]; nt.push('職業は「' + JOBS[p.job][0] + '」に決まった'); } if (jail) p.jl = Math.max(0, p.jl - 1); eff(st, i, jit(st, R[2], nt), tg, nt); if (jail) nt.push(st.re ? '自由の身。このまま続けて輪を回せる' : p.jl ? '刑期が延びた。次の番も刑務所' : '出所した。次の番からは、すごろくに戻れる'); }, { pick: O[0] + (tg >= 0 ? '→' + P[tg].name : '') });
      log(p, st, C[1] + '→' + O[0]); settleBets(st, st.r); st.c = null; st.ph = 'res'; break;
    }
    case 'res': nextTurn(st); break;
    case 'group': resolveGroup(st, V); break;
    case 'gres': nextRound(st); break;
    case 'ura': resolveUra(st, V); break;
    case 'news': startGroup(st, st.nx); break;
    case 'court': if (++st.ci >= st.co.length) st.ph = 'end'; break;
  }
  return st;
}
// CPU・離席中の人の代わりの入力
function ai(st, id) {
  const R = Math.random, i = st.pl.findIndex(p => p.id == id), p = st.pl[i], N = st.pl.length;
  const other = () => { let t; do t = Math.floor(R() * N); while (t == i && N > 1); return t; };
  switch (st.ph) {
    case 'intro': return Math.floor(R() * p.mo.length);
    case 'turn': {
      const x = R();
      if (adultNow(st, p)) { const k = Math.floor(R() * STOCKS.length); if (p.sk[k] && (st.px[k] > 150 || st.px[k] < 50) && x < .5) return { a: 'sell', k }; if (p.m > 400 && p.sk[k] < 3 && x < .12) return { a: 'buy', k, n: 1 }; if (!st.did.gam && p.m > 200 && x > .6 && x < .68) return { a: 'gam', k: Math.floor(R() * 3), n: 0 }; }
      if (!st.did.shop && canDeal(st, p) && p.it.length < 2 && p.m > 350 && x > .5 && x < .6) return { a: 'shop', i: 0 };
      const u = p.it.findIndex(x => ITEMS[x][2] != 2 && (x != 4 || p.m < -100) && (x != 5 || p.h < 6)); return !st.used && u >= 0 && R() < .4 ? { a: 'use', i: u, tg: other() } : { a: 'spin' }; }
    case 'ura': { const t = other(); if (p.ib.some(z => z.h && !z.kn) && R() < .3) return { a: 'acc', tg: t }; if (p.sc > 0 && !p.jl && t != i && R() < .35) { const a = PLOTS.map((_, k) => k).filter(k => PLOTS[k][3](st, p, st.pl[t])); if (a.length) return { a: 'plot', k: a[Math.floor(R() * a.length)], tg: t }; } return { a: 'no' }; }
    case 'fork': return { r: Math.floor(R() * st.nd[p.pos][5].length) };
    case 'card': return { o: Math.floor(R() * cardOf(st)[3].length), tg: other() };
    case 'group': { const g = st.g, I = groupInfo(st); if (g.id == 'tap') return 25 + Math.floor(R() * 30); if (g.id == 'stop') return 9000 + Math.floor(R() * 2200); if (g.id == 'react') return 260 + Math.floor(R() * 300); if (g.id == 'odd') return 5000 + Math.floor(R() * 6000); if (g.id == 'hold') return 1500 + Math.floor(R() * 6000);
      if (I.kind == 'write') return CPU_OGIRI[Math.floor(R() * CPU_OGIRI.length)]; if (I.kind == 'pick') { const a = g.or.filter(j => j != i); return a[Math.floor(R() * a.length)]; } if (I.kind == 'people') return other(); return Math.floor(R() * I.o.length); }
  } return 1;
}
