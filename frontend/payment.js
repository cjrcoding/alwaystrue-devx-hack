const element = id => document.getElementById(id);
const amount = (output, unit) => output.amount.find(asset => asset.unit === unit)?.quantity;
const lovelace = output => BigInt(amount(output, "lovelace"));
const ada = output => (Number(lovelace(output)) / 1e6).toLocaleString("en-US", {
  maximumFractionDigits: 6,
}) + " test ADA";

try {
  const response = await fetch("/evidence/payment.json");
  if (!response.ok) throw Error("Missing receipt");
  const { network, transaction: tx, block, addressUtxos } = await response.json();
  // The recorded payment uses output 0 for the restorer and 1 for wallet change.
  const [paid, wallet] = [0, 1].map(index => tx.outputs.find(o => o.output_index === index));
  const input = tx.inputs.find(i => i.address === wallet.address);
  const token = input.amount.find(a => a.asset_name === "WALLET");
  const matchesRecord = output => addressUtxos.some(row =>
    row.tx_hash === tx.hash && row.block === block.hash && row.block_number === block.height &&
    row.output_index === output.output_index && row.address === output.address &&
    row.amount.length === output.amount.length &&
    output.amount.every(a => amount(row, a.unit) === a.quantity)
  );
  if (network !== "Local Yaci" || !/^[a-f0-9]{64}$/.test(tx.hash) ||
      !/^[a-f0-9]{64}$/.test(block.hash) || !Number.isInteger(block.height) ||
      ![paid, wallet].every(matchesRecord) || paid.amount.length !== 1 ||
      lovelace(paid) !== 25_000_000n || lovelace(input) - lovelace(wallet) !== lovelace(paid) ||
      token.quantity !== "1" || amount(wallet, token.unit) !== token.quantity) {
    throw Error("Inconsistent payment evidence");
  }
  element("source").textContent = network + " · Block " + block.height;
  element("paid").textContent = ada(paid);
  element("remaining").textContent = ada(wallet);
  element("token").textContent = amount(wallet, token.unit) + " " + token.asset_name;
  element("hash").textContent = tx.hash;
  element("message").hidden = true;
  element("receipt").hidden = false;
} catch {
  element("message").textContent = "Could not verify the saved payment. Check the evidence file.";
}
