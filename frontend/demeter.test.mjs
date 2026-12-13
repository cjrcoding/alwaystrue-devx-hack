import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { lookupPayment } from "./demeter.mjs";
import { verifyReceipt } from "./receipt.mjs";

const saved = JSON.parse(readFileSync(new URL("../evidence/preprod-payment.json", import.meta.url)));
const path = "/txs/" + saved.transaction.hash;

function fixture() {
  const utxos = structuredClone(saved.transaction);
  for (const output of utxos.outputs) delete output.tx_hash;
  const genesis = { network_magic: 1 };
  const tx = { hash: utxos.hash, block: saved.block.hash, block_height: saved.block.height, valid_contract: true };
  const routes = { "/genesis": genesis, [path]: tx, [path + "/utxos"]: utxos };
  const calls = [];
  async function request(url, options) {
    assert.equal(options.redirect, "error");
    const base = "https://fixture.cardano-preprod.blockfrost-m1.demeter.run/api/v0";
    assert.ok(url.startsWith(base));
    const route = url.slice(base.length);
    calls.push(route);
    return Response.json(routes[route]);
  }
  return { genesis, tx, utxos, calls, request };
}

test("compares Blockfrost outputs and consumed WALLET with the saved payment", async () => {
  const { calls, request } = fixture();
  assert.deepEqual(await lookupPayment("fixture", saved, request), verifyReceipt(saved));
  assert.deepEqual(calls, ["/genesis", path, path + "/utxos"]);
});

for (const [reason, change] of Object.entries({
  network: f => f.genesis.network_magic = 2,
  block: f => f.tx.block = "0".repeat(64),
  invalid: f => f.tx.valid_contract = false,
  hash: f => f.utxos.hash = "0".repeat(64),
  recipient: f => f.utxos.outputs[0].address = f.utxos.outputs[2].address,
  payout: f => f.utxos.outputs[0].amount[0].quantity = "24999999",
  balance: f => f.utxos.outputs[1].amount[0].quantity = "26500001",
  token: f => f.utxos.outputs[1].amount.pop(),
  input: f => f.utxos.inputs[1].reference = true,
  duplicate: f => f.utxos.outputs.push(f.utxos.outputs[0]),
})) {
  test("rejects mismatched live data: " + reason, async () => {
    const f = fixture();
    change(f);
    await assert.rejects(lookupPayment("fixture", saved, f.request));
  });
}

test("missing credentials and provider errors cannot pass on saved evidence", async () => {
  await assert.rejects(lookupPayment("", saved, fixture().request));
  await assert.rejects(lookupPayment("fixture", saved, async () => new Response(null, { status: 403 })));
});
