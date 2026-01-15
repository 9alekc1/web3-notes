import { RequestHandler } from 'express';
import { Contract, JsonRpcProvider, getAddress } from 'ethers';

const ACCESS_PASS_ADDRESS = process.env.ACCESS_PASS_ADDRESS || '';
const RPC_URL = process.env.RPC_URL || '';
const TOKEN_GATE_TTL_SECONDS = Number(process.env.TOKEN_GATE_TTL_SECONDS || '60');

const ACCESS_PASS_ABI = ['function balanceOf(address owner) view returns (uint256)'];

let provider: JsonRpcProvider | null = null;
let contract: Contract | null = null;

const cache = new Map<string, { expiresAt: number; hasAccess: boolean }>();

function getContract() {
  if (!ACCESS_PASS_ADDRESS || !RPC_URL) return null;
  if (!provider) provider = new JsonRpcProvider(RPC_URL);
  if (!contract) contract = new Contract(ACCESS_PASS_ADDRESS, ACCESS_PASS_ABI, provider);
  return contract;
}

export const tokenGateGuard: RequestHandler = async (req, res, next) => {
  try {
    const address = (req as any).user?.address;
    if (!address) return res.status(401).json({ error: 'Not authenticated' });

    const contractInstance = getContract();
    if (!contractInstance) {
      return res.status(503).json({ error: 'Token gate unavailable' });
    }

    const cacheKey = address.toLowerCase();
    const cached = cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      console.log('[TokenGate] cache hit', cacheKey);
      if (!cached.hasAccess) return res.status(403).json({ error: 'Access Pass required' });
      return next();
    }

    const checksumAddress = getAddress(address);
    const balance = await contractInstance.balanceOf(checksumAddress);
    const hasAccess = BigInt(balance.toString()) > 0n;

    cache.set(cacheKey, {
      expiresAt: Date.now() + TOKEN_GATE_TTL_SECONDS * 1000,
      hasAccess,
    });

    if (!hasAccess) return res.status(403).json({ error: 'Access Pass required' });
    return next();
  } catch (err) {
    console.error('Token gate error', err);
    return res.status(503).json({ error: 'Token gate unavailable' });
  }
};
