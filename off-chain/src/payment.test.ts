import {
  launchParts, settingsScript, settingsScriptAddress, SETTINGS_TOKEN_NAME,
  smartWalletScript, smartWalletScriptAddress, walletConfigToData,
  walletDepositParts, walletMintParts,
} from "@contracts-library/meshjs";
import {
  DEFAULT_PROTOCOL_PARAMETERS, DEFAULT_V1_COST_MODEL_LIST, DEFAULT_V2_COST_MODEL_LIST,
  DEFAULT_V3_COST_MODEL_LIST, deserializeAddress, MeshWallet, resolveScriptHash,
  toMeshUtxo, TxBuilder, YaciProvider, type BuiltTx, type UTxO,
} from "@meshsdk/core";
import { config } from "dotenv";
import { expect, it } from "vitest";
import { resolveNetwork } from "./node.js";
import { approvePayment } from "./payment.js";

config({ path: "../.env" });
const indexer = process.env.INDEXER_URL?.trim();
const adminUrl = process.env.YACI_ADMIN_URL?.trim();

async function account(provider?: YaciProvider) {
  const words = MeshWallet.brew() as string[];
  const wallet = new MeshWallet({
    networkId: 0, fetcher: provider, submitter: provider, key: { type: "mnemonic", words },
  });
  await wallet.init();
  const address = await wallet.getChangeAddress();
  return { wallet, address, hash: deserializeAddress(address).pubKeyHash };
}

