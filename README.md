# SURGE

**Play the mission, or watch it live.**

A live mission platform built on Stellar: players stream real-world missions, and watchers tip in XLM or send tasks whose rewards are locked in a Soroban escrow contract until the proof is approved.

**Repository:** https://github.com/Christian0121-stack/Surge


---

## Contents

- [What is SURGE?](#what-is-surge)
- [Current status (v1)](#current-status-v1)
- [Run it locally](#run-it-locally)
- [How it works](#how-it-works)
- [Soroban escrow contract](#soroban-escrow-contract)
- [Stellar technology stack](#stellar-technology-stack)
- [Roadmap: v1 → v2 → v3](#roadmap-v1--v2--v3)
- [Safety rules](#safety-rules)
- [Project structure](#project-structure)
- [Contributing](#contributing)

---

## What is SURGE?

SURGE connects two kinds of users:

| Role | What they do |
|---|---|
| **Player** | Takes on safe real-world missions (fitness, exploring, art, community work), goes live or uploads proof, and earns XLM from tips and task rewards. |
| **Watcher** | Watches players live, likes and comments, tips in XLM, and sends **tasks** with a reward. The reward is locked in escrow and released only when the watcher approves the player's proof. |

Both roles get a Stellar wallet. Rewards move on-chain, and players can cash out to local money through Stellar anchors.

**The problem it solves:** paying people across borders for small, verifiable real-world work is slow and expensive, and neither side trusts the other to pay or deliver. SURGE uses a smart-contract escrow so the watcher's money is provably locked before the player starts, and the player is paid the moment the proof is approved, wherever they are.

---

## Current status (v1)

> **v1 is a front-end UI prototype.** The wallet, escrow and blockchain transactions are **simulated**. No real XLM moves. Sample players, watchers, videos and amounts are fictional.

What v1 includes:

- Choose **Player** or **Watcher**, then **register or log in** (accounts stored in the browser only)
- **Player dashboard:** profile, videos, likes, comments, total earnings, task requests, wallet
- **Watcher dashboard:** live streams, videos, top players (podium), top watchers, search, my tasks, wallet
- **Live view:** likes with floating hearts, comments, tips (1–25 XLM), and the **Tasks** tab
- **Tasks with escrow (simulated):** send a task → reward is locked → player accepts → submits proof → watcher approves → funds released (or cancelled/declined → refunded)
- **Real uploads:** players can upload a video (plays in the page, saved in the browser's IndexedDB) and set a profile photo
- Safety filter that blocks dangerous task wording, plus a required safety confirmation

Demo accounts (any password with 6+ characters):

| Role | Usernames |
|---|---|
| Player | `kai.runs`, `amara.k`, `lena.rides` |
| Watcher | `nightowl`, `ana.watches`, `deniz` |

---

## Run it locally

No build step and no dependencies.

```bash
git clone https://github.com/Christian0121-stack/Surge.git
cd Surge
# open index.html in your browser, or serve the folder:
python3 -m http.server 8080
# then visit http://localhost:8080
```

Fonts (Space Grotesk, Inter) load from Google Fonts, so an internet connection is needed for the intended typography.

---

## How it works

### Task lifecycle

```mermaid
stateDiagram-v2
    [*] --> Locked: Watcher creates task<br/>reward transferred into escrow
    Locked --> Accepted: Player accepts
    Locked --> Refunded: Watcher cancels / player declines / deadline passes
    Accepted --> ProofSubmitted: Player submits proof (hash)
    Accepted --> Refunded: Deadline passes without proof
    ProofSubmitted --> Released: Watcher approves → reward sent to player
    ProofSubmitted --> Disputed: Watcher disputes
    Disputed --> Released: Moderator rules for player
    Disputed --> Refunded: Moderator rules for watcher
    Released --> [*]
    Refunded --> [*]
```

### End-to-end flow (v2 target)

```mermaid
sequenceDiagram
    participant W as Watcher wallet
    participant App as SURGE app
    participant RPC as Stellar RPC
    participant E as Soroban escrow
    participant SAC as XLM (Stellar Asset Contract)
    participant P as Player wallet

    W->>App: Sign in (SEP-10 / SEP-45)
    W->>App: Send task + reward
    App->>RPC: simulateTransaction(create_task)
    RPC-->>App: fees + auth entries
    W->>RPC: sign & sendTransaction
    E->>SAC: transfer(watcher → escrow, amount)
    E-->>App: event "task_created"
    P->>E: accept(id)
    P->>E: submit_proof(id, sha256(proof))
    W->>E: approve(id)
    E->>SAC: transfer(escrow → player, amount)
    E-->>App: event "task_released"
    App->>RPC: getEvents → update feeds
```

---

## Soroban escrow contract

The core of SURGE v2 is a **task escrow contract** written in Rust with `soroban-sdk`. It holds the watcher's reward and only lets it move according to the lifecycle above.

### Contract interface (planned)

| Function | Caller (auth) | What it does |
|---|---|---|
| `init(admin, token)` | admin | Sets the moderator/admin and the default reward token (native XLM SAC). |
| `create_task(watcher, player, amount, deadline, task_hash) -> u64` | watcher | Transfers `amount` from the watcher into the contract and stores the task as **Locked**. |
| `accept(player, id)` | player | **Locked → Accepted** |
| `decline(player, id)` | player | **Locked → Refunded**, returns funds to the watcher. |
| `cancel(watcher, id)` | watcher | Only while **Locked**; refunds the watcher. |
| `submit_proof(player, id, proof_hash)` | player | **Accepted → ProofSubmitted**, stores a SHA-256 hash of the proof (video/photo stored off-chain). |
| `approve(watcher, id)` | watcher | **ProofSubmitted → Released**, transfers the reward to the player. |
| `dispute(watcher, id)` | watcher | **ProofSubmitted → Disputed** |
| `resolve(admin, id, pay_player)` | admin | Settles a dispute: release or refund. |
| `expire(id)` | anyone | After the deadline, refunds tasks that were never completed. |
| `get_task(id) -> Task` | — | Read-only view for the app and indexer. |

**Events** emitted for indexing: `task_created`, `task_accepted`, `task_declined`, `proof_submitted`, `task_released`, `task_refunded`, `task_disputed`.

### Sketch (simplified, not audited)

```rust
#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, symbol_short, token, Address, BytesN, Env};

#[contracttype]
#[derive(Clone, PartialEq)]
pub enum Status { Locked, Accepted, ProofSubmitted, Disputed, Released, Refunded }

#[contracttype]
#[derive(Clone)]
pub struct Task {
    pub watcher: Address,
    pub player: Address,
    pub token: Address,
    pub amount: i128,
    pub deadline: u32,          // ledger sequence
    pub task_hash: BytesN<32>,  // hash of the task text (text itself stored off-chain)
    pub proof_hash: BytesN<32>,
    pub status: Status,
}

#[contracttype]
pub enum DataKey { Admin, Token, NextId, Task(u64) }

#[contract]
pub struct SurgeEscrow;

#[contractimpl]
impl SurgeEscrow {
    pub fn create_task(env: Env, watcher: Address, player: Address, amount: i128,
                       deadline: u32, task_hash: BytesN<32>) -> u64 {
        watcher.require_auth();
        assert!(amount > 0, "amount must be positive");
        let token: Address = env.storage().instance().get(&DataKey::Token).unwrap();

        // lock the reward: watcher -> this contract (via the Stellar Asset Contract)
        token::Client::new(&env, &token)
            .transfer(&watcher, &env.current_contract_address(), &amount);

        let id: u64 = env.storage().instance().get(&DataKey::NextId).unwrap_or(0);
        env.storage().instance().set(&DataKey::NextId, &(id + 1));
        let task = Task { watcher, player, token, amount, deadline, task_hash,
                          proof_hash: BytesN::from_array(&env, &[0; 32]), status: Status::Locked };
        env.storage().persistent().set(&DataKey::Task(id), &task);
        env.events().publish((symbol_short!("created"), id), amount);
        id
    }

    pub fn approve(env: Env, watcher: Address, id: u64) {
        watcher.require_auth();
        let mut t: Task = env.storage().persistent().get(&DataKey::Task(id)).unwrap();
        assert!(t.watcher == watcher, "not your task");
        assert!(t.status == Status::ProofSubmitted, "no proof yet");

        // release the reward: this contract -> player
        token::Client::new(&env, &t.token)
            .transfer(&env.current_contract_address(), &t.player, &t.amount);
        t.status = Status::Released;
        env.storage().persistent().set(&DataKey::Task(id), &t);
        env.events().publish((symbol_short!("released"), id), t.amount);
    }

    // accept, decline, cancel, submit_proof, dispute, resolve, expire follow the same pattern
}
```

Planned tests: unit tests with `soroban-sdk` testutils (`Env::default()`, `mock_all_auths()`, ledger time travel for deadlines), covering every state transition and rejecting invalid ones (double release, approve without proof, cancel after accept, wrong caller).

---

## Stellar technology stack

Everything that touches money, identity or settlement in SURGE uses Stellar tooling. Status: **Planned** unless marked otherwise.

### Smart contracts & assets

| Technology | How SURGE uses it | Version |
|---|---|---|
| **Soroban smart contracts** | Task escrow contract (lock → accept → proof → release/refund), dispute handling, deadlines. | v2 |
| **soroban-sdk (Rust)** | Writing and unit-testing the contracts. | v2 |
| **Stellar Asset Contract (SAC)** | The escrow moves native XLM through its built-in asset contract, so the same code works for any Stellar asset. | v2 |
| **SEP-41 (token interface)** | The escrow only talks to tokens through the standard interface, so USDC or a SURGE token can fund tasks later without code changes. | v2 / v3 |
| **SURGE reward token (issued asset + SAC)** | Optional points/reward asset for streaks and bonuses, deployed with `stellar contract asset deploy`. | v3 |
| **Reputation contract** | Non-transferable on-chain record of completed and approved tasks per player; used for leaderboards and to unlock higher-value tasks. | v3 |

### Network access & data

| Technology | How SURGE uses it | Version |
|---|---|---|
| **Stellar RPC** | `simulateTransaction` (fees and auth), `sendTransaction`, `getTransaction`, `getLedgerEntries`, and `getEvents` for contract events. | v2 |
| **Stellar JS SDK** (`@stellar/stellar-sdk`) | Building transactions, encoding contract arguments, RPC client in the web app. | v2 |
| **Contract TypeScript bindings** | Generated with `stellar contract bindings typescript` for type-safe calls from the app. | v2 |
| **Event indexer** | Reads escrow events from Stellar RPC `getEvents` to drive live feeds, "My tasks", earnings and leaderboards. | v2 |
| **Horizon API** | Classic account data: balances, payment history and tip transactions. | v2 |

### Wallets, accounts & authentication

| Technology | How SURGE uses it | Version |
|---|---|---|
| **SEP-10 (Stellar Web Authentication)** | "Sign in with Stellar": the server issues a challenge transaction, the wallet signs it, and SURGE issues a session token (JWT). No passwords. Works with classic `G…` accounts. | v2 |
| **Freighter** | Browser wallet for signing tips, task creation and approvals. | v2 |
| **Stellar Wallets Kit** | One connect button supporting several Stellar wallets. | v2 |
| **Passkey smart wallets** (secp256r1, Protocol 21) | Seedless onboarding: new users create a contract account (`C…`) secured by Face ID / fingerprint. Built with Passkey Kit. | v3 |
| **SEP-45 (Web Authentication for contract accounts)** | The equivalent of SEP-10 for passkey `C…` accounts, so smart-wallet users can sign in too. | v3 |
| **Fee sponsorship (fee-bump transactions)** | SURGE pays network fees for new users so they don't need XLM to accept their first task. | v3 |
| **Sponsored reserves** | SURGE covers the base reserve when creating accounts for new players. | v3 |
| **SEP-30 (account recovery)** | Recover access to a wallet if a device is lost. | v3 |

### Payments, anchors & cash-out

| Technology | How SURGE uses it | Version |
|---|---|---|
| **XLM payments** | Direct tips from watcher to player (classic payment operations). | v2 |
| **SEP-1 (`stellar.toml`)** | Publishes SURGE's signing key, `WEB_AUTH_ENDPOINT`, contract IDs and asset info so wallets and anchors can verify the service. | v2 |
| **SEP-24 (interactive deposit & withdrawal)** | Players withdraw earnings to local money (e.g. bank or e-wallet) through a Stellar anchor. Testnet anchor first. | v3 |
| **SEP-6 (programmatic deposit & withdrawal)** | Non-interactive version of cash-out for anchors that support it. | v3 |
| **SEP-38 (anchor quotes)** | Shows the player the exchange rate and fees before they cash out. | v3 |
| **SEP-12 (KYC)** | Identity checks the anchor requires before a withdrawal. | v3 |
| **SEP-7 (URI scheme)** | "Pay with any Stellar wallet" links and QR codes for tips. | v3 |
| **Reflector oracle** (SEP-40 price feeds) | Lets watchers set rewards in USD or PHP while the contract locks the right amount of XLM. | v3 |

### Developer tooling

| Technology | How SURGE uses it | Version |
|---|---|---|
| **Stellar CLI** | Build, optimize and deploy contracts; generate bindings; deploy SACs. | v2 |
| **Stellar Quickstart** | Local Stellar network (with RPC) for development and CI tests. | v2 |
| **Stellar Lab** | Inspecting transactions, accounts and contract data during development. | v2 |
| **Friendbot** | Funding testnet accounts. | v2 |
| **Stellar Expert / StellarChain explorers** | Public links to every task's on-chain transactions. | v2 |

---

## Roadmap: v1 → v2 → v3

### v1: UI prototype ✅ (current)
- Player/Watcher roles, register/login, dashboards, leaderboards, search
- Simulated wallet, tips and task escrow flow
- Real video upload and profile photo (stored in the browser)
- Safety filter for tasks

### v2: Stellar testnet integration (next)
**Goal:** every tip and task moves real testnet XLM, settled by a Soroban contract.

- [ ] `surge_escrow` Soroban contract (Rust): create, accept, decline, cancel, submit proof, approve, dispute, resolve, expire
- [ ] Contract unit tests (all state transitions + rejected cases)
- [ ] Deploy to **testnet** with Stellar CLI; publish contract ID
- [ ] Rewards locked/released through the **native XLM Stellar Asset Contract**
- [ ] **SEP-10** sign-in with Freighter / Stellar Wallets Kit
- [ ] Real XLM **tips** as Stellar payments
- [ ] **Stellar RPC** integration: simulate → sign → submit → confirm
- [ ] **Event indexer** using `getEvents` for live task status and "My tasks"
- [ ] Generated **TypeScript bindings** for the contract
- [ ] Publish **`stellar.toml` (SEP-1)**
- [ ] Backend for accounts, videos and live streams (replaces browser storage)

### v3: Mainnet-ready & seamless onboarding
**Goal:** anyone can join with a fingerprint, earn, and cash out locally.

- [ ] **Passkey smart wallets** (secp256r1) + **SEP-45** sign-in, so no seed phrases are needed
- [ ] **Fee sponsorship** and **sponsored reserves** so new users need no XLM to start
- [ ] **SEP-24 / SEP-6 cash-out** to local money through Stellar anchors, with **SEP-38** quotes and **SEP-12** KYC
- [ ] **SEP-41** multi-asset rewards (USDC, SURGE token)
- [ ] **Reflector oracle** for fiat-priced rewards
- [ ] **Reputation contract** and on-chain leaderboard
- [ ] Moderation dashboard for disputes and reports
- [ ] Security review / audit of contracts, then **mainnet** launch

---

## Safety rules

SURGE is built around safe missions. Unlike "dare" apps, it doesn't reward risk.

- Tasks must be **safe, legal and respectful**; the watcher confirms this before funds are locked.
- Dangerous wording (e.g. roofs, fire, fights, drugs, traffic) is **blocked automatically**.
- Players can **decline any task**; declining refunds the watcher in full.
- Every task can be **reported**; disputed tasks go to a moderator.
- Accounts are **18+ only**.
- In v2+, proofs are stored off-chain and only their **hash** goes on-chain, so personal media isn't published to the blockchain.

---

## Project structure

```
Surge/
├── index.html              # page structure (views: home, auth, player, watcher, modals)
├── styles.css              # all styling
├── app.js                  # app logic: accounts, dashboards, wallet, tips, tasks/escrow, uploads
├── logo.svg / logo.png     # SURGE icon
├── logo-wordmark.svg/.png  # icon + SURGE wordmark (for dark backgrounds)
├── logo-wordmark-dark.svg/.png  # wordmark for light backgrounds
└── README.md
```

Planned for v2:

```
contracts/
└── surge_escrow/
    ├── Cargo.toml
    └── src/
        ├── lib.rs          # contract
        └── test.rs         # unit tests
```

---

## Contributing

Issues and pull requests are welcome. For contract changes, please include tests for every new state transition.

---

<p align="center"><sub>SURGE · Complete missions. Earn rewards. Built on Stellar.</sub></p>
