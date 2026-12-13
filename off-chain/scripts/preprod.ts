import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { BlockfrostProvider, TxBuilder, type UTxO } from "@meshsdk/core";
import { demeterUrl } from "../src/demeter.js";
import { identity } from "./preprod-keys.js";
import { account, coin, pure, runProof } from "./preprod-flow.js";

let stage = "loading test identities";
async function main() {
  const { keys, dir } = identity();
  const accounts = await Promise.all(keys.map(account));
  const payer = accounts[0];
  console.log("Preprod test payer:", payer.address);
  const key = process.env.DEMETER_API_KEY?.trim();
  if (!key || !/^[a-zA-Z0-9-]+$/.test(key)) {
    console.error("Set DEMETER_API_KEY in this PowerShell session.");
    process.exitCode = 1;
    return;
  }
  const url = demeterUrl("preprod", key);
  const provider = new BlockfrostProvider(url);
  const builder = new TxBuilder({ network: "preprod", provider });
  async function read(path: string) {
    const r = await fetch(url + path, { redirect: "error", signal: AbortSignal.timeout(20000) });
    if (r.status === 404) return null;
    if (!r.ok) {
      console.error("Demeter HTTP", r.status);
      throw Error();
    }
    return r.json();
  }
  stage = "checking Preprod genesis";
  if ((await read("/genesis"))?.network_magic !== 1) throw Error();
  stage = "reading payer balance";
  const funds = async () => (await provider.fetchAddressUTxOs(payer.address)).filter(pure);
  const balance = (await funds()).reduce((sum, u) => sum + coin(u), 0n);
  console.log("ADA-only funds (lovelace):", balance.toString());
  if (process.argv[2] !== "--submit") {
    console.log("Read-only check. Use --submit to run or resume the proof.");
    return;
  }
  if (!existsSync(join(dir, "prepare.hash")) && balance < 100_000_000n) {
    console.error("Fund the payer to 100 Preprod test ADA before starting.");
    process.exitCode = 1;
    return;
  }

  const receipt = await runProof(accounts, async (name, parts, signers = []) => {
    const file = join(dir, name + ".hash");
    let hash: string;
    if (existsSync(file)) {
      hash = readFileSync(file, "utf8");
      if (!/^[a-f0-9]{64}$/.test(hash)) throw Error();
    } else {
      stage = "building " + name;
      // Reserve the mint seed during settings creation. Never spend unrelated assets.
      const utxos = (await funds()).filter(u => name !== "settings" || coin(u) !== 14_000_000n);
      const tx = await builder.build(parts, { payer: { changeAddress: payer.address, utxos } });
      stage = "signing " + name;
      await tx.sign({ signers: [...signers, payer.wallet] });
      if (tx.missing.length || !tx.signedTx) throw Error();
      hash = tx.txHash;
      stage = "submitting " + name;
      // Fail closed on ambiguous submission or concurrent runs.
      writeFileSync(file, hash, { flag: "wx" });
      console.log(name, hash);
      if (await provider.submitTx(tx.signedTx) !== hash) throw Error();
    }
    stage = "confirming " + name + " " + hash;
    for (let attempt = 0; attempt < 120; attempt++) {
      const info = await read("/txs/" + hash);
      if (info) {
        if (info.hash !== hash || !info.block || info.valid_contract !== true) throw Error();
        const outputs: UTxO[] = await provider.fetchUTxOs(hash);
        if (outputs.length && outputs.every(o => o.input.txHash === hash)) {
          console.log("Preprod", name, hash, "block", info.block_height);
          stage = "checking " + name + " outputs";
          return outputs;
        }
      }
      await wait(5000);
    }
    throw Error();
  });
  console.log("Verified Preprod payment", JSON.stringify(receipt, null, 2));
}

// Provider exceptions can contain the API key in the hostname.
main().catch(() => {
  console.error("Stopped while " + stage + ". Keep the checkpoint files and check Demeter before retrying.");
  process.exitCode = 1;
});
