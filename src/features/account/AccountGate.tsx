import { useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './client';
import '../../styles/account.css';

type Props = { children: (userId: string | null) => ReactNode };
export function AccountGate({ children }: Props) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(!!supabase);
  const [email, setEmail] = useState('');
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
              void client.auth.signOut().then(({ error }) => {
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
      <p>Sign in to keep your tasks and progress across devices.</p>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          setMessage('');
          const { error } = await client.auth.signInWithOtp({
            email,
            options: { emailRedirectTo: window.location.origin },
          });
          setMessage(
            error ? error.message : 'Check your email for a sign-in link.',
          );
        }}
      >
        <label>
          Email{' '}
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <button className="primary">Send sign-in link</button>
      </form>
      <button
        className="secondary"
        onClick={async () => {
          const { error } = await client.auth.signInWithOAuth({
            provider: 'google',
            options: { redirectTo: window.location.origin },
          });
          if (error) setMessage(error.message);
        }}
      >
        Continue with Google
      </button>
      {message && <p role="status">{message}</p>}
    </main>
  );
}
