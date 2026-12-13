import assert from "node:assert/strict";
import {
  launchParts, settingsScript, settingsScriptAddress, SETTINGS_TOKEN_NAME,
  smartWalletScript, smartWalletScriptAddress, walletConfigToData,
  walletDepositParts, walletMintParts,
} from "@contracts-library/meshjs";
import {
  deserializeAddress, MeshWallet, output, resolveScriptHash, type PartEntry, type UTxO,
} from "@meshsdk/core";
import { approvePayment } from "../src/payment.js";

export const coin = (u: UTxO) => BigInt(u.output.amount.find(a => a.unit === "lovelace")!.quantity);
export const pure = (u: UTxO) => u.output.amount.length === 1 && coin(u) > 0n;

export async function account(words: string[]) {
  const wallet = new MeshWallet({ networkId: 0, key: { type: "mnemonic", words } });
  await wallet.init();
  const address = await wallet.getChangeAddress();
  return { wallet, address, hash: deserializeAddress(address).pubKeyHash };
}

type Account = Awaited<ReturnType<typeof account>>;
type Step = (name: string, parts: PartEntry[], signers?: MeshWallet[]) => Promise<UTxO[]>;

function only(outputs: UTxO[], address: string) {
  const found = outputs.filter(u => u.output.address === address);
  assert.equal(found.length, 1);
  return found[0];
}

export function verify(before: UTxO, outputs: UTxO[], recipient: string, unit: string) {
  const paid = only(outputs, recipient);
  const wallet = only(outputs, before.output.address);
  assert.equal(paid.input.txHash, wallet.input.txHash);
  assert.equal(paid.output.amount.length, 1);
  assert.equal(coin(paid), 25_000_000n);
  assert.equal(coin(before), 51_500_000n);
  assert.equal(coin(wallet), 26_500_000n);
  for (const u of [before, wallet]) {
    assert.equal(u.output.amount.find(a => a.unit === unit)?.quantity, "1");
  }
  return { txHash: paid.input.txHash, paid, wallet, unit };
}

// The first transaction creates two distinct one-shot seeds and collateral.
// All subsequent references can be reconstructed from indexed outputs on retry.
export async function runProof(accounts: Account[], step: Step) {
  const [payer, alice, bob, carol, restorer] = accounts;
  assert.equal(new Set(accounts.map(a => a.hash)).size, 5);
  const admin = { kind: "key" as const, hash: payer.hash };
  const members = [alice.hash, bob.hash, carol.hash];
  const seeds = await step("prepare", [10n, 12n, 14n].map(ada =>
    output({ address: payer.address, value: { lovelace: ada * 1_000_000n } })));
  const seed = (value: bigint) => seeds.find(u =>
    u.output.address === payer.address && pure(u) && coin(u) === value)!;
  const first = seed(12_000_000n);
  const second = seed(14_000_000n);
  const settings = settingsScript({
    seedUtxo: first.input, proposeAuth: admin, applyAuth: admin,
    applyDelay: 4000, settingsTokenName: SETTINGS_TOKEN_NAME,
  });
  const settingsUtxo = only(await step("settings", launchParts({
    script: settings, minUtxoLovelace: 2_000_000n, seedUtxo: first, applyAuth: admin,
    datum: { current: walletConfigToData({ members, threshold: 2 }), next: null, nextApply: null },
  })), settingsScriptAddress(settings));

  const walletTokenName = "57414c4c4554";
  const script = smartWalletScript({
    seedUtxo: second.input, settingsPolicy: resolveScriptHash(settings.code, settings.version),
    settingsTokenName: SETTINGS_TOKEN_NAME, walletTokenName, admin,
  });
  const address = smartWalletScriptAddress(script);
  const datum = { spenders: [], depositors: [] };
  const minted = only(await step("mint", walletMintParts({
    script, walletTokenName, seedUtxo: second, datum, admin,
  })), address);
  const walletUtxo = only(await step("deposit", walletDepositParts({
    script, walletUtxo: minted, datum,
    deposit: [{ unit: "lovelace", quantity: "50000000" }],
  })), address);
  const outputs = await step("payment", approvePayment({
    script, walletUtxo, settingsUtxo, payoutAddress: restorer.address, signers: members.slice(0, 2),
  }), [alice.wallet, bob.wallet]);
  return verify(walletUtxo, outputs, restorer.address, resolveScriptHash(script.code, script.version) + walletTokenName);
}
