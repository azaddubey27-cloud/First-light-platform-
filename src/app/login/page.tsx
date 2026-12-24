'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/browser';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    const supabase = createClient();

    if (mode === 'signup') {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/admin` },
      });
      setBusy(false);
      if (error) return setMessage(error.message);
      if (data.session) window.location.assign('/admin');
      else setMessage('Check your email and confirm your account before signing in. New accounts start with reader access; an administrator must grant newsroom access.');
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) setMessage(error.message);
    else window.location.assign('/admin');
  }

  return (
    <main className="login">
      <h1>First Light Newsroom</h1>
      <p>{mode === 'login' ? 'Sign in to manage editorial publishing.' : 'Create your First Light account.'}</p>
      <form onSubmit={submit}>
        <label>Email<input type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} /></label>
        <label>Password<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={8} required value={password} onChange={event => setPassword(event.target.value)} /></label>
        <button disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
        <p role="status">{message}</p>
      </form>
      <button type="button" className="text-button" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setMessage(''); }}>
        {mode === 'login' ? 'Need an account? Sign up' : 'Already registered? Sign in'}
      </button>
    </main>
  );
}
