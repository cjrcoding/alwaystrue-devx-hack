import { walletSpendParts, type WalletSpendParams } from "@contracts-library/meshjs";

export const restorationCost = 25_000_000n;

export function approvePayment({
  walletUtxo, settingsUtxo, script, payoutAddress, signers,
}: Pick<WalletSpendParams, "walletUtxo" | "settingsUtxo" | "script" | "payoutAddress" | "signers">) {
  const changeAmount = walletUtxo.output.amount.map(asset =>
    asset.unit === "lovelace"
      ? { ...asset, quantity: String(BigInt(asset.quantity) - restorationCost) }
      : asset,
  );
  return walletSpendParts({
    walletUtxo, settingsUtxo, script, payoutAddress, signers, changeAmount,
    payoutAmount: [{ unit: "lovelace", quantity: String(restorationCost) }],
    datum: { spenders: [], depositors: [] },
  });
}
