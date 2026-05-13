import { useState, useEffect } from 'react';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import CreateCall from './components/CreateCall';
import History from './components/History';
import AdminPanel from './components/AdminPanel';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [role, setRole] = useState(localStorage.getItem('role') || '');
  const [username, setUsername] = useState(localStorage.getItem('username') || '');
  const [activeTab, setActiveTab] = useState('dashboard');

  useEffect(() => {
    if (token) {
      localStorage.setItem('token', token);
      localStorage.setItem('role', role);
      localStorage.setItem('username', username);
    } else {
      localStorage.removeItem('token');
      localStorage.removeItem('role');
      localStorage.removeItem('username');
    }
  }, [token, role, username]);

  if (!token) {
    return <Login setToken={setToken} setRole={setRole} setUsername={setUsername} />;
  }

  const handleLogout = () => {
    setToken('');
    setRole('');
    setUsername('');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0b0f19] text-gray-100 pb-20">
      <header className="sticky top-0 z-50 glass shadow-lg p-4 flex justify-between items-center border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center font-bold text-white shadow-md shadow-blue-500/20 text-sm">
            CL
          </div>
          <h1 className="text-xl font-bold font-display bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">CareLink Portal</h1>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex flex-col items-end">
            <span className="text-sm font-semibold text-white">{username}</span>
            <span className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">{role}</span>
          </div>
          <button 
            onClick={handleLogout}
            className="text-xs bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 font-bold py-1.5 px-3 rounded-lg transition-all"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="flex-1 p-4 max-w-4xl mx-auto w-full">
        {activeTab === 'dashboard' && <Dashboard token={token} role={role} />}
        {activeTab === 'create' && <CreateCall token={token} setActiveTab={setActiveTab} />}
        {activeTab === 'history' && <History token={token} />}
        {activeTab === 'admin' && role === 'ADMIN' && <AdminPanel token={token} />}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 glass shadow-2xl border-t border-white/5 z-50">
        <div className="flex justify-around items-center h-16 max-w-4xl mx-auto px-4">
          <button 
            className={`flex-1 h-full flex flex-col items-center justify-center gap-1 font-semibold text-xs transition-all ${activeTab === 'dashboard' ? 'text-blue-400 font-bold' : 'text-gray-400 hover:text-gray-200'}`}
            onClick={() => setActiveTab('dashboard')}
          >
            Dashboard
          </button>
          
          <button 
            className={`flex-1 h-full flex flex-col items-center justify-center gap-1 font-semibold text-xs transition-all ${activeTab === 'create' ? 'text-blue-400 font-bold' : 'text-gray-400 hover:text-gray-200'}`}
            onClick={() => setActiveTab('create')}
          >
            Simulasi Panggilan
          </button>

          <button 
            className={`flex-1 h-full flex flex-col items-center justify-center gap-1 font-semibold text-xs transition-all ${activeTab === 'history' ? 'text-blue-400 font-bold' : 'text-gray-400 hover:text-gray-200'}`}
            onClick={() => setActiveTab('history')}
          >
            History
          </button>

          {role === 'ADMIN' && (
            <button 
              className={`flex-1 h-full flex flex-col items-center justify-center gap-1 font-semibold text-xs transition-all ${activeTab === 'admin' ? 'text-blue-400 font-bold' : 'text-gray-400 hover:text-gray-200'}`}
              onClick={() => setActiveTab('admin')}
            >
              Master Data
            </button>
          )}
        </div>
      </nav>
    </div>
  );
}
