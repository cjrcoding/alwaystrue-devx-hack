const hash = value => typeof value === "string" && /^[0-9a-f]{64}$/.test(value);
const amount = (row, unit) => row.amount.find(a => a.unit === unit)?.quantity;
const ada = row => Number(amount(row, "lovelace")) / 1_000_000;

function check(condition) {
  if (!condition) throw Error("Invalid Preprod payment evidence");
}

function checkRows(rows) {
  const seen = new Set();
  for (const row of rows) {
    const key = row.tx_hash + "#" + row.output_index;
    check(hash(row.tx_hash) && Number.isSafeInteger(row.output_index) && row.output_index >= 0);
    check(!seen.has(key));
    seen.add(key);
    check(typeof row.address === "string" && /^addr_test1[a-z0-9]+$/.test(row.address));
    check(Array.isArray(row.amount) && row.amount.length > 0);
    check(new Set(row.amount.map(a => a.unit)).size === row.amount.length);
    check(row.amount.every(a => typeof a.quantity === "string" && /^[1-9][0-9]*$/.test(a.quantity)));
  }
}

// Compare two saved indexer views. No network access or signing is needed.
export function verifyReceipt({network, block, transaction: tx, indexedOutputs}) {
  check(network === "Preprod" && hash(tx.hash) && hash(block.hash));
  check(Number.isSafeInteger(block.height) && block.height > 0);
  checkRows(tx.inputs);
  checkRows(tx.outputs);
  checkRows(indexedOutputs);
  check(tx.outputs.every(o => o.tx_hash === tx.hash));
  check(indexedOutputs.length === 2);
  for (const row of indexedOutputs) {
    const output = tx.outputs.find(o => o.output_index === row.output_index);
    check(row.output_index <= 1 && row.tx_hash === tx.hash && row.block_number === block.height);
    check(output && row.address === output.address && row.amount.length === output.amount.length);
    check(output.amount.every(a => amount(row, a.unit) === a.quantity));
  }

  const paid = tx.outputs.find(o => o.output_index === 0);
  const wallet = tx.outputs.find(o => o.output_index === 1);
  check(paid.address !== wallet.address && paid.amount.length === 1);
  check(amount(paid, "lovelace") === "25000000");
  const inputs = tx.inputs.filter(i => i.address === wallet.address);
  check(inputs.length === 1 && amount(inputs[0], "lovelace") === "51500000");
  check(amount(wallet, "lovelace") === "26500000" && wallet.amount.length === 2);
  // 28-byte policy ID followed by the hex encoding of WALLET.
  const token = wallet.amount.find(a => /^[a-f0-9]{56}57414c4c4554$/.test(a.unit));
  check(token?.quantity === "1" && amount(inputs[0], token.unit) === token.quantity);
  return { network, height: block.height, hash: tx.hash, paid: ada(paid),
    remaining: ada(wallet), tokens: token.quantity };
}
