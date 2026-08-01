'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAccount, useSignMessage } from 'wagmi';
import { SiweMessage } from 'siwe';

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

export default function DashboardPage() {
  const { address, isConnected } = useAccount();
  const { signMessageAsync } = useSignMessage();
  const wallet = address || '';
  const [jwt, setJwt] = useState<string | null>(null);
  
  useEffect(() => {
    const savedToken = localStorage.getItem('keeperhub_jwt');
    if (savedToken) setJwt(savedToken);
  }, []);
  const [isConnecting, setIsConnecting] = useState(false);

  // Dashboard state
  const [metrics, setMetrics] = useState<any>(null);
  const [executions, setExecutions] = useState<ExecutionLog[]>([]);
  const [failures, setFailures] = useState<any>(null);
  const [gasLogs, setGasLogs] = useState<any[]>([]);

  // Filtering state
  const [searchStatus, setSearchStatus] = useState<string>('');

  const connectWallet = async () => {
    if (!address) return;
    try {
      setIsConnecting(true);
      const nonceRes = await axios.get(`http://localhost:3001/api/v1/auth/nonce?wallet=${address}`);
      const nonce = nonceRes.data.nonce;
      
      const message = new SiweMessage({
        domain: window.location.host,
        address: address,
        statement: 'Sign in with Ethereum to the KeeperHub Agent.',
        uri: window.location.origin,
        version: '1',
        chainId: 1,
        nonce: nonce,
      });

      const messageToSign = message.prepareMessage();
      const signature = await signMessageAsync({ message: messageToSign });

      const verifyRes = await axios.post('http://localhost:3001/api/v1/auth/verify', { 
        message: messageToSign, 
        signature 
      }, { withCredentials: true });

      if (verifyRes.data.success) {
        const token = verifyRes.data.session.jwt;
        setJwt(token);
        localStorage.setItem('keeperhub_jwt', token);
      }
    } catch (e) {
      console.error("SIWE Failed", e);
    } finally {
      setIsConnecting(false);
    }
  };

  useEffect(() => {
    if (!jwt) return;

    const authHeaders = { headers: { Authorization: `Bearer ${jwt}` }, withCredentials: true };

    const fetchDashboardData = async () => {
      try {
        const [metricsRes, searchRes, failuresRes, gasRes] = await Promise.all([
          axios.get('http://localhost:3001/api/v1/audit/metrics', authHeaders),
          axios.get(`http://localhost:3001/api/v1/audit/search${searchStatus ? `?status=${searchStatus}` : ''}`, authHeaders),
          axios.get('http://localhost:3001/api/v1/audit/failures', authHeaders),
          axios.get('http://localhost:3001/api/v1/audit/gas', authHeaders)
        ]);

        setMetrics(metricsRes.data.metrics);
        setExecutions(searchRes.data.executions || []);
        setFailures(failuresRes.data.failures);
        setGasLogs(gasRes.data.gasLogs || []);
      } catch (e) {
        console.error("Failed fetching dashboard data", e);
      }
    };

    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 5000); // Polling as fallback

    // Live Monitoring via SSE
    const sse = new EventSource(`http://localhost:3001/api/v1/audit/stream?token=${jwt}`);
    sse.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        // Instant update based on SSE
        if (data.type === 'ExecutionStatusUpdated') {
            fetchDashboardData();
        }
      } catch (e) {}
    };

    return () => {
      clearInterval(interval);
      sse.close();
    };
  }, [jwt, searchStatus]);

  const executePlan = async () => {
    if (!jwt) return;
    try {
      await axios.post('http://localhost:3001/api/v1/execution', {
        action: "swap",
        parameters: { from: "ETH", to: "USDC", amount: 1.5 },
        wallet,
        userId: 'admin'
      }, { headers: { Authorization: `Bearer ${jwt}` } });
    } catch (e) { console.error(e); }
  };

  if (!jwt) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-slate-400">
        <h2 className="text-2xl font-bold mb-4">Connect Wallet to View Dashboard</h2>
        <p>Use the connect button in the top right header to sign in.</p>
        <button onClick={connectWallet} disabled={isConnecting || !isConnected} className="mt-8 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-lg px-8 py-3 rounded-xl shadow-lg transition">
            {isConnecting ? 'Signing in...' : !isConnected ? 'Connect Wallet First' : 'Sign In (SIWE)'}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex items-center justify-between bg-slate-900/50 backdrop-blur-xl border border-slate-800 p-6 rounded-3xl shadow-xl">
        <div>
          <h1 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-emerald-400">Overview</h1>
          <p className="text-slate-400 mt-1">System Health & Executions</p>
        </div>
        <div className="flex items-center gap-4">
           <button onClick={executePlan} className="bg-indigo-600 hover:bg-indigo-500 px-6 py-2.5 rounded-xl text-sm font-bold shadow-lg shadow-indigo-500/20 transition-all active:scale-95">
             Trigger KeeperHub Execution
           </button>
        </div>
      </div>

        {/* Analytics Top Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow">
             <p className="text-xs text-slate-500 uppercase font-bold mb-1">Total Executions</p>
             <p className="text-3xl font-black">{metrics?.totalExecutions || 0}</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow">
             <p className="text-xs text-slate-500 uppercase font-bold mb-1">Success Rate</p>
             <p className="text-3xl font-black text-emerald-400">{metrics?.successRate?.toFixed(1) || 0}%</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow">
             <p className="text-xs text-slate-500 uppercase font-bold mb-1">Total Gas Consumed</p>
             <p className="text-3xl font-black text-amber-400">{metrics?.totalGasConsumption || 0}</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow">
             <p className="text-xs text-slate-500 uppercase font-bold mb-1">Avg Confirmation Time</p>
             <p className="text-3xl font-black text-indigo-400">{metrics?.averageConfirmationTimeMs || 0}ms</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Executions List */}
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl shadow p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold">Execution Search</h3>
              <select 
                value={searchStatus} 
                onChange={(e) => setSearchStatus(e.target.value)}
                className="bg-slate-800 border border-slate-700 text-sm rounded-lg px-3 py-2 outline-none focus:border-indigo-500"
              >
                <option value="">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
                <option value="failed">Failed</option>
              </select>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="pb-3 font-medium">ID</th>
                    <th className="pb-3 font-medium">Action</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 font-medium">Retries</th>
                    <th className="pb-3 font-medium text-right">Explorer</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {executions.length === 0 ? (
                    <tr><td colSpan={5} className="py-8 text-center text-slate-500">No executions found.</td></tr>
                  ) : executions.map(exec => (
                    <tr key={exec.executionId} className="group hover:bg-slate-800/30 transition">
                      <td className="py-4 font-mono text-xs">{exec.executionId.split('-')[0]}...</td>
                      <td className="py-4 uppercase font-semibold text-slate-300">{exec.action}</td>
                      <td className="py-4">
                        <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${
                          exec.status === 'completed' ? 'bg-emerald-500/10 text-emerald-400' :
                          exec.status === 'failed' ? 'bg-rose-500/10 text-rose-400' : 'bg-indigo-500/10 text-indigo-400'
                        }`}>
                          {exec.status}
                        </span>
                      </td>
                      <td className="py-4 text-slate-400">{exec.retryCount}</td>
                      <td className="py-4 text-right">
                        {exec.transactionHash ? (
                          <a href={`https://etherscan.io/tx/${exec.transactionHash}`} target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:text-indigo-300 underline text-xs">
                            {exec.transactionHash.substring(0, 8)}...
                          </a>
                        ) : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Sidebar Analytics */}
          <div className="space-y-6">
            
            {/* Failures Analytics */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow p-6">
              <h3 className="text-lg font-bold mb-4">Failure Classifications</h3>
              <div className="space-y-4">
                {failures && Object.entries(failures).map(([category, count]) => (
                  <div key={category}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-400">{category.replace('_', ' ')}</span>
                      <span className="font-bold">{String(count)}</span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-1.5">
                      <div className="bg-rose-500 h-1.5 rounded-full" style={{ width: `${Math.min((Number(count) / (metrics?.totalExecutions || 1)) * 100, 100)}%` }}></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Agent / Wallet Stats */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow p-6">
               <h3 className="text-lg font-bold mb-4">Active System</h3>
               <div className="space-y-3 text-sm">
                 <div className="flex justify-between border-b border-slate-800 pb-2">
                   <span className="text-slate-500">Connected Wallet</span>
                   <span className="font-mono text-xs">{wallet.substring(0,6)}...{wallet.substring(12)}</span>
                 </div>
                 <div className="flex justify-between border-b border-slate-800 pb-2">
                   <span className="text-slate-500">Active Network</span>
                   <span className="text-emerald-400 font-bold">Ethereum Mainnet</span>
                 </div>
                 <div className="flex justify-between border-b border-slate-800 pb-2">
                   <span className="text-slate-500">Active Agent Sessions</span>
                   <span className="font-bold">1</span>
                 </div>
                 <div className="flex justify-between">
                   <span className="text-slate-500">Gas Spikes Detected</span>
                   <span className="font-bold text-amber-400">{gasLogs.filter(g => Number(g.actualGas) > Number(g.estimatedGas) * 1.5).length}</span>
                 </div>
               </div>
            </div>

          </div>
        </div>
    </div>
  );
}
