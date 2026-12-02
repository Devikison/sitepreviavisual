// LINKS DE CHECKOUT: cole os novos links entre as aspas.
// Enquanto estiver vazio, o botão aparece normalmente mas não leva a lugar nenhum.
const LINKS = {
  basico: "https://pay.cakto.com.br/3g2ms9z",              // Plano Básico, US$5
  completo: "https://pay.cakto.com.br/8ewkvjq",            // Plano Completo, US$10
  completoComDesconto: "https://pay.cakto.com.br/3fbrpaj", // Plano Completo na janela de oferta, US$8
};

document.querySelectorAll("[data-checkout]").forEach((a) => {
  const link = LINKS[a.dataset.checkout];
  if (link) a.href = link;
  else a.addEventListener("click", (e) => e.preventDefault());
});

// Data de hoje na faixa do topo
const hoje = new Date();
document.getElementById("data-hoje").textContent =
  String(hoje.getDate()).padStart(2, "0") + "/" + String(hoje.getMonth() + 1).padStart(2, "0");

// Perguntas frequentes: uma aberta por vez
const perguntas = document.querySelectorAll("[data-faq]");
perguntas.forEach((b) =>
  b.addEventListener("click", () => {
    const abrir = b.getAttribute("aria-expanded") !== "true";
    perguntas.forEach((o) => {
      o.setAttribute("aria-expanded", o === b && abrir);
    });
  })
);

// Janela de oferta ao escolher o Plano Básico
const upgrade = document.getElementById("upgrade");
const mostrarUpgrade = (mostrar) => {
  upgrade.hidden = !mostrar;
  document.body.style.overflow = mostrar ? "hidden" : "";
};
document.querySelector("[data-abrir-upgrade]").addEventListener("click", (e) => {
  e.preventDefault();
  mostrarUpgrade(true);
});
upgrade.querySelector("[data-fechar]").addEventListener("click", () => mostrarUpgrade(false));
upgrade.querySelector("[data-fundo]").addEventListener("click", (e) => {
  if (e.target === e.currentTarget) mostrarUpgrade(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") mostrarUpgrade(false);
});

// Dicas dos itens dos cards: abrem ao passar o mouse ou tocar, uma por vez
const itens = document.querySelectorAll("button.item");
const fecharDicas = (menos) =>
  itens.forEach((i) => i !== menos && i.setAttribute("aria-expanded", "false"));
itens.forEach((i) =>
  i.addEventListener("click", () => {
    fecharDicas(i);
    i.setAttribute("aria-expanded", i.getAttribute("aria-expanded") !== "true");
  })
);
document.addEventListener("click", (e) => {
  if (!e.target.closest("button.item")) fecharDicas();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") fecharDicas();
});

// Faixa de oferta: fica fininha ao rolar e volta ao normal no topo
const faixa = document.getElementById("faixa-topo");
new IntersectionObserver(([marca]) => faixa.classList.toggle("slim", !marca.isIntersecting))
  .observe(document.getElementById("topo-marca"));

// Bônus: 2 x 2 no computador (CSS) e baralho de arrastar no celular
const leque = document.getElementById("leque");
const bonus = [...leque.querySelectorAll(".bcard")];
const pontos = document.querySelectorAll(".leque-pontos i");
let bonusAtual = 0;
const mostrarBonus = (n, avisar) => {
  bonusAtual = (n + bonus.length) % bonus.length;
  bonus.forEach((c, i) => (c.dataset.pos = (i - bonusAtual + bonus.length) % bonus.length));
  pontos.forEach((p, i) => p.classList.toggle("on", i === bonusAtual));
  if (avisar)
    document.getElementById("leque-status").textContent =
      "Bono " + (bonusAtual + 1) + " de " + bonus.length + ": " + bonus[bonusAtual].querySelector("h3").textContent;
};
leque.classList.add("ativo");
mostrarBonus(0);
document.querySelectorAll("[data-leque]").forEach((b) =>
  b.addEventListener("click", () => mostrarBonus(bonusAtual + Number(b.dataset.leque), true))
);

const baralho = matchMedia("(max-width: 1023.98px)");
let toque = null;
leque.addEventListener("pointerdown", (e) => {
  if (baralho.matches && e.isPrimary) toque = { x: e.clientX, id: e.pointerId, dx: 0 };
});
leque.addEventListener("pointermove", (e) => {
  if (!toque || e.pointerId !== toque.id) return;
  toque.dx = e.clientX - toque.x;
  if (Math.abs(toque.dx) < 8 && !leque.classList.contains("arrastando")) return;
  if (!leque.classList.contains("arrastando")) leque.setPointerCapture(e.pointerId);
  leque.classList.add("arrastando");
  leque.style.setProperty("--dx", toque.dx + "px");
});
const soltar = (e) => {
  if (!toque || e.pointerId !== toque.id) return;
  const { dx } = toque;
  toque = null;
  leque.classList.remove("arrastando");
  leque.style.removeProperty("--dx");
  if (e.type === "pointerup" && Math.abs(dx) > 50) mostrarBonus(bonusAtual + (dx < 0 ? 1 : -1), true);
};
leque.addEventListener("pointerup", soltar);
leque.addEventListener("pointercancel", soltar);

// Carrega as fotos dos bônus quando a seção se aproxima (evita piscar ao girar o baralho)
new IntersectionObserver(([e], obs) => {
  if (!e.isIntersecting) return;
  leque.querySelectorAll("img").forEach((i) => (i.loading = "eager"));
  obs.disconnect();
}, { rootMargin: "400px" }).observe(leque);

// Rolagem suave com a roda do mouse, só no computador
const suave = matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
let rolando = false, alvo = 0, posicao = 0, ultimo = 0;
const pararRolagem = () => (rolando = false);
const passo = (agora) => {
  if (!rolando) return;
  // a página foi movida por fora (barra arrastada, setinhas): solta o controle
  if (Math.abs(scrollY - posicao) > 4) return pararRolagem();
  const dt = Math.min((agora - ultimo) / 1000, 0.05);
  ultimo = agora;
  posicao += (alvo - posicao) * (1 - Math.exp(-8 * dt));
  if (Math.abs(alvo - posicao) < 0.5) {
    posicao = alvo;
    rolando = false;
  }
  scrollTo({ top: posicao, behavior: "instant" });
  if (rolando) requestAnimationFrame(passo);
};
addEventListener("wheel", (e) => {
  if (!suave.matches || e.ctrlKey || e.shiftKey || !upgrade.hidden || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  e.preventDefault();
  const delta = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1);
  if (!rolando) alvo = posicao = scrollY;
  alvo = Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight, alvo + delta));
  if (!rolando) {
    rolando = true;
    ultimo = performance.now();
    requestAnimationFrame(passo);
  }
}, { passive: false });
// teclado, barra de rolagem e cliques em links assumem o controle na hora
addEventListener("keydown", pararRolagem);
addEventListener("pointerdown", pararRolagem);

