import { MeshWallet } from "@meshsdk/core";
import { identity } from "./preprod-keys.js";

try {
  const { keys } = identity(true);
  const payer = new MeshWallet({ networkId: 0, key: { type: "mnemonic", words: keys[0] } });
  await payer.init();
  console.log("Preprod test payer:", await payer.getChangeAddress());
} catch {
  console.error("Cannot create or reopen the Windows-protected test payer. Keep existing keys intact.");
  process.exitCode = 1;
}
