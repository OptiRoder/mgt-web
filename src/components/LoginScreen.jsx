import React, { useState } from 'react';
import { Lock, Mail, AlertCircle, Loader2, ArrowRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { PLACEHOLDER_LOGO } from '../lib/inventory';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authError) {
        if (authError.message.toLowerCase().includes('invalid login')) {
          setError('Correo o contraseña incorrectos.');
        } else {
          setError(authError.message);
        }
      }
    } catch {
      setError('No se pudo conectar con el servidor. Verifica tu conexión.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F5]">
      <div className="h-1 w-full bg-mgt-700" />

      <div className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-[380px]">
          <div className="bg-white rounded-xl border border-stone-200/90 shadow-[0_1px_3px_rgba(0,0,0,0.04)] overflow-hidden">
            <div className="px-7 pt-8 pb-6 border-b border-stone-100 flex flex-col items-center text-center">
              <img
                src={PLACEHOLDER_LOGO}
                alt="MGT Distribuidora de productos y envase"
                className="h-24 object-contain mix-blend-multiply mb-2"
              />
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-stone-500">
                Inventario Interno · RD$
              </span>
            </div>

            <form onSubmit={handleSubmit} className="p-7 space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-medium text-stone-700 mb-1.5"
                >
                  Correo electrónico
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="username"
                    placeholder="admin@mgt.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-stone-200 bg-stone-50/40 focus:bg-white focus:border-mgt-700 focus:ring-2 focus:ring-mgt-700/15 outline-none transition"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-stone-700 mb-1.5"
                >
                  Contraseña
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-stone-200 bg-stone-50/40 focus:bg-white focus:border-mgt-700 focus:ring-2 focus:ring-mgt-700/15 outline-none transition"
                  />
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-mgt-700 hover:bg-mgt-800 active:bg-mgt-900 disabled:opacity-60 text-white font-semibold text-sm rounded-lg transition flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Ingresando...</span>
                  </>
                ) : (
                  <>
                    <span>Entrar al inventario</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>

          <p className="text-center text-[11px] text-stone-500 mt-4 font-mono">
            MGT Distribuidora · Acceso restringido
          </p>
        </div>
      </div>
    </div>
  );
}
