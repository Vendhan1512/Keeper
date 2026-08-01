# Live Demo Script

**Target Duration**: strictly under 5 minutes.
**Presenter Requirements**: 
- Local environment running (`pnpm dev`)
- MetaMask or injected wallet with testnet funds available.
- Browser console closed to maximize screen space.

---

### Minute 0:00 - 1:00 (Introduction & Connect Wallet)
- **0:00 - 0:15**: "Welcome to KeeperHub AI Agent. The problem with DeFi today is that executing complex strategies requires deep technical knowledge and manual navigation across multiple fragmented interfaces."
- **0:15 - 0:30**: "KeeperHub solves this by acting as a conversational co-pilot for your wallet. Let's see it in action."
- **0:30 - 0:45**: *Click "Connect Wallet"*. "We authenticate via SIWE (Sign-In with Ethereum), ensuring a secure, zero-trust connection where the frontend never touches sensitive keys."
- **0:45 - 1:00**: *Portfolio Loads*. "Once connected, our Portfolio Node aggregates our on-chain positions instantly."

### Minute 1:00 - 2:00 (AI Intent & Execution Plan)
- **1:00 - 1:30**: "I will now state my intent in plain English." *Type in chat: 'Swap 100 USDC to WETH and bridge it to Arbitrum.'*
- **1:30 - 1:45**: "Behind the scenes, our LangGraph AI pipeline parses this intent. The Context and Market nodes fetch live gas fees and slippage parameters."
- **1:45 - 2:00**: "Before anything happens, the AI Planner presents a deterministic Execution Plan. As you can see, no hallucinations, just strictly typed payloads."

### Minute 2:00 - 3:00 (Approval & KeeperHub Execution)
- **2:00 - 2:20**: "Crucially, the Risk Node has analyzed this transaction and flagged it as safe based on liquidity constraints."
- **2:20 - 2:30**: *Click "Approve Plan"*. "I approve the plan. The backend Execution Engine now takes over."
- **2:30 - 3:00**: "This is where KeeperHub shines. It securely handles the MCP complexity, processing the queued jobs with exponential backoff and dispatching them to the blockchain."

### Minute 3:00 - 4:00 (Confirmation & Operations Dashboard)
- **3:00 - 3:30**: *Show transaction confirmation modal.* "The transaction is confirmed on-chain. We can click the block explorer link to verify."
- **3:30 - 4:00**: *Switch to Operations Dashboard tab.* "If we look at our live Operations Dashboard, we can see the real-time queue throughput, gas metrics, and any dead-letter queue (DLQ) anomalies. Our backend is powered by Redis caching for high performance."

### Minute 4:00 - 5:00 (Audit Timeline & Conclusion)
- **4:00 - 4:30**: *Navigate to Audit Timeline.* "Every action the AI takes is recorded in an immutable Audit Timeline. This provides complete transparency into the Decision Engine's reasoning."
- **4:30 - 4:50**: *Check Portfolio.* "Finally, checking back on our portfolio, our balances are updated."
- **4:50 - 5:00**: "KeeperHub AI Agent abstracts the complexity of DeFi into a simple, secure conversation. Thank you."
