"use client";

import { useEffect, useState } from "react";
import { useAccount } from "wagmi";
import { SiweMessage } from 'siwe';

export function AuthStatus() {
  const { address, isConnected } = useAccount();
  const [sessionAddress, setSessionAddress] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    checkSession();
  }, []);

  async function checkSession() {
    try {
      const res = await fetch((process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001') + '/auth/me', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setSessionAddress(data.address);
      } else {
        setSessionAddress(null);
      }
    } catch (err: any) {
      console.error('Failed to fetch session', err);
    }
  }

  const handleSignIn = async () => {
    setError(null);
    if (!isConnected || !address) {
      setError('Connect your wallet first');
      return;
    }

    try {
      setLoading(true);
      // 1) get nonce
      const nonceRes = await fetch((process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001') + '/auth/nonce?address=' + address);
      const nonceBody = await nonceRes.json();
      const nonce = nonceBody.nonce;

      // 2) construct SIWE message
      const domain = window.location.host;
      const uri = window.location.origin;
      const siweMessage = new SiweMessage({
        domain,
        address,
        statement: 'Sign in to Web3 Notes',
        uri,
        version: '1',
        chainId: 11155111,
        nonce,
      });
      const message = siweMessage.toMessage();

      // 3) sign message
      if (!window.ethereum) throw new Error('No ethereum provider');
      const signature = await (window.ethereum as any).request({ method: 'personal_sign', params: [message, address] });

      // 4) send to backend to verify and create session
      const verifyRes = await fetch((process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001') + '/auth/verify', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, signature }),
      });

      if (!verifyRes.ok) {
        const err = await verifyRes.json().catch(() => ({}));
        throw new Error(err?.error ?? 'Failed to verify');
      }

      // 5) refresh session info
      await checkSession();
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch((process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001') + '/auth/logout', {
        method: 'POST', credentials: 'include'
      });
      setSessionAddress(null);
    } catch (err) {
      console.error('Logout failed', err);
    }
  };

  return (
    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
      {sessionAddress ? (
        <>
          <div style={{ fontSize: '0.9rem' }}>Logged in as <code>{sessionAddress}</code></div>
          <button onClick={handleLogout} style={{ padding: '8px 12px', borderRadius: 6, background: '#ef4444', color: 'white', border: 'none' }}>Sign out</button>
        </>
      ) : (
        <>
          <button onClick={handleSignIn} disabled={loading} style={{ padding: '8px 12px', borderRadius: 6, background: '#2563eb', color: 'white', border: 'none' }}>{loading ? 'Signing...' : 'Sign in'}</button>
          <div style={{ fontSize: '0.9rem', color: '#6b7280' }}>{isConnected ? 'Sign in to bind your wallet to a session' : 'Connect wallet to sign in'}</div>
        </>
      )}
      {error && <div style={{ color: '#b91c1c' }}>{error}</div>}
    </div>
  );
}
