Coheld is a shared Cardano vault for groups that collect together. Members review proposed actions and approve what can leave the vault.

**[Try Coheld on GitHub Pages](https://cjrcoding.github.io/alwaystrue-devx-hack/)** · No wallet or sign-in required.

![Night Shift shows the collection, a 680 ADA treasury and an offer for Disco Solaris #0640](docs/coheld.png)

## Try three group decisions

1. **Juniper House · Pay from treasury.** Review a 25 ADA payment to Lumen Studio. The projected balance drops from 1,500 to 1,475 ADA. All three NFTs stay.
2. **Signal Room · Transfer an NFT.** Open another piece and choose **Select for transfer**. Check which NFT would go to Nova and which two would stay. A separate fee payer keeps the treasury at 120 ADA.
3. **Night Shift · Review buyer offer.** Follow the 400 ADA offer through a 10 ADA fee and 20 ADA in royalties. The vault would receive 370 ADA, bringing its treasury to 1,050 ADA.

Use the buttons, arrow keys or a swipe to review the terms and projected holdings. Simulate the final approval, then reset it on the last slide. **Artwork options** lets you swap pieces. Each vault tracks its own demo approvals.

## What has been verified?

- **Confirmed on Cardano Preprod · 2 of 3.** Two automated member keys authorized a 25 test ADA restoration payment. The continuing wallet retained 26.5 test ADA and one WALLET identity token. Choose **View verified payment** in any vault, inspect the [saved receipt](evidence/preprod-payment.json) or [check the transaction on Cardanoscan](https://preprod.cardanoscan.io/transaction/dc26066110f781c5f57516b13a58069b3f2da8c020493b74a50a27ad2af22bbf).
- **Verified offline · 3 of 5.** The compiled Plutus validator rejected two members alone and two members plus a nonmember. Three members passed. This configuration has no live receipt.
- **Simulated in the browser.** All three walkthroughs preview outcomes. They collect no signatures and submit no transactions. NFT custody, selective transfers, independent wallet approvals and marketplace settlement still need testing.

The payment uses ContractsLibrary Smart Wallet and Settings. The proof runner controls the test keys and administers membership. The validator checks the signer threshold. The signed transaction specifies the recipient and amount. See the [payment specification](spec/payment.md) for the trust assumptions.

## Reproduce the demo and checks

**Team member** — [Carlos J. Rivera](https://github.com/cjrcoding)

### Verify the existing payment with Demeter

GitHub Pages always reads the saved receipt. For a fresh read, use Node.js 22+ and
`just` from the repository root. Supply a Demeter Preprod Blockfrost key as
`DEMETER_API_KEY` in the server's environment. Alternatively, copy
[`.env.example`](.env.example) to the ignored `.env.local` and fill it in locally.
The environment takes precedence. Never put a key in the tracked root `.env`.

```sh
just frontend
```

Without `just`, run `node frontend/server.mjs --demeter`. Open
[the local frontend](http://127.0.0.1:4175/), select **View verified payment**,
then **Verify live on Demeter Preprod**. The local server checks the network,
transaction hash, block, script success, wallet input and both payment outputs
against the saved evidence. It only reads the existing transaction. The key stays
on the server. **Live verification failed** means the live check did not pass,
even when the separate saved receipt says **Confirmed**.

### Preprod deployment

| ContractsLibrary script | Preprod address | Policy ID |
|---|---|---|
| Smart Wallet (`WALLET`) | `addr_test1wr20z2y8fsflnlrj54xu4h6gk7gn92s0p0cp97vh4rvzjaqmjrnmh` | `d4f128874c13f9fc72a54dcadf48b79132aa0f0bf012f997a8d82974` |
| Settings (`settings`) | `addr_test1wqa5y4uclv55l2rq0s6hclxgw9zns3rpn3vnx4dnljd9cksrtzhun` | `3b425798fb294fa8607c357c7cc871453844619c593355b3fc9a5c5a` |

| Preprod transaction | Block |
|---|---:|
| [Prepare seeds](https://preprod.cardanoscan.io/transaction/80eabc334aa2410c6d0be46e302e80c57991e2dda1a7256c520f3160de30ca0e) | 5523884 |
| [Launch Settings](https://preprod.cardanoscan.io/transaction/16c9121b610a413d0ffe10cf3715807c93b9721184a5eac46b4fb07a11a2f366) | 5523885 |
| [Mint WALLET](https://preprod.cardanoscan.io/transaction/2566c92e5a143472988e8b128960102aaab5c8a69746877c646b2c3906858ce8) | 5523886 |
| [Deposit 50 test ADA](https://preprod.cardanoscan.io/transaction/debc058d6bc20d06b3c9893e5588f043758b279163ac4c33b628663a17693c03) | 5523887 |
| [Pay restorer 25 test ADA](https://preprod.cardanoscan.io/transaction/dc26066110f781c5f57516b13a58069b3f2da8c020493b74a50a27ad2af22bbf) | 5523889 |

The payment references the Settings output. The addresses and policy IDs match
the indexed outputs and the scripts derived from the preparation transaction
in the [Preprod runner](off-chain/scripts/preprod-flow.ts).

### Saved demo and automated tests

With Node.js 22+ installed, run `node frontend/server.mjs` from the repo root and open [localhost](http://127.0.0.1:4173/). The demo uses local artwork, collection data and a saved receipt. Stop the server with Ctrl+C.

Run the receipt tests and offline approval checks from the same directory.

```sh
node --test frontend/receipt.test.mjs frontend/demeter.test.mjs
npm --prefix off-chain ci
npm --prefix off-chain test -- src/payment.test.ts scripts/preprod-flow.test.ts -t offline
```

For a local chain, follow the [Yaci setup and separate Preprod instructions](spec/payment.md). The [Local Yaci receipt](evidence/payment.json) records a different transaction. You can inspect both receipts without submitting anything.

In Linux or WSL with Aiken, Node, npm, just and Yaci DevKit on PATH, run
`just build` then `CARDANO_INIT_REQUIRE_DEVNET=1 just test`. The initial offline
pass skips two live tests. After the devnet smoke test, look for both the scaffold
gift-card round trip and Coheld's **Approve payment on local Yaci** in the second
pass. The latter logs a fresh payment hash. The ephemeral devnet then shuts down.

<details>
<summary>Artwork and collection floor sources</summary>

The [catalog](frontend/catalog.mjs) records policy IDs, asset names in hex and IPFS sources for 24 artworks. Rights remain with the respective creators. Inclusion in the demo does not establish custody or transfer rights.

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

</details>

<details>
<summary>Developer setup and repository structure</summary>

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

</details>

## Roadmap to Mainnet

1. **Prove shared spending — complete.** A 2-of-3 ADA payment confirmed on Preprod. The 3-of-5 approval rule passed offline.
2. **Prove NFT custody and transfer on Preprod — next.** Deposit three test NFTs and test ADA. Verify that one approval fails and two can transfer one NFT. Check that the other two NFTs, treasury and WALLET token stay in the vault. Verify that an ADA spend preserves all three NFTs. Then test collections of 15, 25 and 50 NFTs across multiple policies.
3. **Connect wallets for independent approvals.** Start with Lace or Eternl. Have two people independently review and sign the same Preprod proposal. Verify both signatures and the resulting outputs.
4. **Settle one NFT offer on Preprod.** Verify that the buyer receives the NFT and the vault receives the agreed net ADA. Test expired offers and require fresh approval when terms change outside the agreed limits.
5. **Run a limited mainnet pilot.** Before using real assets, review signer and admin permissions, get an independent security review and test recovery. Start with one project-funded vault and an explicit asset limit. Expand to other collectors only after verifying the pilot.
