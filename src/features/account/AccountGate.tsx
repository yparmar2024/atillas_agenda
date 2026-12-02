import { useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './client';
import '../../styles/account.css';

type Props = { children: (userId: string | null) => ReactNode };
export function AccountGate({ children }: Props) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(!!supabase);
  const [signingIn, setSigningIn] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (!supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);
  const client = supabase;
  if (!client)
    return (
      <>
        {children(null)}
        <div className="account-bar">
          Local-only mode: progress resets when this page closes.
        </div>
      </>
    );
  if (loading) return <main className="account-screen">Loading account…</main>;
  if (session)
    return (
      <>
        {children(session.user.id)}
        <div className="account-bar">
          Signed in as {session.user.email}{' '}
          <button
            onClick={() =>
              void client.auth.signOut({ scope: 'local' }).then(({ error }) => {
                if (error) setMessage(error.message);
              })
            }
          >
            Sign out
          </button>{' '}
          {message && <span role="alert">{message}</span>}
        </div>
      </>
    );
  return (
    <main className="account-screen">
      <h1>Attila’s Agenda</h1>
      <p>Sign in with the demo account to access the shared workspace.</p>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          const credentials = new FormData(event.currentTarget);
          setMessage('');
          setSigningIn(true);
          try {
            const { error } = await client.auth.signInWithPassword({
              email: String(credentials.get('email')).trim(),
              password: String(credentials.get('password')),
            });
            if (error) setMessage(error.message);
          } catch {
            setMessage('Could not sign in. Try again.');
          } finally {
            setSigningIn(false);
          }
        }}
      >
        <label>
          Email
          <input name="email" type="email" autoComplete="username" required />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>
        <button className="primary" disabled={signingIn}>
          {signingIn ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
      {message && <p role="alert">{message}</p>}
    </main>
  );
}
