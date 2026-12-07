'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/format';

export function Login() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/api/admin/login', { method: 'POST', body: { password } });
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col justify-center px-6">
      <form onSubmit={submit} className="mx-auto w-full max-w-[360px]">
        <p className="text-xs uppercase tracking-[.14em] text-muted">Kitchen &amp; delivery</p>
        <h1 className="mb-8 mt-1 font-serif text-5xl font-medium tracking-[-.02em]">
          Rome<span className="ml-1 inline-block size-2 rounded-full bg-mustard" />
        </h1>
        <label className="mb-4 block">
          <span className="label">Password</span>
          <input className="input" type="password" autoFocus autoComplete="current-password"
            value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="-mt-1 mb-4 text-sm text-red">{error}</p>}
        <button className="btn btn-ink w-full" disabled={busy || !password}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </main>
  );
}
