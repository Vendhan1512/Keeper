'use client';

import { PieChart, TrendingUp, AlertTriangle, ShieldCheck, ArrowRight } from 'lucide-react';
import { useState, useEffect } from 'react';

export default function PortfolioPage() {
  // Hardcoded for demo purposes as per design requirements, but normally fetched from /api/v1/portfolio
  const assets = [
    { symbol: 'ETH', balance: 5.24, valueUsd: 13500.50, allocation: 60, change: '+5.2%' },
    { symbol: 'USDC', balance: 4500.00, valueUsd: 4500.00, allocation: 20, change: '0.0%' },
    { symbol: 'LINK', balance: 150.00, valueUsd: 2250.00, allocation: 10, change: '-1.5%' },
    { symbol: 'UNI', balance: 300.00, valueUsd: 1500.00, allocation: 7, change: '+12.4%' },
    { symbol: 'AAVE', balance: 10.00, valueUsd: 800.00, allocation: 3, change: '-4.2%' },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-6xl mx-auto">
      
      {/* Header */}
      <div className="flex items-center gap-4 bg-slate-900/50 backdrop-blur-xl border border-slate-800 p-8 rounded-3xl shadow-xl">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-emerald-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
           <PieChart className="w-8 h-8 text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-black text-white">Portfolio Analysis</h1>
          <p className="text-slate-400 mt-1">Real-time balances, allocations, and risk scoring</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Main Balances */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 shadow-xl">
            <h3 className="text-lg font-bold text-white mb-6">Asset Balances</h3>
            
            <div className="space-y-3">
              {assets.map((asset) => (
                <div key={asset.symbol} className="flex items-center justify-between p-4 bg-slate-950/50 border border-slate-800 rounded-2xl hover:border-slate-700 transition-colors">
                  <div className="flex items-center gap-4">
                     <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center font-bold text-slate-300">
                       {asset.symbol.substring(0,1)}
                     </div>
                     <div>
                       <p className="font-bold text-slate-200">{asset.symbol}</p>
                       <p className="text-xs text-slate-500">{asset.balance} {asset.symbol}</p>
                     </div>
                  </div>
                  <div className="text-right">
                     <p className="font-bold text-white">${asset.valueUsd.toLocaleString()}</p>
                     <p className={`text-xs font-bold ${asset.change.startsWith('+') ? 'text-emerald-400' : asset.change.startsWith('-') ? 'text-rose-400' : 'text-slate-400'}`}>
                       {asset.change}
                     </p>
                  </div>
                  <div className="hidden md:block w-32 text-right">
                     <div className="flex justify-between text-xs text-slate-400 mb-1">
                       <span>Allocation</span>
                       <span>{asset.allocation}%</span>
                     </div>
                     <div className="w-full bg-slate-800 rounded-full h-1.5">
                       <div className="bg-indigo-500 h-1.5 rounded-full" style={{ width: `${asset.allocation}%` }}></div>
                     </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Risk & Suggestions */}
        <div className="lg:col-span-1 space-y-6">
           
           <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 shadow-xl">
             <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
               <ShieldCheck className="w-5 h-5 text-indigo-400" />
               Risk Analysis
             </h3>
             
             <div className="flex items-center justify-center py-6">
                <div className="relative flex items-center justify-center">
                   <svg className="w-32 h-32 transform -rotate-90">
                      <circle cx="64" cy="64" r="56" className="stroke-slate-800" strokeWidth="12" fill="none" />
                      <circle cx="64" cy="64" r="56" className="stroke-emerald-500" strokeWidth="12" fill="none" strokeDasharray="351" strokeDashoffset="100" />
                   </svg>
                   <div className="absolute flex flex-col items-center">
                     <span className="text-3xl font-black text-white">72</span>
                     <span className="text-xs text-slate-400 uppercase font-bold tracking-wider">Score</span>
                   </div>
                </div>
             </div>
             
             <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl">
               <p className="text-sm text-emerald-400 font-medium">Your portfolio risk is currently Moderate-Low. High concentration in ETH (60%) is offset by stablecoin reserves.</p>
             </div>
           </div>

           <div className="bg-slate-900/50 backdrop-blur-xl border border-amber-500/30 rounded-3xl p-6 shadow-xl shadow-amber-500/5">
             <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
               <AlertTriangle className="w-5 h-5 text-amber-400" />
               AI Suggestions
             </h3>
             
             <div className="space-y-3">
                <div className="bg-slate-950/50 border border-slate-800 p-4 rounded-xl cursor-pointer hover:border-indigo-500/50 transition-colors group">
                  <p className="text-sm text-slate-300 font-medium group-hover:text-white transition-colors">Stake idle ETH in Lido</p>
                  <p className="text-xs text-slate-500 mt-1">Earn ~3.2% APR on 5.24 ETH</p>
                  <div className="mt-3 flex items-center text-indigo-400 text-xs font-bold gap-1 group-hover:translate-x-1 transition-transform">
                    Execute <ArrowRight className="w-3 h-3" />
                  </div>
                </div>
                
                <div className="bg-slate-950/50 border border-slate-800 p-4 rounded-xl cursor-pointer hover:border-indigo-500/50 transition-colors group">
                  <p className="text-sm text-slate-300 font-medium group-hover:text-white transition-colors">Rebalance LINK exposure</p>
                  <p className="text-xs text-slate-500 mt-1">Target 5% allocation (currently 10%)</p>
                  <div className="mt-3 flex items-center text-indigo-400 text-xs font-bold gap-1 group-hover:translate-x-1 transition-transform">
                    Execute <ArrowRight className="w-3 h-3" />
                  </div>
                </div>
             </div>
           </div>

        </div>
      </div>
    </div>
  );
}
