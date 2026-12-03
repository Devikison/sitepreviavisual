(function () {
  "use strict";
  document.documentElement.classList.add("js");

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var header = document.querySelector(".site-header");
  function headerOffset() { return (header ? header.offsetHeight : 0) + 16; }

  /* ---------- Ano no rodapé ---------- */
  var year = document.getElementById("ano");
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Solicitação de contato e atribuição de campanha ---------- */
  var contactForm = document.getElementById("contact-form");
  if (contactForm) {
    var campaignParams = new URLSearchParams(window.location.search);
    var utmFields = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "utm_id", "utm_source_platform", "utm_creative_format", "utm_marketing_tactic"];
    var submitting = false;
    var formLoadedAt = Date.now();
    contactForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      if (submitting || !contactForm.reportValidity()) return;
      var fields = ["contact-name", "contact-phone", "contact-email", "contact-service"];
      var values = fields.map(function (id) { return document.getElementById(id).value.trim(); });
      for (var i = 0; i < values.length; i++) {
        if (!values[i]) { document.getElementById(fields[i]).focus(); return; }
      }
      var country = document.getElementById("contact-country");
      var selectedCountry = country.options[country.selectedIndex];
      var ddi = selectedCountry.getAttribute("data-ddi");
      var phone = ddi + values[1].replace(/\D/g, "");
      var status = document.getElementById("contact-form-status");

      /* ---------- Proteção anti-spam e anti-bot ---------- */
      var elapsed = Date.now() - formLoadedAt;
      var honeypot = document.getElementById("contact-website").value;
      var linkPattern = /(https?:\/\/|www\.|[a-z0-9-]+\.(com|net|org|ru|cn|xyz|top|info|biz|site|online|link)\b)/i;
      var digits = values[1].replace(/\D/g, "");
      /* 1) Campo-armadilha preenchido ou envio rápido demais: é robô. Finge sucesso, sem enviar nada. */
      if (honeypot || elapsed < 4000) {
        status.textContent = "Solicitação enviada com sucesso! O escritório entrará em contato com você.";
        contactForm.reset();
        return;
      }
      /* 2) Limite de envios por visitante (3 por hora) */
      var recent = [];
      try { recent = JSON.parse(localStorage.getItem("sb_form_sends") || "[]").filter(function (t) { return Date.now() - t < 3600000; }); } catch (e) { recent = []; }
      if (recent.length >= 3) {
        status.textContent = "Você já enviou várias solicitações. Para falar agora, use o botão de WhatsApp.";
        return;
      }
      /* 3) Validações de conteúdo: telefone, links e textos sem sentido */
      if (digits.length < 8 || digits.length > 15 || /^(\d)\1+$/.test(digits)) {
        status.textContent = "Confira o número de telefone informado.";
        document.getElementById("contact-phone").focus();
        return;
      }
      if (linkPattern.test(values[0]) || linkPattern.test(values[3])) {
        status.textContent = "Por favor, remova links do nome e da mensagem para enviar a solicitação.";
        return;
      }
      if (/(.)\1{7,}/.test(values[3]) || values[3].length < 10) {
        status.textContent = "Descreva um pouco melhor o que você precisa para podermos ajudar.";
        document.getElementById("contact-service").focus();
        return;
      }
      var payload = new URLSearchParams({
        nome: values[0], telefone: phone, email: values[2], servico: values[3],
        pais: country.value, ddi: ddi, telefone_nacional: values[1],
        page_url: window.location.href,
        tempo_preenchimento_ms: String(elapsed),
        fax_comercial: honeypot
      });
      utmFields.forEach(function (key) { payload.set(key, campaignParams.get(key) || ""); });
      campaignParams.forEach(function (value, key) {
        if (key.indexOf("utm_") === 0 && !payload.has(key)) payload.set(key, value);
      });
      var button = contactForm.querySelector('[type="submit"]');
      var originalLabel = button.textContent;
      submitting = true;
      button.disabled = true;
      button.textContent = "Enviando…";
      status.textContent = "Enviando sua solicitação…";
      var controller = new AbortController();
      var timeout = setTimeout(function () { controller.abort(); }, 8000);

      /* Mensagem organizada para o WhatsApp do escritório */
      var waMessage = [
        "Olá! Vim do site e preenchi o formulário de contato. Seguem as minhas informações:",
        "",
        "*Nome:* " + values[0],
        "*Telefone:* " + ddi + " " + values[1],
        "*E-mail:* " + values[2],
        "*País:* " + selectedCountry.text.replace(/\s*\(\+\d+\)\s*$/, ""),
        "",
        "*Como posso ser ajudado(a):*",
        values[3]
      ].join("\n");
      var waUrl = "https://wa.me/5585998237708?text=" + encodeURIComponent(waMessage);

      var sent = false;
      try {
        var response = await fetch(contactForm.action, {
          method: "POST", body: payload, signal: controller.signal,
          mode: "cors", credentials: "omit"
        });
        if (!response.ok) throw new Error("HTTP " + response.status);
        sent = true;
        try { recent.push(Date.now()); localStorage.setItem("sb_form_sends", JSON.stringify(recent)); } catch (e) { /* sem armazenamento: segue normalmente */ }
        if (typeof window.sbTrackLead === "function") {
          try { window.sbTrackLead("formulario"); } catch (trackingError) { /* medição não interfere no envio */ }
        }
      } catch (error) {
        /* o contato segue pelo WhatsApp mesmo se o registro falhar */
      }
      clearTimeout(timeout);
      status.textContent = "Dados recebidos! Abrindo o WhatsApp para finalizar o seu atendimento…";
      contactForm.reset();
      /* pequena pausa para o evento de medição ser disparado antes de sair da página */
      setTimeout(function () {
        submitting = false;
        button.disabled = false;
        button.textContent = originalLabel;
        window.location.href = waUrl;
      }, sent ? 400 : 0);
    });
  }

  /* ---------- Rolagem suave (mouse e trackpad; no toque fica a rolagem nativa) ---------- */
  var lenis = null;
  if (!reduceMotion && typeof window.Lenis === "function") {
    lenis = new window.Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true });
    (function raf(time) { lenis.raf(time); requestAnimationFrame(raf); })(performance.now());
  }

  function scrollToTarget(target) {
    if (lenis) lenis.scrollTo(target, { offset: -headerOffset() });
    else {
      var y = target === 0 ? 0 : target.getBoundingClientRect().top + window.scrollY - headerOffset();
      window.scrollTo({ top: y, behavior: reduceMotion ? "auto" : "smooth" });
    }
  }

  /* Links internos (#secao) com a mesma rolagem suave e compensação do header */
  document.addEventListener("click", function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute("href");
    if (id === "#" || id.length < 2) return;
    var target = id === "#topo" || id === "#inicio" ? 0 : document.querySelector(id);
    if (target === null) return;
    e.preventDefault();
    scrollToTarget(target);
    if (id !== "#topo" && id !== "#inicio") history.replaceState(null, "", id);
  });

  /* ---------- Header: fundo de vidro ao rolar ---------- */
  function onScroll() { if (header) header.classList.toggle("is-scrolled", window.scrollY > 12); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Menu mobile ---------- */
  var toggle = document.querySelector(".menu-toggle");
  var nav = document.getElementById("menu");

  function setMenu(open) {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    nav.classList.toggle("is-open", open);
    document.body.style.overflow = open ? "hidden" : "";
    if (lenis) { if (open) lenis.stop(); else lenis.start(); }
  }
  if (toggle && nav) {
    toggle.addEventListener("click", function () { setMenu(toggle.getAttribute("aria-expanded") !== "true"); });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) { setMenu(false); toggle.focus(); }
    });
    window.matchMedia("(min-width: 1081px)").addEventListener("change", function (mq) { if (mq.matches) setMenu(false); });
  }

  /* ---------- Abas acessíveis (serviços e países) ---------- */
  function initTabs(tablist) {
    var tabs = Array.prototype.slice.call(tablist.querySelectorAll(':scope > [role="tab"]'));

    function select(tab, focus) {
      tabs.forEach(function (t) {
        var active = t === tab;
        var panel = document.getElementById(t.getAttribute("aria-controls"));
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", String(active));
        t.tabIndex = active ? 0 : -1;
        panel.hidden = !active;
        panel.classList.toggle("is-active", active);
      });
      if (focus) tab.focus();
      if (lenis) lenis.resize();
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () { select(tab, false); });
      tab.addEventListener("keydown", function (e) {
        var next = null;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") next = tabs[(i + 1) % tabs.length];
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = tabs[(i - 1 + tabs.length) % tabs.length];
        if (e.key === "Home") next = tabs[0];
        if (e.key === "End") next = tabs[tabs.length - 1];
        if (next) { e.preventDefault(); select(next, true); }
      });
    });
  }
  document.querySelectorAll('[role="tablist"]').forEach(initTabs);

  /* ---------- Link ativo no menu ---------- */
  if (nav && "IntersectionObserver" in window) {
    var links = Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]:not(.btn)'));
    var navObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (a) { a.classList.toggle("is-current", a.getAttribute("href") === "#" + entry.target.id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    links.forEach(function (a) { var s = document.querySelector(a.getAttribute("href")); if (s) navObserver.observe(s); });
  }

  /* ---------- Cards empilhados (áreas de atuação) ---------- */
  var cards = Array.prototype.slice.call(document.querySelectorAll(".stack-card"));
  cards.forEach(function (card, i) { card.style.setProperty("--i", i); });
  var ticking = false;
  function updateStack() {
    ticking = false;
    for (var i = 0; i < cards.length - 1; i++) {
      var cur = cards[i].getBoundingClientRect();
      var next = cards[i + 1].getBoundingClientRect();
      // quanto o próximo card já cobriu o atual (0 a 1)
      var p = (cur.bottom - next.top) / Math.max(cur.height, 1);
      p = Math.max(0, Math.min(1, p));
      cards[i].style.setProperty("--p", p.toFixed(3));
    }
  }
  function requestStack() { if (!ticking) { ticking = true; requestAnimationFrame(updateStack); } }
  if (cards.length && !reduceMotion) {
    window.addEventListener("scroll", requestStack, { passive: true });
    window.addEventListener("resize", requestStack);
    updateStack();
  }

  /* ---------- Luz suave que acompanha o cursor ---------- */
  if (finePointer && !reduceMotion) {
    document.querySelectorAll(".btn, .visa").forEach(function (el) {
      el.addEventListener("pointermove", function (ev) {
        var r = el.getBoundingClientRect();
        el.style.setProperty("--mx", (ev.clientX - r.left) + "px");
        el.style.setProperty("--my", (ev.clientY - r.top) + "px");
      });
    });
  }

  /* ---------- Revelação suave ao rolar ---------- */
  var reveals = document.querySelectorAll(".reveal");
  reveals.forEach(function (el) {
    var siblings = Array.prototype.filter.call(el.parentElement.children, function (c) { return c.classList.contains("reveal"); });
    var idx = siblings.indexOf(el);
    if (idx > 0) el.style.setProperty("--d", Math.min(idx, 5) * 90 + "ms");
  });
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add("is-visible"); io.unobserve(entry.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-visible"); });
  }
})();

