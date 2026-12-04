import { useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface GoogleIdentity {
  initialize(options: {client_id: string; ux_mode: 'popup'; hd: string; callback: (r: {credential: string}) => void}): void;
  renderButton(parent: HTMLElement, options: {theme: string; size: string}): void;
}
declare global { interface Window { google?: {accounts: {id: GoogleIdentity}} } }

export function LoginPage() {
  const { login, currentUser } = useAuth();
  const button = useRef<HTMLDivElement>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (currentUser) return;
    const render = () => {
      const id = window.google?.accounts.id;
      if (!id || !button.current || !import.meta.env.VITE_GOOGLE_CLIENT_ID) {
        setError('Google Sign-In is unavailable.'); return;
      }
      id.initialize({client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID, ux_mode: 'popup', hd: 'dau.ac.in',
        callback: ({credential}) => { login(credential).catch(() => setError('Sign-in failed. Use your verified DAU Google account and try again.')); }});
      id.renderButton(button.current, {theme: 'outline', size: 'large'});
    };
    if (window.google?.accounts.id) { render(); return; }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = render;
    script.onerror = () => setError('Google Sign-In could not load. Refresh to retry.');
    document.head.appendChild(script);
    return () => { script.onload = null; script.onerror = null; script.remove(); };
  }, [login, currentUser]);
  if (currentUser) return <Navigate to="/workspace" replace />;
  return <section className="max-w-md mx-auto px-4 py-12 space-y-6">
    <div className="text-center space-y-2">
      <GraduationCap className="w-10 h-10 rounded-lg bg-brand-600 text-white p-2 mx-auto" />
      <h1 className="text-2xl font-bold text-navy-800 tracking-tight">Sign In to CampusPrep</h1>
      <p className="text-xs text-slate-600">Use your @dau.ac.in Google Workspace account.</p>
    </div>
    <div className="bg-white rounded-lg p-6 border border-slate-200"><div ref={button} />{error && <p role="alert">{error}</p>}</div>
  </section>;
}
