'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { 
  LayoutDashboard, 
  BrainCircuit, 
  PieChart, 
  Activity, 
  Search,
  Bell,
  Server
} from 'lucide-react';
import { useState, useEffect } from 'react';

const navItems = [
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { name: 'AI Workspace', path: '/agent', icon: BrainCircuit },
  { name: 'Portfolio', path: '/portfolio', icon: PieChart },
  { name: 'Execution Center', path: '/transactions', icon: Activity },
  { name: 'Audit Explorer', path: '/audit', icon: Search },
  { name: 'System Ops', path: '/admin', icon: Server },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [notifications, setNotifications] = useState<string[]>([]);
  
  // Basic SSE listener for global notifications
  useEffect(() => {
    // We would ideally fetch the JWT here if needed for auth, 
    // but for demo purposes we assume the SSE endpoint is open or we pass a mock token
    const sse = new EventSource(`http://localhost:3001/api/v1/audit/stream?token=demo`);
    sse.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'ExecutionStatusUpdated' && (data.payload.status === 'completed' || data.payload.status === 'failed')) {
           setNotifications(prev => [`Execution ${data.payload.status}: ${data.executionId.slice(0,6)}`, ...prev].slice(0, 5));
        }
      } catch (e) {}
    };
    return () => sse.close();
  }, []);

  return (
    <div className="flex h-screen bg-slate-950 text-slate-200 overflow-hidden font-sans selection:bg-indigo-500/30">
      
      {/* Sidebar */}
      <aside className="w-72 bg-slate-900/50 backdrop-blur-xl border-r border-slate-800/60 flex flex-col transition-all">
        <div className="h-20 flex items-center px-8 border-b border-slate-800/60">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-emerald-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <BrainCircuit className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-400">KeeperHub</h1>
          </div>
        </div>

        <nav className="flex-1 py-8 px-4 space-y-2">
          {navItems.map((item) => {
            const isActive = pathname.startsWith(item.path);
            const Icon = item.icon;
            return (
              <Link key={item.path} href={item.path}>
                <div className={`flex items-center gap-4 px-4 py-3.5 rounded-2xl transition-all duration-300 relative group
                  ${isActive 
                    ? 'bg-indigo-500/10 text-indigo-400 font-semibold' 
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                  }`}
                >
                  {isActive && (
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-indigo-500 rounded-r-full shadow-[0_0_10px_rgba(99,102,241,0.5)]" />
                  )}
                  <Icon className={`w-5 h-5 ${isActive ? 'drop-shadow-[0_0_8px_rgba(99,102,241,0.5)]' : 'group-hover:scale-110 transition-transform'}`} />
                  {item.name}
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="p-6 border-t border-slate-800/60">
           <div className="bg-slate-900 rounded-2xl p-4 border border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                 <span className="relative flex h-2 w-2">
                   <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                   <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                 </span>
                 <span className="text-xs font-medium text-slate-400">Mainnet</span>
              </div>
           </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative overflow-hidden bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-900/10 via-slate-950 to-slate-950">
        
        {/* Header */}
        <header className="h-20 border-b border-slate-800/60 bg-slate-950/50 backdrop-blur-md flex items-center justify-between px-8 z-10 sticky top-0">
          <div className="flex items-center gap-4">
             {/* Page Title Context could go here */}
          </div>
          <div className="flex items-center gap-6">
            <div className="relative group cursor-pointer">
              <Bell className="w-5 h-5 text-slate-400 group-hover:text-slate-200 transition-colors" />
              {notifications.length > 0 && (
                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
                </span>
              )}
            </div>
            <div className="h-6 w-px bg-slate-800"></div>
            <ConnectButton showBalance={false} chainStatus="none" accountStatus="address" />
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-8 relative z-0">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </div>
        
        {/* Toast Notifications (Bottom Right) */}
        {notifications.length > 0 && (
          <div className="absolute bottom-6 right-6 z-50 flex flex-col gap-2 pointer-events-none">
             {notifications.map((note, i) => (
                <div key={i} className="bg-slate-800/90 backdrop-blur-md border border-slate-700 text-sm px-4 py-3 rounded-xl shadow-2xl animate-in slide-in-from-right-8 pointer-events-auto">
                   {note}
                </div>
             ))}
          </div>
        )}
      </main>
    </div>
  );
}
