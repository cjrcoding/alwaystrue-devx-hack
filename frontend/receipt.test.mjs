import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { verifyReceipt } from "./receipt.mjs";

const original = JSON.parse(readFileSync(new URL("../evidence/preprod-payment.json", import.meta.url)));
test("matches the confirmed restoration payment", () => {
  assert.deepEqual(verifyReceipt(original), {
    network: "Preprod", height: 5523889, paid: 25, remaining: 26.5, tokens: "1",
    hash: "dc26066110f781c5f57516b13a58069b3f2da8c020493b74a50a27ad2af22bbf",
  });
});

for (const [name, change] of Object.entries({
  "missing recipient": d => {
    delete d.indexedOutputs[0].address;
    delete d.transaction.outputs[0].address;
  },
  "blank wallet": d => {
    d.indexedOutputs[1].address = d.transaction.outputs[1].address = " ";
  },
  "conflicting index record": d => d.indexedOutputs.push({...d.indexedOutputs[0], block_number: 2}),
  "duplicate wallet output": d => d.transaction.outputs.push({...d.transaction.outputs[1], address: d.transaction.outputs[0].address}),
  "duplicate asset": d => d.indexedOutputs[1].amount.push(d.indexedOutputs[1].amount[0]),
  "wrong token policy": d => d.transaction.inputs.find(i => i.amount.length === 2).amount[1].unit = "00",
  "wrong amount": d => d.indexedOutputs[0].amount[0].quantity = "1",
  "wrong block": d => d.block.height++,
  "wrong transaction": d => d.transaction.hash = "0".repeat(64),
})) {
  test("rejects " + name, () => {
    const copy = structuredClone(original);
    change(copy);
    assert.throws(() => verifyReceipt(copy));
  });
}
