import { verifyReceipt } from "./receipt.mjs";

// Only this confirmed transaction can be queried. Never accept a URL from the client.
const hash = "dc26066110f781c5f57516b13a58069b3f2da8c020493b74a50a27ad2af22bbf";

export async function lookupPayment(key, saved, request = fetch) {
  if (!key || !/^[a-zA-Z0-9-]+$/.test(key)) throw Error("Missing or invalid key");
  const base = "https://" + key + ".cardano-preprod.blockfrost-m1.demeter.run/api/v0";
  const signal = AbortSignal.timeout(20000);
  async function read(path) {
    const response = await request(base + path, { redirect: "error", signal });
    if (!response.ok) throw Error("Demeter request failed");
    return response.json();
  }
  const expected = verifyReceipt(saved);
  const [genesis, tx, utxos] = await Promise.all([
    read("/genesis"), read("/txs/" + hash), read("/txs/" + hash + "/utxos"),
  ]);
  if (genesis.network_magic !== 1 || expected.hash !== hash || tx.hash !== hash ||
      tx.valid_contract !== true || tx.block !== saved.block.hash ||
      tx.block_height !== expected.height || utxos.hash !== hash) {
    throw Error("Unexpected Preprod confirmation");
  }
  // Blockfrost supplies the parent hash once for all outputs. Compare the live
  // inputs and outputs with the two independently saved indexed outputs.
  return verifyReceipt({
    network: "Preprod", block: saved.block, indexedOutputs: saved.indexedOutputs,
    transaction: {
      hash, inputs: utxos.inputs.filter(i => !i.reference && !i.collateral),
      outputs: utxos.outputs.filter(o => !o.collateral).map(o => ({ ...o, tx_hash: hash })),
    },
  });
}
