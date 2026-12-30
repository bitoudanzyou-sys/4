// ===== 画面 =====
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const COL = ['#e2452f', '#2f7fd6', '#2f9e62', '#e59a00'], LS = { g(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, s(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const CL = !!window.claude, PAGE = /*PAGE*/'';
let CAN_ONLINE = /*ONLINE*/true && !!(window.crypto && crypto.subtle) && !CL, hub = null, netS = CL ? 'wait' : ''; // netS: Claudeのページでの接続確認 wait/ok/none
const RE = ['南無', '草', 'お察し', '因果', '天才'];
let room = null, scr = 'title', ui = {}, anim = null, lastKey = '', lastN = 0, waitAt = Date.now(), prof = {}, setup = { mode: 'long', cpu: 0 };
try { prof = JSON.parse(LS.g('gl_prof')) || {}; } catch (e) {}
prof = { id: prof.id || 'u' + Math.random().toString(36).slice(2, 12), name: prof.name || '', av: prof.av | 0 };
let sound = LS.g('gl_snd') !== '0', ac;
const saveProf = () => LS.s('gl_prof', JSON.stringify(prof));
function snd(k) { // 木魚とおりん
  if (!sound) return; try {
    ac = ac || new (window.AudioContext || webkitAudioContext)(); if (ac.state == 'suspended') ac.resume(); const t = ac.currentTime;
    for (const [f, v, d] of k == 'tok' ? [[420, .35, .09], [300, .25, .12]] : k == 'bad' ? [[110, .3, .7], [116, .25, .7]] : [[1046, .16, 1.8], [2093, .07, 1.2], [2799, .04, .8]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); }
  } catch (e) {}
}
// --- 似顔絵 ---
const AVN = ['会社員', 'ホスト', '老人', 'オス猫', 'ヤンキー', '坊主'] /* 6以降は彼女・妻の顔 */;
function av(t, c, p) {
  p = p || {}; const S = '#f6cfa8', K = '#17131f', d = p.dead, sad = p.h !== undefined && p.h <= 3, f = d ? '#d9dcec' : t == 3 ? '#e8a04c' : S;
  const fm = t >= 6, H = ['#2a1c2e', '#8a4b2a', '#c26a35', '#f2cf5b', '#3d2a22', '#b9b3c4'][t - 6];
  const back = ['', '', '', `<path d="M12 26L11 5L27 14ZM48 26L49 5L33 14Z" fill="${f}"/>`, '', '', `<path d="M10 28C7 5 53 5 50 28L53 58H7Z" fill="${H}"/>`, `<path d="M9 30C6 6 54 6 51 30Q53 42 47 46H13Q7 42 9 30Z" fill="${H}"/>`, `<path d="M42 12C60 8 60 32 53 46C52 34 48 26 42 20Z" fill="${H}"/><circle cx="45" cy="14" r="3.500" fill="#d3261c"/>`, `<path d="M9 34C5 6 55 6 51 34Q58 44 53 57H42L44 40H16L18 57H7Q2 44 9 34Z" fill="${H}"/>`, `<circle cx="30" cy="7" r="8" fill="${H}"/>`, `<path d="M8 32C2 4 58 4 52 32Q56 42 48 45H12Q4 42 8 32Z" fill="${H}"/>`][t] || '';
  const hair = [`<path d="M14 25C13 8 47 6 46 25L40 17L22 18Z" fill="${K}"/><path d="M14 24H46" stroke="none"/>`, `<path d="M12 26L9 14L18 13L20 4L29 9L38 3L41 11L51 12L48 26C44 18 38 16 32 21C26 16 17 18 12 26Z" fill="#f2cf5b"/><path d="M19 27L27 28M41 27L33 28" stroke="#a87f1c" stroke-width="2"/>`, `<path d="M13 28Q9 22 14 18Q15 24 16 30ZM47 28Q51 22 46 18Q45 24 44 30Z" fill="#fff" stroke="#bbb"/><path d="M22 40Q30 35 38 40Q35 45 30 42Q25 45 22 40Z" fill="#fff" stroke="#bbb"/>`, `<path d="M30 14V20M24 15L25 20M36 15L35 20" stroke="#9c5a16" stroke-width="2.5"/><path d="M8 35L18 37M8 41L18 40M52 35L42 37M52 41L42 40" stroke="${K}"/>`, `<path d="M12 24C8 6 22 4 34 5C50 5 52 14 47 24C42 15 24 16 12 24Z" fill="#7b3b17"/><path d="M19 25L27 28M41 25L33 28" stroke="${K}" stroke-width="2.4"/>`, `<path d="M14 24C15 9 45 9 46 24C40 15 20 15 14 24Z" fill="#5b5866"/><path d="M19 27L27 27M41 27L33 27" stroke="${K}" stroke-width="2.6"/>`,
    `<path d="M13 28C12 10 48 10 47 28C44 20 36 17 30 14C24 17 16 20 13 28Z" fill="${H}"/>`, `<path d="M13 28C11 9 49 9 47 28C43 24 41 20 40 17C32 24 20 23 13 28Z" fill="${H}"/>`, `<path d="M13 28C12 9 48 9 47 28C40 22 34 22 30 23C26 22 20 22 13 28Z" fill="${H}"/>`, `<path d="M13 29C12 9 48 9 47 29C42 25 32 20 28 14C25 21 18 26 13 29Z" fill="${H}"/>`, `<path d="M13 27C12 9 48 9 47 27C42 17 36 15 22 15C17 18 15 22 13 27Z" fill="${H}"/>`, `<path d="M13 28C10 8 50 8 47 28C45 21 38 20 34 15C28 21 18 20 13 28Z" fill="${H}"/>`][t] || '';
  const eye = d ? `<path d="M19 32Q23 35 26 32M34 32Q37 35 41 32" fill="none" stroke="${K}" stroke-width="2"/>` : sad ? `<path d="M20 30L26 33M40 30L34 33" stroke="${K}" stroke-width="2.4"/><path d="M22 36Q20 41 23 41Q25 40 22 36Z" fill="#53a7e8"/>` : `<circle cx="23" cy="32" r="2.4" fill="${K}"/><circle cx="37" cy="32" r="2.4" fill="${K}"/>`;
  const mo = fm && !sad ? `<path d="M25.500 40.500Q28 38.800 30 40Q32 38.800 34.500 40.500Q30 45 25.500 40.500Z" fill="#d6455d"/>` : t == 2 ? '' : sad ? `<path d="M26 43Q30 39 34 43" fill="none" stroke="${K}" stroke-width="2"/>` : `<path d="M26 40Q30 44 34 40" fill="none" stroke="${K}" stroke-width="2"/>`;
  return `<svg viewBox="0 0 60 60" aria-hidden="true">${back}<path d="M8 60C9 48 20 48 30 48S51 48 52 60Z" fill="${c}"/><path d="M24 48L30 56L36 48Z" fill="#fff"/><path d="M14 27C14 12 46 12 46 27C46 42 39 49 30 49S14 42 14 27Z" fill="${f}"/><path d="M39 17C45 22 45 40 34 48.500C41 47 46 39 46 27C46 22 43 18 39 17Z" fill="#000" opacity=".09"/>${eye}${fm ? `<path d="M18.500 31Q21 27.500 26 29.500M41.500 31Q39 27.500 34 29.500M18.500 31L16.500 29.500M41.500 31L43.500 29.500" fill="none" stroke="${K}" stroke-width="1.7" stroke-linecap="round"/><circle cx="19" cy="38" r="2.600" fill="#f08a8a" opacity=".5"/><circle cx="41" cy="38" r="2.600" fill="#f08a8a" opacity=".5"/>` : ''}${mo}${hair}${(t == 0 || t == 10) && !d ? `<rect x="18" y="28" width="10" height="8" rx="2" fill="none" stroke="${K}" stroke-width="1.6"/><rect x="32" y="28" width="10" height="8" rx="2" fill="none" stroke="${K}" stroke-width="1.6"/><path d="M28 31H32" stroke="${K}"/>` : ''}${d ? `<path d="M12 21H48" stroke="#fff" stroke-width="3"/><path d="M30 5L39 22H21Z" fill="#fff" stroke="#999"/>` : ''}${p.jl && !d ? `<path d="M10 0V60M22 0V60M38 0V60M50 0V60" stroke="#17131f" stroke-width="4"/><path d="M0 5H60M0 56H60" stroke="#17131f" stroke-width="5"/>` : ''}</svg>`;
}
const inner = (t, c, p, x, y, s) => av(t, c, p).replace('<svg ', `<svg x="${x}" y="${y}" width="${s}" height="${s}" `);
function hero() { // 祭壇
  let fl = ''; for (let i = 0; i < 15; i++) { const x = 8 + i * 27.4, y = 268 + (i % 3) * 9, c = i % 2 ? '#fff' : '#ffd02e'; let q = ''; for (let a = 0; a < 12; a++) q += `<ellipse cx="0" cy="-11" rx="4" ry="9" transform="rotate(${a * 30})"/>`; fl += `<g transform="translate(${x} ${y})"><path d="M0 0V60" stroke="#2f7a45" stroke-width="4"/><g fill="${c}" stroke="#17131f" stroke-opacity=".25">${q}</g><circle r="5" fill="#e59a00"/></g>`; }
  const fr = (x, y, r, i, s) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="6" y="8" width="92" height="112" fill="#000" opacity=".35"/><rect width="92" height="112" fill="#17131f"/><rect x="4" y="4" width="84" height="104" fill="none" stroke="#6b6478"/><rect x="11" y="11" width="70" height="90" fill="${['#cfe3f5', '#f7d6e2', '#e4ead0', '#f5e2bd'][i]}"/>${inner([0, 1, 2, 3][i], COL[i], s, 11, 31, 70)}<path d="M-3 26L36 -4L22 -4L-3 14ZM95 26L56 -4L70 -4L95 14Z" fill="#4d2d80"/></g>`;
  return `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" role="img" aria-label="鯨幕の前に並ぶ4人の遺影と菊の花"><path d="M0 0H400V34Q350 70 300 36Q250 72 200 36Q150 72 100 36Q50 70 0 34Z" fill="#4d2d80"/><path d="M0 34Q50 70 100 36Q150 72 200 36Q250 72 300 36Q350 70 400 34" fill="none" stroke="#ffd02e" stroke-width="5"/><path d="M0 214H400V300H0Z" fill="#fff"/><path d="M0 214H400V224H0Z" fill="#cfc7dc"/>${fr(16, 104, -5, 0, { h: 2 })}${fr(108, 88, 2, 1)}${fr(203, 90, -2, 2)}${fr(296, 104, 5, 3)}${fl}</svg>`;
}
// --- 盤面 ---
const SC = ['#ffc2cf', '#9ed8f2', '#ffd95a', '#f7a868', '#bcb0d3'], GL = { s: '生', x: '墓', b: '災', g: '福', c: '選', p: '絡', i: '札', L: '転' };
const RH = st => st.rows > 6 ? 28 : 36, cell = (st, i) => [st.nd[i][0] * 36 + 18, st.nd[i][1] * RH(st) + RH(st) / 2 + 2];
function board(st, pos) {
  const H = RH(st), h = H - 7, fk = st.ph == 'fork' && !anim ? st.nd[st.pl[st.cur].pos][5] : [], hide = anim && st.ph != 'fork' && anim.to != st.goal ? anim.to : -1;
  let s = `<svg class="bd" data-a="map" viewBox="0 0 360 ${st.rows * H + 4}" role="img" aria-label="人生の地図。押すと道の説明を表示"><g font-family="var(--min)" font-weight="800" text-anchor="middle">`, e = '';
  st.nd.forEach((n, i) => n[5].forEach(j => { const a = cell(st, i), b = cell(st, j), R = Math.max(n[3], st.nd[j][3]), d = `M${a}L${b}`; s += `<path d="${d}" stroke="#17131f" stroke-width="13" stroke-linecap="round"/>`; e += `<path d="${d}" stroke="${R < 0 ? '#fff' : ROUTES[R].c}" stroke-width="8" stroke-linecap="round"/>`; })); s += e;
  st.nd.forEach((n, i) => { const [x, y] = cell(st, i), op = st.op.includes(i) && i != hide, t = op ? n[4] : '?', S = t == 'L', q = fk.indexOf(i);
    if (t == 'x') s += `<path d="M${x - 14} ${y + h / 2 + 1}V${y - 4}Q${x} ${y - h + 2} ${x + 14} ${y - 4}V${y + h / 2 + 1}Z" fill="#6f6a7d" stroke="#17131f" stroke-width="2"/><text x="${x}" y="${y + 7}" font-size="15" fill="#fff">墓</text>`;
    else s += `<rect x="${x - 13}" y="${y - h / 2}" width="26" height="${h}" rx="${op ? 3 : 8}" fill="${q >= 0 ? '#17131f' : S ? '#d3261c' : SC[st.sb.filter(z => n[2] >= z).length]}" stroke="${q >= 0 ? '#ffd02e' : '#17131f'}" stroke-width="${q >= 0 ? 3 : 1.5}"/><text x="${x}" y="${y + 5}" font-size="14" fill="${q >= 0 ? '#ffd02e' : S ? '#fff' : op ? '#17131f' : '#00000059'}">${q >= 0 ? q + 1 : op ? GL[t] : '?'}</text>`; });
  s += '</g>'; const cnt = {}; pos.forEach(p => cnt[p] = (cnt[p] || 0) + 1); const seen = {};
  st.pl.map((_, i) => i).sort((a, b) => (a == st.cur) - (b == st.cur)).forEach(i => { const [x, y] = cell(st, pos[i]), n = cnt[pos[i]], k = seen[pos[i]] = (seen[pos[i]] || 0) + 1, o = n > 1 ? [[-7, -6], [8, -6], [-7, 7], [8, 7]][k - 1] : [0, 0], z = n > 1 ? 19 : 27;
    s += `<g class="tok" id="tk${i}" style="transform:translate(${x + o[0]}px,${y + o[1]}px)"><circle r="${z / 2}" fill="#fff" stroke="${COL[i]}" stroke-width="3"/>${inner(st.pl[i].av, COL[i], st.pl[i], -z / 2 + 2, -z / 2 + 2, z - 4)}</g>`; });
  return s + '</svg>';
}
const legend = st => `<div class="lg">${[...new Set(st.nd.map(n => n[3]))].filter(r => r >= 0).sort().map(r => `<p style="--c:${ROUTES[r].c}"><b>${ROUTES[r].n}</b>${ROUTES[r].x}</p>`).join('')}</div>`;
function wheel() { let s = ''; for (let i = 0; i < 5; i++) { const a = (i * 72 - 126) * Math.PI / 180, b = a + Math.PI * .4, m = a + Math.PI * .2; s += `<path d="M100 100L${100 + 92 * Math.cos(a)} ${100 + 92 * Math.sin(a)}A92 92 0 0 1 ${100 + 92 * Math.cos(b)} ${100 + 92 * Math.sin(b)}Z" fill="${['#17131f', '#fff', '#4d2d80', '#ffd02e', '#d3261c'][i % 5]}" stroke="#17131f" stroke-width="2"/><text x="${100 + 60 * Math.cos(m)}" y="${100 + 60 * Math.sin(m) + 12}" font-size="36" font-weight="800" text-anchor="middle" fill="${[0, 2, 4].includes(i % 5) ? '#fff' : '#17131f'}">${i + 1}</text>`; } return `<svg viewBox="0 0 200 208" aria-hidden="true"><g transform="translate(0 6)"><g class="rot" id="rot">${s}<circle cx="100" cy="100" r="22" fill="#fff" stroke="#17131f" stroke-width="3"/><text x="100" y="108" font-size="22" text-anchor="middle" font-family="var(--min)" font-weight="800">命</text></g></g><path d="M88 0H112L100 22Z" fill="#d3261c" stroke="#fff" stroke-width="2"/></svg>`; }

// --- 部品 ---
const yen = m => (m < 0 ? '-' : '') + (Math.abs(m) >= 10000 ? (Math.abs(m) / 10000).toFixed(1) + '億' : Math.abs(m) + '万');
const sg = (v, u, l) => v ? `<span class="${v > 0 ? 'up' : 'dn'}">${l || ''}${v > 0 ? '+' : '-'}${Math.abs(v)}${u}</span>` : '';
const diffs = (st, r) => { const it = st.pl.map((p, i) => { const d = r.d[i]; if (!r.rows && !d.some(Boolean)) return ''; return `<div style="--c:${COL[i]}"><b>${esc(p.name)}</b>${sg(d[0], '万')}${sg(d[1], '', '徳')}${sg(d[2], '', '心')}${r.rows ? `<span class="rw">${esc(r.rows[i] || '')}</span>` : ''}</div>`; }).join(''); return it ? `<div class="df">${it}</div>` : ''; };
const notes = r => r && r.nt.length ? `<div class="nt">${r.nt.map(esc).join('<br>')}</div>` : '';
const head = (k, t, s, c) => `<div class="${c || ''}"><div class="head"><div class="kj" aria-hidden="true">${esc(k)}</div><div><h2>${esc(t)}</h2>${s ? `<p>${esc(s)}</p>` : ''}</div></div></div>`;
const mvs = mv => mv ? `<details class="mv"><summary><b>${mv.roll}</b>が出た。道中の収支 ${sg(mv.pay, '万') || '0'}${mv.nt.some(x => /追い抜|鉢合|一番乗|を通って/.test(x)) ? `<br>${mv.nt.filter(x => /追い抜|鉢合|一番乗|を通って/.test(x)).map(esc).join('<br>')}` : ''}</summary>${mv.jt ? `<p>${esc(mv.jt)}</p>` : ''}${mv.nt.filter(x => !/追い抜|鉢合|一番乗|を通って/.test(x)).map(x => `<p>${esc(x)}</p>`).join('')}</details>` : '';
const arrest = st => (st.al || []).filter(a => a[1] == '罪').map(([i, k, t, w]) => { const p = st.pl[i]; return `<div class="arr"><div class="fr">${av(p.av, COL[i], Object.assign({}, p, { jl: 1, h: 1 }))}</div><div><strong>逮捕</strong><b>${esc(p.name)}・前科${p.rec}犯</b></div><p>${esc(w)}</p><ul>${p.dead ? '<li>すでに死んでいるので、服役は免除</li>' : '<li>次の番は刑務所。すごろくは1回休み</li><li>仕事はクビ。求人も1つ減る</li>'}<li>これからの給料は3割減</li><li>最後の裁きで1犯につき-150点</li></ul></div>`; }).join('');
const MCOL = ['#8a5bb5', '#c2557a', '#3c8d8a', '#b0762a', '#4d6fb8', '#6b7a3a'];
const mateLine = M => `${M[3] ? `<span class="${M[3] > 0 ? 'up' : 'dn'}">毎回${M[3] > 0 ? '+' : ''}${M[3]}万</span>` : '<span>お金の影響なし</span>'}${M[4] ? `<span class="${M[4] > 0 ? 'up' : 'dn'}">${M[4] > 0 ? '心が癒やされる' : '心が削られる'}</span>` : ''}`;
const gis = (st, na) => (na ? '' : arrest(st)) + (st.al || []).filter(a => a[1] != '罪').map(([i, k, t, w]) => `<div class="gi al"><span class="gk" aria-hidden="true">${esc(k)}</span><div><b>${esc(st.pl[i].name)}: ${esc(t)}</b><p>理由: ${esc(w)}</p></div></div>`).join('') + (st.gi || []).map(([i, x, w]) => `<div class="gi"><span class="gk" aria-hidden="true">札</span><div><b>${esc(st.pl[i].name)}${x < 0 ? 'は札を拾いそこねた' : 'が札「' + ITEMS[x][0] + '」を入手'}</b><p>理由: ${esc(w)}</p><p>${x < 0 ? '持てるのは3枚まで。使って空けておこう。' : '効果: ' + ITEMS[x][1]}</p></div></div>`).join('');
const TPH = ['turn', 'fork', 'card', 'res'], many = st => room.local && st.pl.filter(p => !p.cpu).length > 1;
// 裏の目標は、スマホを受け取った本人だけの画面(裏の時間・行事)にしか出さない。すごろくはみんなで見るので出さない
// 4台の時と、人間が1人だけの時は、のぞく人がいないので自分の番にも出す
function goalOf(st) {
  const id = actor(st); let p = null;
  if (['ura', 'group'].includes(st.ph)) { if (id && !pass(st, id)) p = st.pl.find(q => q.id == id); }
  else if (TPH.includes(st.ph) && !many(st)) { const c = st.pl[st.cur]; if (!c.cpu && (room.local || c.id == room.me.id)) p = c; }
  return p && MISSIONS[p.ms] ? p : null;
}
function goalBar(p) { const M = MISSIONS[p.ms], ok = M[2](p); return `<div class="goal ${ok ? 'ok' : ''}"><b>${esc(p.name)}の目標</b><span>${M[1]}</span><em>${ok ? '達成中' : 'いま'} ${M[3](p)}</em></div>`; }
const toast = t => { const e = document.createElement('div'); e.className = 'toast'; e.textContent = t; $('#app').append(e); setTimeout(() => e.remove(), 1800); };
const mine = st => room.local ? null : st.pl.findIndex(p => p.id == room.me.id);
function actor(st) { // この端末で今入力する人
  const nd = need(st), inp = room.inputs();
  if (!room.local) return nd.includes(room.me.id) && !(room.me.id in inp) ? room.me.id : null;
  return nd.find(id => !(id in inp) && !st.pl.find(p => p.id == id).cpu) || null;
}

// --- 画面ごとのHTML ---
function vTitle() {
  const code = /^#[A-Z0-9]{6}$/.test(location.hash) ? location.hash.slice(1) : '', last = CAN_ONLINE && !code && LS.g('gl_last') && LS.g('gl8_room_' + LS.g('gl_last')) ? LS.g('gl_last') : '';
  return `<div class="scr"><div class="hero">${hero()}</div><div class="ttl"><h1>ご愁傷さまライフ</h1><p>4人の男が、生まれて、モテずに、成仏する。</p></div><div class="pad col"><div id="saves">${vSaves()}</div>${last ? `<button class="line" data-a="join" data-c="${esc(last)}">前回の部屋 ${esc(last)} に戻る</button>` : ''}
  <div><label for="nm">故人(予定)のお名前</label><input type="text" id="nm" maxlength="8" autocomplete="off" placeholder="8文字まで" value="${esc(prof.name)}"></div>
  <div class="avs" role="group" aria-label="遺影を選ぶ">${AVN.map((n, i) => `<button data-a="av" data-i="${i}" aria-label="${n}" aria-pressed="${prof.av == i}">${av(i, COL[i % 4])}</button>`).join('')}</div>
  ${CAN_ONLINE ? (code ? `<button class="main" data-a="join" data-c="${code}">部屋 ${code} に参列する</button><button class="line" data-a="create">別の部屋をつくる</button>` : `<button class="main" data-a="create">部屋をつくる</button>`) + `<div class="row"><input type="text" id="cd" maxlength="6" autocapitalize="characters" autocomplete="off" aria-label="部屋コード" placeholder="部屋コード6文字"><button class="line" data-a="joinc">入る</button></div>` : `<p class="nt">${netS == 'wait' ? '別々のスマホで遊べるか確認しています…' : (code ? '部屋 ' + code + ' には、いまは入れません。' : '') + '別々のスマホで遊ぶには、このページに招待されたアカウントでClaudeにログインして開いてください。いまは1台で回す遊び方だけができます。'}</p>`}
  <button class="${CAN_ONLINE ? 'line' : 'main'}" data-a="local">1台のスマホを回して遊ぶ</button>
  <button class="text" data-a="rule">遊び方</button><p class="sm"><b>18歳以上向け。</b>下ネタ、ドラッグ、不謹慎な冗談を多く含みます。${CL ? "" : "登録不要。"}プレイヤーは全員、男として生まれます。登場する団体・人物・人生はすべて架空です。</p></div></div>`;
}
function vSaves() {
  const S = Object.entries(Saves.all).sort((a, b) => b[1].at - a[1].at), t = a => { const d = new Date(a); return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const w = Saves.cloud == 'wait' ? '<p class="wait">クラウドのセーブを確認しています…</p>' : Saves.cloud == 'slow' ? '<p class="wait">クラウドのセーブをまだ確認できません。</p>' : '';
  return (S.length ? `<h2 style="font-size:22px">続きから</h2>${S.map(([k, s]) => `<div class="sv"><button class="line" data-a="resume" data-k="${esc(k)}"><b>${s.done ? '結果を見る' : esc(s.round) + '巡目 / ' + esc(s.R) + '巡'}</b><small>${esc(s.names)}<br>${t(s.at)}</small></button><button class="text" data-a="delsv" data-k="${esc(k)}">消す</button></div>`).join('')}` : '') + w;
}
const RULE = `<h2>遊び方</h2><div class="col" style="margin-top:10px"><p><b>すごろくと行事の結果は、みんなで見ます。</b>「スマホを渡してください」が出た時だけ、本人以外は見ないでください。<b>自分の裏の目標は、その画面でだけ確認できます。</b></p><p><b>裏の時間:</b> 1巡に1回、全員に順番にスマホを回します。借金を負わせる、通報する、女を寝取るなど、誰かを陥れるか、やられた犯人を名指しできます。結果はすぐあとの「人生新聞」に出ます。成功すれば犯人は伏せられ、失敗するとばれます。名指しが当たれば慰謝料200万。真犯人は最後に全部発表されます。悪だくみは1件-30点、4件目からは-90点。</p><p><b>お金の増やし方:</b> 闇市で札を買い、社会人からは株と賭場も使えます。株は巡の終わりに値段が動きます。</p><p>順番に「命の輪」(1〜5)を回し、出た数だけ人生を進みます。<b>マスの中身は誰かが止まるまでわかりません。</b>就職も恋も、いつ来るかは運しだい。家族は<b>彼女→結婚→妊娠→出産→孫</b>の順に進み、<b>プレイヤーは全員男。彼女と妻は、3人の女性から自分で選べます</b>。相手によって、毎回のお金や心が変わります。</p><p><b>逮捕</b>されると仕事を失い、次の番は刑務所で1回休み。脱獄に成功すれば、すぐ動けます。前科がつくと給料は3割減、最後の裁きでも1犯につき-150点。墓に着いたら死にますが、死んだあとも「あの世」から参加できます。</p><p><b>大きい目</b>は歩合が増え、追い抜いた相手から40万、新しい年代に一番乗りで100万。同じマスで<b>鉢合わせ</b>すると、どちらかが80万を失います。</p><p><b>お金</b>は多いほどよく、<b>徳</b>は裁きで1につき60点。<b>心</b>は0で強制休養、1につき30点。</p><p><b>分かれ道</b>では、残りの歩数を持ったまま好きな道を選べます。道の色で、起きやすいことや歩合が変わります。地図を押すと説明が出ます。</p><p><b>札が増えるのは3つの時だけ:</b> 1の目が出た時、「札」マスに止まった時、一部のできごとの結果。最初は1枚、持てるのは3枚まで。自分の番に、輪を回す前に1枚使えます。<b>他人の番</b>には「幸か不幸か」に賭けられます。当たれば幸+40万、不幸+30万、外れは-20万。</p><p>1巡ごとに<b>全員参加の行事</b>(大喜利、裁判、弔辞、誰が書いたか、ミニゲームなど)。最後は辞世の言葉を残し、閻魔の裁きで総得点を競います。最初に選ぶ<b>裏の人生目標</b>は+500点。</p><p>ゲームは1手ごとに自動セーブされ、タイトルの「続きから」で再開できます。4台で遊ぶ時は、同じリンクを開けば戻れます。誰かが抜けたら、ほかの人が代わりに進められます。</p></div>`;
const seg = (k, o) => `<div class="seg">${o.map(([v, l]) => `<button data-a="set" data-k="${k}" data-v="${v}" aria-pressed="${setup[k] == v}">${l}</button>`).join('')}</div>`;
const link = () => (CL && PAGE || location.href.split('#')[0]) + '#' + room.code;
function vLobby() {
  const L = room.lobby().slice(0, 4), first = L[0] && L[0].id == room.me.id, inn = L.some(p => p.id == room.me.id), n = L.length, tot = Math.min(4, n + +setup.cpu);
  let q = ''; try { const g = qrcode(0, 'M'); g.addData(link()); g.make(); q = `<img class="qr" alt="参加用QRコード" src="${g.createDataURL(5, 8)}">`; } catch (e) {}
  return `<div class="scr"><div class="ttl"><p>部屋コード</p><div class="code">${esc(room.code)}</div></div><div class="pad col">${q}
  <div class="row"><button class="main" data-a="copy">招待リンクをコピー</button></div>
  <div class="seat">${[0, 1, 2, 3].map(i => L[i] ? `<div style="border-color:${COL[i]}">${av(L[i].av | 0, COL[i])}${esc(L[i].name)}</div>` : `<div class="e">${i < tot ? 'CPU' : '空席'}</div>`).join('')}</div>
  ${!inn ? '<p class="wait">満席です。この部屋は4人まで。</p>' : first ? `<label>長さ</label>${seg('mode', [['long', 'じっくり<br>4人で約60分'], ['short', '早死に<br>4人で約30分']])}${n < 4 ? `<label>空席の扱い</label>${seg('cpu', [[0, '空けておく'], [4, 'CPUで埋める']])}` : ''}<button class="main" data-a="start" ${tot < 2 ? 'disabled' : ''}>${tot < 2 ? '2人から始められます' : tot + '人で生まれる'}</button>` : `<p class="wait">${esc(L[0].name)}さんが開始するのを待っています。</p>`}
  <button class="text" data-a="rule">遊び方</button><button class="text" data-a="quit">部屋を出る</button></div></div>`;
}
function vSetup() {
  const n = ui.ln = ui.ln || 4; ui.nm = ui.nm || [prof.name || '', '', '', ''];
  return `<div class="scr"><div class="ttl"><h2>1台で回して遊ぶ</h2></div><div class="pad col"><label>参加者(空欄はCPU)</label>${[0, 1, 2, 3].map(i => `<input type="text" class="ln" id="ln${i}" maxlength="8" autocomplete="off" aria-label="${i + 1}人目の名前" placeholder="${i + 1}人目" value="${esc(ui.nm[i])}">`).join('')}<label>長さ</label>${seg('mode', [['long', 'じっくり<br>4人で約60分'], ['short', '早死に<br>4人で約30分']])}<button class="main" data-a="lstart">生まれる</button><button class="text" data-a="home">戻る</button></div></div>`;
}
const chips = st => { const nd = need(st), inp = room.inputs(); return st.pl.map((p, i) => { const V = { m: p.m, k: p.k, h: p.h, c: p.it.length }, s = p.jl && !p.dead && !nd.includes(p.id) ? '獄中' : !nd.includes(p.id) ? '' : p.id in inp ? '済' : ['group', 'intro', 'gres', 'news', 'ura'].includes(st.ph) ? '…' : ''; return `<button class="pc ${st.cur == i && ['turn', 'fork', 'card', 'res'].includes(st.ph) ? 'now' : ''} ${p.cpu || room.online(p.id) ? '' : 'off'}" style="--c:${COL[i]}" data-a="info" data-i="${i}">${av(p.av, COL[i], p)}<b>${esc(p.name)}</b><span class="y ${V.m < 0 ? 'neg' : ''}">${yen(anim && i == st.cur && anim.m0 !== undefined ? anim.m0 : V.m)}</span><span>${anim && i == st.cur ? '…' : `徳${V.k} 心${V.h}`}</span><span class="ic">札${V.c}</span>${s ? `<span class="st">${s}</span>` : ''}</button>`; }).join(''); };
const pass = (st, id) => many(st) && ['intro', 'group', 'ura'].includes(st.ph) && ui.ho != st.n + id;
const btn = (l, v, c) => `<button class="${c || 'main'}" data-a="sub" data-v='${esc(JSON.stringify(v))}'>${l}</button>`;
const tgs = (st, me) => `<div class="opt">${st.pl.map((p, i) => i == me ? '' : `<button data-a="tg" data-i="${i}">${esc(p.name)}<small>${yen(p.m)} / 徳${p.k} / 心${p.h}</small></button>`).join('')}</div>`;

const dl = d => [[d[0], yen], [d[1], v => '徳' + (v > 0 ? '+' : '') + v], [d[2], v => '心' + (v > 0 ? '+' : '') + v]].filter(x => x[0]).map(([v, f]) => `<span class="${v > 0 ? 'up' : 'dn'}">${f(v)}</span>`).join(' ');
const back = '<button class="text" data-a="nouse">もどる</button>', unk = p => p.ib.some(x => x.h && !x.kn);
function vUra(st, my) { // 裏の時間。本人だけが見る
  const p = st.pl[my], P = ui.pn, dis = x => x ? '' : 'disabled', H = (t, s) => head('裏', t, s);
  if (P == 'acc') return H('犯人は誰だ', '名指しは新聞にのる') + `<div class="pad col"><p>当たれば慰謝料200万。人違いなら100万を払います。</p><div class="opt">${st.pl.map((q, i) => i == my ? '' : `<button data-a="go" data-v='${JSON.stringify({ a: 'acc', tg: i })}'>${esc(q.name)}</button>`).join('')}</div>${back}</div>`;
  if (ui.pk !== undefined) { const T = PLOTS[ui.pk]; return H(T[1], '誰を陥れる?') + `<div class="pad col"><p>${T[2]}。</p><div class="opt">${st.pl.map((q, i) => i == my ? '' : `<button data-a="go" data-v='${JSON.stringify({ a: 'plot', k: ui.pk, tg: i })}' ${dis(T[3](st, p, q))}>${esc(q.name)}<small>${T[3](st, p, q) ? '成功率 ' + Math.round(T[4](p, q) * 100) + '%' : '今は狙えない'}</small></button>`).join('')}</div>${back}</div>`; }
  const mail = p.ib.length ? `<div class="ibx"><b>前の裏の時間に、君がやられたこと</b>${p.ib.map(x => `<div><span>${x.h && !x.kn ? '何者かの' : ''}${esc(x.x)}${x.h && x.kn ? '(犯人: ' + esc(st.pl[x.by].name) + ')' : ''}</span> ${dl(x.d)}${x.a.map(t => `<small>${esc(t)}</small>`).join('')}</div>`).join('')}${unk(p) ? '<button class="line" data-a="pn" data-k="acc">犯人を名指しする</button>' : ''}</div>` : '';
  const can = PLOTS.map((T, k) => k).filter(k => st.pl.some((q, i) => i != my && PLOTS[k][3](st, p, q)));
  return H('裏の時間', p.name + 'さんだけの画面・できることは1つ') + `<div class="pad col">${mail}<button class="main" data-a="go" data-v='{"a":"no"}'>何もしない</button><h3>誰かを陥れる(残り${p.sc}回)</h3>${p.jl ? '<p>服役中は使えません。</p>' : p.sc < 1 ? '<p>回数は2巡に1回、または誰かにやられると増えます。</p>' : `<div class="opt">${can.map(k => `<button data-a="pk" data-i="${k}">${PLOTS[k][1]}<small>${PLOTS[k][2]}</small></button>`).join('')}</div><p class="sm">成功すれば犯人は伏せられ、失敗すると新聞に名前が出ます。やりすぎると最後の裁きで減点。</p>`}</div>`;
}
function vTurn(st, my, nt) { // すごろくの番。みんなで見る
  const p = st.pl[my], ad = adultNow(st, p), P = ui.pn, dis = x => x ? '' : 'disabled', later = ad ? '' : p.dead ? '死者は使えません' : p.jl ? '服役中は使えません' : '社会人から';
  if (P == 'shop') return `<div class="pad col"><h2>闇市</h2><p>所持金 ${yen(p.m)}・札 ${p.it.length} / 3枚。買えるのは1番に1つ。</p><div class="opt">${wares(st).map((x, k) => `<button data-a="go" data-v='${JSON.stringify({ a: 'shop', i: k })}' ${dis(p.m >= PRICE[x] && p.it.length < 3)}>札「${ITEMS[x][0]}」 ${PRICE[x]}万<small>${ITEMS[x][1]}</small></button>`).join('')}</div>${back}</div>`;
  if (P == 'stock') return `<div class="pad col"><h2>株</h2><p>所持金 ${yen(p.m)}。値段は巡の終わりに動き、死後に自動で清算されます。</p>${STOCKS.map((S, k) => `<div class="stk"><div><b>${S[0]}</b><small>${S[1]}</small><small>1株 <b>${st.px[k]}万</b>・保有 ${p.sk[k]}株</small></div><div class="row">${[1, 3].map(n => `<button class="line" data-a="go" data-v='${JSON.stringify({ a: 'buy', k, n })}' ${dis(p.m >= st.px[k] * n && p.sk[k] + n <= 20)}>${n}株買う</button>`).join('')}<button class="line" data-a="go" data-v='${JSON.stringify({ a: 'sell', k })}' ${dis(p.sk[k])}>全部売る</button></div></div>`).join('')}${back}</div>`;
  if (P == 'gam') return `<div class="pad col"><h2>賭場</h2><p>所持金 ${yen(p.m)}。賭けられるのは1番に1回。</p>${GAMBLES.map((G, k) => `<div class="stk"><div><b>${G[1]}</b><small>${G[2]}</small></div><div class="row">${STAKES.map((b, n) => `<button class="line" data-a="go" data-v='${JSON.stringify({ a: 'gam', k, n })}' ${dis(p.m >= b)}>${b}万</button>`).join('')}</div></div>`).join('')}${back}</div>`;
  const M = (k, t, s, ok) => `<button data-a="pn" data-k="${k}" ${dis(ok)}>${t}<small>${s}</small></button>`;
  return `<div class="pad col">${nt}<h2>${esc(p.name)}さんの番</h2><button class="main" data-a="spin">${p.jl && !p.dead ? '刑務所で目を覚ます' : p.skip ? '今回は休む' : p.dead ? 'あの世で過ごす' : '命の輪を回す'}</button><p class="sm">回す前にできること(しなくてもよい)</p><div class="opt tm">${M('shop', '闇市', st.did.shop ? 'この番は済み' : canDeal(st, p) ? '札を買う' : later, !st.did.shop && canDeal(st, p))}${M('stock', '株', later || '売り買い', ad)}${M('gam', '賭場', later || (st.did.gam ? 'この番は済み' : '一発逆転'), ad && !st.did.gam)}</div><h3>手持ちの札 ${p.it.length} / 3枚${st.used ? '(この番はもう使った)' : ''}</h3>${p.it.length ? `<div class="opt">${p.it.map((x, j) => `<button data-a="use" data-i="${j}" ${st.used || ITEMS[x][2] == 2 ? 'disabled' : ''}>札「${ITEMS[x][0]}」<small>${ITEMS[x][1]}</small></button>`).join('')}</div>` : ''}</div>`;
}
function vNews(st, act) { // 裏の時間のあと、みんなで見る画面
  const N = st.nv; return head('報', '人生新聞', st.round + '巡目・ここからは全員で見る') + `<div class="pad col">${arrest(st)}${N.l.length ? N.l.map(([i, k, t]) => `<div class="gi al"><span class="gk" aria-hidden="true">${esc(k)}</span><div><b style="color:${COL[i]}">${esc(st.pl[i].name)}</b><p style="color:var(--ink)">${esc(t)}</p></div></div>`).join('') : '<p class="body">裏では何も起きなかった。全員、善人のふりをしている。</p>'}<h3>株価</h3><table class="tb nwt">${N.px.map(([a, b], k) => `<tr><td>${STOCKS[k][0]}<small>${b > a ? STOCKS[k][4] : b < a ? STOCKS[k][5] : '動きなし'}</small></td><td class="${b < a ? 'dn' : 'up'}">${a}→${b}万</td></tr>`).join('')}</table>${act ? btn('次は、みんなの行事', 1) : '<p class="wait">全員の確認を待っています。</p>'}</div>`;
}

function vMain(st) {
  const id = actor(st), cur = st.pl[st.cur], my = id ? st.pl.findIndex(p => p.id == id) : mine(st), me = st.pl[my], act = !!id;
  if (anim && anim.walk) return `<p class="wait" style="padding-top:24px;font-size:18px">${esc(cur.name)}は「${ROUTES[st.nd[st.mv.path[st.mv.seg]][3]].n}」を進んでいる…</p>`;
  if (anim) return `<div class="whl">${wheel()}<p class="min" style="font-size:20px">${esc(cur.name)}の運命は…</p></div>`;
  if (act && pass(st, id)) return `<div class="pad col" style="text-align:center"><div style="width:130px;margin:auto">${av(me.av, COL[my], me)}</div><h2>${esc(me.name)}さんに<br>スマホを渡してください</h2><p>${st.ph == 'ura' ? '裏の時間です。ここから先は本人だけの秘密。ほかの人は画面を見ないこと。' : 'ほかの人は、画面から目をそらして黙祷。'}</p><button class="main" data-a="ho">受け取った</button></div>`;
  const W = n => `<p class="wait">${n}</p>`;
  switch (st.ph) {
    case 'intro': {
      if (!act) return head('生', '誕生', '全員がそろうまで、産道でお待ちください') + '<div class="pad">' + W('ほかの人が親を受け入れるのを待っています。') + '</div>';
      const P = PARENTS[me.par];
      return head('親', P[0], me.name + 'さんの親ガチャ結果') + `<div class="pad col"><p class="body">${esc(P[1])}</p><div class="df"><div style="--c:${COL[my]}"><b>初期ステータス</b><span class="up">${yen(me.m)}</span><span>徳${me.k}</span><span>心${me.h}</span></div></div><div class="gi"><span class="gk" aria-hidden="true">札</span><div><b>最初の札「${ITEMS[me.it[0]][0]}」</b><p>${ITEMS[me.it[0]][1]}</p></div></div><h3>裏の人生目標を1つ選ぶ(+500点、他人には秘密)</h3><div class="opt">${me.mo.map((m, j) => `<button data-a="sub" data-v="${j}">${MISSIONS[m][0]}<small>${MISSIONS[m][1]}</small></button>`).join('')}</div></div>`;
    }
    case 'turn': {
      const nt = st.note ? `<div class="col" style="margin-bottom:12px"><b>${esc(st.note.t)}</b><p>${esc(st.note.x)}</p>${gis(st)}${diffs(st, st.note)}${notes(st.note)}</div>` : '';
      if (act) {
        if (ui.use !== undefined && me.it[ui.use] !== undefined) { const T = ITEMS[me.it[ui.use]]; return `<div class="pad col"><h2>${T[0]}を使う</h2><p>${T[1]}</p>${T[2] == 1 ? '<b>誰に?</b>' + tgs(st, my) : btn('使う', { a: 'use', i: ui.use })}<button class="text" data-a="nouse">やめる</button></div>`; }
        return vTurn(st, my, nt);
      }
      const b = !room.local && my >= 0 && st.cur != my ? (room.me.bet && room.me.bet.tn == st.tn ? room.me.bet.v : 0) : null;
      return `<div class="pad col">${nt}<h2>${esc(cur.name)}さんの番</h2>${b === null ? W('運命が回るのを待っています。') : `<p>この番、${esc(cur.name)}さんに起きるのは?</p><div class="row"><button class="line" data-a="bet" data-v="1" aria-pressed="${b == 1}" ${b == 1 ? 'style="background:var(--kiku)"' : ''}>幸に賭ける</button><button class="line" data-a="bet" data-v="-1" aria-pressed="${b == -1}" ${b == -1 ? 'style="background:var(--kiku)"' : ''}>不幸に賭ける</button></div><p class="sm">当たり: 幸+40万 / 不幸+30万。外れ: -20万。輪が回るまで変更できます。</p>`}</div>`;
    }
    case 'fork': {
      const nx = st.nd[cur.pos][5], left = st.mv.roll - st.mv.path.length;
      return `<div class="pad col fk"><h2>分かれ道。残り${left}歩</h2>${act ? '' : W(esc(cur.name) + 'さんが道を選んでいます。')}<div class="opt">${nx.map((n, j) => { const R = ROUTES[st.nd[n][3]]; return `<button class="rt" style="--c:${R.c}" data-a="sub" data-v='{"r":${j}}' ${act ? '' : 'disabled'}><span>${j + 1}</span><div>${R.n}<small>${R.x}</small></div></button>`; }).join('')}</div></div>`;
    }
    case 'card': {
      const C = cardOf(st), mv = st.mv, info = mvs(mv);
      if (st.c.s === 'mate') return head(C[0], C[1], cur.name + 'さん・' + age(st, cur) + '歳') + `<div class="pad col mts">${info}${gis(st)}<p class="body">${esc(C[2])}</p><div class="opt">${st.c.m.map((j, x) => { const M = MATES[j], P = mateP(st, st.c, x); return `<button class="mt" data-a="opt" data-i="${x}" data-t="0" ${act ? '' : 'disabled'}>${av(M[9], MCOL[j % 6])}<div>${M[0]} <i>${M[1]}</i><small>${M[2]}</small><small class="ef">${mateLine(M)}<span>${P == 1 ? '必ず成功' : '脈: ' + (P > .9 ? 'あり' : P > .7 ? 'ふつう' : 'うすい')}</span></small></div></button>`; }).join('')}<button data-a="opt" data-i="${st.c.m.length}" data-t="0" ${act ? '' : 'disabled'}>${C[3][st.c.m.length][0]}</button></div><p class="sm">「毎回」の効果は進むたびに起きます。彼女のうちは半分、結婚すると全額。裏の顔は結婚するまでわかりません。</p>${act ? '' : W(esc(cur.name) + 'さんが相手を選んでいます。')}</div>`;
      if (act && ui.opt !== undefined) return head(C[0], C[1], '誰を巻き込む?') + `<div class="pad col"><p class="pick">${esc(C[3][ui.opt][0])}</p>${tgs(st, my)}<button class="text" data-a="noopt">選びなおす</button></div>`;
      return head(C[0], C[1], cur.name + 'さん・' + STAGES[stageOf(st, cur)] + (cur.dead ? '' : '・' + age(st, cur) + '歳')) + `<div class="pad col">${info}${gis(st)}<p class="body big">${esc(C[2])}</p><div class="opt">${C[3].map((o, j) => `<button data-a="opt" data-i="${j}" data-t="${o[2] ? 1 : 0}" ${act ? '' : 'disabled'}>${esc(o[0])}${o[3] ? `<small>${esc(o[3])}</small>` : o[2] ? '<small>相手を選ぶ</small>' : ''}</button>`).join('')}</div>${act ? '' : W(esc(cur.name) + 'さんが人生を選んでいます。野次をどうぞ。')}</div>`;
    }
    case 'ura': return act ? vUra(st, my) : head('裏', '裏の時間', '全員が、ひとりずつ何かをたくらんでいる') + '<div class="pad">' + W('ほかの人を待っています。') + '</div>';
    case 'news': return vNews(st, act);
    case 'res': case 'gres': {
      const r = st.r, mv = st.mv, m = st.ph == 'res' ? mood(r.d[st.cur]) : 0;
      return head(r.k, r.t, st.ph == 'res' ? cur.name + 'さん・' + (cur.dead ? (r.death ? '永眠' : 'あの世') : age(st, cur) + '歳') : '結果発表', m < 0 || r.death ? 'bad' : m > 0 ? 'good' : '') + `<div class="pad col">${arrest(st)}${r.pick ? `<div><span class="pick">${esc(r.pick)}</span></div>` : ''}${r.pick ? '' : mvs(mv)}<p class="body big">${esc(r.x)}</p>${r.death ? `<p class="min" style="font-size:23px">${esc(r.death)}</p>` : ''}${diffs(st, r)}${notes(r)}${gis(st, 1)}${r.b && r.b.length ? `<p class="sm">野次馬の賭け: ${r.b.map(b => esc(st.pl[b[0]].name) + '(' + (b[1] > 0 ? '幸' : '不幸') + ')' + (b[2] > 0 ? '+' : '') + b[2] + '万').join('、')}</p>` : ''}${act ? btn(st.ph == 'res' && r.death ? '合掌' : '次へ', 1) : W(st.ph == 'res' ? cur.cpu ? '' : esc(cur.name) + 'さんが「次へ」を押すと進みます。' : '全員の確認を待っています。')}${!act && cur.cpu && st.ph == 'res' ? '<button class="main" data-a="cpuok">次へ</button>' : ''}</div>`;
    }
    case 'group': {
      const g = st.g, I = groupInfo(st), T = g.tg >= 0 ? st.pl[g.tg] : null, tx = `<p class="body">${esc(I.x)}</p>`; let b = '';
      if (I.kind == 'pick') b = `<p>いちばん気に入ったものは?${act && g.id != 'choji' ? '自分の答えには入れられません。' : ''}</p><div class="opt">${g.or.map(j => `<button data-a="sub" data-v="${j}" ${!act || j == my ? 'disabled' : ''}>${esc(g.a[j])}</button>`).join('')}</div>`;
      else if (!act) b = tx;
      else if (I.kind == 'write') b = `${tx}<textarea id="og" maxlength="40" rows="3" placeholder="40文字まで" aria-label="答え"></textarea><button class="main" data-a="og">これで出す</button>`;
      else if (I.kind == 'people') b = tx + `<div class="opt two">${st.pl.map((p, i) => i == my ? '' : `<button data-a="sub" data-v="${i}">${esc(p.name)}</button>`).join('')}</div>`;
      else if (I.kind == 'opts') b = tx + `${g.id == 'yosou' ? `<b>${my == g.tg ? 'あなたの本音は?' : esc(T.name) + 'さんはどっちを選ぶ?'}</b>` : ''}<div class="opt">${I.o.map((o, i) => `<button data-a="sub" data-v="${i}">${esc(o)}</button>`).join('')}</div>`;
      else if (g.id == 'odd') b = tx + `<div id="odd"><button class="main" id="odst">さがしはじめる</button></div>`;
      else b = tx + `<button class="pad8" id="mg">${g.id == 'hold' ? '押し続ける' : '押して開始'}</button>`;
      const w = need(st).length == 1 ? esc(st.pl.find(p => p.id == need(st)[0]).name) + (g.id == 'choji' ? 'さんが弔辞を選んでいます。' : 'さんが言い訳を考えています。') : 'ほかの人を待っています。';
      return head(I.k, I.t, (g.id == 'jisei' ? '最後の行事' : st.round + '巡目の行事') + (T ? '・主役は' + T.name + 'さん' : '')) + `<div class="pad col">${b}${act ? '' : W(w)}</div>`;
    }
    case 'court': {
      const i = st.co[st.ci], p = st.pl[i], S = score(st, p);
      return head('閻', '閻魔の裁き', '下から順に ' + (st.ci + 1) + '人目') + `<div class="pad col"><div class="crt"><div class="kai" role="img" aria-label="戒名 ${kaimyo(p)}">${[...kaimyo(p)].map(c => `<i>${c}</i>`).join('')}</div><div style="text-align:center"><div class="fr">${av(p.av, COL[i], p)}</div><h2 style="margin-top:8px">${esc(p.name)}</h2></div></div><p><b>死因</b> ${esc(p.cause)}</p>${p.last ? `<p><b>辞世</b></p><p class="min" style="font-size:22px">「${esc(p.last)}」</p>` : ''}<table class="tb">${S.L.map(l => `<tr><td>${esc(l[0])}</td><td class="${l[1] < 0 ? 'dn' : ''}">${l[1]}</td></tr>`).join('')}<tr><td><b>人生の総得点</b></td><td>${S.sum}点</td></tr></table>${act ? btn('判決を受け入れる', 1) : p.cpu ? '<button class="main" data-a="cpuok">次の故人へ</button>' : W(esc(p.name) + 'さんが判決を受け入れるのを待っています。')}<details><summary>${esc(p.name)}さんの年表</summary>${chron(p)}</details></div>`;
    }
    case 'end': {
      const o = [...st.co].reverse();
      return `<div class="ttl"><p>最も評価された人生</p><h1>${esc(st.pl[o[0]].name)}</h1><p>もう死んでいますが、おめでとうございます。</p></div><div class="pad col">${o.map((i, r) => `<div class="rank ${r ? '' : 'one'}" style="--c:${COL[i]}"><span class="no">${r + 1}位</span>${av(st.pl[i].av, COL[i], st.pl[i])}<div><b>${esc(st.pl[i].name)}</b><br><span class="sm">${kaimyo(st.pl[i])}</span></div><b>${score(st, st.pl[i]).sum}点</b></div>`).join('')}${st.cr.length ? `<h2>真犯人の発表</h2><p class="sm">もう全員死んでいるので、時効です。</p><ul class="log crl">${st.cr.map(([a, b, t]) => `<li><b style="color:${COL[a]}">${esc(st.pl[a].name)}</b> → <b style="color:${COL[b]}">${esc(st.pl[b].name)}</b> ${esc(t)}</li>`).join('')}</ul>` : ''}<h2>追悼特別賞</h2>${awards(st).map(a => `<p><b>${a[0]}</b> ${esc(a[2])}<br><span class="sm">${a[1]}</span></p>`).join('')}<button class="main" data-a="again">同じ顔ぶれで生まれ変わる</button><button class="line" data-a="copyr">結果をコピー</button><button class="text" data-a="quit">成仏する(終了)</button></div>`;
    }
  } return '';
}
const chron = p => `<ul class="log">${p.log.map(l => `<li><span>${l[0]}歳</span>${esc(l[1])}</li>`).join('')}</ul>`;
function vGame() {
  const st = room.st, id = actor(st), bd = (st.ph == 'turn' || st.ph == 'fork' || anim) && ui.use === undefined && !ui.pn && !(st.ph == 'turn' && st.note);
  return `<header id="chips" class="${st.ph}">${chips(st)}</header><div class="bar" id="bar"></div><div class="net" id="net" hidden>通信が切れています。つなぎなおしています…</div>${goalOf(st) ? goalBar(goalOf(st)) : ''}${bd ? board(st, anim ? anim.pos : st.pl.map(p => p.pos)) : ''}<div class="scr" id="main">${vMain(st)}</div><div id="prox"></div><footer>${room.local ? '' : RE.map((r, i) => `<button data-a="re" data-i="${i}">${r}</button>`).join('')}<button class="mn" data-a="menu" ${room.local ? 'style="flex:1"' : ''}>メニュー</button></footer>`;
}
function vClaim() { const st = room.st, off = st.pl.filter(p => !p.cpu && !room.online(p.id)); return `<div class="scr"><div class="ttl"><h2>すでに人生が始まっています</h2></div><div class="pad col"><p>スマホを変えて戻ってきた場合は、自分の名前を選ぶと席に戻れます。</p><div class="opt">${off.map(p => `<button data-a="claim" data-i="${p.id.replace(/\W/g, '')}">${esc(p.name)}として戻る</button>`).join('') || '<p class="wait">空いている席はありません。</p>'}</div><button class="text" data-a="quit">タイトルへ</button></div></div>`; }

function render(force) {
  const A = $('#view'); let key, html;
  if (scr == 'title') { key = 'title' + prof.av + location.hash + netS; html = vTitle; }
  else if (scr == 'setup') { key = 'setup' + JSON.stringify(setup); html = vSetup; }
  else if (!room.st) { key = 'lobby' + JSON.stringify([room.lobby().map(p => [p.id, p.name, p.av]), setup]) ; html = vLobby; }
  else if (!room.local && mine(room.st) < 0) { key = 'claim' + room.st.pl.map(p => room.online(p.id)).join(); html = vClaim; }
  else { const st = room.st; key = ['g', st.n, anim ? 'a' : '', actor(st), ui.use, ui.opt, ui.pn, ui.pk, ui.ho, !room.local && room.me.bet ? room.me.bet.tn + '/' + room.me.bet.v : ''].join(); html = vGame; }
  if (key !== lastKey || force) { const sc = $('#main'), same = sc && lastKey.split(',')[1] == key.split(',')[1] ? sc.scrollTop : 0; lastKey = key; A.innerHTML = html(); if ($('#main')) $('#main').scrollTop = same; if ($('#mg')) minigame(); if ($('#odst')) oddgame(); }
  if (scr == 'game') live();
  else if (scr == 'lobby' && !room.st) { let e = $('#lnet'); if (!e) { e = document.createElement('div'); e.id = 'lnet'; e.className = 'net'; A.prepend(e); } e.hidden = room.up > 0; e.textContent = Date.now() - ui.t0 > 12000 ? CL ? 'つながりません。招待されたアカウントでClaudeにログインしているか確認し、開きなおしてください。' : '中継所につながりません。Wi-Fiとモバイル回線を切りかえてみてください。' : '接続中…'; }
}
function live() { // 頻繁に変わる部分だけを差し替える
  const st = room.st; if (!st || !$('#chips')) return; $('#chips').innerHTML = chips(st);
  $('#bar').innerHTML = `<span>${st.ph == 'end' || st.ph == 'court' ? '死後' : st.round + '巡目 / 最長' + st.R + '巡'}</span><span>${room.local ? '<span id="svs">' + Saves.text() + '</span>' : '部屋 ' + esc(room.code)}</span>`; $('#net').hidden = room.up > 0;
  const nd = need(st), inp = room.inputs(), P = $('#prox'), w = Date.now() - waitAt;
  const late = room.local ? [] : nd.filter(id => !(id in inp) && id != room.me.id && !st.pl.find(p => p.id == id).cpu && ((!room.online(id) && w > 3000) || w > 75000));
  const h = late.map(id => `<div style="padding:6px 12px"><button class="dark" data-a="prox" data-id="${id.replace(/\W/g, '')}">${esc(st.pl.find(p => p.id == id).name)}さんは魂が抜けている。代わりに進める</button></div>`).join(''); if (P.dataset.h !== h) { P.dataset.h = h; P.innerHTML = h; }
}
// --- CPUの進行役(席順で最初のオンラインの人) ---
let cpuT = 0, okT = 0;
function drive() {
  clearTimeout(cpuT); clearTimeout(okT); const st = room && room.st; if (!st || scr != 'game') return; const nd = need(st), n = st.n, inp = room.inputs();
  const drv = room.local || (st.pl.find(p => !p.cpu && room.online(p.id)) || {}).id == room.me.id;
  const c = nd.filter(id => st.pl.find(p => p.id == id).cpu && !(id in inp));
  if (drv && c.length) cpuT = setTimeout(() => { if (room && room.st && room.st.n == n) c.forEach(id => room.st.n == n && room.submit(id, ai(room.st, id))); }, st.ph == 'res' ? 9000 : st.ph == 'court' ? 20000 : st.ph == 'turn' ? 2600 : st.ph == 'fork' ? 5200 : st.ph == 'card' ? (st.mv ? 6500 : 4000) : 700);
  if ((st.ph == 'gres' || st.ph == 'news') && !room.local && nd.includes(room.me.id) && !(room.me.id in inp)) okT = setTimeout(() => { if (room && room.st && room.st.n == n) room.submit(room.me.id, 1); }, 30000);
}
function onRoom(k, o, q) {
  if (!room) return;
  if (k == 'peer') { if (o.re && (!q || !q.re || q.re.c != o.re.c) && q && q.at) fly(o.name, RE[o.re.k | 0]); }
  if (k == 'state') {
    const st = room.st, jump = st.n != lastN; LS.s('gl2_dk', JSON.stringify(st.dk)); if (scr == 'lobby') scr = 'game';
    if (jump) { delete ui.pn; delete ui.pk; delete ui.use; delete ui.opt; waitAt = Date.now(); if (st.ph != 'end') wake();
      const mv = st.mv, fresh = st.n == lastN + 1; lastN = st.n; if (anim) { clearInterval(anim.t); anim = null; }
      if (fresh && mv && (st.ph == 'fork' || st.ph == 'card' || (st.ph == 'res' && !st.r.pick)) && !document.hidden) startAnim(st);
      else if (fresh && ['res', 'gres', 'news'].includes(st.ph)) snd(st.ph == 'res' && mood(st.r.d[st.cur]) < 0 ? 'bad' : 'rin'); }
    drive();
  } else if (k == 'tick') { if (need(room.st || {}).length) { const d = room.st.pl.some(p => p.cpu); if (d && Date.now() - waitAt > 24000) drive(); } }
  render();
}
let forkN = 0;
function startAnim(st) {
  const mv = st.mv, i = st.cur, pos = st.pl.map(p => p.pos), way = mv.path.slice(mv.seg); pos[i] = mv.seg ? mv.path[mv.seg - 1] : mv.from;
  const walk = st.ph != 'fork' && forkN == st.n - 1; forkN = st.ph == 'fork' ? st.n : 0;
  const pj = st.r && st.r.d ? st.pl[i].m - st.r.d[i][0] : st.pl[i].m; const a = anim = { n: st.n, to: way.length ? way[way.length - 1] : pos[i], walk, pos, m0: pj - (mv.pay || 0) }; let at = 0, tk = walk ? 11 : 0; render(true);
  requestAnimationFrame(() => requestAnimationFrame(() => { const r = $('#rot'); if (r) r.style.transform = `rotate(${1080 - (mv.roll - 1) * 72}deg)`; }));
  a.t = setInterval(() => { if (anim !== a) return clearInterval(a.t); tk++; if (tk < 11) { if (tk < 7) snd('tok'); return; }
    if (at < way.length) { pos[i] = way[at++]; const e = $('#tk' + i), c = cell(st, pos[i]); if (e) e.style.transform = `translate(${c[0]}px,${c[1]}px)`; snd('tok'); }
    else if (tk > 14) { clearInterval(a.t); anim = null; snd(st.ph == 'res' && mood(st.r.d[i]) < 0 ? 'bad' : 'rin'); render(true); } }, 160);
}
function fly(n, t) { const e = document.createElement('div'); e.className = 'fly'; e.style.left = 8 + Math.random() * 55 + '%'; e.textContent = t; const i = document.createElement('i'); i.textContent = n; e.append(i); $('#app').append(e); setTimeout(() => e.remove(), 2400); }
function minigame() {
  const b = $('#mg'), st = room.st, id = actor(st), n = st.n, g = st.g; let s = 0, c = 0, t0 = 0, to; b.dataset.on = '1';
  const done = v => { s = 9; b.disabled = true; setTimeout(() => { if (room && room.st.n == n) room.submit(id, v); }, 900); };
  if (g.id == 'hold') { // 線香花火
    let raf = 0; const end = () => { if (s != 1) return; cancelAnimationFrame(raf); const v = Math.round(performance.now() - t0); b.style.backgroundSize = '0 0'; b.textContent = v >= g.w ? '落ちた…' : (v / 1000).toFixed(2) + '秒'; done(v >= g.w ? 0 : Math.max(1, v)); };
    const tick = () => { if (s != 1 || !b.isConnected) return; const v = performance.now() - t0; if (v >= g.w) return end(); const z = 16 + v / 90 + Math.random() * 5; b.style.background = `radial-gradient(circle,#fff 0,#ffd02e ${z * .5}px,#d3261c ${z}px,#17131f ${z + 9}px)`; raf = requestAnimationFrame(tick); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); if (s) return; s = 1; t0 = performance.now(); b.textContent = ''; try { b.setPointerCapture(e.pointerId); } catch (x) {} tick(); setTimeout(() => { if (s == 1 && performance.now() - t0 >= g.w) end(); }, g.w + 60); });
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(k, end);
    b.addEventListener('contextmenu', e => e.preventDefault()); return;
  }
  b.addEventListener('pointerdown', e => {
    e.preventDefault(); if (s == 9) return;
    if (!s) { s = 1; t0 = performance.now(); snd('tok');
      if (g.id == 'tap') { b.textContent = '連打! 0回'; const iv = setInterval(() => { if (!b.isConnected) return clearInterval(iv); if (performance.now() - t0 > 8000) { clearInterval(iv); b.textContent = c + '回 謝った'; done(c); } }, 50); }
      if (g.id == 'stop') b.textContent = '10秒だと思ったら押す';
      if (g.id == 'react') { b.textContent = '赤くなったら押す'; to = setTimeout(() => { s = 2; t0 = performance.now(); b.classList.add('r'); b.textContent = '来た!'; }, g.w); }
      return; }
    if (g.id == 'tap') { c++; b.textContent = '連打! ' + c + '回'; snd('tok'); }
    else if (g.id == 'stop') { const v = Math.round(performance.now() - t0); b.textContent = (v / 1000).toFixed(2) + '秒'; done(v); }
    else if (s == 1) { clearTimeout(to); b.textContent = 'フライング'; done(9999); }
    else { const v = Math.round(performance.now() - t0); b.textContent = v + 'ミリ秒'; done(v); }
  });
  b.addEventListener('keydown', e => { if ((e.key == 'Enter' || e.key == ' ') && !e.repeat) { e.preventDefault(); b.dispatchEvent(new PointerEvent('pointerdown', { cancelable: true })); } });
}
function oddgame() {
  const D = $('#odd'), st = room.st, id = actor(st), n = st.n; let k = 0, t0, pen = 0;
  const next = () => {
    if (k++ == 3) { const v = Math.round(performance.now() - t0) + pen; D.innerHTML = `<p class="big1" style="text-align:center">${(v / 1000).toFixed(2)}秒</p>`; setTimeout(() => { if (room && room.st.n == n) room.submit(id, v); }, 900); return; }
    const a = Math.floor(Math.random() * 30); D.innerHTML = `<div class="odd">${[...Array(30).keys()].map(i => `<button>${i == a ? '墓' : '基'}</button>`).join('')}</div>`;
    [...D.querySelectorAll('button')].forEach((b, i) => b.addEventListener('click', () => { if (i == a) { snd('rin'); next(); } else { pen += 2000; b.style.background = 'var(--shu)'; snd('bad'); } }));
  };
  $('#odst').addEventListener('click', () => { t0 = performance.now(); next(); });
}
let wl; async function wake() { try { if (!wl || wl.released) wl = await navigator.wakeLock.request('screen'); } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (!document.hidden && scr == 'game') wake(); });

function sheet(h) { const e = document.createElement('div'); e.className = 'sheet'; e.innerHTML = `<div role="dialog" aria-modal="true">${h}<button class="dark" data-a="close" style="margin-top:16px">閉じる</button></div>`; $('#app').append(e); e.querySelector('[data-a=close]').focus({ preventScroll: true }); }
function enter(code) {
  readName(); if (!prof.name) { toast('先に名前を入れてください'); $('#nm').focus(); return; }
  if (/iPhone|iPad|Android/.test(navigator.userAgent)) wake();
  try { history.replaceState(null, '', '#' + code); } catch (e) { location.hash = code; } if (room) room.leave(); lastN = 0; ui = { t0: Date.now() }; scr = 'lobby';
  const seat = LS.g('gl_seat_' + code); room = hub ? new ClaudeRoom(code, { id: seat || prof.id, name: prof.name, av: prof.av }, onRoom, hub) : new Room(code, { id: seat || prof.id, name: prof.name, av: prof.av }, onRoom); LS.s('gl_last', code);
  const r = room; r.start().then(() => { if (r.st) onRoom('state'); render(); }); render();
}
function readName() { const e = $('#nm'); if (e) { prof.name = e.value.trim().slice(0, 8); saveProf(); } }
function copy(t) { const f = () => sheet(`<h2>コピーしてください</h2><textarea rows="5" readonly>${esc(t)}</textarea>`); try { navigator.clipboard.writeText(t).then(() => toast('コピーしました'), f); } catch (e) { f(); } }
const seed = () => crypto.getRandomValues(new Int32Array(1))[0];
const cpuName = ['無縁仏', '背後霊', '地縛霊', '座敷童'];
function begin(list, n) { const u = []; list.forEach(p => { let a = String(p.name || '名無し').slice(0, 8); while (u.includes(a)) a += '2'; u.push(a); p.name = a; }); let dk = room.st && room.st.dk; try { dk = dk || JSON.parse(LS.g('gl2_dk')); } catch (e) {} room.begin(newGame(list, setup.mode, seed(), n, dk)); }

const ACT = {
  av(d) { readName(); prof.av = +d.i; saveProf(); render(); }, create() { let c = ''; const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; crypto.getRandomValues(new Uint8Array(6)).forEach(x => c += A[x % A.length]); enter(c); },
  join(d) { enter(d.c); }, joinc() { const c = $('#cd').value.trim().toUpperCase().replace(/[^A-Z0-9]/g, ''); c.length == 6 ? enter(c) : toast('コードは6文字です'); },
  local() { readName(); ui = {}; scr = 'setup'; render(); }, home() { scr = 'title'; render(); },
  resume(d) { try { const s = JSON.parse(Saves.all[d.k].json); if (room) room.leave(); room = new LocalRoom(onRoom); room.gid = d.k; room.st = migrate(s.st); room.inp = s.inp || {}; scr = 'game'; lastN = 0; ui = {}; onRoom('state'); } catch (e) { room = null; scr = 'title'; toast('このセーブは読みこめませんでした'); } },
  delsv(d, e) { if (e.dataset.ok) { Saves.del(d.k); $('#saves').innerHTML = vSaves(); } else { e.dataset.ok = 1; e.textContent = '本当に消す'; } },
  save() { room.save(); Saves.flush(); toast(Saves.local || Saves.cloud == 'ok' ? 'セーブしました' : 'セーブできませんでした'); },
  map() { if (!anim) sheet('<h2>道の説明</h2>' + legend(room.st) + '<p class="sm" style="margin-top:12px">マスの色は年代。「?」は誰かが止まると正体がわかります。近道はマスの数が少ない道です。</p>'); },
  rule() { sheet(RULE); }, close(d, e) { e.closest('.sheet').remove(); },
  set(d) { document.querySelectorAll('.ln').forEach((e, i) => ui.nm[i] = e.value); setup[d.k] = d.k == 'cpu' ? +d.v : d.v; render(); },
  lstart() { const nm = [...document.querySelectorAll('.ln')].map(e => e.value.trim()); if (!nm.some(Boolean)) return toast('1人は生きている人が必要です'); ui = {}; lastN = 0; room = new LocalRoom(onRoom); scr = 'game'; begin(nm.map((x, i) => ({ id: 'l' + i, name: x || cpuName[i], av: i, cpu: !x })), 1); },
  start() { const L = room.lobby().slice(0, 4).map(p => ({ id: p.id, name: p.name, av: p.av | 0 })); while (setup.cpu && L.length < 4) L.push({ id: 'cpu' + L.length, name: cpuName[L.length], av: (L.length + 2) % 6, cpu: 1 }); if (L.length > 1) begin(L, 1); },
  again() { begin(room.st.pl.map(p => ({ id: p.id, name: p.name, av: p.av, cpu: p.cpu })), room.st.n + 1); },
  copy() { copy('「ご愁傷さまライフ」で一緒に死のう(ゲームの話)\n' + link()); },
  copyr() { const st = room.st; copy('【ご愁傷さまライフ】\n' + [...st.co].reverse().map((i, r) => `${r + 1}位 ${st.pl[i].name} ${score(st, st.pl[i]).sum}点\n 戒名: ${kaimyo(st.pl[i])}\n 死因: ${st.pl[i].cause}`).join('\n')); },
  quit() { if (room && room.local) { room.save(); Saves.flush(); } document.querySelectorAll('.sheet').forEach(e => e.remove()); const r = room; if (r) setTimeout(() => r.leave(), 300); room = null; clearTimeout(cpuT); clearTimeout(okT); if (anim) { clearInterval(anim.t); anim = null; } try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} scr = 'title'; render(true); },
  ho() { const st = room.st; ui.ho = st.n + actor(st); render(); },
  sub(d) { const st = room.st, id = actor(st), v = JSON.parse(d.v); if (!id) return; if (room.local && (st.ph == 'gres' || st.ph == 'news')) { st.pl.forEach(p => room.st === st && room.submit(p.id, 1)); return; } room.submit(id, v); },
  cpuok() { const st = room.st; need(st).forEach(id => { if (room.st === st && st.pl.find(p => p.id == id).cpu) room.submit(id, 1); }); },
  spin() { const st = room.st, id = actor(st); if (!id) return; const bets = room.local ? [] : st.pl.map((p, i) => { const q = room.peers[p.id]; return q && q.bet && q.bet.tn == st.tn && q.bet.v ? [i, q.bet.v] : null; }).filter(Boolean); room.submit(id, { a: 'spin', bets }); },
  use(d) { ui.use = +d.i; render(); }, nouse() { if (ui.pk !== undefined) delete ui.pk; else { delete ui.use; delete ui.pn; } render(); $('#main').scrollTop = 0; }, pn(d) { ui.pn = d.k; render(); $('#main').scrollTop = 0; }, pk(d) { ui.pk = +d.i; render(); $('#main').scrollTop = 0; }, go(d) { const id = actor(room.st); delete ui.pn; delete ui.pk; if (id) room.submit(id, JSON.parse(d.v)); }, noopt() { delete ui.opt; render(); },
  opt(d) { if (+d.t) { ui.opt = +d.i; render(); } else room.submit(actor(room.st), { o: +d.i }); },
  tg(d) { const st = room.st, id = actor(st); if (st.ph == 'turn') room.submit(id, { a: 'use', i: ui.use, tg: +d.i }); else room.submit(id, { o: ui.opt, tg: +d.i }); },
  og() { const v = $('#og').value.trim(); if (!v) return toast('何か書いてください'); room.submit(actor(room.st), v); },
  bet(d) { room.me.bet = { tn: room.st.tn, v: +d.v }; room.hello(); render(); },
  re(d) { room.me.re = { c: Date.now(), k: +d.i }; room.hello(); fly(room.me.name, RE[+d.i]); },
  prox(d) { const st = room.st; room.submit(d.id, ai(st, d.id)); },
  claim(d) { LS.s('gl_seat_' + room.code, d.i); const c = room.code, p = room.st.pl.find(p => p.id == d.i); prof.name = p.name; prof.av = p.av; enter(c); },
  info(d) { const st = room.st, i = +d.i, p = st.pl[i], own = !room.local && p.id == room.me.id; sheet(`<div class="row"><div style="width:84px;flex:none">${av(p.av, COL[i], p)}</div><div><h2>${esc(p.name)}</h2><p>${p.dead ? '故人' : age(st, p) + '歳・' + STAGES[stageOf(st, p)]}</p></div></div><table class="tb"><tr><td>お金 / 徳 / 心</td><td>${yen(p.m)} / ${p.k} / ${p.h}</td></tr><tr><td>職業</td><td>${p.job < 0 ? '無職' : JOBS[p.job][0]}</td></tr><tr><td>家族</td><td>${p.sp ? '既婚' : p.lv ? '彼女あり' : p.div ? '離婚' : '独身'}・子${p.kid}人・孫${p.gk || 0}人${p.pg ? '・もうすぐ誕生' : ''}</td></tr>${(p.sp || p.lv) && MATES[p.mt] ? `<tr><td colspan="2" style="text-align:left;font-weight:400;font-size:14px;white-space:normal"><div class="mt" style="border:0;padding:0">${av(MATES[p.mt][9], MCOL[p.mt % 6])}<div><b>${p.sp ? '妻' : '彼女'}: ${MATES[p.mt][0]}</b> ${MATES[p.mt][1]}<small class="ef">${mateLine(MATES[p.mt])}</small></div></div></td></tr>` : ''}<tr><td>前科</td><td>${p.rec}犯</td></tr>${(p.recs || []).map(x => `<tr><td colspan="2" style="text-align:left;font-weight:400;font-size:14px;white-space:normal">罪状: ${esc(x)}</td></tr>`).join('')}<tr><td>住まい / 保険</td><td>${['賃貸', '持ち家', 'タワマン'][p.house]} / ${p.ins ? 'あり' : 'なし'}</td></tr><tr><td style="font-size:15px">札</td><td style="font-size:15px">${own ? p.it.map(x => ITEMS[x][0]).join('、') || 'なし' : p.it.length + '枚'}</td></tr></table>${goalOf(st) === p ? `<p class="nt" style="margin:10px 0"><b>裏の人生目標: ${MISSIONS[p.ms][0]}</b><br>${MISSIONS[p.ms][1]}</p>` : ''}<h3 style="margin-top:12px">年表</h3>${chron(p)}`); },
  menu() { sheet(`<h2>メニュー</h2><div class="col" style="margin-top:12px">${room.local ? `<p>1手ごとに自動でセーブしています。<br>いまの状態: ${Saves.text()}</p><button class="main" data-a="save">今すぐセーブ</button>` : `<p>部屋コード <b>${esc(room.code)}</b>・${hub ? (room.up ? '接続中' : '接続が切れています') : `中継所 ${room.up}/${BROKERS.length} 接続中`}</p><button class="line" data-a="copy">招待リンクをコピー</button>`}<button class="line" data-a="snd">音: ${sound ? 'あり' : 'なし'}</button><button class="line" data-a="map">道の説明</button><button class="line" data-a="rule2">遊び方</button><button class="line" data-a="quit">タイトルへ戻る(${room.local ? 'セーブして終了' : '同じリンクで復帰可'})</button></div>`); },
  snd(d, e) { sound = !sound; LS.s('gl_snd', sound ? '1' : '0'); e.textContent = '音: ' + (sound ? 'あり' : 'なし'); snd('rin'); }, rule2(d, e) { e.closest('.sheet').remove(); sheet(RULE); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { ACT[b.dataset.a](b.dataset, b); } else if (e.target.classList.contains('sheet')) e.target.remove(); });
