import { Contract, JsonRpcProvider, getAddress } from 'ethers';

const SUBSCRIPTION_ADDRESS = process.env.SUBSCRIPTION_ADDRESS || '';
const RPC_URL = process.env.RPC_URL || '';
const SUBSCRIPTION_TTL_SECONDS = Number(process.env.SUBSCRIPTION_TTL_SECONDS || '60');
const SUBSCRIPTION_CHAIN_ID = Number(process.env.SUBSCRIPTION_CHAIN_ID || '11155111');

const SUBSCRIPTION_ABI = [
  'function paidUntil(address owner) view returns (uint256)',
  'function pricePerPeriod() view returns (uint256)',
];

let provider: JsonRpcProvider | null = null;
let contract: Contract | null = null;
const statusCache = new Map<string, { expiresAt: number; paidUntil: number; isActive: boolean }>();
let priceCache: { expiresAt: number; priceWei: string } | null = null;

function getContract() {
  if (!SUBSCRIPTION_ADDRESS || !RPC_URL) return null;
  if (!provider) provider = new JsonRpcProvider(RPC_URL);
  if (!contract) contract = new Contract(SUBSCRIPTION_ADDRESS, SUBSCRIPTION_ABI, provider);
  return contract;
}

export async function getSubscriptionStatus(address: string) {
  const contractInstance = getContract();
  if (!contractInstance) throw new Error('Subscription unavailable');

  const cacheKey = address.toLowerCase();
  const cached = statusCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached;
  }

  const checksum = getAddress(address);
  const paidUntilBn = await contractInstance.paidUntil(checksum);
  const paidUntil = Number(paidUntilBn.toString());
  const nowSec = Math.floor(Date.now() / 1000);
  const isActive = paidUntil > nowSec;

  const entry = {
    expiresAt: Date.now() + SUBSCRIPTION_TTL_SECONDS * 1000,
    paidUntil,
    isActive,
  };
  statusCache.set(cacheKey, entry);
  return entry;
}

export async function getSubscriptionPriceWei() {
  const contractInstance = getContract();
  if (!contractInstance) throw new Error('Subscription unavailable');

  if (priceCache && priceCache.expiresAt > Date.now()) {
    return priceCache.priceWei;
  }

  const priceBn = await contractInstance.pricePerPeriod();
  const priceWei = priceBn.toString();
  priceCache = {
    expiresAt: Date.now() + SUBSCRIPTION_TTL_SECONDS * 1000,
    priceWei,
  };
  return priceWei;
}

export function getSubscriptionChainId() {
  return SUBSCRIPTION_CHAIN_ID;
}
