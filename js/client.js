/* Phones and tablets: the player screen and the admin screen. */
const Client = (() => {
  let app, room, role, code, token, me, st = null, ax = null, live = 0, name = '', myFace = 0, joined = false, endsAt = 0, mine = null, pending = null, sig = '', buzzed = -1;
  const $ = q => app.querySelector(q), now = () => Date.now(), buzz = p => { try { navigator.vibrate?.(p); } catch {} };
  const my = () => st && st.pl.find(p => p[0] === me);
  const shell = (body, cls = '') => { app.className = 'phone ' + cls; app.innerHTML = body; };
  const wait = (title, text = '') => `<main class="center"><h1>${title}</h1>${text ? `<p class="say">${text}</p>` : ''}</main>`;

  function receive(chan, m) {
    if (chan === 's' && Array.isArray(m.pl)) {
      if (st && (m.b < st.b || (m.b === st.b && m.q <= st.q))) return;
      const newStep = !st || st.b !== m.b || st.k !== m.k; st = m;
      if (newStep) { mine = null; if (pending && pending.at !== m.k) pending = null; }
      endsAt = m.ph === 'pick' ? now() + m.rem : 0;
      applyTheme(m.th);
      if (mine && m.an && m.an[me] === mine.n) mine.ok = true;
      if (role === 'player' && joined && m.kk.includes(me)) { joined = false; localStorage.removeItem(slotKey); store.del('in.' + slotKey); return shell(wait('You were removed', 'The host took you out of this game.')); }
      if (role === 'player' && joined && !my()) hello();
      draw();
    }
    if (chan === 'x' && role === 'admin') { if (ax && (m.b < ax.b || (m.b === ax.b && m.q <= ax.q))) return; ax = m; draw(); }
  }
  const hello = () => role === 'admin' ? room.send('a', { t: 'hello', tok: token, b: st?.b }) : joined && room.send('h', { t: 'hi', tok: token, name, face: myFace, b: st?.b });
  // Buttons keep sending until the main screen moves on, so a lost message does not stall the game.
  function command(msg) { pending = { ...msg, tok: token, at: st.k, b: st.b }; room.send('a', pending); }
  function resend() {
    if (role === 'admin' && pending) room.send('a', pending);
    if (role === 'player' && mine && !mine.ok && st?.ph === 'pick') room.send('h', { t: 'pick', tok: token, at: st.k, i: mine.i, n: mine.n });
  }
  function choose(i) {
    if (!st || st.ph !== 'pick' || (mine && !st.chg)) return;
    mine = { i, n: now(), ok: false }; buzz(20); resend(); draw();
  }

  /* ---------- player ---------- */
  const tileButtons = (sel, dis) => { const c = tileColors(st.cat.o, st.th.tiles); return `<div class="tiles picks n${c.length}">${st.cat.o.map((o, i) => `<button class="tile${longWord(st.cat.o)} ${sel === i ? 'sel' : sel !== null && sel !== undefined ? 'other' : ''}" data-i="${i}" aria-pressed="${sel === i}" ${dis ? 'disabled' : ''} style="--t:${c[i]};--on:${inkOn(c[i])}"><b>${'ABCDEFGH'[i]}</b><span>${esc(o)}</span></button>`).join('')}</div>`; };
  const top = p => `<header class="me">${face(p[2])}<strong>${esc(p[1])}</strong><span>${st.sv ? (p[5] ? 'Out' : `${p[4]} ${p[4] === 1 ? 'life' : 'lives'}`) : `${p[3]} points`}</span></header>`;
  const place = p => { const r = st.pl.filter(q => st.sv ? (!q[5] && p[5]) || (q[5] === p[5] && q[4] > p[4]) : q[3] > p[3]).length + 1, n = r % 100; return r + (n > 10 && n < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][r % 10] || 'th'); };
  function drawPlayer() {
    const p = my(); if (!p) return shell(wait('Joining', live ? 'Looking for the main screen.' : 'Connecting.'));
    const s = JSON.stringify([st.b, st.k, mine, p[3], p[4], p[5], p[1], !!st.an?.[me], st.th.bg]); if (s === sig) return; sig = s;
    const d = st.d?.[me], out = p[5];
    switch (st.ph) {
      case 'lobby': return shell(`<main class="center"><div class="bigface">${face(p[2], 'happy')}</div><h1>You're in, ${esc(p[1])}</h1><p class="say">${esc(st.goal)}</p><p>Watch the main screen. The game starts soon.</p><button class="btn small" data-do="leave">Leave game</button></main>`);
      case 'choose': return shell(top(p) + wait('Next category coming up'));
      case 'admin': return shell(`${top(p)}<main class="play"><h1>${esc(st.cat.n)}</h1><p class="say">The admin is picking first</p>${tileButtons(null, true)}</main>`, 'locked');
      case 'pick': if (out) return shell(top(p) + wait("You're out", 'Stay and watch the others.'));
        { const an = st.an?.[me], sel = mine ? mine.i : null, locked = !st.chg && (mine || an);
          return shell(`${top(p)}<main class="play"><h1>${esc(st.cat.n)}</h1><div class="timer thin"><i></i></div><p class="say" role="status">${mine ? (mine.ok ? `Picked.${st.chg ? ' Tap another to change.' : ''}` : 'Sending your pick') : an ? `Your pick is in.${st.chg ? ' Tap to change it.' : ''}` : "Don't pick the same as the admin"}</p>${tileButtons(sel, locked)}</main>`); }
      case 'tension': { const had = st.an?.[me], i = lastPick(); if (buzzed !== st.k) { buzzed = st.k; buzz([80, 120, 80, 120, 80]); }
        const c = tileColors(st.cat.o, st.th.tiles); return shell(`${top(p)}<main class="center suspense"><h1>${out ? 'Who got caught?' : had ? 'Did you think the same?' : 'Out of time'}</h1>${had && i !== null ? `<div class="tile mine${longWord(st.cat.o)}" style="--t:${c[i]};--on:${inkOn(c[i])}"><span>${esc(st.cat.o[i])}</span></div>` : ''}<p class="say">Watch the main screen</p></main>`); }
      case 'reveal': {
        const pick = esc(st.cat.o[st.rv]), had = d && d[0] !== null, same = had && d[0] === st.rv; if (buzzed !== st.k) { buzzed = st.k; buzz(same ? [300] : [40, 60, 40]); }
        if (out && !(d && d[1])) return shell(top(p) + wait(`It was ${pick}`));
        const gain = st.sv ? (d && d[1] < 0 ? (p[4] > 0 ? `One life lost, ${p[4]} left` : "That was your last life") : 'You keep your lives') : !d || !d[1] ? 'No points this round' : `${d[1] > 0 ? '+' : ''}${d[1]} points`;
        return shell(`<main class="center"><div class="bigface">${face(p[2], had && !same ? 'happy' : 'sad')}</div><h1>${same ? 'You thought the same' : had ? 'You thought different' : 'No pick this time'}</h1><p class="gain">${gain}</p><p class="say">It was ${pick}</p></main>`, had && !same ? 'good' : 'bad'); }
      case 'scores': return shell(top(p) + wait(out ? "You're out" : `You're ${place(p)}`, esc(st.goal)));
      case 'over': { const w = st.win?.includes(me); if (w && buzzed !== st.k) { buzzed = st.k; Decor.burst(); buzz([60, 60, 60, 60, 300]); } return shell(`<main class="center"><div class="bigface">${face(p[2], w ? 'happy' : '')}</div><h1>${w ? (st.win.length > 1 ? 'You tied for the win' : 'You win') : `You finished ${place(p)}`}</h1><p class="say">${st.sv ? '' : p[3] + ' points'}</p></main>`, w ? 'good' : ''); }
    }
  }
  let kept = null; const lastPick = () => kept && kept.k === st.k - 1 ? kept.i : null;

  /* ---------- admin ---------- */
  function drawAdmin() {
    if (!st || !ax) return shell(wait('Connecting', live ? 'Looking for the main screen.' : ''));
    if (ax.adm !== me) return shell(wait('There is already an admin', 'To take over, tap Admin phone on the main screen and scan the new code.'));
    if (ax.k !== st.k) return;
    const s = JSON.stringify([st.b, st.k, pending, ax.pick, st.pl, st.an, st.th.bg]); if (s === sig) return; sig = s;
    const n = st.pl.filter(p => !p[5]).length, busy = pending ? 'disabled' : '', open = $('details')?.open, y = scrollY;
    const go = ax.nx ? `<button class="btn main big wide" data-do="next" ${busy || (st.ph === 'lobby' && !n) ? 'disabled' : ''}>${ax.nx}</button>` : '';
    const people = `<details ${open ? 'open' : ''}><summary>Players (${st.pl.length})</summary><ul class="plain">${st.pl.map(p => `<li>${face(p[2])}<span>${esc(p[1])}${p[6] ? '' : ' (offline)'}</span><button class="btn small" data-do="kick" data-id="${p[0]}">Remove</button></li>`).join('')}</ul></details>`;
    const c = st.cat && tileColors(st.cat.o, st.th.tiles), chosen = st.cat && ax.pick !== null ? `<div class="tile mine${longWord(st.cat.o)}" style="--t:${c[ax.pick]};--on:${inkOn(c[ax.pick])}"><span>${esc(st.cat.o[ax.pick])}</span></div>` : '';
    const body = {
      lobby: () => `<h1>You're the admin</h1><p class="say">${n ? `${n} ${n === 1 ? 'player is' : 'players are'} in. Start when everyone has joined.` : 'Waiting for players to join.'}</p>`,
      choose: () => `<h1>Choose a category</h1><ul class="plain choose">${(ax.cats || []).map(([a, b], i) => `<li><button data-do="cat" data-i="${i}" data-name="${esc(a)}" ${busy}><strong>${esc(a)}</strong><small>${esc(b)}</small></button></li>`).join('')}</ul>`,
      admin: () => `<h1>${esc(st.cat.n)}</h1><p class="say">Make your secret pick. Hide your phone.</p>${tileButtons(pending?.t === 'pick' ? pending.i : null, !!pending)}`,
      pick: () => `<h1>${Object.keys(st.an || {}).length} of ${n} have picked</h1><p class="say">${ax.who === 'admin' ? 'Your secret pick' : "The computer's pick"}</p>${chosen}`,
      tension: () => `<h1>Here it comes</h1>${chosen}`, reveal: () => `<h1>Revealed</h1>${chosen}`,
      scores: () => `<h1>Scores are up</h1>`, over: () => `<h1>Game over</h1>`
    }[st.ph]();
    shell(`<header class="me"><strong>Admin</strong><span>${st.ph === 'lobby' ? 'Room ' + code : 'Round ' + st.rd}</span></header><main class="play">${body}${go}${['admin', 'pick', 'choose'].includes(st.ph) ? `<button class="btn wide" data-do="skip" ${busy}>Skip category</button>` : ''}${people}${st.ph !== 'lobby' ? '<button class="btn small" data-do="end">End game</button>' : ''}</main>`);
    scrollTo(0, y);
  }
  const draw = () => role === 'admin' ? drawAdmin() : joined ? drawPlayer() : null;

  /* ---------- joining ---------- */
  let slotKey = '';
  // Each open tab gets its own identity, and a reopened tab gets its old one back.
  async function identity(kind) {
    let slot = 0;
    if (navigator.locks) while (slot < 9 && !await new Promise(ok => navigator.locks.request(`dtsam.${kind}.${code}.${slot}`, { ifAvailable: true }, l => { ok(!!l); return l ? new Promise(() => {}) : undefined; }))) slot++;
    slotKey = `dtsam.${kind}.${code}.${slot}`; let t = null; try { t = localStorage.getItem(slotKey); } catch {}
    if (!t) { t = randomCode(20); try { localStorage.setItem(slotKey, t); } catch {} }
    return t;
  }
  function form() {
    const old = store.get('profile') || {}; myFace = old.face ?? randomFace();
    shell(`<main class="center"><form class="join"><button type="button" class="bigface" data-do="face" aria-label="Change your face">${face(myFace)}</button><p>Tap the face to change it</p><label for="nm">Your name</label><input id="nm" maxlength="14" autocomplete="nickname" autocapitalize="words" required value="${esc(old.name || '')}"><button class="btn main big wide">Join room ${esc(code)}</button></form></main>`);
    $('form').onsubmit = e => { e.preventDefault(); name = cleanText($('#nm').value, 14); if (!name) return $('#nm').focus(); store.set('profile', { name, face: myFace }); joined = true; store.set('in.' + slotKey, 1); hello(); stayAwake(); sig = ''; drawPlayer(); lostCheck(); };
  }
  function lostCheck() { setTimeout(() => { if (joined && !my()) { sig = ''; shell(wait("Can't reach the main screen", `Check that room ${esc(code)} is still open there and that this phone is online. Trying again.`)); lostCheck(); } }, 9000); }

  async function start(el, r, c, secret) {
    app = el; role = r; code = c; shell(wait('Connecting'));
    token = await identity(role); me = await publicId(token);
    room = await Room.open(code, secret, receive, n => { live = n; if (n) hello(); draw(); });
    app.addEventListener('click', e => {
      const t = e.target.closest('.picks .tile'); if (t && !t.disabled) return role === 'admin' ? (command({ t: 'pick', i: +t.dataset.i }), sig = '', draw()) : (choose(+t.dataset.i), kept = { k: st.k, i: +t.dataset.i });
      const b = e.target.closest('[data-do]'); if (!b) return; const d = b.dataset;
      if (d.do === 'face') { myFace = randomFace(); b.innerHTML = face(myFace); }
      if (d.do === 'leave') arm(b, 'Leave?', () => { joined = false; store.del('in.' + slotKey); room.send('h', { t: 'bye', tok: token }); shell(wait('You left the game', 'Scan the code again to come back.')); });
      if (d.do === 'next' || d.do === 'skip') { command({ t: d.do }); draw(); }
      if (d.do === 'cat') { command({ t: 'cat', i: +d.i, name: d.name }); draw(); }
      if (d.do === 'kick') arm(b, 'Sure?', () => room.send('a', { t: 'kick', tok: token, p: d.id, b: st.b }));
      if (d.do === 'end') arm(b, 'End it for everyone?', () => command({ t: 'end' }));
    });
    setInterval(() => { if (!document.hidden) hello(); }, 5000);
    setInterval(resend, 1500);
    setInterval(() => { const el = $('.timer'); if (el && endsAt) { const f = (endsAt - now()) / st.tot; el.style.setProperty('--f', Math.max(0, Math.min(1, f))); el.classList.toggle('low', endsAt - now() < 5500); } }, 100);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { hello(); setTimeout(hello, 1500); } });
    if (role === 'admin') { hello(); stayAwake(); draw(); }
    else { const old = store.get('profile'); if (old && store.get('in.' + slotKey)) { name = old.name; myFace = old.face; joined = true; hello(); drawPlayer(); lostCheck(); stayAwake(); } else form(); }
  }
  return { start };
})();
