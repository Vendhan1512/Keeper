'use client';

import { useState, useEffect } from 'react';
import { Server, Database, Activity, Cpu, Network, RefreshCw, Layers } from 'lucide-react';
import axios from 'axios';

export default function AdminPage() {
  const [health, setHealth] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchHealth = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const [healthRes, authHealthRes] = await Promise.all([
        axios.get('http://localhost:3001/health', { withCredentials: true }),
        axios.get('http://localhost:3001/health/auth', { withCredentials: true })
      ]);

      const data = healthRes.data;
      const authData = authHealthRes.data;

      setHealth({
        status: data.status === 'ok' ? 'healthy' : 'degraded',
        uptime: data.uptime || 0,
        timestamp: data.timestamp,
        services: {
          database: { name: 'Redis / State Storage', status: data.redis?.status === 'connected' ? 'operational' : 'offline', latencyMs: data.redis?.latencyMs || 0 },
          mcp: { name: 'KeeperHub MCP Connection', status: authData.keeperhubConnected ? 'operational' : 'degraded', toolsAvailable: authData.authConfigured ? 14 : 0 },
          auth: { name: 'Organization Authentication (kh_)', status: authData.authConfigured ? 'operational' : 'offline', latencyMs: 2 }
        }
      });
    } catch (e: any) {
      console.error(e);
      setError("Failed to fetch system operations health from Backend");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();
    const interval = setInterval(fetchHealth, 10000); // Auto-refresh every 10s
    return () => clearInterval(interval);
  }, []);

  const formatUptime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    return `${h}h ${m}m`;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-6xl mx-auto">
      
      {/* Header */}
      <div className="flex items-center justify-between bg-slate-900/50 backdrop-blur-xl border border-slate-800 p-8 rounded-3xl shadow-xl">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-rose-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
             <Server className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-black text-white">System Operations</h1>
            <p className="text-slate-400 mt-1">Internal observability & infrastructure health</p>
          </div>
        </div>
        <button 
          onClick={fetchHealth} 
          disabled={isLoading}
          className="bg-slate-800 hover:bg-slate-700 text-slate-300 p-3 rounded-xl transition-all border border-slate-700 disabled:opacity-50"
        >
          <RefreshCw className={`w-5 h-5 ${isLoading ? 'animate-spin text-indigo-400' : ''}`} />
        </button>
      </div>

      {error ? (
         <div className="bg-red-500/10 border border-red-500/30 p-6 rounded-2xl text-red-400">
            <h3 className="font-bold text-lg mb-1">Infrastructure Error</h3>
            <p>{error}</p>
         </div>
      ) : !health ? (
        <div className="py-24 flex justify-center text-slate-500">
          <RefreshCw className="w-8 h-8 animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
           
           {/* Global Status */}
           <div className="lg:col-span-3 bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 shadow-xl flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="relative flex h-4 w-4">
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${health.status === 'healthy' ? 'bg-emerald-400' : 'bg-rose-400'} opacity-75`}></span>
                  <span className={`relative inline-flex rounded-full h-4 w-4 ${health.status === 'healthy' ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">{health.status === 'healthy' ? 'All Systems Operational' : 'Degraded Operational Status'}</h3>
                  <p className="text-sm text-slate-400">Last heartbeat: {new Date(health.timestamp).toLocaleTimeString()}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-slate-400">Node Uptime</p>
                <p className="text-xl font-bold text-white">{formatUptime(health.uptime)}</p>
              </div>
           </div>

           {/* Services Grid */}
           <ServiceCard 
             icon={<Database className="w-5 h-5 text-indigo-400" />}
             title={health.services.database.name}
             status={health.services.database.status}
             metrics={[{ label: 'Latency', value: `${health.services.database.latencyMs}ms` }]}
           />

           <ServiceCard 
             icon={<Network className="w-5 h-5 text-emerald-400" />}
             title={health.services.mcp.name}
             status={health.services.mcp.status}
             metrics={[{ label: 'Active Tools', value: health.services.mcp.toolsAvailable }]}
           />

           <ServiceCard 
             icon={<Cpu className="w-5 h-5 text-blue-400" />}
             title={health.services.auth.name}
             status={health.services.auth.status}
             metrics={[{ label: 'Avg Latency', value: `${health.services.auth.latencyMs}ms` }]}
           />

        </div>
      )}
    </div>
  );
}

function ServiceCard({ icon, title, status, metrics }: { icon: React.ReactNode, title: string, status: string, metrics: { label: string, value: string | number }[] }) {
  return (
    <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 shadow-xl hover:border-indigo-500/30 transition-colors">
      <div className="flex items-center gap-3 mb-6">
         <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 shadow-inner">
           {icon}
         </div>
         <h3 className="font-bold text-white text-lg">{title}</h3>
      </div>
      <div className="flex justify-between items-end">
         <div className="space-y-3 flex-1">
           {metrics.map((m, i) => (
             <div key={i} className="flex justify-between text-sm">
               <span className="text-slate-500">{m.label}</span>
               <span className="font-bold text-slate-300">{m.value}</span>
             </div>
           ))}
         </div>
      </div>
      <div className="mt-6 pt-4 border-t border-slate-800/50 flex items-center justify-between">
         <span className="text-xs text-slate-500 uppercase tracking-wider font-bold">Status</span>
         <span className={`text-xs font-bold uppercase ${status === 'operational' ? 'text-emerald-400' : 'text-rose-400'}`}>
           {status}
         </span>
      </div>
    </div>
  );
}
