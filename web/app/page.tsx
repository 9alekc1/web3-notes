"use client";

import { useEffect, useState } from "react";
import { useAccount, useChainId } from "wagmi";
import { WalletConnect } from "./components/wallet-connect";
import { AuthStatus } from "./components/auth";
import { GatingStatus } from "./components/gating-status";
import { MintButton } from "./components/mint-button";
import { NotesApp } from "./components/notes-app";
import { SubscriptionPanel } from "./components/subscription-panel";
import { ApiKeysPanel } from "./components/api-keys";
import { SEPOLIA } from "./config/contract";

const styles = {
  main: {
    minHeight: "100vh",
    backgroundImage: "linear-gradient(to bottom right, #eff6ff, #e0e7ff)",
    padding: "32px",
  },
  container: {
    maxWidth: "672px",
    margin: "0 auto",
  },
  header: {
    marginBottom: "32px",
  },
  title: {
    fontSize: "2.25rem",
    fontWeight: "bold",
    color: "#111827",
    marginBottom: "8px",
  },
  subtitle: {
    color: "#4b5563",
  },
  card: {
    backgroundColor: "white",
    borderRadius: "8px",
    boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1)",
    padding: "32px",
    marginBottom: "24px",
  },
  section: {
    marginBottom: "24px",
  },
  sectionTitle: {
    fontSize: "1.25rem",
    fontWeight: "600",
    color: "#111827",
    marginBottom: "16px",
  },
  divider: {
    borderTop: "1px solid #e5e7eb",
    paddingTop: "24px",
    marginTop: "24px",
  },
  infoBox: {
    backgroundColor: "#f3f4f6",
    padding: "16px",
    borderRadius: "6px",
    fontSize: "0.75rem",
    fontFamily: "monospace",
    color: "#374151",
  },
} as const;

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const { isConnected } = useAccount();
  const chainId = useChainId();
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleMintSuccess = () => {
    setRefreshKey((prev) => prev + 1);
  };

  const isRightNetwork = isConnected && chainId === SEPOLIA.id;

  if (!mounted) {
    return <main style={styles.main}>Loading...</main>;
  }

  return (
    <main style={styles.main}>
      <div style={styles.container}>
        {/* Header */}
        <div style={styles.header}>
          <h1 style={styles.title}>Web3 Notes</h1>
          <p style={styles.subtitle}>Access Pass NFT • Powered by Sepolia Testnet</p>
        </div>

        {/* Main Card */}
        <div style={styles.card}>
          {/* Wallet Connection Section */}
          <section style={styles.section}>
            <h2 style={styles.sectionTitle}>Step 1: Connect Wallet</h2>
            <WalletConnect />
            <div style={{ marginTop: 16 }}>
              {/* SIWE authentication */}
              <AuthStatus />
            </div>
          </section>

          {isConnected && (
            <>
              {/* Access Status Section */}
              <section style={{ ...styles.section, ...styles.divider }}>
                <h2 style={styles.sectionTitle}>Step 2: Check Access</h2>
                <GatingStatus key={refreshKey} refreshKey={refreshKey} />
              </section>

              {/* Mint Section */}
              {isRightNetwork && (
                <section style={{ ...styles.section, ...styles.divider }}>
                  <h2 style={styles.sectionTitle}>Step 3: Mint Access Pass</h2>
                  <div style={{ 
                    backgroundColor: "#f0f9ff",
                    border: "1px solid #93c5fd",
                    borderRadius: "6px",
                    padding: "16px"
                  }}>
                    <p style={{ color: "#075985", marginBottom: "16px" }}>
                      Free to mint. One per wallet. Completely on-chain.
                    </p>
                    <MintButton onSuccess={handleMintSuccess} />
                  </div>
                </section>
              )}

              <section style={{ ...styles.section, ...styles.divider }}>
                <h2 style={styles.sectionTitle}>Step 4: Notes</h2>
                <NotesApp />
              </section>

              <section style={{ ...styles.section, ...styles.divider }}>
                <h2 style={styles.sectionTitle}>Step 5: Subscription</h2>
                <SubscriptionPanel />
              </section>

              <section style={{ ...styles.section, ...styles.divider }}>
                <h2 style={styles.sectionTitle}>Step 6: API Keys</h2>
                <ApiKeysPanel />
              </section>
            </>
          )}

          {/* Info Section */}
          <section style={styles.divider}>
            <h3 style={{ fontSize: "0.875rem", fontWeight: "600", marginBottom: "8px" }}>
              📋 Debug Info
            </h3>
            <div style={styles.infoBox}>
              <p>Contract: 0x770b6e7e755597368325203CA96ebd6AA15d7713</p>
              <p>Network: Sepolia (11155111)</p>
              <p>Status: {isConnected ? "Connected" : "Not connected"}</p>
              {isConnected && <p>Chain ID: {chainId}</p>}
              <p style={{ color: "#9ca3af" }}>Check console for tx hashes and balance logs</p>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}


