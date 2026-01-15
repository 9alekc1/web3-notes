"use client";

import { useAccount, useChainId, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { CONTRACT_ADDRESS, SEPOLIA } from "../config/contract";
import { ACCESS_PASS_ABI } from "../config/abi";
import { useState, useEffect, useRef } from "react";

interface MintButtonProps {
  onSuccess?: () => void;
}

export function MintButton({ onSuccess }: MintButtonProps) {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const { writeContract, isPending, data: txHash } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash: txHash,
  });

  const handleMint = () => {
    console.log("[Mint] Starting mint transaction...");
    writeContract({
      address: CONTRACT_ADDRESS,
      abi: ACCESS_PASS_ABI,
      functionName: "mint",
      args: [],
    });
  };

  // Ensure we only call onSuccess once per confirmed tx
  const confirmedRef = useRef(false);
  useEffect(() => {
    if (txHash === undefined) {
      confirmedRef.current = false;
      return;
    }
    if (isSuccess && !confirmedRef.current) {
      confirmedRef.current = true;
      console.log("[Mint] Transaction confirmed!", txHash);
      onSuccess?.();
    }
  }, [isSuccess, txHash, onSuccess]);

  if (!mounted) return null;

  const buttonStyle = {
    padding: "10px 16px",
    borderRadius: "6px",
    border: "none",
    fontSize: "1rem",
    cursor: "pointer",
    fontWeight: "500",
  };

  if (!isConnected || chainId !== SEPOLIA.id) {
    return (
      <button
        disabled
        style={{
          ...buttonStyle,
          backgroundColor: "#d1d5db",
          color: "#4b5563",
          cursor: "not-allowed",
        }}
      >
        Connect wallet on Sepolia to mint
      </button>
    );
  }

  if (isPending) {
    return (
      <button
        disabled
        style={{
          ...buttonStyle,
          backgroundColor: "#eab308",
          color: "white",
          cursor: "not-allowed",
        }}
      >
        Signing transaction...
      </button>
    );
  }

  if (isConfirming) {
    return (
      <button
        disabled
        style={{
          ...buttonStyle,
          backgroundColor: "#3b82f6",
          color: "white",
          cursor: "not-allowed",
        }}
      >
        Confirming on chain (tx: {txHash?.slice(0, 10)}...)
      </button>
    );
  }

  if (isSuccess) {
    return (
      <button
        disabled
        style={{
          ...buttonStyle,
          backgroundColor: "#22c55e",
          color: "white",
          cursor: "not-allowed",
        }}
      >
        ✓ Minted! Refreshing access...
      </button>
    );
  }

  return (
    <button
      onClick={handleMint}
      style={{
        ...buttonStyle,
        backgroundColor: "#2563eb",
        color: "white",
      }}
      onMouseOver={(e) => (e.currentTarget.style.backgroundColor = "#1d4ed8")}
      onMouseOut={(e) => (e.currentTarget.style.backgroundColor = "#2563eb")}
    >
      Mint Access Pass
    </button>
  );
}
