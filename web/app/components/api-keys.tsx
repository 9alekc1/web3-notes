"use client";

import { useEffect, useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

type ApiKeyMeta = {
  id: string;
  name: string | null;
  keyLast4: string;
  createdAt: number;
  lastUsedAt: number | null;
  revokedAt: number | null;
};

type LoadState = "idle" | "loading" | "ready" | "unauth" | "forbidden" | "error";

export function ApiKeysPanel() {
  const [state, setState] = useState<LoadState>("idle");
  const [keys, setKeys] = useState<ApiKeyMeta[]>([]);
  const [newKey, setNewKey] = useState<string | null>(null);
  const [name, setName] = useState("");

  async function fetchKeys() {
    setState("loading");
    try {
      const res = await fetch(`${API_BASE}/apikeys`, { credentials: "include" });
      if (res.status === 401) return setState("unauth");
      if (res.status === 403) return setState("forbidden");
      if (!res.ok) return setState("error");
      const data = await res.json();
      setKeys(data.keys || []);
      setState("ready");
    } catch (err) {
      console.error("Failed to fetch keys", err);
      setState("error");
    }
  }

  useEffect(() => {
    fetchKeys();
  }, []);

  async function handleCreate() {
    try {
      const res = await fetch(`${API_BASE}/apikeys`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name || null }),
      });
      if (res.status === 401) return setState("unauth");
      if (res.status === 403) return setState("forbidden");
      if (!res.ok) return setState("error");
      const data = await res.json();
      setNewKey(data.apiKey);
      setName("");
      await fetchKeys();
    } catch (err) {
      console.error("Create key failed", err);
      setState("error");
    }
  }

  async function handleRevoke(id: string) {
    try {
      const res = await fetch(`${API_BASE}/apikeys/revoke`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) return setState("error");
      await fetchKeys();
    } catch (err) {
      console.error("Revoke key failed", err);
      setState("error");
    }
  }

  if (state === "unauth") {
    return <div style={{ color: "#374151" }}>Sign in to manage API keys.</div>;
  }

  if (state === "forbidden") {
    return <div style={{ color: "#92400e" }}>Subscription required to create API keys.</div>;
  }

  if (state === "error") {
    return <div style={{ color: "#b91c1c" }}>Failed to load API keys.</div>;
  }

  if (state === "loading" || state === "idle") {
    return <div>Loading API keys...</div>;
  }

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div style={{ display: "grid", gap: 8 }}>
        <div style={{ fontWeight: 600 }}>Create / rotate key</div>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Label (optional)"
          style={{ padding: "8px 10px", borderRadius: 6, border: "1px solid #d1d5db" }}
        />
        <button
          onClick={handleCreate}
          style={{ padding: "8px 12px", borderRadius: 6, border: "none", background: "#111827", color: "white" }}
        >
          Generate API key
        </button>
      </div>

      {newKey && (
        <div style={{ background: "#fef3c7", border: "1px solid #f59e0b", borderRadius: 6, padding: 12 }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Copy this key now</div>
          <div style={{ fontFamily: "monospace", fontSize: "0.9rem", wordBreak: "break-all" }}>{newKey}</div>
          <div style={{ fontSize: "0.8rem", color: "#92400e" }}>You will not see it again.</div>
          <button
            onClick={() => setNewKey(null)}
            style={{ marginTop: 8, padding: "6px 10px", borderRadius: 6, border: "1px solid #d1d5db", background: "white" }}
          >
            Dismiss
          </button>
        </div>
      )}

      <div style={{ display: "grid", gap: 8 }}>
        <div style={{ fontWeight: 600 }}>Your keys</div>
        {keys.length === 0 ? (
          <div style={{ color: "#6b7280" }}>No keys yet.</div>
        ) : (
          keys.map((key) => (
            <div
              key={key.id}
              style={{
                border: "1px solid #e5e7eb",
                borderRadius: 6,
                padding: 10,
                display: "grid",
                gap: 6,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <div>
                  <div style={{ fontWeight: 600 }}>{key.name || "API key"}</div>
                  <div style={{ fontSize: "0.85rem", color: "#6b7280" }}>•••• {key.keyLast4}</div>
                </div>
                {!key.revokedAt && (
                  <button
                    onClick={() => handleRevoke(key.id)}
                    style={{ padding: "6px 10px", borderRadius: 6, border: "none", background: "#ef4444", color: "white" }}
                  >
                    Revoke
                  </button>
                )}
              </div>
              <div style={{ fontSize: "0.85rem", color: "#6b7280" }}>
                Created {new Date(key.createdAt).toLocaleString()}
              </div>
              {key.lastUsedAt && (
                <div style={{ fontSize: "0.85rem", color: "#6b7280" }}>
                  Last used {new Date(key.lastUsedAt).toLocaleString()}
                </div>
              )}
              {key.revokedAt && (
                <div style={{ fontSize: "0.85rem", color: "#b91c1c" }}>
                  Revoked {new Date(key.revokedAt).toLocaleString()}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
