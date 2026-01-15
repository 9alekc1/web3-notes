# Web3 Notes

A Web3 application for managing private notes with wallet authentication, NFT-based access control, and paid subscriptions with API keys.

## Business Logic

### Identity and sessions
- Users authenticate by signing a SIWE message with their wallet.
- The backend verifies the signature and issues an HTTP-only session cookie.
- All user ownership is derived from the session wallet address.

### Access Pass (token gate)
- Notes are gated by ownership of the Access Pass NFT.
- A request is allowed only if the user is authenticated and `balanceOf(address) > 0` on Sepolia.
- Gating is enforced on the backend.

### Notes (off-chain data)
- Notes are stored off-chain in the backend database.
- Notes are isolated per wallet; users can only read/update/delete their own notes.
- Ownership is never taken from the client; it is derived from the session address.

### Subscription (on-chain)
- Users can pay ETH on-chain to subscribe.
- The subscription contract stores `paidUntil[address]`.
- Renewal extends from `max(paidUntil, now)` by a fixed period.
- Subscription gates premium endpoints; notes still require the Access Pass.

### API keys (SaaS access)
- Subscribed users can create a single active API key (rotation replaces the old one).
- Keys are bearer tokens used via `Authorization: Bearer <key>`.
- Only hashes are stored; plaintext is shown once at creation.
- API-key requests still require an active subscription.
- Usage is logged per request (endpoint, method, status, timestamp).

## User Flows

### Web app
1. Connect wallet.
2. Sign in with SIWE.
3. Mint Access Pass if needed.
4. Create, list, update, and delete notes.
5. Subscribe on-chain to unlock premium features.
6. Generate/rotate API key for machine access.

### API key access
1. Call `POST /apikeys` (session + subscription) to create a key.
2. Use `Authorization: Bearer <key>` on premium API endpoints.
3. Premium endpoints return 403 if the subscription is inactive.

## Access Rules (Backend)
- 401: not authenticated (missing/invalid session or API key).
- 403: authenticated but not authorized (no Access Pass or no subscription).
- 404: resource missing or not owned by the caller.
- 400: validation errors.

## Project Structure

- `contracts/` - Solidity smart contracts (Foundry)
- `api/` - Backend API (Node.js + TypeScript)
- `web/` - Frontend web app (Next.js + TypeScript)

## Tech Stack

- Frontend: Next.js (App Router) + wagmi + viem + SIWE
- Backend: Node.js (Express) + SIWE verification + ethers
- DB: lowdb (JSON file) for dev
- Chain: Sepolia
- Contracts: Solidity + Foundry

## Getting Started

### Prerequisites

- Node.js 18.17.0 or higher
- npm
- Foundry (for contracts)

### Installation

```bash
# Install dependencies for API and Web
npm install

# Install Foundry dependencies (after Foundry is installed)
cd contracts
forge install foundry-rs/forge-std
forge install OpenZeppelin/openzeppelin-contracts
cd ..
```

### Running the Project

```bash
# Run contracts tests
npm run contracts:test

# Run API (development)
npm run api:dev

# Run Web app (development)
npm run web:dev
```

## API Reference

### Endpoints

- `GET /health` - Health check endpoint
- `GET /auth/nonce` - Generate a fresh nonce (optional `?address=0x...`)
- `POST /auth/verify` - Verify SIWE message + signature; sets session cookie
- `POST /auth/logout` - Revoke session and clear cookie
- `GET /auth/me` - Returns `{ address }` when authenticated (401 otherwise)

Notes (auth + token gate):
- `POST /notes`
- `GET /notes`
- `GET /notes/:id`
- `PUT /notes/:id`
- `DELETE /notes/:id`

Subscription:
- `GET /subscription/status` - Subscription status (auth)
- `GET /premium/notes-export` - Premium export (auth + subscription)

API keys:
- `POST /apikeys` - Create/rotate API key (auth + subscription)
- `GET /apikeys` - List API keys (auth + subscription)
- `POST /apikeys/revoke` - Revoke API key(s) (auth + subscription)
- `GET /api/v1/premium/notes` - Premium notes (API key + subscription)

API key auth:
- Header: `Authorization: Bearer <key>`
- Plaintext key is returned only once on creation

### Env vars (API)

- `WEB_ORIGIN` (default `http://localhost:3000`)
- `AUTH_DOMAIN` (default `localhost:3000`)
- `AUTH_URI` (default `http://localhost:3000`)
- `ALLOWED_CHAIN_IDS` (default `11155111`)
- `DB_PATH` (default `./data.json`)
- `RPC_URL` (required for chain reads)
- `ACCESS_PASS_ADDRESS` (required for token gate checks)
- `TOKEN_GATE_TTL_SECONDS` (default `60`)
- `SUBSCRIPTION_ADDRESS` (required for subscription checks)
- `SUBSCRIPTION_TTL_SECONDS` (default `60`)
- `SUBSCRIPTION_CHAIN_ID` (default `11155111`)

## Web App Reference

- `/` - Home page
- `/health` - Health check page

## Contracts Reference

### Build

```bash
forge build
```

### Test

```bash
forge test
```

### Deploy to Sepolia

1. Create `.env` in `contracts/` from `.env.example`.
2. Set:
   - `PRIVATE_KEY` (without 0x prefix)
   - `SEPOLIA_RPC_URL`
   - `ETHERSCAN_API_KEY`
   - `SUBSCRIPTION_PRICE_WEI`
   - `SUBSCRIPTION_OWNER` (optional)
3. Deploy Access Pass:
   ```bash
   forge script script/DeployAccessPass.s.sol:DeployAccessPass --rpc-url $SEPOLIA_RPC_URL --broadcast --verify -vvvv
   ```
4. Deploy Subscription:
   ```bash
   forge script script/DeploySubscription.s.sol:DeploySubscription --rpc-url $SEPOLIA_RPC_URL --broadcast --verify -vvvv
   ```
5. Mint Access Pass:
   ```bash
   forge script script/MintAccessPass.s.sol:MintAccessPass --rpc-url $SEPOLIA_RPC_URL --broadcast -vvvv
   ```

### Verify Contract

```bash
forge verify-contract <CONTRACT_ADDRESS> src/AccessPass.sol:AccessPass --chain sepolia --etherscan-api-key $ETHERSCAN_API_KEY
```
