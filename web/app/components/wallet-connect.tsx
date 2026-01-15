"use client";

import { useAccount, useChainId, useDisconnect } from "wagmi";
import { CHAIN_NAMES, SEPOLIA } from "../config/contract";
import { useEffect, useState, useRef } from "react";

interface EthereumProvider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
}

declare global {
  interface Window {
    ethereum?: EthereumProvider;
  }
}

export function WalletConnect() {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const [mounted, setMounted] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const { disconnect } = useDisconnect();

  // Log wallet state only when it changes to avoid flooding console during polling
  const prevRef = useRef({ isConnected, chainId, address });
  useEffect(() => {
    const prev = prevRef.current;
    if (prev.isConnected !== isConnected || prev.chainId !== chainId || prev.address !== address) {
      console.log(`[Wallet] Connected: ${isConnected}, ChainID: ${chainId}, Address: ${address}`);
      prevRef.current = { isConnected, chainId, address };
    }
  }, [isConnected, chainId, address]);

  if (!mounted) return null;

  const isWrongNetwork = isConnected && chainId !== SEPOLIA.id;
  const chainName = CHAIN_NAMES[chainId] || `Chain ${chainId}`;

  const formatAddress = (addr: string) => `${addr.slice(0, 6)}...${addr.slice(-4)}`;

  const handleConnect = async () => {
    if (isConnecting) return; // already waiting for wallet

    setConnectError(null);

    if (typeof window === "undefined" || !window.ethereum) {
      setConnectError("No Ethereum provider found. Install MetaMask and try again.");
      return;
    }

    try {
      setIsConnecting(true);
      await window.ethereum.request({ method: "eth_requestAccounts" });
    } catch (err: any) {
      console.error("Failed to connect wallet:", err);
      if (err?.code === -32002) {
        setConnectError("Permission request already pending — please check your wallet and approve or reject the request.");
      } else {
        setConnectError(err?.message || String(err));
      }
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    try {
      await disconnect();
    } catch (error) {
      console.error("Failed to disconnect:", error);
    }
  };

  const buttonStyle = {
    padding: "10px 16px",
    borderRadius: "6px",
    border: "none",
    fontSize: "1rem",
    cursor: "pointer",
    fontWeight: "500",
  };

  const alertStyle = {
    padding: "12px 16px",
    borderRadius: "6px",
    marginTop: "12px",
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px" }}>
        {isConnected ? (
          <button
            style={{
              ...buttonStyle,
              backgroundColor: "#dc2626",
              color: "white",
            }}
            onClick={handleDisconnect}
            onMouseOver={(e) => (e.currentTarget.style.backgroundColor = "#b91c1c")}
            onMouseOut={(e) => (e.currentTarget.style.backgroundColor = "#dc2626")}
          >
            Disconnect
          </button>
        ) : (
          <button
            onClick={handleConnect}
            disabled={isConnecting}
            style={{
              ...buttonStyle,
              backgroundColor: isConnecting ? "#93c5fd" : "#2563eb",
              color: "white",
              cursor: isConnecting ? "not-allowed" : "pointer",
            }}
            onMouseOver={(e) => !isConnecting && (e.currentTarget.style.backgroundColor = "#1d4ed8")}
            onMouseOut={(e) => !isConnecting && (e.currentTarget.style.backgroundColor = "#2563eb")}
          >
            {isConnecting ? "Check your wallet..." : "Connect MetaMask"}
          </button>
        )}
        {isConnected && (
          <div style={{ fontSize: "0.875rem" }}>
            <div>
              <span style={{ color: "#4b5563" }}>Address:</span> {formatAddress(address || "")}
            </div>
            <div>
              <span style={{ color: "#4b5563" }}>Network:</span> {chainName} (ID: {chainId})
            </div>
          </div>
        )}
      </div>

      {connectError && (
        <div style={{
          ...alertStyle,
          backgroundColor: "#fef2f2",
          border: "1px solid #fecaca",
          color: "#b91c1c",
        }}>
          ⚠️ {connectError}
        </div>
      )}

      {isWrongNetwork && (
        <div style={{
          ...alertStyle,
          backgroundColor: "#fee2e2",
          border: "1px solid #fecaca",
          color: "#b91c1c",
        }}>
          ⚠️ Wrong network! Please switch to Sepolia (Chain ID: 11155111)
        </div>
      )}

      {isConnected && !isWrongNetwork && (
        <div style={{
          ...alertStyle,
          backgroundColor: "#dcfce7",
          border: "1px solid #bbf7d0",
          color: "#166534",
        }}>
          ✓ Connected to {chainName}
        </div>
      )}

      {!isConnected && (
        <div style={{
          ...alertStyle,
          backgroundColor: "#dbeafe",
          border: "1px solid #bfdbfe",
          color: "#1e40af",
        }}>
          Connect your wallet to continue
        </div>
      )}
    </div>
  );
}
