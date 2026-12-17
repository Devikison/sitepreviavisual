/* Casa Jasmim: sacola, favoritos, busca, filtros, página do produto e finalização. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const B = window.BASE || '', L = window.LOJA, C = window.CATALOGO, I = window.ICONES;
  const prod = id => C.find(p => p.id === id);
  const R$ = n => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const semAcento = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const guarda = {
    ler(k) { try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : []; } catch { return []; } },
    por(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* navegação privada */ } }
  };
  const evento = (ga, fb, d) => { if (window.gtag) gtag('event', ga, d); if (window.fbq) fbq('track', fb, { value: d.value, currency: 'BRL', content_ids: (d.items || []).map(i => i.item_id), content_type: 'product' }); };

  /* ---------- sacola ---------- */
  let sac = guarda.ler('cj-sacola').filter(i => prod(i.id)), fav = guarda.ler('cj-favoritos').filter(prod);
  const total = () => sac.reduce((t, i) => t + prod(i.id).preco * i.q, 0);
  const itens = () => sac.map(i => ({ item_id: i.id, item_name: prod(i.id).nome, price: prod(i.id).preco, quantity: i.q }));

  function desenhar() {
    const n = sac.reduce((t, i) => t + i.q, 0);
    $$('[data-cont=sac]').forEach(e => { e.textContent = n; e.hidden = !n; });
    $$('[data-cont=fav]').forEach(e => { e.textContent = fav.length; e.hidden = !fav.length; });
    $$('[data-fav]').forEach(e => e.setAttribute('aria-pressed', fav.includes(e.dataset.fav)));
    $$('[data-sacola]').forEach(s => {
      const pag = s.classList.contains('sac--p');
      s.innerHTML = sac.length ? sac.map((i, k) => {
        const p = prod(i.id);
        return `<div class="it"><a href="${B}produto/${p.id}.html" tabindex="-1" aria-hidden="true"><img src="${B}assets/img/${p.foto}-p.webp" width="92" height="92" alt=""></a><div><h3><a href="${B}produto/${p.id}.html">${esc(p.nome)}</a></h3>${i.op ? `<p class="it__op">${esc(i.op)}</p>` : ''}<div class="it__r"><div class="qtd"><button type="button" data-m="-1" data-k="${k}" aria-label="Diminuir ${esc(p.nome)}">${I.minus}</button><output>${i.q}</output><button type="button" data-m="1" data-k="${k}" aria-label="Aumentar ${esc(p.nome)}">${I.plus}</button></div><button type="button" data-tira="${k}" aria-label="Tirar ${esc(p.nome)} da sacola">${I.trash}</button><strong>${R$(p.preco * i.q)}</strong></div></div></div>`;
      }).join('') + `<div class="tot"><p>Total dos produtos <strong>${R$(total())}</strong></p><p>O frete é calculado pelo seu CEP antes do pagamento.</p><button class="btn" type="button" data-finaliza>Finalizar compra</button>${pag ? `<a href="${B}loja.html">Continuar comprando</a>` : `<a href="${B}sacola.html">Ver a sacola completa</a>`}</div>`
        : `<div class="sac__v"><h3>Sua sacola está vazia</h3><p>Escolha um ambiente e comece por ele.</p><a class="btn" href="${B}loja.html">Ver todos os produtos</a></div>`;
    });
    const gf = $('[data-favoritos]');
    if (gf) { $$('.card', gf).forEach(c => c.hidden = !fav.includes(c.dataset.id)); gf.hidden = !fav.length; $('[data-vazio]').hidden = !!fav.length; }
  }
  const salvar = () => { guarda.por('cj-sacola', sac); guarda.por('cj-favoritos', fav); desenhar(); };
  function por(id, op = '', q = 1) {
    const p = prod(id), i = sac.find(x => x.id === id && x.op === op);
    if (!p || !p.estoque) return;
    if (i) i.q = Math.min(99, i.q + q); else sac.push({ id, op, q });
    salvar();
    evento('add_to_cart', 'AddToCart', { currency: 'BRL', value: p.preco * q, items: [{ item_id: id, item_name: p.nome, price: p.preco, quantity: q }] });
  }

  /* ---------- finalizar: link da Zedy por produto; vários itens seguem pelo WhatsApp ---------- */
  function avisar(t, x) { const d = $('#aviso'); $$('dialog[open]').forEach(o => o.close()); $('h2', d).textContent = t; $('p', d).textContent = x; d.showModal(); }
  function comUtm(u) { const a = new URL(u); new URLSearchParams(location.search).forEach((v, k) => { if (/^utm_|clid$/.test(k)) a.searchParams.set(k, v); }); try { Object.entries(JSON.parse(sessionStorage.getItem('site-utm-v1') || '{}')).forEach(([k, v]) => { if (!a.searchParams.has(k)) a.searchParams.set(k, v); }); } catch { /* sem dados */ } return a.href; }
  /* checkout no cadastro: "https://..." ou, com opções, {"127 V":"https://...","220 V":"https://..."} */
  const linkDe = (p, op) => typeof p.checkout === 'string' ? p.checkout : (p.checkout || {})[op] || '';
  function finalizar(lista) {
    evento('begin_checkout', 'InitiateCheckout', { currency: 'BRL', value: lista.reduce((t, i) => t + prod(i.id).preco * i.q, 0), items: lista.map(i => ({ item_id: i.id, item_name: prod(i.id).nome, price: prod(i.id).preco, quantity: i.q })) });
    const u = lista.length === 1 && lista[0].q === 1 && linkDe(prod(lista[0].id), lista[0].op);
    if (u) { location.href = comUtm(u); return; }
    if (L.whatsapp) {
      const t = 'Olá! Quero finalizar este pedido na Casa Jasmim:\n' + lista.map(i => `${i.q}x ${prod(i.id).nome}${i.op ? ` (${i.op})` : ''}: ${R$(prod(i.id).preco * i.q)}`).join('\n') + `\nTotal dos produtos: ${R$(lista.reduce((s, i) => s + prod(i.id).preco * i.q, 0))}`;
      location.href = `https://wa.me/${L.whatsapp}?text=${encodeURIComponent(t)}`; return;
    }
    avisar('Pagamento ainda não ligado', 'A loja está em montagem. Assim que o checkout for conectado, este botão leva direto para o pagamento.');
  }

  /* ---------- avisos rápidos e gavetas ---------- */
  let tt; const torrada = x => { const t = $('.torrada'); t.textContent = x; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); };
  const abrir = id => { const d = document.getElementById(id); if (!d.open) d.showModal(); };
  const volt = () => ($('input[name=volt]:checked') || {}).value;

  document.addEventListener('click', e => {
    const a = s => e.target.closest(s); let b;
    if (e.target.matches('dialog')) { const r = e.target.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.target.close(); return; }
    if ((b = a('[data-abre]'))) { if (b.dataset.abre === 'sacola' && $('.sac--p')) return; e.preventDefault(); abrir(b.dataset.abre); }
    else if (a('[data-fecha]')) a('dialog').close();
    else if ((b = a('[data-fav]'))) { const id = b.dataset.fav, tem = fav.includes(id); fav = tem ? fav.filter(x => x !== id) : [...fav, id]; salvar(); torrada(tem ? 'Tirado dos favoritos' : 'Salvo nos favoritos'); }
    else if ((b = a('[data-add]'))) { por(b.dataset.add, b.hasAttribute('data-usa-volt') ? volt() : ''); abrir('sacola'); }
    else if ((b = a('[data-m]'))) { const i = sac[b.dataset.k]; i.q += +b.dataset.m; if (i.q < 1) sac.splice(b.dataset.k, 1); if (i.q > 99) i.q = 99; const cx = b.closest('[data-sacola]'), { k, m } = b.dataset; salvar(); ($(`[data-m="${m}"][data-k="${k}"]`, cx) || $('a,button', cx)).focus(); }
    else if ((b = a('[data-tira]'))) { const cx = b.closest('[data-sacola]'); sac.splice(b.dataset.tira, 1); salvar(); $('a:not([tabindex]),button', cx).focus(); }
    else if (a('[data-finaliza]')) finalizar(sac);
  });

  /* ---------- busca ---------- */
  const achar = q => { const t = semAcento(q).split(/\s+/).filter(Boolean); return C.filter(p => { const x = semAcento(p.nome + ' ' + p.cat); return t.every(w => x.includes(w)); }); };
  const q = $('#q'), sug = $('.sug');
  q.addEventListener('input', () => {
    const v = q.value.trim(); if (v.length < 2) { sug.hidden = true; return; }
    const r = achar(v).slice(0, 5);
    sug.innerHTML = r.length ? r.map(p => `<a href="${B}produto/${p.id}.html"><img src="${B}assets/img/${p.foto}-p.webp" width="52" height="52" alt="">${esc(p.nome)}<span>${R$(p.preco)}</span></a>`).join('') : '<p>Nenhum produto com essa palavra.</p>';
    sug.hidden = false;
  });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.busca')) sug.hidden = true; });
  $('.busca').addEventListener('keydown', e => { if (e.key === 'Escape') { sug.hidden = true; q.focus(); } });
  $('.busca').addEventListener('focusout', e => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) sug.hidden = true; });

  /* ---------- filtros ---------- */
  const g = $('[data-grade]');
  if (g) {
    const cs = $$('.card', g), fp = $('[data-f=preco]'), fo = $('[data-f=ordem]'), busca = new URLSearchParams(location.search).get('q') || '';
    const ok = busca.trim() ? achar(busca).map(p => p.id) : null;
    if (ok) { q.value = busca; $('[data-titulo]').textContent = `Resultados para "${busca.slice(0, 60)}"`; }
    const aplicar = () => {
      const [a, z] = (fp.value || '0-99999').split('-').map(Number); let n = 0;
      const o = { menor: (x, y) => x.dataset.preco - y.dataset.preco, maior: (x, y) => y.dataset.preco - x.dataset.preco, az: (x, y) => x.dataset.nome.localeCompare(y.dataset.nome, 'pt-BR') }[fo.value];
      (o ? [...cs].sort(o) : cs).forEach(c => { const v = +c.dataset.preco >= a && +c.dataset.preco <= z && (!ok || ok.includes(c.dataset.id)); c.hidden = !v; n += v; g.append(c); });
      $('[data-n]').textContent = n === 1 ? '1 produto' : `${n} produtos`; $('[data-vazio]').hidden = !!n; g.hidden = !n;
    };
    fp.addEventListener('change', aplicar); fo.addEventListener('change', aplicar); aplicar();
  }

  /* ---------- abas de ambiente ---------- */
  const abas = $$('.abas [role=tab]');
  const aba = t => { abas.forEach(x => { const s = x === t, p = document.getElementById(x.getAttribute('aria-controls')); x.setAttribute('aria-selected', s); x.tabIndex = s ? 0 : -1; p.hidden = !s; p.classList.toggle('troca', s); }); const tr = t.parentElement; tr.scrollTo({ left: t.offsetLeft - tr.clientWidth / 2 + t.clientWidth / 2, behavior: 'smooth' }); };
  abas.forEach((t, i) => { t.addEventListener('click', () => aba(t)); t.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = abas[(i + d + abas.length) % abas.length]; aba(n); n.focus(); } }); });

  /* ---------- banners da abertura ---------- */
  const bx = $('.bns');
  if (bx) {
    const tr = $('.bns__l', bx), bs = $$('.bn', tr), ds = $('.bns__d', bx), calmo = matchMedia('(prefers-reduced-motion:reduce)');
    let at = 0, rel, parado = calmo.matches, segura = false, visto = true, pronto;
    bs.forEach((b, i) => { const d = document.createElement('button'); d.type = 'button'; d.setAttribute('aria-label', `Banner ${i + 1} de ${bs.length}: ${b.getAttribute('aria-label')}`); d.innerHTML = '<i></i>'; d.addEventListener('click', () => ir(i)); ds.append(d); });
    $('.bns__c', bx).hidden = bs.length < 2;
    const marcar = i => { at = i; bs.forEach((b, k) => { b.classList.toggle('ativo', k === i); b.inert = k !== i; }); [...ds.children].forEach((d, k) => k === i ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')); };
    const ir = i => { i = (i + bs.length) % bs.length; tr.scrollTo({ left: i * tr.clientWidth, behavior: calmo.matches ? 'auto' : 'smooth' }); armar(); };
    const armar = () => { clearTimeout(rel); if (!parado && !segura && visto && !document.hidden && bs.length > 1) rel = setTimeout(() => ir(at + 1), 6000); };
    const estado = () => { bx.classList.toggle('parado', parado); $('[data-pausa]', bx).setAttribute('aria-label', parado ? 'Voltar a trocar os banners' : 'Pausar a troca de banners'); armar(); };
    tr.addEventListener('scroll', () => { clearTimeout(pronto); pronto = setTimeout(() => { const i = Math.round(tr.scrollLeft / tr.clientWidth); if (i !== at) marcar(i); armar(); }, 90); }, { passive: true });
    $$('[data-bn]', bx).forEach(b => b.addEventListener('click', () => ir(at + +b.dataset.bn)));
    $('[data-pausa]', bx).addEventListener('click', () => { parado = !parado; estado(); });
    [['pointerenter', true], ['pointerleave', false]].forEach(([e, v]) => bx.addEventListener(e, x => { if (x.pointerType === 'mouse') { segura = v; armar(); } }));
    bx.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) { segura = true; armar(); } }); bx.addEventListener('focusout', () => { segura = bx.matches(':hover'); armar(); });
    document.addEventListener('visibilitychange', armar);
    addEventListener('resize', () => tr.scrollTo({ left: at * tr.clientWidth, behavior: 'instant' }));
    new IntersectionObserver(([x]) => { visto = x.isIntersecting; armar(); }, { threshold: .3 }).observe(bx);
    marcar(0); estado();
  }

  /* ---------- categorias em círculo ---------- */
  const ci = $('.cir__l');
  if (ci) {
    const bt = $$('[data-cir]'), fio = $('.cir__b i');
    const medir = () => { const sobra = ci.scrollWidth - ci.clientWidth; fio.style.transform = `scaleX(${Math.min(1, (ci.scrollLeft + ci.clientWidth) / ci.scrollWidth)})`; bt[0].disabled = ci.scrollLeft < 4; bt[1].disabled = ci.scrollLeft > sobra - 4; };
    bt.forEach(b => b.addEventListener('click', () => ci.scrollBy({ left: b.dataset.cir * ci.clientWidth * .8, behavior: 'smooth' })));
    ci.addEventListener('scroll', medir, { passive: true }); addEventListener('resize', medir); medir();
  }

  const ca = $('.chips [aria-current]'); if (ca) { const tr = ca.parentElement; tr.scrollLeft = ca.offsetLeft - tr.offsetLeft - (tr.clientWidth - ca.offsetWidth) / 2; }

  /* ---------- voltagem ---------- */
  $$('input[name=volt]').forEach(r => r.addEventListener('change', () => $$('[data-volt-txt]').forEach(s => s.textContent = volt())));

  /* ---------- página do produto ---------- */
  const pd = $('[data-pdp]');
  if (pd) {
    const id = pd.dataset.pdp, p = prod(id), f = $('[data-form]'), out = $('.comprar output'); let n = 1;
    evento('view_item', 'ViewContent', { currency: 'BRL', value: p.preco, items: [{ item_id: id, item_name: p.nome, price: p.preco }] });
    $$('.gal__m button').forEach(b => b.addEventListener('click', () => { const de = $('img', b), gr = $('.gal__g img'); gr.srcset = de.srcset; gr.src = de.src; $$('.gal__m button').forEach(x => x.setAttribute('aria-pressed', x === b)); }));
    $$('[data-q]').forEach(b => b.addEventListener('click', () => { n = Math.max(1, Math.min(99, n + +b.dataset.q)); out.textContent = n; }));
    const opcao = () => { let ok = true; const v = $$('.ops').map(o => { const c = $(':checked', o); $('.erro', o).hidden = !!c; if (!c && ok) { ok = false; $('input', o).focus(); o.scrollIntoView({ block: 'center', behavior: 'smooth' }); } return c && c.value; }); return ok ? v.join(', ') : null; };
    f.addEventListener('change', e => { const o = e.target.closest('.ops'); if (o) $('.erro', o).hidden = true; });
    const levar = () => { const o = opcao(); if (o !== null) { por(id, o, n); abrir('sacola'); } };
    f.addEventListener('submit', e => { e.preventDefault(); levar(); });
    const ja = $('[data-ja]'); if (ja) ja.addEventListener('click', () => { const o = opcao(); if (o !== null) finalizar([{ id, op: o, q: n }]); });
    const bar = $('.barra'); if (bar) { $('[data-barra]').addEventListener('click', levar); new IntersectionObserver(([x]) => bar.classList.toggle('on', !x.isIntersecting && x.boundingClientRect.top < 0)).observe($('.comprar__b')); }
  }

  /* ---------- contato ---------- */
  const fc = $('[data-contato]');
  if (fc) fc.addEventListener('submit', e => {
    e.preventDefault(); let ruim;
    $$('[required]', fc).forEach(c => { const v = !c.value.trim(); c.setAttribute('aria-invalid', v); c.nextElementSibling.hidden = !v; if (v && !ruim) ruim = c; });
    if (ruim) { ruim.focus(); return; }
    const t = `${fc.assunto.value}\n\n${fc.msg.value}\n\n${fc.nome.value}`;
    if (L.whatsapp) window.open(`https://wa.me/${L.whatsapp}?text=${encodeURIComponent(t)}`, '_blank', 'noopener');
    else if (L.email.includes('@')) location.href = `mailto:${L.email}?subject=${encodeURIComponent(fc.assunto.value)}&body=${encodeURIComponent(t)}`;
    else avisar('Contato ainda não ligado', 'Assim que o WhatsApp ou o e-mail da loja for cadastrado, a mensagem será enviada por ele.');
  });

  /* ---------- entrada ao rolar ---------- */
  const ob = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('on'); ob.unobserve(x.target); } }), { rootMargin: '0px 0px -6% 0px' });
  $$('.sec__t>*,.cir__l li,.vitrine .card,.sec .grade .card,.amb__p:not([hidden]) .amb__f,.amb__p:not([hidden]) .amb__l>*,.volt__t>*,.vc,.nome__t>*,.duv>div:first-child>*,.faq details,.ficha>div,.sobre__f,.sobre__g>div,.pets a,.rodape__g>*').forEach(e => { e.classList.add('rv'); e.style.setProperty('--d', Math.min([...e.parentElement.children].indexOf(e), 5) * 70 + 'ms'); ob.observe(e); });
  $$('.nome__f img,.gal__g img').forEach(i => i.decoding = 'auto');

  /* outra aba mudou a sacola */
  addEventListener('storage', () => { sac = guarda.ler('cj-sacola').filter(i => prod(i.id)); fav = guarda.ler('cj-favoritos').filter(prod); desenhar(); });
  desenhar();
})();
