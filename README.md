# Coheld

## Shared Cardano NFT vault

Run `node frontend/server.mjs` from the repo root with Node 22+ and open
[the local demo](http://127.0.0.1:4173/). In PowerShell with the executable
in `$node`, run `& $node frontend/server.mjs`. Stop it with Ctrl+C.
The demo needs no wallet, indexer, API key, npm install or network lookup.

| Demo vault | Rule | Proposed action | Projected ADA | NFTs |
|---|---|---|---|---|
| Juniper House | 2 of 3 | Pay Lumen Studio 25 ADA | 1,500 → 1,475 | 3 → 3 |
| Signal Room | 2 of 3 | Transfer one piece to Nova | 120 → 120 | 3 → 2 |
| Night Shift | 3 of 5 | Accept 400 ADA less 10 fees and 20 royalties | 680 → 1,050 | 6 → 5 |

Choose a vault, open a piece or select the primary action. In Signal Room,
open a different NFT and choose **Select for transfer** to change the proposal. Use the buttons,
arrow keys or horizontal swipes to review terms, projected holdings and
member approvals. Only the final button simulates an approval. Reset it
on the last slide. No proposal executes. Fees for network transactions
would come from a separate payer. Figures are illustrative.

**Artwork options** swaps a piece with one outside the three collections.
A swap resets that vault's walkthrough to its initial votes. Refresh to
restore all demo defaults. Edit scenarios and estimates in
[frontend/vault.js](frontend/vault.js). The [catalog](frontend/catalog.mjs)
records the 24 public artworks' policy IDs, asset names in hex and IPFS
sources. The artwork belongs to its respective creators. Inclusion in a
mock vault does not establish custody or transfer rights.

### Collection floors

The [local snapshot](frontend/floors.mjs) matches JamOnBread collections by
policy ID. These are the lowest collection asking prices observed on
13 December 2026 UTC. Cards round to two decimal places. A floor says
nothing about the price a buyer would pay for an individual NFT.
Fort Gotten retains its asset name under the Ada Dolls cNFTcon2021 policy.
The pixl.page preview uses a still frame.

| JamOnBread collection | Floor (ADA) | UTC |
|---|---:|---|
| [Ada Dolls cNFTcon2021](https://jamonbread.io/collections/101dcbab5b3c6d18f9121613cb999d12600e5e7e77c147d455b51443) | 5 | 11:57:39 |
| [Baked Nation](https://jamonbread.io/collections/9e59c2dea85a6e6b70269d838c923b78badc868b13432abc0b0ba107) | 36.15508 | 11:57:41 |
| [Clay Nation](https://jamonbread.io/collections/40fa2aa67258b4ce7b5782f74831d46a84c59a0ff0c28262fab21728) | 186 | 11:57:40 |
| [DEADPXLZ](https://jamonbread.io/collections/1ec85dcee27f2d90ec1f9a1e4ce74a667dc9be8b184463223f9c9601) | 175 | 11:57:39 |
| [Disco Solaris](https://jamonbread.io/collections/d0112837f8f856b2ca14f69b375bc394e73d146fdadcc993bb993779) | 99 | 11:57:41 |
| [Essence](https://jamonbread.io/collections/5ccd7b2a6b77228b88b05e8f38f9e0f31ac9ec82292b46486cb0431c) | 35.15508 | 11:57:41 |
| [Goat Tribe](https://jamonbread.io/collections/c281975562f394761771f13f599881517fa8455946e7e30454de22da) | 65 | 11:57:41 |
| [OREMOB](https://jamonbread.io/collections/062b1da3d344c1e6208ef908b2d308201e7ff6bcfddf0f606249817f) | 50.15508 | 11:57:39 |
| [pixl.page - Your NFT profile page](https://jamonbread.io/collections/38f25e7bfba4b4c65de7b55d68475dcc6f02a376ec53c796ab5723b8) | 5 | 11:57:40 |
| [Raging Reds](https://jamonbread.io/collections/e478ead1c657cbe6c9a8047ced738ed85c18b9dba77a967c4dfe4f30) | 5 | 11:57:42 |
| [SpaceBudz](https://jamonbread.io/collections/4523c5e21d409b81c95b45b0aea275b8ea1406e6cafea5583b9f8a5f) | 529 | 11:57:41 |
| [Tavern Squad](https://jamonbread.io/collections/2d01b3496fd22b1a61e6227c27250225b1186e5ebae7360b1fc5392c) | 40.15508 | 11:57:40 |
| [The Mallard Order](https://jamonbread.io/collections/901ba6e9831b078e131a1cc403d6139af21bda255cea6c9f770f4834) | 95 | 11:57:41 |

### What is verified

**View verified payment** opens a [saved Preprod payment](evidence/preprod-payment.json)
for 25 test ADA authorized by two automated member keys. The wallet kept
26.5 test ADA and its WALLET identity token. See the
[Cardanoscan record](https://preprod.cardanoscan.io/transaction/dc26066110f781c5f57516b13a58069b3f2da8c020493b74a50a27ad2af22bbf),
[Local Yaci receipt](evidence/payment.json) and [payment spec](spec/payment.md).
The receipt concerns ADA only. It does not prove NFT custody, independent
member signatures or marketplace settlement.

Run `node --test frontend/receipt.test.mjs`. For offline Plutus evaluation
after `npm --prefix off-chain ci`, run
`npm --prefix off-chain test -- src/payment.test.ts -t offline`.
Both 2-of-3 and 3-of-5 are evaluated offline. Only 2-of-3 has a Preprod receipt.

### Roadmap

1. Deposit three disposable NFTs and test ADA on Preprod. Reject a one-member
   transfer, then move one NFT with two approvals. Verify the other two,
   treasury and WALLET token stay. Separately spend ADA and keep all three NFTs.
2. Test deposits, selective transfers and ADA spends at 15, 25 and 50 NFTs
   across multiple policies. Record size, execution budget and minimum ADA.
   If needed, investigate multiple outputs protected by the same rule.
3. Let members review and sign the same proposed transaction in separate wallets.
4. Settle one specific marketplace offer with net proceeds returning to the vault.
   Distinguish floor asks from eligible offers, recheck before execution and
   require renewed approval for terms outside authorization. Then add listings,
   cancellations, batch and full-collection actions.

A Cardano protocol project generated by [cardano-init](https://github.com/input-output-hk/cardano-init).

## Architecture

```
alwaystrue-devx-hack/
├── Justfile                    # Task orchestration
├── AGENTS.md                   # Guidance for AI coding agents (CLAUDE.md imports it)
├── on-chain/                   # Aiken
├── off-chain/                  # MeshJS (TypeScript)
├── devnet/                     # Yaci DevKit (TypeScript)
├── blueprint/                  # CIP-57 Plutus blueprint (drop or build plutus.json here)
├── spec/                       # Protocol specification (plain Markdown)
└── README.md
```

## Quick Start

```bash
just build    # Build all components (on-chain first, so the blueprint exists)
just test     # Build the blueprint, then run every component's tests in order
just clean    # Remove build artifacts
```

## Development

`build`, `test`, and `clean` run from the top level. Some components also expose a long-running `dev` — a watch mode, a local devnet, or a REPL. Not every component has one (it's optional), so check with `just -f <dir>/Justfile --list` and run it directly, e.g. `just -f <dir>/Justfile dev`.

When a component provisions a local devnet, its `dev` writes the connection details into `.env` and the off-chain component connects to it automatically; with no local devnet it falls back to Demeter's Blockfrost-compatible API (needs `DEMETER_API_KEY`). You never wire this by hand — it follows the presence of `INDEXER_URL` in `.env`.

## On-chain: Aiken

The `on-chain/` directory contains the smart contract logic written in Aiken.

```bash
just build-on-chain
just test-on-chain
```

## Off-chain: MeshJS

The `off-chain/` directory contains the transaction building and submission logic written in TypeScript.

```bash
just build-off-chain
just test-off-chain
```

## Devnet: Yaci DevKit

The `devnet/` directory runs a local throwaway chain via Yaci DevKit. `just test-integration` spins it up, runs an integration smoke test, and tears it down; `just -f devnet/Justfile dev` starts a persistent devnet that off-chain components connect to automatically (via `.env`).

```bash
just test-integration
```

## Network

The active network is controlled by a single variable — `CARDANO_NETWORK` in [`.env`](.env) — which every component reads at runtime. This project is generated for **preview**:

```bash
CARDANO_NETWORK=preview
```
To target a different network, edit that one line to `preview`, `preprod`, or `mainnet` and re-run your component's `just` task. Public networks also require a [Demeter](https://demeter.run) API key for that network (`DEMETER_API_KEY`) — set it alongside `CARDANO_NETWORK` in `.env`.
