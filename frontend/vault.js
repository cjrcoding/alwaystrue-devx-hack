import { art } from "./catalog.mjs";

// Demo data only. The first piece is the subject of transfer and offer proposals.
const vaults = [
  { name: "The Long Hold", kind: "expense", action: "Pay from treasury",
    members: ["Ari","Jo","Sam"], threshold: 2, treasury: 1500, pieces: [2,6,3],
    destination: "Lumen Studio", cost: 25 },
  { name: "The Collector Circle", kind: "transfer", action: "Transfer an NFT",
    members: ["Kai","Mia","Leo"], threshold: 2, treasury: 120, pieces: [5,4,1],
    destination: "Nova · Collaborator" },
  { name: "After Hours", kind: "offer", action: "Review a buyer offer",
    members: ["Eli","Sol","Kit","Noa","Bea"], threshold: 3, treasury: 680,
    pieces: [12,8,16,18,19,20], destination: "Indigo · Buyer", gross: 400, fee: 10, royalties: 20 },
];
const estimates = [150,850,null,230,310,900,null,690,780,540,160,210,190,null,360,270,280,950,125,null];
const el = id => document.getElementById(id);
const ada = n => n.toLocaleString("en-US") + " ADA";
const piece = id => art[id - 1];
const estimate = id => estimates[id-1] == null ? "No estimate" : "Est. " + ada(estimates[id-1]);
const photo = id => '<img alt="" src="' + piece(id).src + '">';
const label = id => '<span class="mini">' + photo(id) + piece(id).title + '</span>';
const approved = new Set();
let vault = vaults[0];
let slide = 0;
let slot = 0;

function proposal() {
  const v = vault;
  const expense = v.kind === "expense";
  const offer = v.kind === "offer";
  const net = offer ? v.gross - v.fee - v.royalties : 0;
  const next = v.treasury + net - (expense ? v.cost : 0);
  const subject = expense ? "Restoration fee" : piece(v.pieces[0]).title;
  const summary = expense ? "Pay " + ada(v.cost) + " to " + v.destination + " for restoration. Keep all NFTs."
    : offer ? ada(v.gross) + " offered by Indigo. " + ada(net) + " would return to the treasury."
    : "Send one NFT to Nova, the group’s collaborator. Keep the other two.";
  const terms = expense ? [["Expense", subject], ["Recipient",v.destination],["From treasury",ada(v.cost)]]
    : [["NFT leaving",subject],["Destination",v.destination]];
  if (offer) terms.push(["Gross offer",ada(v.gross)],["Marketplace fee","−"+ada(v.fee)],
    ["Artist royalties","−"+ada(v.royalties)],["Net to ADA treasury","+"+ada(net)]);
  if (v.kind === "transfer") terms.push(["Transfer price","No payment"]);
  return { subject, summary, terms, next, kept: v.pieces.slice(expense ? 0 : 1) };
}
function votes() {
  const count = vault.threshold - (approved.has(vault) ? 0 : 1);
  return { count, names: vault.members.slice(0, count).join(", "),
    text: count + " of " + vault.threshold + " approvals" };
}
function button(text, click) {
  const b = document.createElement("button");
  b.innerHTML = text;
  b.onclick = click;
  return b;
}
function render() {
  const v = vault;
  const p = proposal();
  const vote = votes();
  el("switch").replaceChildren(...vaults.map((item, i) => {
    const b = button('<span>0' + (i+1) + '</span>' + item.name, () => { vault = item; render(); });
    b.setAttribute("aria-pressed", String(item === v));
    return b;
  }));
  el("name").textContent = v.name;
  el("balance").textContent = ada(v.treasury);
  el("rule").textContent = v.threshold + " of " + v.members.length;
  el("faces").innerHTML = v.members.map(name => "<i>" + name[0] + "</i>").join("");
  el("people").textContent = v.members.join(" · ");
  el("size").textContent = v.pieces.length + " NFTs";
  el("gallery").replaceChildren(...v.pieces.map(id => {
    const b = button(photo(id) + '<strong>' + piece(id).title + '</strong><span>' + estimate(id) + '</span>', () => inspect(id));
    b.className = "piece";
    return b;
  }));
  el("disclaimer").textContent = "Illustrative holdings, estimates and ADA amounts. No live prices.";
  el("action").textContent = v.action;
  el("subject").innerHTML = v.kind === "expense" ? "Restoration fee" : label(v.pieces[0]);
  el("summary").textContent = p.summary;
  el("meter").innerHTML = Array.from({length:v.threshold}, (_, i) =>
    i < vote.count ? "<b></b>" : "<span></span>").join("");
  el("status").textContent = approved.has(v) ? "Threshold reached · Not executed" : vote.text + " · Demo";
}

