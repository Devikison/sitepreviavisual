/* Rastreamento do site e eventos de lead. */
(function () {
  "use strict";

  var CONFIG = {
    ga4: "",        // ex.: "G-XXXXXXXXXX"
    metaPixel: "",  // ex.: "123456789012345"
    vercelAnalytics: true
  };

  function addScript(src) {
    var s = document.createElement("script");
    s.async = true; s.src = src;
    document.head.appendChild(s);
  }

  var loaded = false;
  window.sbTrackLead = function (method) {
    var params = { method: method, form_name: "contato", page_path: location.pathname };
    if (typeof window.fbq === "function") window.fbq("track", "Lead", params);
    if (typeof window.gtag === "function") window.gtag("event", "generate_lead", params);
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: "lead", lead_method: method, form_name: "contato", page_path: location.pathname });
  };

  // Delegação inclui o botão flutuante e o balão criados dinamicamente.
  document.addEventListener("click", function (event) {
    var link = event.target.closest("a[href]");
    if (!link) return;
    try {
      var url = new URL(link.href, location.href);
      if (url.protocol === "https:" && /^(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)$/.test(url.hostname)) {
        window.sbTrackLead("whatsapp");
      }
    } catch (error) { /* link inválido */ }
  });

  function loadAnalytics() {
    if (loaded) return;
    loaded = true;
    if (CONFIG.vercelAnalytics) addScript("/_vercel/insights/script.js");
    if (CONFIG.ga4) {
      addScript("https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(CONFIG.ga4));
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag("js", new Date());
      window.gtag("config", CONFIG.ga4, { anonymize_ip: true });
    }
    if (CONFIG.metaPixel) {
      /* código padrão do Meta Pixel */
      !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
      window.fbq("init", CONFIG.metaPixel);
      window.fbq("track", "PageView");
    }
  }

  loadAnalytics();
})();