// Barra de rolagem do celular
const barra = document.getElementById("barra-mobile");
if (matchMedia("(max-width: 1023.98px) and (pointer: coarse)").matches) {
  let sumir, agendado = false;
  const desenhar = () => {
    agendado = false;
    const total = document.documentElement.scrollHeight, trilha = barra.clientHeight;
    const alt = Math.max(44, (trilha * innerHeight) / total);
    const p = Math.min(1, Math.max(0, scrollY / (total - innerHeight)));
    barra.style.setProperty("--alt", alt + "px");
    barra.style.setProperty("--y", p * (trilha - alt) + "px");
  };
  addEventListener("scroll", () => {
    if (!agendado) requestAnimationFrame(desenhar);
    agendado = true;
    barra.classList.add("on");
    clearTimeout(sumir);
    sumir = setTimeout(() => barra.classList.remove("on"), 900);
  }, { passive: true });
}

// Carrossel dos mapas: arrastar com mouse ou dedo, em laço infinito
const carrossel = document.querySelector(".marquee");
const trilho = carrossel.querySelector(".marquee-track");
const anima = trilho.getAnimations()[0];
if (anima) {
  let pega = null, vel = 0, quadro = 0;
  const duracao = () => anima.effect.getComputedTiming().duration;
  const mover = (dx) => {
    const d = duracao();
    const t = (Number(anima.currentTime) - (dx / (trilho.offsetWidth / 2)) * d) % d;
    anima.currentTime = t < 0 ? t + d : t;
  };
  const inercia = (antes) => {
    quadro = requestAnimationFrame((agora) => {
      mover(vel * Math.min(agora - antes, 40));
      vel *= 0.94;
      if (Math.abs(vel) > 0.05) inercia(agora);
      else anima.play();
    });
  };
  carrossel.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button > 0) return;
    cancelAnimationFrame(quadro);
    anima.pause();
    vel = 0;
    pega = { id: e.pointerId, x: e.clientX, t: e.timeStamp };
    carrossel.setPointerCapture(e.pointerId);
    carrossel.classList.add("arrastando");
  });
  carrossel.addEventListener("pointermove", (e) => {
    if (!pega || e.pointerId !== pega.id) return;
    const dx = e.clientX - pega.x, dt = Math.max(1, e.timeStamp - pega.t);
    if (!dx) return;
    vel = 0.7 * (dx / dt) + 0.3 * vel;
    pega.x = e.clientX;
    pega.t = e.timeStamp;
    mover(dx);
  });
  const largar = (e) => {
    if (!pega || e.pointerId !== pega.id) return;
    if (e.timeStamp - pega.t > 90) vel = 0;
    pega = null;
    carrossel.classList.remove("arrastando");
    inercia(performance.now());
  };
  carrossel.addEventListener("pointerup", largar);
  carrossel.addEventListener("pointercancel", largar);
  carrossel.addEventListener("lostpointercapture", largar);
}
new IntersectionObserver(([e], obs) => {
  if (!e.isIntersecting) return;
  trilho.querySelectorAll("img").forEach((i) => (i.loading = "eager"));
  obs.disconnect();
}, { rootMargin: "300px" }).observe(carrossel);

// Proteção das imagens: sem menu do botão direito, arrastar ou copiar.
// Só cancela a ação do navegador (não usa stopPropagation), então pixel, GTM
// e outros rastreadores continuam recebendo todos os eventos.
const temImagem = (e) =>
  e.target.closest?.("img, .marquee, .bcard-foto") ||
  document.elementsFromPoint(e.clientX, e.clientY).some((x) => x.tagName === "IMG");
document.addEventListener("contextmenu", (e) => temImagem(e) && e.preventDefault());
document.addEventListener("dragstart", (e) => e.target.closest?.("img") && e.preventDefault());
document.addEventListener("copy", (e) => {
  const s = getSelection();
  if (s.rangeCount && s.getRangeAt(0).cloneContents().querySelector("img")) {
    e.preventDefault();
    e.clipboardData.setData("text/plain", s.toString());
  }
});
