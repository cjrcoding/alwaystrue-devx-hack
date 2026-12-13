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

## Separate Preprod proof (Windows)

Run from the repository root in your normal Windows PowerShell with Node 22+
and dependencies installed. Use a dedicated test account only. Keep
DEMETER_API_KEY in the environment of that shell. No Yaci URL, root .env
edit, real ADA or personal mnemonic is required.

1. Run `npm --prefix off-chain run payer:preprod`. This creates or reopens
   the same five test identities and prints only the public payer address.
   Compare it before funding. Send 100 Preprod test ADA in ADA-only outputs.
   A single transfer works. This is a starting budget, not the payment cost.
2. Run `npm --prefix off-chain run proof:preprod` for a read-only Preprod
   genesis and payer balance check. Confirm the payer and at least 100000000
   lovelace. The command uses the scaffold's Demeter Blockfrost endpoint.
3. Run `npm --prefix off-chain run proof:preprod -- --submit` to authorize
   setup and payment. It prepares collateral and seeds, launches settings,
   mints the wallet, deposits 50 test ADA, then pays 25 test ADA. The payer
   covers fees. Each transaction must be indexed in a block as valid.
   Final checks compare the exact WALLET asset unit and quantity 1 before
   and after, the 51.5 to 26.5 wallet balance change and the single 25 test
   ADA recipient output. The command prints the payment hash and both outputs.

All test signers (payer/admin, three members and recipient) are controlled
by one Windows user. Two distinct member keys sign automatically. This is a
scripted threshold demo. The keys are DPAPI-encrypted under the current user
in %LOCALAPPDATA%\AlwaysTrue\preprod\test-keys.dpapi. Keep this directory
private and intact. Wallet funds are left in the demo contracts and recipient.

A .hash checkpoint is created before each submission. The same submit command
rechecks prior hashes and resumes without paying again. If a submission is
rejected or interrupted before broadcast, it may remain unindexed. Inspect
the hash and provider response before recovery. Never blindly clear checkpoints.
The original Local Yaci receipt and proof command are independent.

### Offline threshold variant

The offline payment suite also runs the same compiled Smart Wallet and
Settings code with five distinct member hashes and a threshold of three.
Two members fail, including when joined by the nonmember payer. Three
members pass. Only the Settings datum and test signers change. This
checks an ADA spend offline. The Preprod proof remains two of three.
