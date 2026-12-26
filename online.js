// Modo online do site (fora do Claude): os navegadores se ligam direto uns aos outros (WebRTC, pela
// biblioteca Trystero). Servidores públicos servem só para um achar o outro pelo código da sala.
// Devolve a mesma sala que o Claude oferece ao jogo: presence(), peers(), leave().
'use strict';
(() => {
  if (window.claude || !/(^|\.)github\.io$|^localhost$/.test(location.hostname)) return;
  const EVERY = 50, ALIVE = 1000, GONE = 6000; // ms: envio, sinal de vida, tempo até considerar que saiu
  const okId = s => typeof s === 'string' && /^[cj][a-z0-9]{12}$/.test(s), isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
  const rnd = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
  let lib = null;
  const load = () => lib ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'trystero.min.js'; s.onload = () => ok(window.Trystero); s.onerror = () => { lib = null; no(new Error('trystero')); }; document.head.append(s); });

  // creator: quem criou a sala tem id menor e, no empate, continua comandando a partida.
  async function join(name, creator) {
    const T = await load(), id = (creator ? 'c' : 'j') + rnd(), test = window.COMILA_RELAYS;
    const link = T.joinRoom({ appId: 'totogassa-comila-1', maxReceiveBytes: 16384, relayConfig: { warnOnRelayFailure: false, ...(test ? { urls: test } : { redundancy: 8 }) } }, name);
    const act = link.makeAction('p'), all = new Map(), direct = new Map(); // direct: ligação -> id do jogador
    let my = {}, ver = 0, seq = 0, dirty = true, sentAt = 0, sending = false, open = true, blocked = false, snap = null, wait = [];
    const direct_ = () => [...direct.values()].filter(Boolean);
    const post = (m, target) => act.send(m, { target }).catch(() => {});
    const drop = i => { if (all.delete(i)) snap = null; };

    act.onMessage((m, { peerId }) => {
      if (!open || !isObj(m) || !okId(m.i) || m.i === id || !Number.isFinite(m.q)) return;
      const via = !!m.f;
      if (via) { if (direct_().includes(m.i)) return; } else { const was = direct.get(peerId); if (was && was !== m.i) return; direct.set(peerId, m.i); }
      if (m.bye) { if (!via) direct.set(peerId, ''); drop(m.i); return; }
      if (!isObj(m.p) || !Number.isFinite(m.v)) return;
      const o = all.get(m.i); if (o && m.q <= o.q) return;
      const d = Array.isArray(m.d) ? m.d.filter(okId).slice(0, 20) : [];
      if (!o || o.v !== m.v) { all.set(m.i, { q: m.q, v: m.v, d, at: Date.now(), peer: { peer: m.i, sameTab: false, isMe: false, kind: 'viewer', guest: false, presence: m.p } }); snap = null; }
      else { o.q = m.q; o.d = d; o.at = Date.now(); }
      if (!o) dirty = true;
      wait.splice(0).forEach(f => f(true));
      // Dois jogadores que não conseguem se ligar direto recebem um ao outro por quem está ligado aos dois.
      if (!via) for (const [k, i] of direct) if (i && i !== m.i && all.has(i) && !all.get(i).d.includes(m.i)) post({ ...m, f: 1 }, k);
    });
    link.onPeerJoin(({ peerId }) => { if (!direct.has(peerId)) direct.set(peerId, ''); dirty = true; });
    link.onPeerLeave(({ peerId }) => { const i = direct.get(peerId), o = all.get(i); direct.delete(peerId); if (o) o.at = Math.min(o.at, Date.now() - GONE + 1500); dirty = true; });
    link.onError(e => { if (e.code === 'peer-connect-failed' || e.code === 'handshake-failed') blocked = true; });

    const iv = setInterval(() => {
      const now = Date.now();
      for (const [i, o] of all) if (now - o.at > GONE) drop(i);
      if (sending || !direct.size || !(dirty || now - sentAt > ALIVE)) return;
      dirty = false; sentAt = now; sending = true;
      const done = () => { sending = false; }; setTimeout(done, 400); // uma ligação lenta não trava as outras
      post({ i: id, q: ++seq, v: ver, p: my, d: direct_() }, [...direct.keys()]).then(done);
    }, EVERY);
    const bye = () => direct.size ? post({ i: id, q: ++seq, bye: 1 }, [...direct.keys()]) : Promise.resolve();
    addEventListener('pagehide', bye);

    return {
      name,
      peers: () => snap ||= Object.freeze([{ peer: id, sameTab: true, isMe: true, kind: 'viewer', guest: false, presence: my }, ...[...all.values()].map(o => o.peer)]),
      presence: async patch => { my = { ...my, ...patch }; for (const k in my) if (my[k] === null) delete my[k]; ver++; dirty = true; snap = null; },
      // Espera achar alguém na sala: true, false (ninguém) ou 'blocked' (achou, mas a rede não deixou ligar).
      found: ms => all.size ? Promise.resolve(true) : new Promise(ok => { const t = setTimeout(() => ok(blocked ? 'blocked' : false), ms); wait.push(() => { clearTimeout(t); ok(true); }); }),
      connected: () => open,
      leave: async () => { if (!open) return; removeEventListener('pagehide', bye); await Promise.race([bye(), new Promise(r => setTimeout(r, 300))]); open = false; clearInterval(iv); all.clear(); snap = null; await link.leave(); }
    };
  }
  window.ComilaNet = { join, onConnection() {}, ready: load };
})();
