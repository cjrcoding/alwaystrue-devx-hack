import { expect, it } from "vitest";
import {
  DEFAULT_PROTOCOL_PARAMETERS, DEFAULT_V1_COST_MODEL_LIST, DEFAULT_V2_COST_MODEL_LIST,
  DEFAULT_V3_COST_MODEL_LIST, MeshWallet, toMeshUtxo, TxBuilder,
} from "@meshsdk/core";
import { account, coin, runProof } from "./preprod-flow.js";

it("builds and signs a Preprod proof offline from one 100 ADA input", async () => {
  const accounts = await Promise.all(Array.from({ length: 5 }, () => account(MeshWallet.brew() as string[])));
  const payer = accounts[0];
  const builder = new TxBuilder({
    network: "preprod", params: DEFAULT_PROTOCOL_PARAMETERS,
    costModels: [DEFAULT_V1_COST_MODEL_LIST, DEFAULT_V2_COST_MODEL_LIST, DEFAULT_V3_COST_MODEL_LIST],
  });
  let funds = [toMeshUtxo({
    txHash: "ab".repeat(32), outputIndex: 0, address: payer.address, value: { lovelace: 100_000_000n },
  })];
  const proof = await runProof(accounts, async (name, parts, signers = []) => {
    const utxos = funds.filter(u => name !== "settings" || coin(u) !== 14_000_000n);
    const tx = await builder.build(parts, { payer: { changeAddress: payer.address, utxos } });
    await tx.sign({ signers: [...signers, payer.wallet] });
    expect(tx.missing).toHaveLength(0);
    expect(tx.signedTx).toBeTruthy();
    const outputs = tx.outputs.map(toMeshUtxo);
    funds = funds.filter(u => !tx.inputs.some(i =>
      i.txHash === u.input.txHash && i.outputIndex === u.input.outputIndex))
      .concat(outputs.filter(u => u.output.address === payer.address));
    return outputs;
  });
  expect(coin(proof.paid)).toBe(25_000_000n);
  expect(coin(proof.wallet)).toBe(26_500_000n);
}, 60000);
