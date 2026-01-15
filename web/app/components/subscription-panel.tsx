"use client";

import { useEffect, useState } from "react";
import { useAccount, useChainId, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { formatEther } from "viem";
import { SUBSCRIPTION_ADDRESS, SEPOLIA } from "../config/contract";
import { SUBSCRIPTION_ABI } from "../config/abi";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

type Status = {
  paidUntil: number;
  isActive: boolean;
  chainId: number;
  pricePerPeriod: string;
};

type LoadState = "idle" | "loading" | "ready" | "unauth" | "error";

export function SubscriptionPanel() {
  const { isConnected } = useAccount();
  const chainId = useChainId();
  const [state, setState] = useState<LoadState>("idle");
  const [status, setStatus] = useState<Status | null>(null);

  const { writeContract, data: txHash, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash: txHash });

  async function fetchStatus() {
    setState("loading");
    try {
      const res = await fetch(`${API_BASE}/subscription/status`, { credentials: "include" });
      if (res.status === 401) {
        setState("unauth");
        return;
      }
      if (!res.ok) {
        setState("error");
        return;
      }
      const data = await res.json();
      setStatus(data);
      setState("ready");
    } catch (err) {
      console.error("Subscription status failed", err);
      setState("error");
    }
  }

  useEffect(() => {
    fetchStatus();
  }, []);

  useEffect(() => {
    if (isSuccess) fetchStatus();
  }, [isSuccess]);

  const priceWei = status?.pricePerPeriod;
  const canPay = isConnected && chainId === SEPOLIA.id && priceWei && SUBSCRIPTION_ADDRESS !== "0x0000000000000000000000000000000000000000";

  const handleSubscribe = () => {
    if (!priceWei) return;
    writeContract({
      address: SUBSCRIPTION_ADDRESS,
      abi: SUBSCRIPTION_ABI,
      functionName: "subscribe",
      args: [],
      value: BigInt(priceWei),
    });
  };

  const paidUntilDate = status?.paidUntil ? new Date(status.paidUntil * 1000) : null;

  if (state === "unauth") {
    return <div style={{ color: "#374151" }}>Sign in to see subscription status.</div>;
  }

  if (state === "error") {
    return <div style={{ color: "#b91c1c" }}>Failed to load subscription status.</div>;
  }

  if (state === "loading" || state === "idle") {
    return <div>Loading subscription status...</div>;
  }

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontWeight: 600 }}>Subscription</div>
          <div style={{ color: "#6b7280", fontSize: "0.9rem" }}>
            {status?.isActive
              ? `Active until ${paidUntilDate?.toLocaleString()}`
              : "Not subscribed"}
          </div>
        </div>
        <div style={{ textAlign: "right", fontSize: "0.9rem", color: "#6b7280" }}>
          {priceWei ? `Price: ${formatEther(BigInt(priceWei))} ETH` : "Price unavailable"}
        </div>
      </div>

      <button
        onClick={handleSubscribe}
        disabled={!canPay || isPending || isConfirming}
        style={{
          padding: "8px 12px",
          borderRadius: 6,
          border: "none",
          background: canPay ? "#111827" : "#d1d5db",
          color: canPay ? "white" : "#6b7280",
          cursor: canPay ? "pointer" : "not-allowed",
        }}
      >
        {isPending
          ? "Signing transaction..."
          : isConfirming
          ? "Confirming on chain..."
          : status?.isActive
          ? "Renew subscription"
          : "Subscribe"}
      </button>

      {!isConnected && <div style={{ color: "#6b7280", fontSize: "0.9rem" }}>Connect your wallet to subscribe.</div>}
      {isConnected && chainId !== SEPOLIA.id && (
        <div style={{ color: "#6b7280", fontSize: "0.9rem" }}>Switch to Sepolia to subscribe.</div>
      )}
      {SUBSCRIPTION_ADDRESS === "0x0000000000000000000000000000000000000000" && (
        <div style={{ color: "#6b7280", fontSize: "0.9rem" }}>Set the subscription contract address.</div>
      )}
    </div>
  );
}
