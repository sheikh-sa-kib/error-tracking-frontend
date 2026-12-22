'use client';

import React, { useState } from 'react';
import { Glyph } from '@/components/Glyph';

export default function SignInPage() {
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const res = await fetch(mode === 'in' ? '/api/auth/login' : '/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))),
    }).catch(() => null);
    if (!res?.ok) {
      const data = await res?.json().catch(() => null);
      setError(data?.error ?? 'Could not reach the server. Try again.');
      setPending(false);
      return;
    }
    // Same-origin paths only, so ?next= cannot redirect off-site
    const next = new URLSearchParams(window.location.search).get('next');
    window.location.assign(next && /^\/(?![/\\])/.test(next) ? next : '/');
  }

  return (
    <div className="signin">
      <div className="pitch">
        <span className="brand">
          <Glyph hash="fingerprint" level="error" size={24} />
          <span>Fingerprint</span>
        </span>
        <p>A thousand crashes, one issue. Errors are grouped by what broke, not by how often.</p>
        <ul aria-hidden="true">
          <li><Glyph hash="a41f9c0b7e2d" level="error" size={32} /><span>TypeError in payOrder</span><b>1,204</b></li>
          <li><Glyph hash="7c2e85d1f09a" level="warning" size={32} /><span>Slow response from search</span><b>87</b></li>
          <li><Glyph hash="e90b3a66c415" level="fatal" size={32} /><span>Out of memory in export</span><b>3</b></li>
        </ul>
      </div>

      <form onSubmit={handleSubmit}>
        <h1>{mode === 'in' ? 'Sign in' : 'Create your account'}</h1>
        {error && <p role="alert" className="form-error">{error}</p>}
        {mode === 'up' && (
          <label>
            Name
            <input name="name" required maxLength={80} autoComplete="name" />
          </label>
        )}
        <label>
          Email
          <input name="email" type="email" required autoComplete="email" />
        </label>
        <label>
          Password
          <input name="password" type="password" required minLength={mode === 'up' ? 8 : undefined} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} />
        </label>
        <button type="submit" className="btn-primary" disabled={pending}>
          {pending ? 'Working…' : mode === 'in' ? 'Sign in' : 'Create account'}
        </button>
        <p className="switch">
          {mode === 'in' ? 'No account? ' : 'Have an account? '}
          <button type="button" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setError(null); }}>
            {mode === 'in' ? 'Create one' : 'Sign in'}
          </button>
        </p>
      </form>
    </div>
  );
}
