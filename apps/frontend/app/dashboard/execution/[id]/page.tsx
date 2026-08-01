'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Loader2, CheckCircle2, AlertCircle, Clock, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function ExecutionDashboard() {
  const { id } = useParams();
  const [executionState, setExecutionState] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    // Connect to SSE stream
    const eventSource = new EventSource(`/api/v1/execution/stream/${id}`);

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        setExecutionState(data);
      } catch (e) {
        console.error("Failed to parse SSE data", e);
      }
    };

    eventSource.addEventListener('end', () => {
      eventSource.close();
    });

    eventSource.onerror = (err) => {
      console.error("SSE Error:", err);
      // Fallback polling or just show error
      setError("Lost connection to real-time updates.");
      eventSource.close();
    };

    return () => {
      eventSource.close();
    };
  }, [id]);

  if (!executionState && !error) {
    return (
      <div className="flex h-screen items-center justify-center bg-zinc-950 text-white">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-12 w-12 animate-spin text-blue-500" />
          <h2 className="text-xl font-semibold tracking-tight">Initializing Dashboard...</h2>
          <p className="text-zinc-400">Connecting to Execution Engine for {id}</p>
        </div>
      </div>
    );
  }

  const getStatusProgress = (status: string) => {
    switch (status) {
      case 'CREATED': return 5;
      case 'QUEUED': return 10;
      case 'VALIDATING': return 20;
      case 'VALIDATED': return 30;
      case 'SIMULATING': return 40;
      case 'READY': return 50;
      case 'SUBMITTING': return 60;
      case 'SUBMITTED': return 70;
      case 'MEMPOOL': return 75;
      case 'MINED': return 80;
      case 'CONFIRMED': return 90;
      case 'FINALIZED': return 95;
      case 'COMPLETED': return 100;
      case 'FAILED': return 100;
      case 'TIMEOUT': return 100;
      case 'CANCELLED': return 100;
      default: return 0;
    }
  };

  const getStatusColor = (status: string) => {
    if (['COMPLETED', 'FINALIZED'].includes(status)) return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50';
    if (['FAILED', 'TIMEOUT', 'CANCELLED'].includes(status)) return 'bg-red-500/20 text-red-400 border-red-500/50';
    return 'bg-blue-500/20 text-blue-400 border-blue-500/50';
  };

  const isTerminal = ['COMPLETED', 'FINALIZED', 'FAILED', 'TIMEOUT', 'CANCELLED'].includes(executionState?.state);
  const isSuccess = ['COMPLETED', 'FINALIZED'].includes(executionState?.state);

  return (
    <div className="min-h-screen bg-zinc-950 p-6 md:p-12 text-zinc-50 selection:bg-blue-500/30">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">
              Execution Dashboard
            </h1>
            <p className="text-zinc-400 font-mono text-sm mt-2 flex items-center gap-2">
              ID: {id}
            </p>
          </div>
          <Badge variant="outline" className={`px-4 py-1.5 text-sm uppercase tracking-wider ${getStatusColor(executionState?.state)}`}>
            {executionState?.state || 'CONNECTING'}
          </Badge>
        </div>

        {error && (
          <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/50 text-red-400 flex items-center gap-3">
            <AlertCircle className="w-5 h-5" />
            <p>{error}</p>
          </div>
        )}

        {/* Main Status Card */}
        <Card className="bg-zinc-900/50 border-zinc-800 backdrop-blur-xl shadow-2xl">
          <CardHeader>
            <CardTitle className="text-zinc-100 flex items-center gap-2">
              <Clock className="w-5 h-5 text-zinc-400" />
              Real-Time Progress
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="relative pt-2">
              <Progress 
                value={getStatusProgress(executionState?.state)} 
                className="h-3 bg-zinc-800" 
                // Shadcn progress inner bar style can be overridden if needed, relying on default for now
              />
              <motion.div 
                className="absolute right-0 -top-2 flex items-center gap-2 text-sm text-zinc-400"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                {getStatusProgress(executionState?.state)}%
              </motion.div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6">
              
              <div className="space-y-1">
                <p className="text-sm font-medium text-zinc-500">Timestamp</p>
                <p className="font-mono text-zinc-200">
                  {executionState?.timestamp ? new Date(executionState.timestamp).toLocaleTimeString() : '---'}
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-sm font-medium text-zinc-500">State Details</p>
                <p className="text-zinc-200 capitalize">
                  {executionState?.details?.message || executionState?.details?.reason || 'Processing...'}
                </p>
              </div>

            </div>
          </CardContent>
        </Card>

        {/* Transaction Details (Only shown if details are available in the event) */}
        <AnimatePresence>
          {executionState?.details?.transactionHash && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card className="bg-zinc-900/50 border-zinc-800 backdrop-blur-xl">
                <CardHeader>
                  <CardTitle className="text-zinc-100">Transaction Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 font-mono text-sm">
                  
                  <div className="flex justify-between items-center p-3 rounded bg-zinc-950 border border-zinc-800">
                    <span className="text-zinc-500">Transaction Hash</span>
                    <a 
                      href={executionState.details.explorerUrl || '#'} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-blue-400 hover:text-blue-300 flex items-center gap-2"
                    >
                      {executionState.details.transactionHash.substring(0, 14)}...
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>

                  <div className="flex justify-between items-center p-3 rounded bg-zinc-950 border border-zinc-800">
                    <span className="text-zinc-500">Gas Used</span>
                    <span className="text-zinc-200">{executionState.details.gasUsed || 'Estimating...'}</span>
                  </div>

                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Terminal State Message */}
        <AnimatePresence>
          {isTerminal && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className={`p-6 rounded-xl border flex items-center gap-4 ${
                isSuccess 
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                  : 'bg-red-500/10 border-red-500/30 text-red-400'
              }`}
            >
              {isSuccess ? <CheckCircle2 className="w-8 h-8" /> : <AlertCircle className="w-8 h-8" />}
              <div>
                <h3 className="font-semibold text-lg">
                  Execution {isSuccess ? 'Completed Successfully' : 'Failed'}
                </h3>
                <p className="opacity-80 text-sm">
                  {executionState?.details?.message || 'The pipeline reached a terminal state.'}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
}