addEventListener('hashchange', () => { if (scr == 'title') render(); });
setInterval(() => { if (scr == 'game' && room && room.st) live(); }, 3000);
Saves.start(() => { const e = $('#saves'), h = e && vSaves(); if (e && e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; } const v = $('#svs'); if (v) v.textContent = Saves.text(); });
// 途中で再読み込みしても、名前があればそのまま席に戻る
function boot() { const c = location.hash.slice(1); if (CAN_ONLINE && /^[A-Z0-9]{6}$/.test(c) && prof.name && LS.g('gl_last') == c && LS.g('gl8_room_' + c)) enter(c); else render(); }
boot();
if (CL) (async () => { // Claudeのページなら、別々のスマホで遊べるか確かめる
  let h = null; try { h = await window.claude.use('room'); } catch (e) {}
  if (h && !h.connected()) await new Promise(ok => { const t = setTimeout(ok, 12000), done = () => { clearTimeout(t); ok(); }; h.onConnection(c => { if (c) done(); }, () => { h = null; done(); }); });
  if (h && !h.connected()) h = null;
  hub = h; CAN_ONLINE = !!h; netS = h ? 'ok' : 'none'; if (scr != 'title') return;
  const f = document.activeElement && document.activeElement.id; readName(); boot(); if (f && $('#' + f)) $('#' + f).focus();
})();
