# Approve payment

One restoration payment on a throwaway local chain. The artwork is outside
this transaction. The two identifying tokens below track contract state only.

## Contract and trust boundary

[ContractsLibrary Smart Wallet](https://github.com/input-output-hk/contracts-library/tree/main/docs/smart-wallet)
and Settings supply bundled Plutus validators, data encoders and Mesh parts
via @contracts-library/meshjs 0.2.0 (preview). No local gift-card validator
participates. The existing scaffold example remains separate.

The payer launches settings with three distinct friend payment key hashes
and threshold two, mints a wallet using a fresh seed, then deposits 50 test-ADA.
Wallet datum maps for delegated spenders and depositors are empty.
Spend references the settings UTxO. The validator checks the member threshold
against required signers and preserves the wallet identity and continuation
rules. Cardano requires witnesses for those signer hashes.

Our builder sets a single 25,000,000 lovelace restoration output and returns
the balance and wallet token to the wallet. The separate payer covers fees.
Friends sign the transaction body, including the amount and destination.
The script does not hard-code either. The payer also controls settings
updates and wallet administration in this fixture. This proves the Spend
path under the current settings only. It does not establish permanent
group control over administration or enforce a one-time restoration.

## Reproduce

Use Node 22+ and npm. From the repo root run `npm --prefix off-chain ci`.
Run `npm --prefix off-chain test` for offline evaluation with synthetic
funding inputs and Mesh default protocol parameters.

For live evidence use Linux x64 with just and the Yaci CLI
(`npm install -g @bloxbean/yaci-devkit@0.12.0`). Start
`just -f devnet/Justfile dev` and wait for the node, faucet and indexer.
In another terminal at the root run `npm --prefix off-chain run proof:payment`.
The devnet recipe publishes the endpoints. Stop it with Ctrl-C and run
`just -f devnet/Justfile clean` afterward.

Both tests evaluate one friend and one friend plus the payer against the
same wallet input. Mesh must report failure from the wallet script itself.
These invalid spends are never broadcast. For two members the second
witness must still be missing after the first signs. The live test submits
the signed transaction and checks indexed outputs by transaction hash for
the exact payout, wallet balance reduction and retained wallet token.
Only the live test prints a confirmed transaction hash. Each run creates
fresh disposable wallets and a new payment.
