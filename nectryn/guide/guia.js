// The search itself, with no page in it, so testar_busca.mjs can run it in Node. gerar.py puts it in front of guia.js.
const NUCLEO = (() => {
  'use strict';
  const limpa = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const VAZIAS = new Set(('a an the to of in on is are be been am do does did how what why when where which who i my me we our you your it its can could should would will and or for with from by at as'
    + ' that this these those there then if have has had get got gets use using used up out so just any some work works working make makes making need needs know want try way possible please much many too very handle around place later they them their').split(' '));
  const NAO = new Set('not no never cannot cant dont doesnt didnt wont isnt arent wouldnt couldnt nothing without fails failed failing broken problem issue bug'.split(' '));
  const COMO = new Set('how make create add setup start begin first tutorial example build'.split(' '));
  const IGUAIS = {
    setup: ['install', 'enable'], install: ['enable', 'setup'], download: ['install'], error: ['fail', 'warning', 'message'], crash: ['error'],
    multiplayer: ['online', 'network', 'replication'], online: ['multiplayer', 'network'], stuck: ['blocked', 'stop'], freeze: ['stop'],
    price: ['cost'], pay: ['cost', 'free', 'plan'], cost: ['price', 'free'], money: ['cost'], free: ['cost'], fps: ['performance', 'rate'], slow: ['performance'], lag: ['latency', 'performance'], performance: ['cost'],
    support: ['contact', 'help'], version: ['requirements', 'versions', 'engine'], requirements: ['versions'], tutorial: ['quick', 'start'], begin: ['quick', 'start'], delete: ['remove'], change: ['customize', 'edit'],
    connect: ['connection', 'join'], join: ['joining', 'connect'], maximum: ['max', 'limit'], max: ['maximum', 'limit'], difficulty: ['easier', 'harder'], easy: ['difficulty', 'easier'], hard: ['difficulty', 'harder'], easier: ['difficulty'], harder: ['difficulty'],
    language: ['translation', 'localization', 'translatable'], translate: ['translation', 'localization'], sound: ['audio'], audio: ['sound'], package: ['packaging'], ship: ['packaging'],
    mobile: ['android', 'phone', 'ios'], phone: ['android', 'mobile'], coding: ['cpp', 'blueprint'], code: ['cpp'], programming: ['cpp'], compiler: ['cpp', 'visual'], show: ['appear', 'visible', 'screen'], appear: ['show', 'visible'],
    disappear: ['gone'], ai: ['bot', 'agent'], npc: ['agent', 'character'], fall: ['miss'], high: ['height'], tall: ['height'], altitude: ['height'], follow: ['chase'], chase: ['follow'], hear: ['noise', 'sound'], buy: ['cost'], keyboard: ['input'], controller: ['input', 'gamepad'], gamepad: ['input'], picture: ['image'], image: ['picture'], talk: ['voice', 'speak'], others: ['shared'], together: ['squad'],
  };
  const raiz = (w) => {
    if (w.length < 4 || /\d/.test(w)) return w;
    let r = w.replace(/ies$/, 'y').replace(/(?:ing|ed)$/, (m, i) => (i > 2 ? '' : m));
    if (r !== w && /([bdgmnprt])\1$/.test(r)) r = r.slice(0, -1); // spinning -> spin
    return r.replace(/(?:es|s|e)$/, (m, i) => (i > 2 && !/ss$/.test(r) ? '' : m));
  };
  // "BuildForStage" is found by "build for stage" and by "buildforstage"; "C++" is a word of its own.
  const partes = (t) => {
    t = t.replace(/\bout of control\b/gi, 'spinning unstable').replace(/n['\u2019]t\b/g, 'nt').replace(/\bC\+\+/gi, ' cpp ').replace(/\bC#/g, ' csharp ');
    return limpa(t.replace(/([a-z0-9])([A-Z])/g, '$1 $2') + ' ' + (t.match(/\w*[a-z][A-Z]\w*/g) || []).join(' ')).match(/[a-z0-9]+(?:\.[0-9]+)*/g) || [];
  };
  const perto = (a, b) => { // one letter wrong, missing, extra or swapped
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0; while (i < a.length && a[i] === b[i]) i++;
    const x = a.slice(i), y = b.slice(i);
    return x.slice(1) === y || x === y.slice(1) || x.slice(1) === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
  };

  // The words that matter in a question, and what kind of question it is.
  const pergunta = (q) => {
    const todas = partes(q), nao = todas.some((w) => NAO.has(w)), como = todas.some((w) => COMO.has(w));
    let ps = todas.filter((w) => !VAZIAS.has(w) && !NAO.has(w));
    if (!ps.length) ps = todas.filter((w) => !VAZIAS.has(w));
    if (!ps.length) ps = todas;
    return { ps: [...new Set(ps)], nao, como };
  };

  // Weights, found by "node testar_busca.mjs --afinar" over its questions.
  const P = { dica: 2.5, titulo: 2.2, onde: .3, trecho: 1.42, secao: .16, cobre: 1, justo: .58, tam: .51, negrito: .73, pergunta: 1.59, problema: .89, nome: .92, nega: 1.48, passo: 1.6 };
  const monta = (dados, seus = {}) => {
    const iguais = (w) => [...(IGUAIS[w] || IGUAIS[raiz(w)] || []).map((s) => [s, .4]), ...(seus[w] || seus[raiz(w)] || []).map((s) => [s, .6])];
    const junta = (t) => partes(t).join(' ');
    const conta = (t) => { const m = new Map(); for (const w of partes(t)) { const r = raiz(w); m.set(r, (m.get(r) || 0) + 1); } return m; };
    // Every paragraph, list item and row is a passage of its own: the best one speaks for the section, so a long
    // section does not win only because it has more words.
    const base = dados.map(([url, onde, titulo, texto, tipo, dicas]) => ({ dicas: dicas ? dicas.split('\n') : [], iguaizinhas: new Set(dicas ? dicas.split('\n').map(junta) : []), url, onde, titulo, tipo, linhas: texto.split('\n'), t: conta(titulo.replace(/^\d+(\.\d+)*[A-Z]?\.?\s/, '')), o: conta(onde), tl: limpa(titulo),
      problema: /troubl|faq|not work|does not|what now|failing|problem|messages/i.test(onde + ' ' + titulo), nega: /\b(not|no|never|cannot|gone|nothing|fail\w*|too|stops?|wrong)\b/i.test(titulo),
      passo: /quick ?start|first|step|minutes|install|tour/i.test(onde + ' ' + titulo) }));
    const vocab = new Map();
    let soma = 0, n = 0, pai = null;
    for (const d of base) {
      d.qs = d.dicas.map(conta);
      d.ps = d.linhas.map(conta); d.x = new Set([...d.ps, ...d.qs].flatMap((m) => [...m.keys()]));
      d.tam = d.ps.map((m) => { let q = 0; for (const v of m.values()) q += v; soma += q; n++; return q; });
      if (d.tipo < 4) pai = d; else d.pai = pai;
      for (const w of new Set([...d.t.keys(), ...d.x])) vocab.set(w, (vocab.get(w) || 0) + 1);
    }
    const media = soma / n;

    const formas = (w, ultimo) => { // word -> forms in the guide, with a weight
      const f = new Map(), r = raiz(w), por = (k, p) => f.set(k, Math.max(f.get(k) || 0, p));
      if (vocab.has(r)) por(r, 1);
      if (r.length > 2 || (ultimo && r.length > 1)) for (const v of vocab.keys()) if (v !== r && v.startsWith(r)) por(v, v.length - r.length < 4 ? .7 : .45);
      for (const [s, p] of iguais(w)) if (vocab.has(raiz(s))) por(raiz(s), p);
      if (!f.size && r.length > 3) for (const v of vocab.keys()) if (perto(r, v)) por(v, .5);
      return f;
    };
    const procura = (q) => {
      const { ps, nao, como } = pergunta(q);
      if (!ps.length) return [];
      const N = base.length, frase = limpa(q).trim(), inteira = junta(q), r = [];
      const fs = ps.map((w, i) => {
        const f = [...formas(w, i === ps.length - 1)];
        // How rare the idea is, all its forms together. A word the guide does not have weighs like a common one.
        const idf = f.length ? Math.log(1 + N / Math.min(N, f.reduce((a, [v, p]) => a + p * vocab.get(v), 0))) : .7;
        return { f, idf };
      });
      const total = fs.reduce((a, c) => a + c.idf, 0);
      for (const d of base) {
        const usadas = new Set(), tit = [], perdido = [];
        let algum = false;
        fs.forEach(({ f }, i) => {
          let t = 0, o = 0, x = 0;
          for (const [w, p] of f) {
            if (d.t.has(w)) { t = Math.max(t, p); usadas.add(w); }
            if (d.o.has(w)) o = Math.max(o, p);
            if (d.x.has(w)) { x = Math.max(x, p); usadas.add(w); }
          }
          tit[i] = [t, o]; perdido[i] = x; algum ||= t + x > 0;
        });
        if (!algum) continue;
        let melhor = null;
        d.ps.forEach((m, k) => {
          let s = 0; const v = fs.map(({ f, idf }) => {
            let a = 0;
            for (const [w, p] of f) { const c = m.get(w); if (c) a = Math.max(a, p * c / (c + .5 + P.tam * d.tam[k] / media)); }
            s += a * idf; return a;
          });
          if (!melhor || s > melhor.s) melhor = { s, v, k };
        });
        // The question someone already asked about this section that looks most like this one: shared words over all words.
        let dica = 0;
        for (const m of d.qs) {
          let comum = 0; const minhas = new Set();
          for (const { f, idf } of fs) { let a = 0, qual = null; for (const [w, p] of f) if (m.has(w) && p > a) { a = p; qual = w; } comum += a * idf; if (qual) minhas.add(qual); }
          let resto = 0; for (const w of m.keys()) if (!minhas.has(w) && !VAZIAS.has(w)) resto += Math.log(1 + N / vocab.get(w)) * .35;
          dica = Math.max(dica, comum / (total + resto));
        }
        let nota = 0, tem = 0, noTitulo = 0;
        fs.forEach(({ idf }, i) => {
          const [t, o] = tit[i], v = melhor.v[i];
          nota += idf * (P.titulo * t + P.onde * o + P.trecho * v + P.secao * perdido[i]);
          tem += idf * Math.max(t, v > 0 ? Math.min(1, .55 + v) : 0, .5 * o, .45 * perdido[i]);
          noTitulo += t;
        });
        nota *= (tem / total) ** P.cobre;
        nota *= 1 + P.justo * (noTitulo / fs.length) * Math.min(1, 1.5 * noTitulo / (d.t.size || 1)); // a title that is about just that
        nota += P.dica * total * dica ** 1.5;
        nota *= [1.05, 1.1, 1, .9, P.negrito, P.pergunta, P.problema, P.nome][d.tipo];
        if (nao) nota *= (d.problema ? 1.25 : 1) * (d.nega ? P.nega : 1);
        if (como && d.passo) nota *= P.passo;
        if (d.iguaizinhas.has(inteira)) nota *= 3; // word for word a question written for this section
        if (frase.length > 3 && d.tl.includes(frase)) nota *= 1.6;
        else if (frase.includes(' ') && d.linhas.some((l) => limpa(l).includes(frase))) nota *= 1.4;
        r.push({ d, nota, usadas, k: melhor.k });
      }
      const quantos = new Map(); // no more than two rows of the same section in the list
      return r.sort((a, b) => b.nota - a.nota).filter(({ d }) => {
        if (d.tipo < 6) return true;
        const c = (quantos.get(d.pai) || 0) + 1; quantos.set(d.pai, c);
        return c < 3;
      }).slice(0, 24);
    };
    return { procura };
  };
  return { P, monta, partes, raiz, pergunta };
})();
if (typeof module !== 'undefined') module.exports = NUCLEO;
// Behaviour of the guide pages: search box, copy buttons, menu, theme, picture zoom. No server and no library.
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const html = document.documentElement;

  // Theme
  $('#tema')?.addEventListener('click', () => {
    html.dataset.tema = html.dataset.tema === 'claro' ? 'escuro' : 'claro';
    try { localStorage.setItem('jnsw.guia.tema', html.dataset.tema); } catch (e) { /* private window */ }
  });

  // Menu on phones
  const bm = $('#menu');
  const menu = (on) => { html.classList.toggle('menu', on); bm.setAttribute('aria-expanded', on); };
  bm?.addEventListener('click', () => menu(!html.classList.contains('menu')));
  $('.lado')?.addEventListener('click', (e) => { if (e.target.closest('a')) menu(false); });
  $('.nesta-m')?.addEventListener('click', (e) => { if (e.target.closest('a')) $('.nesta-m').open = false; });
  const atual = $('.lado [aria-current]');
  if (atual && matchMedia('(min-width:1000px)').matches) {
    const l = $('.lado'); l.scrollTop = Math.max(0, atual.offsetTop - l.clientHeight / 3);
  }

  // Copy
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('.copia');
    if (!b) return;
    const txt = $('code', b.closest('.cod')).textContent;
    let ok = false;
    try { await navigator.clipboard.writeText(txt); ok = true; } catch (err) {
      const t = document.createElement('textarea'); t.value = txt; t.style.cssText = 'position:fixed;opacity:0';
      document.body.append(t); t.select(); try { ok = document.execCommand('copy'); } catch (e2) { /* blocked */ } t.remove();
    }
    b.textContent = ok ? 'Copied' : 'Select and copy';
    setTimeout(() => { b.textContent = 'Copy'; }, 1600);
  });

  // Picture: fits the screen first and shows its real size on the next click. On a phone it opens large, at the point that was touched.
  const foto = $('#foto'), quadro = foto && $('.quadro', foto), img = foto && $('img', foto);
  const deperto = (x, y) => {
    foto.classList.add('perto');
    quadro.scrollTo(img.clientWidth * x - innerWidth / 2, img.clientHeight * y - innerHeight / 2);
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('figure button');
    if (!b) return;
    const r = b.getBoundingClientRect(), x = e.detail ? (e.clientX - r.left) / r.width : .5, y = e.detail ? (e.clientY - r.top) / r.height : .5;
    foto.classList.remove('perto'); img.alt = $('img', b).alt; img.src = b.dataset.g; foto.showModal();
    if (innerWidth < 700) img.decode().then(() => { if (img.naturalWidth > innerWidth * 1.3) deperto(x, y); }, () => {});
  });
  foto?.addEventListener('click', (e) => {
    if (e.target === img && !foto.classList.contains('perto') && img.naturalWidth > img.clientWidth + 8) {
      const r = img.getBoundingClientRect();
      deperto((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    } else foto.close();
  });

  // Where am I (side list and "On this page")
  const links = $$('.nesta a, .lado ul ul a[href^="#"]');
  const alvos = [...new Set(links.map((a) => a.getAttribute('href')))].map((h) => document.getElementById(decodeURIComponent(h.slice(1)))).filter(Boolean)
    .sort((a, b) => (a.compareDocumentPosition(b) & 4 ? -1 : 1));
  if (alvos.length) {
    let marcado, pede = 0, clicado = null; // a click on the list marks that item, even when the page is too short to bring it to the top
    const marca = () => {
      pede = 0;
      let id = clicado;
      if (!id) for (const a of alvos) if (a.getBoundingClientRect().top < 92) id = a.id;
      if (id === marcado) return;
      marcado = id;
      links.forEach((l) => l.classList.toggle('aqui', id !== null && l.getAttribute('href') === '#' + id));
    };
    addEventListener('scroll', () => { pede ||= requestAnimationFrame(marca); }, { passive: true });
    links.forEach((l) => l.addEventListener('click', () => { clicado = decodeURIComponent(l.getAttribute('href').slice(1)); marca(); }));
    for (const e of ['wheel', 'touchmove', 'keydown', 'pointerdown']) addEventListener(e, (v) => { if (!v.target.closest?.('.nesta, .lado')) clicado = null; }, { passive: true });
    marca();
  }

  // Search. The index is a script file, so it also loads from file://; it is only fetched when the box opens.
  const { partes, raiz, pergunta } = NUCLEO;
  const cx = $('#busca'), campo = $('#campo'), lista = $('#achados'), estado = $('#estado');
  let motor = null, espera = null, sel = 0, mostrado = null;
  const carrega = () => espera ||= new Promise((ok, ruim) => {
    const s = document.createElement('script'); s.src = document.body.dataset.busca;
    s.onload = () => { motor = NUCLEO.monta(window.GUIA, window.GUIA_IGUAIS); ok(); };
    s.onerror = () => { espera = null; s.remove(); ruim(); };
    document.head.append(s);
  });
  const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pinta = (t, us) => t.split(/(C\+\+|[A-Za-z0-9\u00c0-\u024f]+)/).map((p, i) => (i % 2 && partes(p).some((w) => us.has(raiz(w))) ? `<mark>${esc(p)}</mark>` : esc(p))).join('');
  const trecho = (d, us, k) => { // starts in the paragraph that answered
    const pal = d.linhas.slice(k).join(' ').split(' '), ok = pal.map((p) => partes(p).map(raiz).filter((w) => us.has(w)));
    let melhor = 0, nota = -1; const J = 26;
    for (let i = 0; i < Math.max(1, Math.min(d.linhas[k].split(' ').length, pal.length) - 8); i += 4) {
      const s = new Set(ok.slice(i, i + J).flat()).size;
      if (s > nota) { nota = s; melhor = i; }
    }
    return (melhor || k ? '… ' : '') + pinta(pal.slice(melhor, melhor + J).join(' '), us) + (melhor + J < pal.length ? ' …' : '');
  };

  // Arriving from a result: when the title already is about the question, stay there. In a long section that only
  // mentions it, go to the first paragraph or table row with the most words of the question.
  const veio = new URLSearchParams(location.search).get('f');
  if (veio) {
    const h = decodeURIComponent(location.hash.slice(1)), tit = (h && document.getElementById(h)) || $('h1');
    const ps = pergunta(veio).ps.map(raiz), quantas = (t) => { const w = partes(t).map(raiz); 
      return ps.filter((p) => w.some((x) => x.startsWith(p))).length + (w.some((x, i) => i && ps.some((p, j) => j && x.startsWith(p) && w[i - 1].startsWith(ps[j - 1]))) ? .5 : 0); }; // two words side by side count more
    if (/^H[1-6]$/.test(tit.tagName) && quantas(tit.textContent) < ps.length / 2) {
      let melhor = null, nota = 0;
      for (let e = tit.nextElementSibling; e && !/^H[1-6]$/.test(e.tagName) && !e.matches('.vai'); e = e.nextElementSibling)
        for (const b of e.matches('p') ? [e] : $$('p, li, tbody tr, pre', e).filter((x) => !$('li', x))) {
          const n = quantas(b.textContent);
          if (n > nota) { nota = n; melhor = b; }
        }
      const vai = () => {
        if (!melhor || nota < Math.min(2, ps.length) || melhor.getBoundingClientRect().bottom - tit.getBoundingClientRect().top < innerHeight * .8) return;
        melhor.scrollIntoView({ block: 'center' }); melhor.classList.add('achou');
      };
      if (document.readyState === 'complete') vai(); else addEventListener('load', vai, { once: true });
    }
    try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* file:// refuses it */ }
  }

  const mostra = () => {
    const q = campo.value.trim();
    if (!motor) return;
    mostrado = q;
    if (!q) { lista.innerHTML = ''; estado.hidden = false; estado.textContent = 'Type a word or a question, for example “' + document.body.dataset.exemplo + '”.'; return; }
    const r = motor.procura(q);
    sel = 0;
    estado.textContent = r.length ? '' : 'Nothing found for “' + q + '”. Try fewer words, or one word only.';
    estado.hidden = !!r.length;
    const leva = (u) => { const [a, h] = u.split('#'); return a + '?f=' + encodeURIComponent(q) + (h ? '#' + h : ''); };
    lista.innerHTML = r.map(({ d, usadas, k }, i) => `<li><a href="${esc(leva(d.url))}"${i ? '' : ' class="sel"'}><small>${esc(d.onde)}</small><b>${pinta(d.titulo, usadas)}</b><span>${trecho(d, usadas, k)}</span></a></li>`).join('');
    lista.scrollTop = 0;
  };
  const abre = () => {
    if (!cx.open) { cx.showModal(); campo.focus(); campo.select(); }
    estado.hidden = false;
    if (motor) mostra();
    else { estado.textContent = 'Loading the search…'; carrega().then(mostra, () => { estado.textContent = 'The search did not load. Check your connection and open it again.'; }); }
  };
  $$('[data-abre-busca]').forEach((b) => { b.addEventListener('click', abre); b.addEventListener('pointerenter', () => carrega().catch(() => {}), { once: true }); });
  $('#fecha')?.addEventListener('click', () => cx.close());
  cx?.addEventListener('click', (e) => { if (e.target === cx || e.target.closest('.achados a')) cx.close(); });
  let adia;
  campo?.addEventListener('input', () => { clearTimeout(adia); adia = setTimeout(mostra, 70); });
  campo?.addEventListener('keydown', (e) => {
    const as = $$('a', lista);
    if (e.key === 'Enter') { e.preventDefault(); clearTimeout(adia); if (campo.value.trim() !== mostrado) mostra(); $$('a', lista)[sel]?.click(); return; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' || !as.length) return;
    e.preventDefault();
    as[sel]?.classList.remove('sel');
    sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + as.length) % as.length;
    as[sel].classList.add('sel'); as[sel].scrollIntoView({ block: 'nearest' });
  });
  addEventListener('keydown', (e) => {
    const digita = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
    if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !digita && !e.ctrlKey && !e.altKey)) { e.preventDefault(); abre(); }
    if (e.key === 'Escape' && html.classList.contains('menu')) menu(false);
  });
})();
