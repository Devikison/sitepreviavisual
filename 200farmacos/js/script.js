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
