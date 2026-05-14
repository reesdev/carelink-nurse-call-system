import { useState } from 'react';

export default function Login({ setToken, setRole, setUsername }) {
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('http://localhost:5001/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: usernameInput, password: passwordInput })
      });

      if (!res.ok) throw new Error('Username atau password salah.');
      
      const data = await res.json();
      setToken(data.token);
      setRole(data.role);
      setUsername(usernameInput);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0b0f19] p-4 relative overflow-hidden font-sans">
      {/* Background Glows */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl -z-10 animate-pulse"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-emerald-600/10 rounded-full blur-3xl -z-10 animate-pulse" style={{ animationDelay: '2s' }}></div>

      <div className="max-w-md w-full glass rounded-2xl shadow-2xl p-8 border border-white/10 relative">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 text-white font-extrabold text-2xl shadow-lg shadow-blue-500/30 mb-4 tracking-wider">
            CL
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight text-white mb-2 font-display bg-gradient-to-r from-white via-gray-100 to-gray-400 bg-clip-text text-transparent">
            CareLink
          </h2>
          <p className="text-sm text-gray-400">Hospital Critical Alert Portal</p>
        </div>
        
        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl mb-6 text-sm text-center font-medium animate-shake">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">Username</label>
            <input 
              type="text" 
              value={usernameInput}
              onChange={e => setUsernameInput(e.target.value)}
              className="w-full glass-input rounded-xl p-3 focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 outline-none text-white transition-all text-sm"
              placeholder="e.g. admin or nurse"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">Password</label>
            <input 
              type="password" 
              value={passwordInput}
              onChange={e => setPasswordInput(e.target.value)}
              className="w-full glass-input rounded-xl p-3 focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 outline-none text-white transition-all text-sm"
              placeholder="••••••••"
              required
            />
          </div>
          
          <div className="pt-2">
            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-blue-500/20 transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 text-sm"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Mengautentikasi...
                </span>
              ) : 'Masuk Portal'}
            </button>
          </div>
        </form>

        <div className="mt-8 text-center text-xs text-gray-500">
          <p>CareLink v1.0.0 • Diotorisasi untuk Staf Medis</p>
        </div>
      </div>
    </div>
  );
}