function inspect(id) {
  const item = piece(id);
  el("detail").innerHTML = photo(id) + '<h2 id="pieceName">' + item.title + '</h2><p>' +
    estimate(id) + " · Illustrative</p><p>" + (proposal().kept.includes(id) ?
      "Stays in the vault." : "Would leave the vault for " + vault.destination + ".") + "</p>";
  el("piece").showModal();
}

function options() {
  const free = art.map((_, i) => i+1).filter(id => !vaults.some(v => v.pieces.includes(id)));
  function group(title, ids, select, active) {
    const div = document.createElement("div");
    div.innerHTML = "<h3>" + title + "</h3>";
    ids.forEach((id,i) => {
      const b = button(label(id), () => select(i,id));
      if (active !== undefined) b.setAttribute("aria-pressed",String(i === active));
      div.append(b);
    });
    return div;
  }
  el("choices").replaceChildren(
    group("In this vault", vault.pieces, i => { slot = i; options(); }, slot),
    group("Available artwork", free, (_,id) => {
      vault.pieces[slot] = id;
      approved.delete(vault);
      el("optionsDialog").close();
      render();
    }));
}

const rows = pairs => "<dl>" + pairs.map(([key,value]) =>
  "<div><dt>" + key + "</dt><dd>" + value + "</dd></div>").join("") + "</dl>";
function showSlide(index) {
  slide = index;
  const p = proposal();
  const v = vault;
  const vote = votes();
  const done = approved.has(v);
  const actor = v.members[v.threshold - 1];
  const slides = [
    ["Review terms", rows(p.terms) + "<p>Illustrative terms. A separate demo payer covers network fees.</p>"],
    ["Projected holdings", rows([["ADA treasury",ada(v.treasury)+" → "+ada(p.next)],
      ["NFTs held",v.pieces.length+" → "+p.kept.length]]) +
      "<small>Would remain after execution</small><div class=kept>" + p.kept.map(label).join("") + "</div>"],
    [done ? "Threshold reached" : "Your approval",
      rows([["Approval rule",v.threshold+" of "+v.members.length],["Approved by",vote.names],
        ["Projected treasury",ada(p.next)]]) +
      "<p>" + (done ? "Demo approvals complete. Nothing was executed. Holdings are unchanged." :
        "Act as " + actor + " to add the final demo approval for these terms.") + "</p>"]
  ];
  el("step").textContent = "Demo proposal · " + (slide+1) + " / 3";
  el("title").textContent = slides[slide][0];
  el("slides").innerHTML = slides[slide][1];
  el("back").hidden = !slide;
  el("next").textContent = ["Review impact →","Review approvals →",done ? "Done" : "Simulate approval as " + actor][slide];
  el("reset").hidden = !done;
  if (el("sale").open) el("next").focus({preventScroll:true});
  el("sale").scrollTop = 0;
}
function review() {
  el("piece").close();
  el("selected").innerHTML = photo(vault.pieces[0]) + '<div><small>' + vault.name + '</small><strong>' +
    vault.action + '</strong>' + proposal().subject + '</div>';
  showSlide(0);
  el("sale").showModal();
}
el("review").onclick = el("openReview").onclick = review;
el("back").onclick = () => showSlide(Math.max(0,slide-1));
el("next").onclick = () => {
  if (slide < 2) return showSlide(slide+1);
  if (approved.has(vault)) return el("sale").close();
  approved.add(vault);
  render();
  showSlide(2);
};
el("reset").onclick = () => { approved.delete(vault); render(); showSlide(2); };
el("sale").onkeydown = e => {
  if (e.key === "ArrowRight" && slide < 2) showSlide(slide+1);
  if (e.key === "ArrowLeft" && slide > 0) showSlide(slide-1);
};
let start;
el("sale").ontouchstart = e => { start = e.touches[0]; };
el("sale").ontouchend = e => {
  const dx = e.changedTouches[0].clientX - start.clientX;
  const dy = e.changedTouches[0].clientY - start.clientY;
  if (Math.abs(dx) > Math.max(60,Math.abs(dy))) showSlide(Math.min(2,Math.max(0,slide-Math.sign(dx))));
};
el("options").onclick = () => { slot = 0; options(); el("optionsDialog").showModal(); };
for (const b of document.querySelectorAll("[data-proof]")) b.onclick = () => el("proof").showModal();
render();
