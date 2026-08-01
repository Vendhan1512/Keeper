'use client';

import { useState } from 'react';
import axios from 'axios';
import { Search, History, CheckCircle2, AlertCircle, RefreshCw, FileText } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useEffect, Suspense } from 'react';

function AuditContent() {
  const searchParams = useSearchParams();
  const initialId = searchParams.get('id') || '';
  
  const [executionId, setExecutionId] = useState(initialId);
  const [trace, setTrace] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTrace = async (id: string) => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await axios.get(`http://localhost:3001/api/v1/audit/timeline/${id}`, {
        headers: { Authorization: `Bearer demo_token` }
      });
      if (res.data.success) {
        setTrace(res.data.trace);
      } else {
        setError('Failed to load audit trace.');
      }
    } catch (e: any) {
      setError(e.message || 'Execution ID not found in audit logs.');
      setTrace(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (initialId) {
      fetchTrace(initialId);
    }
  }, [initialId]);

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-5xl mx-auto">
      
      {/* Header */}
      <div className="flex items-center gap-4 bg-slate-900/50 backdrop-blur-xl border border-slate-800 p-8 rounded-3xl shadow-xl">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-emerald-500 flex items-center justify-center shadow-lg shadow-indigo-500/20 shrink-0">
           <Search className="w-8 h-8 text-white" />
        </div>
        <div className="flex-1">
          <h1 className="text-3xl font-black text-white">Audit Explorer</h1>
          <p className="text-slate-400 mt-1">Deep inspection of execution trails, AI decisions, and on-chain receipts.</p>
        </div>
        <div className="w-96 relative">
           <Search className="w-5 h-5 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2" />
           <input 
             type="text" 
             value={executionId}
             onChange={e => setExecutionId(e.target.value)}
             onKeyDown={e => e.key === 'Enter' && fetchTrace(executionId)}
             placeholder="Enter Execution ID..."
             className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 pl-12 pr-4 text-sm text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
           />
        </div>
      </div>

      {isLoading && (
         <div className="py-24 flex flex-col items-center justify-center text-slate-500">
           <RefreshCw className="w-8 h-8 animate-spin text-indigo-500 mb-4" />
           <p>Retrieving cryptographic audit trail...</p>
         </div>
      )}

      {error && !isLoading && (
         <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-6 rounded-2xl text-center">
           <AlertCircle className="w-8 h-8 mx-auto mb-2" />
           <p className="font-bold">Audit Lookup Failed</p>
           <p className="text-sm mt-1">{error}</p>
         </div>
      )}

      {trace && !isLoading && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
           
           {/* Left Column: Timeline */}
           <div className="lg:col-span-2 space-y-6">
              
              <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-3xl p-8 shadow-xl">
                 <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                   <History className="w-5 h-5 text-indigo-400" />
                   Immutable Timeline
                 </h3>
                 
                 <div className="space-y-6 relative before:absolute before:inset-y-0 before:left-[1.35rem] before:w-px before:bg-slate-800 ml-2">
                   {trace.events.map((event: any, i: number) => {
                     const isError = event.type.includes('FAILED') || event.type.includes('ERROR');
                     const isSuccess = event.type.includes('COMPLETED') || event.type.includes('CONFIRMED');
                     return (
                       <div key={i} className="relative flex gap-6">
                         <div className={`w-10 h-10 rounded-full border-4 border-slate-900 flex items-center justify-center shrink-0 z-10 ${
                           isError ? 'bg-rose-500' : isSuccess ? 'bg-emerald-500' : 'bg-indigo-500'
                         }`}>
                           {isError ? <AlertCircle className="w-4 h-4 text-white" /> : isSuccess ? <CheckCircle2 className="w-4 h-4 text-white" /> : <div className="w-2 h-2 bg-white rounded-full"></div>}
                         </div>
                         <div className="pt-2 flex-1">
                           <div className="flex items-center justify-between mb-1">
                             <h4 className="font-bold text-slate-200">{event.type}</h4>
                             <span className="text-xs font-mono text-slate-500">{new Date(event.timestamp).toLocaleTimeString()}</span>
                           </div>
                           <p className="text-xs text-slate-400 mb-2 font-mono">Source: {event.sourceModule}</p>
                           <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs font-mono text-slate-300 overflow-x-auto">
                             <pre>{JSON.stringify(event.payload, null, 2)}</pre>
                           </div>
                         </div>
                       </div>
                     )
                   })}
                 </div>
              </div>

           </div>

           {/* Right Column: Summaries */}
           <div className="lg:col-span-1 space-y-6">
              
              {trace.aiReasoning && (
                <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 shadow-xl">
                  <h3 className="font-bold text-white mb-4 flex items-center gap-2">
                    <BrainCircuit className="w-4 h-4 text-emerald-400" />
                    AI Decision Context
                  </h3>
                  <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-xl p-4 text-sm text-slate-300 leading-relaxed mb-4">
                    {trace.aiReasoning.chosenStrategy}
                  </div>
                  <div className="text-xs space-y-2">
                    <div className="flex justify-between border-b border-slate-800 pb-2">
                       <span className="text-slate-500">Confidence</span>
                       <span className="font-bold text-emerald-400">{(trace.aiReasoning.confidenceScore * 100).toFixed(0)}%</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-800 pb-2">
                       <span className="text-slate-500">Alternatives Evaluated</span>
                       <span className="font-bold">{trace.aiReasoning.alternativesEvaluated}</span>
                    </div>
                  </div>
                </div>
              )}

              {trace.executionDetails && (
                <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 shadow-xl">
                  <h3 className="font-bold text-white mb-4 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-indigo-400" />
                    Final Execution State
                  </h3>
                  <div className="text-xs space-y-3">
                    <div className="flex justify-between border-b border-slate-800 pb-2">
                       <span className="text-slate-500">Status</span>
                       <span className={`font-bold uppercase ${trace.executionDetails.status === 'completed' ? 'text-emerald-400' : 'text-amber-400'}`}>
                         {trace.executionDetails.status}
                       </span>
                    </div>
                    <div className="flex justify-between border-b border-slate-800 pb-2">
                       <span className="text-slate-500">Action</span>
                       <span className="font-bold uppercase">{trace.executionDetails.action}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-800 pb-2">
                       <span className="text-slate-500">Network</span>
                       <span className="font-bold uppercase">{trace.executionDetails.chain}</span>
                    </div>
                    {trace.executionDetails.transactionHash && (
                      <div className="flex flex-col gap-1 border-b border-slate-800 pb-2">
                         <span className="text-slate-500">Transaction Hash</span>
                         <a href={trace.executionDetails.explorerUrl} target="_blank" className="font-mono text-indigo-400 underline truncate">
                           {trace.executionDetails.transactionHash}
                         </a>
                      </div>
                    )}
                  </div>
                </div>
              )}

           </div>

        </div>
      )}

    </div>
  );
}

export default function AuditPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center">Loading...</div>}>
      <AuditContent />
    </Suspense>
  );
}
