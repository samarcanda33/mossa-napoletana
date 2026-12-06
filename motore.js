/* Motore di scacchi: regole FIDE complete + valutazione semplice */
(function (root) {
  const F = 'abcdefgh';
  const sqName = i => F[i & 7] + (8 - (i >> 3));
  const sqIdx = s => (8 - +s[1]) * 8 + F.indexOf(s[0]);
  const N = [-17, -15, -10, -6, 6, 10, 15, 17];
  const KD = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
  const ND = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
  const BD = [[-1,-1],[-1,1],[1,-1],[1,1]], RD = [[-1,0],[1,0],[0,-1],[0,1]];

  function initial() {
    const b = Array(64).fill(null);
    const back = ['R','N','B','Q','K','B','N','R'];
    for (let c = 0; c < 8; c++) {
      b[c] = 'b' + back[c]; b[8 + c] = 'bP';
      b[48 + c] = 'wP'; b[56 + c] = 'w' + back[c];
    }
    return { b, turn: 'w', cs: { K: 1, Q: 1, k: 1, q: 1 }, ep: null, half: 0, full: 1 };
  }
  const clone = s => ({ b: s.b.slice(), turn: s.turn, cs: { ...s.cs }, ep: s.ep, half: s.half, full: s.full });
  const opp = c => c === 'w' ? 'b' : 'w';
  const rc = i => [i >> 3, i & 7];
  const on = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

  function attacked(s, sq, by) {
    const [r, c] = rc(sq), b = s.b;
    const pr = by === 'w' ? r + 1 : r - 1;
    for (const dc of [-1, 1]) if (on(pr, c + dc) && b[pr * 8 + c + dc] === by + 'P') return true;
    for (const [dr, dc] of ND) if (on(r + dr, c + dc) && b[(r + dr) * 8 + c + dc] === by + 'N') return true;
    for (const [dr, dc] of KD) if (on(r + dr, c + dc) && b[(r + dr) * 8 + c + dc] === by + 'K') return true;
    for (const [dirs, ps] of [[BD, 'BQ'], [RD, 'RQ']]) for (const [dr, dc] of dirs) {
      let rr = r + dr, cc = c + dc;
      while (on(rr, cc)) {
        const p = b[rr * 8 + cc];
        if (p) { if (p[0] === by && ps.includes(p[1])) return true; break; }
        rr += dr; cc += dc;
      }
    }
    return false;
  }
  const kingSq = (s, c) => s.b.indexOf(c + 'K');
  const inCheck = (s, c = s.turn) => attacked(s, kingSq(s, c), opp(c));

  function pseudo(s) {
    const out = [], b = s.b, me = s.turn, them = opp(me);
    const add = (f, t, x) => out.push(Object.assign({ from: f, to: t, piece: b[f][1], cap: b[t] ? b[t][1] : null }, x));
    for (let i = 0; i < 64; i++) {
      const p = b[i]; if (!p || p[0] !== me) continue;
      const [r, c] = rc(i), t = p[1];
      if (t === 'P') {
        const d = me === 'w' ? -1 : 1, start = me === 'w' ? 6 : 1, last = me === 'w' ? 0 : 7;
        const push = (f, to, x) => { if ((to >> 3) === last) for (const pr of 'QRBN') add(f, to, Object.assign({ promo: pr }, x)); else add(f, to, x); };
        if (on(r + d, c) && !b[(r + d) * 8 + c]) {
          push(i, (r + d) * 8 + c);
          if (r === start && !b[(r + 2 * d) * 8 + c]) add(i, (r + 2 * d) * 8 + c, { dbl: 1 });
        }
        for (const dc of [-1, 1]) {
          if (!on(r + d, c + dc)) continue;
          const to = (r + d) * 8 + c + dc;
          if (b[to] && b[to][0] === them) push(i, to);
          else if (to === s.ep) add(i, to, { epc: 1, cap: 'P' });
        }
      } else if (t === 'N' || t === 'K') {
        for (const [dr, dc] of (t === 'N' ? ND : KD)) {
          if (!on(r + dr, c + dc)) continue;
          const to = (r + dr) * 8 + c + dc;
          if (!b[to] || b[to][0] === them) add(i, to);
        }
        if (t === 'K') {
          const home = me === 'w' ? 60 : 4;
          if (i === home && !attacked(s, i, them)) {
            const K = me === 'w' ? 'K' : 'k', Q = me === 'w' ? 'Q' : 'q';
            if (s.cs[K] && b[home + 3] === me + 'R' && !b[home + 1] && !b[home + 2] && !attacked(s, home + 1, them) && !attacked(s, home + 2, them)) add(i, home + 2, { castle: 'K' });
            if (s.cs[Q] && b[home - 4] === me + 'R' && !b[home - 1] && !b[home - 2] && !b[home - 3] && !attacked(s, home - 1, them) && !attacked(s, home - 2, them)) add(i, home - 2, { castle: 'Q' });
          }
        }
      } else {
        const dirs = t === 'B' ? BD : t === 'R' ? RD : BD.concat(RD);
        for (const [dr, dc] of dirs) {
          let rr = r + dr, cc = c + dc;
          while (on(rr, cc)) {
            const to = rr * 8 + cc;
            if (b[to]) { if (b[to][0] === them) add(i, to); break; }
            add(i, to); rr += dr; cc += dc;
          }
        }
      }
    }
    return out;
  }

  function make(s, m) {
    const n = clone(s), b = n.b, me = s.turn;
    const p = b[m.from];
    b[m.to] = m.promo ? me + m.promo : p; b[m.from] = null;
    if (m.epc) b[m.to + (me === 'w' ? 8 : -8)] = null;
    if (m.castle) {
      const home = me === 'w' ? 60 : 4;
      if (m.castle === 'K') { b[home + 1] = b[home + 3]; b[home + 3] = null; }
      else { b[home - 1] = b[home - 4]; b[home - 4] = null; }
    }
    if (p[1] === 'K') { if (me === 'w') { n.cs.K = 0; n.cs.Q = 0; } else { n.cs.k = 0; n.cs.q = 0; } }
    const touch = { 63: 'K', 56: 'Q', 7: 'k', 0: 'q' };
    if (touch[m.from]) n.cs[touch[m.from]] = 0;
    if (touch[m.to]) n.cs[touch[m.to]] = 0;
    n.ep = m.dbl ? (m.from + m.to) / 2 : null;
    n.half = (p[1] === 'P' || m.cap) ? 0 : s.half + 1;
    if (me === 'b') n.full++;
    n.turn = opp(me);
    return n;
  }

  function legal(s) {
    return pseudo(s).filter(m => !inCheck(make(s, m), s.turn));
  }

  function san(s, m, moves) {
    moves = moves || legal(s);
    let t;
    if (m.castle) t = m.castle === 'K' ? 'O-O' : 'O-O-O';
    else if (m.piece === 'P') {
      t = (m.cap ? F[m.from & 7] + 'x' : '') + sqName(m.to) + (m.promo ? '=' + m.promo : '');
    } else {
      const amb = moves.filter(o => o.piece === m.piece && o.to === m.to && o.from !== m.from);
      let d = '';
      if (amb.length) {
        const sameF = amb.some(o => (o.from & 7) === (m.from & 7));
        const sameR = amb.some(o => (o.from >> 3) === (m.from >> 3));
        if (!sameF) d = F[m.from & 7];
        else if (!sameR) d = String(8 - (m.from >> 3));
        else d = sqName(m.from);
      }
      t = m.piece + d + (m.cap ? 'x' : '') + sqName(m.to);
    }
    const n = make(s, m);
    if (inCheck(n)) t += legal(n).length ? '+' : '#';
    return t;
  }

  // chiave per la ripetizione (FIDE: stessa posizione, stesso tratto, stessi diritti)
  function key(s) {
    let ep = '-';
    if (s.ep !== null && legal(s).some(m => m.epc)) ep = s.ep;
    return s.b.map(p => p || '.').join('') + s.turn + (s.cs.K ? 'K' : '') + (s.cs.Q ? 'Q' : '') + (s.cs.k ? 'k' : '') + (s.cs.q ? 'q' : '') + ep;
  }

  function insufficient(s) {
    const pcs = [];
    s.b.forEach((p, i) => { if (p && p[1] !== 'K') pcs.push([p, i]); });
    if (!pcs.length) return true;
    if (pcs.some(([p]) => 'PQR'.includes(p[1]))) return false;
    if (pcs.length === 1) return true; // K+B o K+N contro K
    if (pcs.every(([p]) => p[1] === 'B')) {
      const col = i => ((i >> 3) + (i & 7)) & 1;
      return pcs.every(([, i]) => col(i) === col(pcs[0][1]));
    }
    return false;
  }

  // Ricostruisce la partita da una lista di mosse in notazione lunga ("e2e4", "e7e8q")
  function replay(list) {
    let s = initial();
    const keys = [key(s)], hist = [];
    for (const u of list) {
      const mv = findMove(s, u);
      if (!mv) break;
      const sn = san(s, mv);
      hist.push({ m: mv, san: sn, before: s });
      s = make(s, mv);
      keys.push(key(s));
    }
    return { s, keys, hist };
  }
  function findMove(s, u) {
    const f = sqIdx(u.slice(0, 2)), t = sqIdx(u.slice(2, 4)), pr = u[4] ? u[4].toUpperCase() : undefined;
    return legal(s).find(m => m.from === f && m.to === t && (m.promo || undefined) === pr) || null;
  }
  const uci = m => sqName(m.from) + sqName(m.to) + (m.promo ? m.promo.toLowerCase() : '');

  // Stato finale: null se la partita continua
  function outcome(s, keys) {
    const moves = legal(s);
    if (!moves.length) {
      if (inCheck(s)) return { r: s.turn === 'w' ? '0-1' : '1-0', why: 'matto' };
      return { r: '½-½', why: 'stallo' };
    }
    if (insufficient(s)) return { r: '½-½', why: 'materiale' };
    if (s.half >= 100) return { r: '½-½', why: '50mosse' };
    const k = keys[keys.length - 1];
    if (keys.filter(x => x === k).length >= 3) return { r: '½-½', why: 'ripetizione' };
    return null;
  }

  /* ---------- valutazione (motore semplice) ---------- */
  const V = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };
  const CEN = [0,1,2,3,3,2,1,0];
  function evalW(s) { // dal punto di vista del bianco
    let sc = 0;
    for (let i = 0; i < 64; i++) {
      const p = s.b[i]; if (!p) continue;
      const [r, c] = rc(i), t = p[1], w = p[0] === 'w';
      let v = V[t];
      if (t === 'N' || t === 'B') v += (CEN[r] + CEN[c]) * 4;
      if (t === 'P') v += (w ? 6 - r : r - 1) * 6 + ((c === 3 || c === 4) ? 8 : 0);
      if (t === 'Q') v += (CEN[r] + CEN[c]);
      sc += w ? v : -v;
    }
    return sc;
  }
  const MATE = 100000;
  function quiesce(s, a, bt, d) {
    const stand = (s.turn === 'w' ? 1 : -1) * evalW(s);
    if (d <= 0) return stand;
    if (stand >= bt) return stand;
    if (stand > a) a = stand;
    const caps = legal(s).filter(m => m.cap || m.promo).sort((x, y) => V[y.cap || 'P'] - V[x.cap || 'P']);
    for (const m of caps) {
      const v = -quiesce(make(s, m), -bt, -a, d - 1);
      if (v >= bt) return v;
      if (v > a) a = v;
    }
    return a;
  }
  function search(s, depth, a, bt, ply) {
    const moves = legal(s);
    if (!moves.length) return inCheck(s) ? -MATE + ply : 0;
    if (s.half >= 100 || insufficient(s)) return 0;
    if (depth <= 0) return quiesce(s, a, bt, 4);
    moves.sort((x, y) => (y.cap ? V[y.cap] : 0) - (x.cap ? V[x.cap] : 0));
    let best = -Infinity;
    for (const m of moves) {
      const v = -search(make(s, m), depth - 1, -bt, -a, ply + 1);
      if (v > best) best = v;
      if (v > a) a = v;
      if (a >= bt) break;
    }
    return best;
  }
  // Analizza la mossa giocata m nella posizione s. Restituisce qualità e guadagno.
  function analyse(s, m, depth = 2) {
    const moves = legal(s);
    const scores = moves.map(x => ({ x, v: -search(make(s, x), depth - 1, -Infinity, Infinity, 1) }));
    scores.sort((a, b) => b.v - a.v);
    const best = scores[0];
    const mine = scores.find(o => o.x.from === m.from && o.x.to === m.to && o.x.promo === m.promo);
    const static0 = (s.turn === 'w' ? 1 : -1) * evalW(s);
    const loss = best.v - mine.v;
    const n = make(s, m);
    let q;
    if (inCheck(n) && !legal(n).length) q = 'M';
    else if (moves.length === 1) q = 'F'; // forzata
    else if (loss <= 15) q = 'O';
    else if (loss <= 60) q = 'B';
    else if (loss <= 150) q = 'I';
    else if (loss <= 350) q = 'E';
    else q = 'G';
    const gain = q === 'M' ? 5000 : Math.max(-9999, Math.min(9999, mine.v - static0));
    return { q, gain: Math.round(gain), best: san(s, best.x, moves), bestU: uci(best.x), loss: Math.round(loss) };
  }

  root.Scacchi = { initial, legal, make, san, key, inCheck, insufficient, replay, findMove, uci, outcome, analyse, sqName, sqIdx, evalW };
})(typeof window !== 'undefined' ? window : globalThis);
