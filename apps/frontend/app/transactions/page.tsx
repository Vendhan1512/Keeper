'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import { Activity, Search, Filter } from 'lucide-react';
import Link from 'next/link';

interface ExecutionLog {
  executionId: string;
  wallet: string;
  chain: string;
  action: string;
  status: string;
  retryCount: number;
  transactionHash?: string;
  explorerUrl?: string;
}

export default function TransactionsPage() {
  const [executions, setExecutions] = useState<ExecutionLog[]>([]);
  const [searchStatus, setSearchStatus] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);

  // We normally fetch a JWT from a context/store here
  const jwt = 'demo_token';

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setIsLoading(true);
        // Using auth headers for the API calls
        const authHeaders = { headers: { Authorization: `Bearer ${jwt}` } };
        const searchRes = await axios.get(`http://localhost:3001/api/v1/audit/search${searchStatus ? `?status=${searchStatus}` : ''}`, authHeaders);
        setExecutions(searchRes.data.executions || []);
      } catch (e) {
        console.error("Failed fetching dashboard data", e);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboardData();

    // Live Monitoring via SSE for real-time table updates
    const sse = new EventSource(`http://localhost:3001/api/v1/audit/stream?token=${jwt}`);
    sse.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'ExecutionStatusUpdated') {
            fetchDashboardData();
        }
      } catch (e) {}
    };

    return () => sse.close();
  }, [searchStatus]);

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-7xl mx-auto">
      
      {/* Header */}
      <div className="flex items-center gap-4 bg-slate-900/50 backdrop-blur-xl border border-slate-800 p-8 rounded-3xl shadow-xl">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-emerald-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
           <Activity className="w-8 h-8 text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-black text-white">Execution Center</h1>
          <p className="text-slate-400 mt-1">Real-time KeeperHub operations tracking</p>
        </div>
      </div>

      {/* Main Executions List */}
      <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-3xl shadow-xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
          <div className="relative w-full md:w-96">
             <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
             <input type="text" placeholder="Search Execution ID or Hash..." className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all placeholder:text-slate-600" />
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5">
              <Filter className="w-4 h-4 text-slate-500" />
              <select 
                value={searchStatus} 
                onChange={(e) => setSearchStatus(e.target.value)}
                className="bg-transparent text-sm text-slate-300 outline-none cursor-pointer"
              >
                <option value="">All Statuses</option>
                <option value="queued">Queued</option>
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
                <option value="failed">Failed</option>
              </select>
            </div>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-xs">
                <th className="pb-4 font-medium">Execution ID</th>
                <th className="pb-4 font-medium">Action</th>
                <th className="pb-4 font-medium">Chain</th>
                <th className="pb-4 font-medium">Status</th>
                <th className="pb-4 font-medium">Stage</th>
                <th className="pb-4 font-medium">Gas</th>
                <th className="pb-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {isLoading ? (
                <tr><td colSpan={7} className="py-12 text-center text-slate-500"><div className="animate-pulse">Loading executions...</div></td></tr>
              ) : executions.length === 0 ? (
                <tr><td colSpan={7} className="py-12 text-center text-slate-500">No executions found.</td></tr>
              ) : executions.map(exec => (
                <tr key={exec.executionId} className="group hover:bg-slate-800/30 transition-colors">
                  <td className="py-5 font-mono text-xs text-indigo-300">{exec.executionId.split('-')[0]}...</td>
                  <td className="py-5 uppercase font-bold text-slate-200">{exec.action}</td>
                  <td className="py-5 text-slate-400">{exec.chain || 'ethereum'}</td>
                  <td className="py-5">
                    <span className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${
                      exec.status === 'completed' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                      exec.status === 'failed' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : 
                      exec.status === 'pending' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20 animate-pulse' :
                      'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                    }`}>
                      {exec.status}
                    </span>
                  </td>
                  <td className="py-5 text-slate-400 text-xs">{exec.status === 'completed' ? 'Confirmation' : 'Transaction Builder'}</td>
                  <td className="py-5 text-slate-400 font-mono text-xs">~21000</td>
                  <td className="py-5 text-right flex justify-end gap-3">
                    {exec.transactionHash && (
                      <a href={exec.explorerUrl || '#'} target="_blank" className="text-slate-400 hover:text-white transition-colors text-xs font-medium">Explorer</a>
                    )}
                    <Link href={`/audit?id=${exec.executionId}`} className="text-indigo-400 hover:text-indigo-300 transition-colors text-xs font-bold">
                      Inspect
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
