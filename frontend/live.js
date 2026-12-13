// This module is only loaded by the local just frontend server.
const button = document.createElement("button");
button.textContent = "Verify live on Demeter Preprod";
button.style.cssText = "border:1px solid var(--mint);padding:10px;border-radius:10px";
const status = document.createElement("p");
status.setAttribute("role", "status");
document.querySelector("#proofTitle").after(button, status);

button.onclick = async () => {
  button.disabled = true;
  status.textContent = "Checking Preprod…";
  try {
    const response = await fetch("/api/payment", { cache: "no-store" });
    if (!response.ok) throw Error();
    const result = await response.json();
    if (!result.hash) throw Error();
    status.textContent = `Live verification passed · Block ${result.height} · ${result.paid} test ADA paid · ${result.remaining} test ADA and ${result.tokens} WALLET retained.`;
  } catch {
    status.textContent = "Live verification failed. Check the Demeter key, connection and payment data. The receipt below is saved evidence only.";
  } finally {
    button.disabled = false;
  }
};
