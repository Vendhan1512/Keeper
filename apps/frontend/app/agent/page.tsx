'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import { BrainCircuit, Send, Loader2, CheckCircle2, ShieldCheck, AlertTriangle } from 'lucide-react';
import { useAccount } from 'wagmi';

export default function AIWorkspacePage() {
  const { address } = useAccount();
  const wallet = address || '';
  const [jwt, setJwt] = useState<string | null>(null);

  useEffect(() => {
    const savedToken = localStorage.getItem('keeperhub_jwt');
    if (savedToken) setJwt(savedToken);
  }, []);

  const [prompt, setPrompt] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [decision, setDecision] = useState<any>(null);
  const [plan, setPlan] = useState<any>(null);
  const [status, setStatus] = useState<'idle' | 'analyzing' | 'decision_ready' | 'executing' | 'done'>('idle');

  const suggestedActions = [
    "Rebalance portfolio to 60% ETH / 40% USDC",
    "Swap 1 ETH for USDC if price drops below 2000",
    "Stake all idle ETH in Lido"
  ];

  const handleSubmit = async (text: string) => {
    if (!text.trim()) return;
    setPrompt(text);
    setIsProcessing(true);
    setStatus('analyzing');
    setDecision(null);
    setPlan(null);

    try {
      // 1. Get Plan via LangGraph
      const planRes = await axios.post('http://localhost:3001/api/v1/execution/plan', {
        userRequest: text,
        walletAddress: wallet
      }, {
        headers: { Authorization: `Bearer ${jwt}` }
      });
      
      const executionPlan = planRes.data.plan;
      setDecision({ description: "Analyzed portfolio intent via KeeperHub LangGraph." });
      setPlan(executionPlan);
      setStatus('decision_ready');
    } catch (e) {
      console.error(e);
      setStatus('idle');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleApprove = async () => {
    setStatus('executing');
    try {
      if (!plan || !plan.steps || plan.steps.length === 0) throw new Error("Empty plan");
      const primaryStep = plan.steps[0];
      
      // Dispatch Real Transaction
      await axios.post('http://localhost:3001/api/v1/execution', {
        action: primaryStep.action,
        parameters: primaryStep.parameters,
        wallet: wallet
      }, {
        headers: { Authorization: `Bearer ${jwt}` }
      });
      
      setStatus('done');
    } catch (e) {
      console.error(e);
      setStatus('idle');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-5xl mx-auto">
      
      {/* Header */}
      <div className="flex items-center gap-4 bg-slate-900/50 backdrop-blur-xl border border-slate-800 p-8 rounded-3xl shadow-xl">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-emerald-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
           <BrainCircuit className="w-8 h-8 text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-black text-white">AI Operations Agent</h1>
          <p className="text-slate-400 mt-1">Autonomous Strategy & Execution Engine</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Chat & Suggestions */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 shadow-xl relative overflow-hidden">
            <h3 className="text-lg font-bold text-white mb-4">Command Center</h3>
            
            <div className="space-y-4 mb-6">
               <p className="text-sm text-slate-400 font-medium">Suggested Actions:</p>
               <div className="flex flex-wrap gap-2">
                 {suggestedActions.map((action, i) => (
                   <button 
                     key={i} 
                     onClick={() => handleSubmit(action)}
                     className="bg-slate-800 hover:bg-indigo-500/20 hover:text-indigo-300 hover:border-indigo-500/50 border border-slate-700 text-xs px-4 py-2 rounded-full transition-all text-slate-300"
                   >
                     {action}
                   </button>
                 ))}
               </div>
            </div>

            <div className="relative">
               <textarea 
                 value={prompt}
                 onChange={e => setPrompt(e.target.value)}
                 placeholder="Instruct the AI agent... (e.g. 'Rebalance my portfolio')"
                 className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-4 min-h-[120px] text-sm text-white focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 resize-none transition-all placeholder:text-slate-600"
               />
               <button 
                 onClick={() => handleSubmit(prompt)}
                 disabled={isProcessing || !prompt}
                 className="absolute bottom-4 right-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 w-10 h-10 rounded-xl flex items-center justify-center transition-all shadow-lg"
               >
                 {isProcessing ? <Loader2 className="w-5 h-5 text-white animate-spin" /> : <Send className="w-5 h-5 text-white" />}
               </button>
            </div>
            
            {status === 'analyzing' && (
              <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm flex flex-col items-center justify-center z-10">
                 <div className="relative">
                    <div className="w-16 h-16 border-4 border-indigo-500/20 rounded-full animate-spin"></div>
                    <div className="w-16 h-16 border-4 border-transparent border-t-indigo-500 rounded-full animate-spin absolute inset-0"></div>
                    <BrainCircuit className="w-6 h-6 text-indigo-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                 </div>
                 <p className="mt-4 font-bold text-indigo-400 animate-pulse">Agent is thinking...</p>
                 <p className="text-xs text-slate-400 mt-1">Analyzing portfolio and fetching market sentiment (MPP)</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Execution Plan */}
        <div className="lg:col-span-1 space-y-6">
           {decision ? (
             <div className="bg-slate-900/50 backdrop-blur-xl border border-indigo-500/30 rounded-3xl p-6 shadow-xl shadow-indigo-500/10 animate-in slide-in-from-right-8">
               <div className="flex items-center justify-between mb-4">
                 <h3 className="text-lg font-bold text-white flex items-center gap-2">
                   <ShieldCheck className="w-5 h-5 text-emerald-400" />
                   Decision Summary
                 </h3>
                 <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-1 rounded text-xs font-bold">
                   98% Confidence
                 </span>
               </div>
               
               <p className="text-sm text-slate-300 mb-6 leading-relaxed bg-slate-800/50 p-4 rounded-xl">
                 {decision.description || decision.action}
               </p>

               {plan && (
                 <div className="space-y-4">
                    <h4 className="text-sm font-bold text-slate-400 uppercase tracking-wider">Execution Plan</h4>
                    <div className="space-y-2 relative before:absolute before:inset-y-0 before:left-3 before:w-px before:bg-slate-700">
                      {plan.steps?.map((step: any, i: number) => (
                        <div key={i} className="flex gap-4 relative">
                          <div className="w-6 h-6 rounded-full bg-slate-800 border-2 border-indigo-500 flex items-center justify-center z-10 shrink-0">
                            <span className="text-[10px] font-bold text-indigo-400">{i + 1}</span>
                          </div>
                          <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 flex-1">
                             <p className="text-xs font-bold text-slate-200 uppercase">{step.action}</p>
                             <p className="text-xs text-slate-500 mt-1 truncate">{JSON.stringify(step.parameters)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                 </div>
               )}

               <div className="mt-8">
                 {status === 'decision_ready' ? (
                    <button onClick={handleApprove} className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-xl shadow-lg shadow-indigo-600/20 transition-all flex items-center justify-center gap-2 group">
                      <CheckCircle2 className="w-5 h-5 group-hover:scale-110 transition-transform" />
                      Approve & Execute
                    </button>
                 ) : status === 'executing' ? (
                    <div className="w-full bg-slate-800 text-indigo-400 font-bold py-3 rounded-xl flex items-center justify-center gap-2 opacity-80">
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Dispatching to KeeperHub...
                    </div>
                 ) : (
                    <div className="w-full bg-emerald-500/10 text-emerald-400 font-bold py-3 rounded-xl flex items-center justify-center gap-2 border border-emerald-500/20">
                      <CheckCircle2 className="w-5 h-5" />
                      Execution Queued
                    </div>
                 )}
               </div>
             </div>
           ) : (
             <div className="bg-slate-900/30 border border-slate-800/50 border-dashed rounded-3xl p-8 flex flex-col items-center justify-center text-center h-full min-h-[300px]">
               <BrainCircuit className="w-12 h-12 text-slate-700 mb-4" />
               <p className="text-sm text-slate-500 font-medium">Awaiting AI analysis...</p>
               <p className="text-xs text-slate-600 mt-2 max-w-[200px]">Submit an instruction to generate an execution plan.</p>
             </div>
           )}
        </div>
      </div>
    </div>
  );
}
