import { art } from "./catalog.mjs";
import { floors } from "./floors.mjs";

// Each group owns its selection and simulated approval state for this session.
const vaults = [
  { name: "Juniper House", kind: "expense", action: "Pay from treasury",
    members: ["Ari","Jo","Sam"], threshold: 2, treasury: 1500, pieces: [2,24,6],
    destination: "Lumen Studio", cost: 25 },
  { name: "Signal Room", kind: "transfer", action: "Transfer an NFT", selected: 0,
    members: ["Kai","Mia","Leo"], threshold: 2, treasury: 120, pieces: [22,5,21],
    destination: "Nova · Collaborator" },
  { name: "Night Shift", kind: "offer", action: "Review buyer offer", selected: 0,
    members: ["Eli","Sol","Kit","Noa","Bea"], threshold: 3, treasury: 680,
    pieces: [12,4,23,1,16,20], destination: "Indigo · Buyer", gross: 400, fee: 10, royalties: 20 },
];
const el = id => document.getElementById(id);
const ada = n => n.toLocaleString("en-US") + " ADA";
const piece = id => art[id - 1];
// Catalog routes start with /artwork/. Resolve them within the Pages project.
const photo = id => '<img alt="" src=".' + piece(id).src + '">';
const label = id => '<span class="mini">' + photo(id) + piece(id).title + '</span>';
const approved = new Set();
let vault = vaults[0];
let slide = 0;
let slot = 0;

function floorLink(id) {
  const { policy } = piece(id);
  const f = floors[policy];
  if (!f || f.url !== "https://jamonbread.io/collections/" + policy ||
      !Number.isSafeInteger(f.lovelace) || f.lovelace <= 0 || !Number.isFinite(Date.parse(f.observedAt))) {
    return '<span class="floor">Floor unavailable</span>';
  }
  const price = (f.lovelace / 1_000_000).toLocaleString("en-US", { maximumFractionDigits: 2 });
  return '<a class="floor" target="_blank" rel="noopener noreferrer" href="' + f.url +
    '" title="' + f.collection + ' · JamOnBread · ' + f.observedAt + '">' +
    '<span>Collection floor</span><b>' + price + ' ADA ↗</b>' +
    (f.collection === "Ada Dolls cNFTcon2021" ? '<span>' + f.collection + '</span>' : '') + '</a>';
}

function proposal() {
  const v = vault;
  const expense = v.kind === "expense";
  const offer = v.kind === "offer";
  const net = offer ? v.gross - v.fee - v.royalties : 0;
  const next = v.treasury + net - (expense ? v.cost : 0);
  const outgoing = v.pieces[v.selected];
  const subject = expense ? "Restoration fee" : piece(outgoing).title;
  const summary = expense ? "Pay " + v.destination + " for restoration. All three NFTs stay in the vault."
    : offer ? "Indigo offers " + ada(v.gross) + ". After fees and royalties, " + ada(net) + " would return to the treasury."
    : "Send one piece to Nova, the group’s collaborator. Choose a different piece from the collection.";
  const terms = expense ? [["Expense", subject], ["Recipient",v.destination],["From treasury",ada(v.cost)]]
    : [["NFT leaving",subject],["Destination",v.destination]];
  if (offer) terms.push(["Gross offer",ada(v.gross)],["Marketplace fee","−"+ada(v.fee)],
    ["Artist royalties","−"+ada(v.royalties)],["Net to ADA treasury","+"+ada(net)]);
  if (v.kind === "transfer") terms.push(["Transfer price","No payment"]);
  return { subject, summary, terms, next, outgoing, kept: v.pieces.filter(id => id !== outgoing) };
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
  Array.from(el("switch").children).forEach((b, i) =>
    b.setAttribute("aria-pressed", String(vaults[i] === v)));
  el("name").textContent = v.name;
  el("balance").textContent = ada(v.treasury);
  el("rule").textContent = v.threshold + " of " + v.members.length;
  el("ruleNote").textContent = v.threshold === 3 ? "Offline verified" : "Member signatures";
  el("faces").innerHTML = v.members.map(name => "<i>" + name[0] + "</i>").join("");
  el("people").textContent = v.members.join(" · ");
  el("size").textContent = v.pieces.length + " NFTs";
  el("gallery").replaceChildren(...v.pieces.map(id => {
    const card = document.createElement("article");
    const b = button(photo(id) + '<strong>' + piece(id).title + '</strong>', () => inspect(id));
    b.className = "piece";
    card.append(b);
    card.insertAdjacentHTML("beforeend",floorLink(id));
    return card;
  }));
  el("disclaimer").textContent = "JamOnBread · 13 Dec 2026 UTC · Floors are lowest collection asks, not individual values or sale proceeds.";
  el("action").textContent = {expense:"Restoration fee",transfer:"Send to Nova",offer:"Buyer offer"}[v.kind];
  el("subject").innerHTML = v.kind === "expense" ? ada(v.cost) : label(p.outgoing);
  el("summary").textContent = p.summary;
  el("meter").innerHTML = Array.from({length:v.threshold}, (_, i) =>
    i < vote.count ? "<b></b>" : "<span></span>").join("");
  el("status").textContent = approved.has(v) ? "Demo approval complete. No transaction submitted." : vote.text;
  el("review").textContent = (approved.has(v) ? "Review completed demo" : v.action) + " →";
}

function inspect(id) {
  const item = piece(id);
  el("detail").innerHTML = photo(id) + '<h2 id="pieceName">' + item.title + '</h2>' +
    floorLink(id) + '<p class="note">JamOnBread · 13 Dec 2026 UTC · Lowest collection ask</p><p>' + (proposal().kept.includes(id) ?
      "Stays in the vault." : "Would leave the vault for " + vault.destination + ".") + "</p>";
  const change = vault.kind === "transfer" && id !== proposal().outgoing;
  el("openReview").textContent = change ? "Select for transfer →" : "Review vault proposal →";
  el("openReview").onclick = () => {
    if (change) {
      vault.selected = vault.pieces.indexOf(id);
      approved.delete(vault);
      render();
    }
    review();
  };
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
      "<p>" + (done ? "Demo approval complete. No transaction submitted." :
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
  el("selected").innerHTML = photo(proposal().outgoing ?? vault.pieces[0]) + '<div><small>' + vault.name + '</small><strong>' +
    vault.action + '</strong>' + proposal().subject + '</div>';
  showSlide(0);
  el("sale").showModal();
}
el("review").onclick = review;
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
el("switch").replaceChildren(...vaults.map(item => button(item.name, () => {
  vault = item;
  render();
})));
render();
