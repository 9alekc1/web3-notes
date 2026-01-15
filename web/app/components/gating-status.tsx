"use client";

import { useAccount, useChainId, useReadContract } from "wagmi";
import { CONTRACT_ADDRESS, SEPOLIA } from "../config/contract";
import { ACCESS_PASS_ABI } from "../config/abi";
import { useEffect, useState, useRef } from "react";

export function GatingStatus({ refreshKey }: { refreshKey?: number }) {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const [mounted, setMounted] = useState(false);
  const lastBalanceRef = useRef<bigint | undefined>(undefined);

  useEffect(() => {
    setMounted(true);
  }, []);

  const { data: balance, isLoading } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: ACCESS_PASS_ABI,
    functionName: "balanceOf",
    args: [address!],
    query: {
      enabled: isConnected && chainId === SEPOLIA.id && !!address,
    },
  });


  if (!mounted) return null;

  if (!isConnected || chainId !== SEPOLIA.id) {
    return (
      <div style={{
        backgroundColor: "#f3f4f6",
        border: "1px solid #d1d5db",
        color: "#374151",
        padding: "12px 16px",
        borderRadius: "6px",
      }}>
        {!isConnected ? "Connect your wallet" : "Switch to Sepolia"} to check access status
      </div>
    );
  }

  if (isLoading) {
    return (
      <div style={{
        backgroundColor: "#dbeafe",
        border: "1px solid #bfdbfe",
        color: "#1e40af",
        padding: "12px 16px",
        borderRadius: "6px",
      }}>
        Loading access status...
      </div>
    );
  }

  const effectiveBalance = balance;
  const hasAccess = effectiveBalance !== undefined && effectiveBalance > 0n;

  // Log balance only when it changes
  if (effectiveBalance !== undefined) {
    const bStr = effectiveBalance.toString();
    if (lastBalanceRef.current?.toString() !== bStr) {
      lastBalanceRef.current = BigInt(bStr);
      console.log(`[Access Pass] balanceOf(${address}):`, bStr);
    }
  }

  return (
    <div>
      {hasAccess ? (
        <div style={{
          backgroundColor: "#dcfce7",
          border: "1px solid #bbf7d0",
          color: "#166534",
          padding: "12px 16px",
          borderRadius: "6px",
        }}>
          ✓ Access granted! You have {effectiveBalance!.toString()} Access Pass{Number(effectiveBalance) !== 1 ? "es" : ""}
        </div>
      ) : (
        <div style={{
          backgroundColor: "#fed7aa",
          border: "1px solid #fdba74",
          color: "#92400e",
          padding: "12px 16px",
          borderRadius: "6px",
        }}>
          You do not have access. Mint an Access Pass to unlock.
        </div>
      )}
    </div>
  );
}
