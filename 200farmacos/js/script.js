// LINKS DE CHECKOUT: cole os novos links entre as aspas.
// Enquanto estiver vazio, o botão aparece normalmente mas não leva a lugar nenhum.
const LINKS = {
  basico: "",              // Plano Básico, R$10,00
  completo: "",            // Plano Completo, R$27,90
  completoComDesconto: "", // Plano Completo na janela de oferta, R$19,90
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
      const aberta = o === b && abrir;
      o.setAttribute("aria-expanded", aberta);
      o.nextElementSibling.hidden = !aberta;
      o.querySelector("svg").classList.toggle("rotate-180", aberta);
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

// Bônus: leque no computador (CSS) e baralho de arrastar no celular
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
      "Bônus " + (bonusAtual + 1) + " de " + bonus.length + ": " + bonus[bonusAtual].querySelector("h3").textContent;
};
leque.classList.add("ativo", "fechado");
mostrarBonus(0);
document.querySelectorAll("[data-leque]").forEach((b) =>
  b.addEventListener("click", () => mostrarBonus(bonusAtual + Number(b.dataset.leque), true))
);

const baralho = matchMedia("(max-width: 1199.98px)");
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

// Abre o leque quando a seção aparece na tela
new IntersectionObserver(([e], obs) => {
  if (!e.isIntersecting) return;
  leque.classList.remove("fechado");
  leque.querySelectorAll("img").forEach((i) => (i.loading = "eager"));
  obs.disconnect();
}, { threshold: 0.2 }).observe(leque);
