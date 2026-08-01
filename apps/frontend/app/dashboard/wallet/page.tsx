"use client";

import { useState, useEffect } from 'react';
import axios from 'axios';

export default function WalletDashboard() {
  const [walletState, setWalletState] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [jwt, setJwt] = useState<string | null>(null);

  useEffect(() => {
    const savedToken = localStorage.getItem('keeperhub_jwt');
    if (savedToken) setJwt(savedToken);
  }, []);

  useEffect(() => {
    if (!jwt) return;
    
    const fetchWalletData = async () => {
      try {
        const headers = { headers: { Authorization: `Bearer ${jwt}` }, withCredentials: true };
        
        const [statusRes, addressRes, suborgRes, policiesRes, balancesRes] = await Promise.all([
          axios.get('http://localhost:3001/api/v1/wallet/status', headers),
          axios.get('http://localhost:3001/api/v1/wallet/address', headers),
          axios.get('http://localhost:3001/api/v1/wallet/suborg', headers),
          axios.get('http://localhost:3001/api/v1/wallet/policies', headers),
          axios.get('http://localhost:3001/api/v1/wallet/balances', headers)
        ]);

        setWalletState({
          address: addressRes.data.address || 'Uninitialized',
          subOrgId: suborgRes.data.subOrgId || 'Uninitialized',
          sessionStatus: statusRes.data.status,
          network: 'Ethereum Mainnet', // Configured via backend
          portfolio: balancesRes.data.tokens || [],
          autoThreshold: policiesRes.data.auto || 0,
          blockThreshold: policiesRes.data.block || 0
        });
      } catch (err: any) {
        console.error("Failed fetching wallet data", err);
        setError("Failed to communicate with Wallet Service. Ensure KeeperHub configuration is valid.");
      }
    };

    fetchWalletData();
  }, [jwt]);

  if (!jwt) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-slate-400">
        <h2 className="text-2xl font-bold mb-4">Connect Wallet to View Configuration</h2>
        <p>Use the connect button in the header to sign in via SIWE.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 max-w-4xl mx-auto space-y-6">
         <div className="bg-red-50 text-red-600 p-4 rounded-xl border border-red-200">
           <h3 className="font-bold">Backend Communication Error</h3>
           <p>{error}</p>
         </div>
      </div>
    );
  }

  if (!walletState) {
    return <div className="p-8 text-slate-500 font-medium">Synchronizing with KeeperHub Wallet...</div>;
  }

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6 animate-in fade-in duration-500">
      <h1 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-500 to-indigo-600 mb-8">Agent Operating Context</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Wallet Info Card */}
        <div className="bg-white p-6 rounded-2xl shadow-lg shadow-indigo-100 border border-indigo-50">
          <h2 className="text-xl font-bold mb-4 text-blue-600">Active Organization</h2>
          <div className="space-y-4 text-sm">
            <div>
               <p className="font-bold text-gray-400 uppercase text-xs mb-1">SubOrg ID</p> 
               <p className="font-mono text-gray-800 bg-gray-50 p-2 rounded-lg border border-gray-100 break-all">{walletState.subOrgId}</p>
            </div>
            <div>
               <p className="font-bold text-gray-400 uppercase text-xs mb-1">Wallet Address</p> 
               <p className="font-mono text-gray-800 bg-gray-50 p-2 rounded-lg border border-gray-100 break-all">{walletState.address}</p>
            </div>
            <div className="pt-2">
               <p className="font-medium text-gray-500">Active Network: <span className="text-gray-900 font-bold">{walletState.network}</span></p> 
            </div>
          </div>
        </div>

        {/* Security & Sessions */}
        <div className="bg-white p-6 rounded-2xl shadow-lg shadow-emerald-100 border border-emerald-50">
          <h2 className="text-xl font-bold mb-4 text-emerald-600">Policy & Constraints</h2>
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between bg-gray-50 p-3 rounded-lg">
              <span className="font-bold text-gray-500">Integration Status</span> 
              <span className={`px-3 py-1 font-bold text-xs uppercase tracking-wider rounded-full ${walletState.sessionStatus === 'active' ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
                {walletState.sessionStatus === 'active' ? 'Secure (Turnkey)' : 'Uninitialized'}
              </span>
            </div>
            
            <div className="grid grid-cols-2 gap-4 pt-2">
               <div className="bg-blue-50 p-3 rounded-lg border border-blue-100 text-center">
                  <p className="text-xs uppercase font-bold text-blue-400 mb-1">Auto-Execute (Limit)</p>
                  <p className="text-lg font-black text-blue-600">${walletState.autoThreshold}</p>
               </div>
               <div className="bg-rose-50 p-3 rounded-lg border border-rose-100 text-center">
                  <p className="text-xs uppercase font-bold text-rose-400 mb-1">Hard Block (Max)</p>
                  <p className="text-lg font-black text-rose-600">${walletState.blockThreshold}</p>
               </div>
            </div>
          </div>
        </div>

        {/* Portfolio */}
        <div className="bg-white p-6 rounded-2xl shadow-lg shadow-purple-100 border border-purple-50 md:col-span-2">
          <h2 className="text-xl font-bold mb-4 text-purple-600">On-Chain Assets</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-xs uppercase font-bold text-gray-400 mb-3 border-b border-gray-100 pb-2">Verified Balances</h3>
              <ul className="space-y-2">
                {walletState.portfolio.length === 0 && <li className="text-gray-500 italic text-sm">No tokens indexed</li>}
                {walletState.portfolio.map((item: any, i: number) => (
                  <li key={i} className="flex justify-between items-center text-sm bg-gray-50 p-3 rounded-lg">
                    <span className="font-bold text-gray-700">{item.symbol}</span>
                    <span className="text-gray-900 font-medium">{item.balance}</span>
                  </li>
                ))}
              </ul>
            </div>
            
            <div>
              <h3 className="text-xs uppercase font-bold text-gray-400 mb-3 border-b border-gray-100 pb-2">Hardware Allowances</h3>
              <div className="bg-gray-50 rounded-lg p-4 text-sm text-gray-500 border border-gray-100">
                 <p className="font-medium text-gray-800 mb-1">Decentralized Management</p>
                 <p>Allowances are now natively managed via the Turnkey MCP policies rather than local application state.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