/* Balão de mensagem ao lado do botão do WhatsApp */
(function () {
  "use strict";
  var btn = document.querySelector(".wa-float");
  if (!btn) return;
  var KEY = "sb-wa-bubble-closed";
  try { if (sessionStorage.getItem(KEY)) return; } catch (e) { /* navegação privada */ }

  var bubble = document.createElement("div");
  bubble.className = "wa-bubble";
  bubble.setAttribute("role", "status");
  bubble.innerHTML =
    '<a class="wa-bubble__link" href="' + btn.getAttribute("href") + '" target="_blank" rel="noopener">' +
    '<span class="wa-bubble__heading"><img class="wa-bubble__avatar" src="assets/img/sarah-avatar.webp" alt="" width="44" height="44"><span class="wa-bubble__name">Dra. Sarah Brandão</span></span>' +
    '<p class="wa-bubble__text">Olá! Tem alguma dúvida sobre o seu caso? Fale comigo pelo WhatsApp.</p></a>' +
    '<button type="button" class="wa-bubble__close" aria-label="Fechar mensagem">×</button>';
  document.body.appendChild(bubble);

  function close() {
    bubble.classList.remove("is-on");
    try { sessionStorage.setItem(KEY, "1"); } catch (e) { /* navegação privada */ }
  }
  bubble.querySelector(".wa-bubble__close").addEventListener("click", close);
  bubble.querySelector(".wa-bubble__link").addEventListener("click", close);
  btn.addEventListener("click", close);

  setTimeout(function () { bubble.classList.add("is-on"); }, 4000);
})();
