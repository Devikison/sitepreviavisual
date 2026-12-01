/* Rastreio das prévias (Descomplica Site): registra a abertura do site e da bio no painel de follow-up.
   Não grava visitas do Devikison (abrir qualquer prévia com ?eu=1 marca o navegador), de robôs nem de testes automáticos. */
(function () {
  try {
    var s = document.currentScript, slug = s && s.getAttribute("data-slug"), tipo = s.getAttribute("data-tipo") || "site";
    if (!slug) return;
    var q = new URLSearchParams(location.search), ls = window.localStorage;
    var k = "sb_publishable_pSxA546fBo-oBkJQmG2mAg_auDZLxgn", api = "https://luutqkbqaydttmxeedhd.supabase.co/rest/v1/rpc/";
    var hd = { "apikey": k, "Authorization": "Bearer " + k, "Content-Type": "application/json" };
    if (q.get("eu") === "1") {
      ls.setItem("dsc-interno", "1");
      // marca também a conexão (IP) dele: nada que venha dela conta, nem pelo navegador do WhatsApp
      fetch(api + "marcar_interno", { method: "POST", keepalive: true, headers: hd, body: "{}" }).catch(function () {});
    }
    if (q.get("eu") === "0") ls.removeItem("dsc-interno");
    if (ls.getItem("dsc-interno") === "1" || navigator.webdriver || /bot|crawl|spider|preview|facebookexternalhit|whatsapp|headless/i.test(navigator.userAgent)) return;
    var v = ls.getItem("dsc-v");
    if (!v || !/^[a-z0-9]{6,16}$/.test(v)) { v = Math.random().toString(36).slice(2, 12).replace(/[^a-z0-9]/g, "") + "x0"; v = v.slice(0, 12); ls.setItem("dsc-v", v); }
    var pg = (location.pathname.split("/").pop() || "index").replace(/\.html$/, "") || "index";
    var disp = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? "celular" : "computador";
    fetch(api + "registrar", {
      method: "POST", keepalive: true, headers: hd,
      body: JSON.stringify({ p_slug: slug, p_tipo: tipo, p_pagina: pg, p_disp: disp, p_vis: v })
    }).catch(function () {});
  } catch (e) {}
})();
