import "./art.js";

const treasury = 120;
const pieces = [
  { title: "Stillwater", price: 85, alt: "Orange sun above a misty mountain lake" },
  { title: "Phase Shift", price: 140, alt: "Flowing luminous ribbons of violet, rose and blue" },
  { title: "Portico", price: 95, alt: "A sunlit terracotta arch overlooking the sea" },
];
const byId = id => document.getElementById(id);
const approved = new Set();
const sale = byId("sale");
let current;

function renderApproval() {
  const reached = approved.has(current);
  byId("count").textContent = reached
    ? "2 of 3 · Demo threshold reached"
    : "1 of 3 approved · 2 required";
  byId("approvers").textContent = reached
    ? "Ari and Jo approved in the simulation. Holdings are unchanged."
    : "Ari approved. Try the second approval as Jo.";
  byId("approve").textContent = reached ? "Reset demo approval" : "Simulate second approval";
}

function review(piece) {
  current = piece;
  byId("title").textContent = piece.title;
  byId("selected").replaceChildren(piece.image.cloneNode());
  byId("outgoing").textContent = "1 × " + piece.title;
  byId("price").textContent = "+ " + piece.price + " ADA";
  byId("after").textContent = treasury + " → " + (treasury + piece.price) + " ADA";
  byId("remainingArt").replaceChildren(...pieces.filter(p => p !== piece).map(p => {
    const label = document.createElement("span");
    label.append(p.image.cloneNode(), p.title);
    return label;
  }));
  renderApproval();
  sale.showModal();
  sale.scrollTop = 0;
}

byId("balance").textContent = treasury;
for (const [index, piece] of pieces.entries()) {
  const button = document.createElement("button");
  button.className = "piece";
  button.innerHTML = '<span class="caption"><span><strong></strong><span class="action">Review sale</span></span><span class="arrow" aria-hidden="true">↗</span></span>';
  button.querySelector("strong").textContent = piece.title;
  piece.image = new Image();
  piece.image.alt = piece.alt;
  piece.image.src = document.querySelectorAll("#prints canvas")[index].toDataURL("image/jpeg", 0.92);
  button.prepend(piece.image);
  button.addEventListener("click", () => review(piece));
  byId("gallery").append(button);
}
byId("approve").addEventListener("click", () => {
  if (approved.has(current)) approved.delete(current);
  else approved.add(current);
  renderApproval();
});
for (const button of document.querySelectorAll("[data-proof]")) {
  button.addEventListener("click", () => byId("proof").showModal());
}