async function indexed(read: () => Promise<UTxO[]>, count = 1) {
  for (let i = 0; i < 60; i++) {
    const outputs = await read().catch(error => {
      if (String(error).includes("404")) return [];
      throw error;
    });
    if (outputs.length >= count) return outputs;
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  throw new Error("Timed out waiting for indexed outputs");
}

async function proof(provider?: YaciProvider, threshold: 2 | 3 = 2) {
  const payer = await account(provider);
  const memberCount = threshold === 3 ? 5 : 3;
  const friends = await Promise.all(Array.from({ length: memberCount }, () => account()));
  const restorer = await account();
  const members = friends.map(friend => friend.hash);
  expect(new Set([...members, payer.hash]).size).toBe(memberCount + 1);
  const admin = { kind: "key" as const, hash: payer.hash };
  const builder = provider ? new TxBuilder({
    provider,
    network: await resolveNetwork({
      network: "preview", networkId: 0, mnemonic: [],
      provider: { kind: "yaci", url: indexer!, adminUrl: adminUrl! },
    }, provider),
  }) : new TxBuilder({
    network: "preview", params: DEFAULT_PROTOCOL_PARAMETERS,
    costModels: [DEFAULT_V1_COST_MODEL_LIST, DEFAULT_V2_COST_MODEL_LIST, DEFAULT_V3_COST_MODEL_LIST],
  });

  const funds = (provider ? [] : [10, 200]).map((ada, outputIndex) => toMeshUtxo({
    txHash: "ab".repeat(32), outputIndex, address: payer.address,
    value: { lovelace: BigInt(ada) * 1_000_000n },
  }));
  if (provider) {
    await provider.addressTopup(payer.address, "10");
    await provider.addressTopup(payer.address, "200");
    await indexed(() => provider.fetchAddressUTxOs(payer.address), 2);
  }
  const options = { payer: provider ? payer.wallet : { changeAddress: payer.address, utxos: funds } };
  async function seed() {
    const available = provider ? await payer.wallet.getUtxos() : funds;
    return available.find(u => u.output.amount.some(a =>
      a.unit === "lovelace" && BigInt(a.quantity) > 50_000_000n))!;
  }
  async function settle(tx: BuiltTx, address: string) {
    await tx.sign({ signers: payer.wallet });
    expect(tx.missing).toHaveLength(0);
    let outputs = tx.outputs.map(toMeshUtxo);
    if (provider) {
      await tx.submit();
      outputs = await indexed(() => provider.fetchUTxOs(tx.txHash));
    } else {
      // Carry forward only unspent payer inputs and new change.
      const remaining = funds.filter(u => !tx.inputs.some(i =>
        i.txHash === u.input.txHash && i.outputIndex === u.input.outputIndex));
      funds.splice(0, funds.length, ...remaining, ...tx.change.map(toMeshUtxo));
    }
    const matches = outputs.filter(u => u.output.address === address);
    expect(matches).toHaveLength(1);
    return { state: matches[0], outputs };
  }

  const first = await seed();
  const settings = settingsScript({
    seedUtxo: first.input, proposeAuth: admin, applyAuth: admin,
    applyDelay: 4000, settingsTokenName: SETTINGS_TOKEN_NAME,
  });
  const launch = await builder.build(launchParts({
    script: settings, minUtxoLovelace: 2_000_000n, seedUtxo: first, applyAuth: admin,
    datum: { current: walletConfigToData({ members, threshold }), next: null, nextApply: null },
  }), options);
  const { state: settingsUtxo } = await settle(launch, settingsScriptAddress(settings));

  const second = await seed();
  const walletTokenName = "57414c4c4554";
  const script = smartWalletScript({
    seedUtxo: second.input, settingsPolicy: resolveScriptHash(settings.code, settings.version),
    settingsTokenName: SETTINGS_TOKEN_NAME, walletTokenName, admin,
  });
  const address = smartWalletScriptAddress(script);
  const datum = { spenders: [], depositors: [] };
  const mint = await builder.build(walletMintParts({
    script, walletTokenName, seedUtxo: second, datum, admin,
  }), options);
  const minted = await settle(mint, address);
  const deposit = await builder.build(walletDepositParts({
    script, walletUtxo: minted.state, datum,
    deposit: [{ unit: "lovelace", quantity: "50000000" }],
  }), options);
  const { state: walletUtxo } = await settle(deposit, address);
  const spend = (signers: string[]) => builder.build(approvePayment({
    script, walletUtxo, settingsUtxo, payoutAddress: restorer.address, signers,
  }), options);
  const walletHash = resolveScriptHash(script.code, script.version);
  const short = members.slice(0, threshold - 1);
  for (const signers of [short, [...short, payer.hash]]) {
    await expect(spend(signers)).rejects.toThrow(new RegExp("script evaluation failed: Spend.*Error evaluated\\s+script: " + walletHash));
  }
  const payment = await spend(members.slice(0, threshold));
  for (const friend of friends.slice(0, threshold)) {
    expect(payment.missing.map(key => key.keyHash)).toContain(friend.hash);
    await payment.sign({ signers: friend.wallet });
  }
  const { state, outputs } = await settle(payment, address);
  expect(state.input.txHash).toBe(payment.txHash);
  const payouts = outputs.filter(o => o.output.address === restorer.address);
  expect(payouts[0]?.input.txHash).toBe(payment.txHash);
  // Yaci may also include asset_name and policy_id. Keep exact asset counts.
  expect(payouts.map(o => o.output.amount)).toMatchObject([[{ unit: "lovelace", quantity: "25000000" }]]);
  const balance = (u: UTxO) => BigInt(u.output.amount.find(a => a.unit === "lovelace")!.quantity);
  expect(balance(walletUtxo) - balance(state)).toBe(25_000_000n);
  expect(state.output.amount).toContainEqual(expect.objectContaining({
    unit: resolveScriptHash(script.code, script.version) + walletTokenName, quantity: "1",
  }));
  if (provider) console.log("Confirmed Approve payment", {
    wallet: address, recipient: restorer.address, lovelace: 25000000, txHash: payment.txHash,
  });
}

it("Approve payment with two of three friends (offline Plutus evaluation)", () => proof(), 60000);
it("3 of 5 offline: rejects two and two plus a nonmember, accepts three members",
  () => proof(undefined, 3), 60000);
it.runIf(indexer || process.env.npm_lifecycle_event === "proof:payment")("Approve payment on local Yaci", async () => {
  for (const url of [indexer, adminUrl]) {
    if (!url || !["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname))
      throw new Error("Start the local devnet to populate INDEXER_URL and YACI_ADMIN_URL");
  }
  await proof(new YaciProvider(indexer!, adminUrl!));
}, 360000);
