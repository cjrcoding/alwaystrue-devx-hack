import { verifyReceipt } from "./receipt.mjs";

const element = id => document.getElementById(id);
try {
  const response = await fetch("./evidence/preprod-payment.json");
  if (!response.ok) throw Error("Missing receipt");
  const receipt = verifyReceipt(await response.json());
  document.querySelector(".seal").textContent = "✓";
  element("activityAmount").textContent = receipt.paid + " test ADA";
  element("source").textContent = "Cardano " + receipt.network + " · Block " + receipt.height.toLocaleString("en-US");
  element("paid").textContent = receipt.paid + " test ADA";
  element("remaining").textContent = receipt.remaining + " test ADA";
  element("token").textContent = receipt.tokens + " WALLET";
  element("hash").textContent = receipt.hash;
  element("explorer").href = "https://preprod.cardanoscan.io/transaction/" + receipt.hash;
  element("message").hidden = true;
  element("receipt").hidden = false;
} catch {
  element("message").textContent = "Could not verify the saved Preprod payment. Check the evidence file.";
}
