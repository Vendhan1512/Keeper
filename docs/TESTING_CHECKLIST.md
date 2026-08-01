# KeeperHub Testing Checklist

Use this checklist during the final Bug Bash (Workstream 11) to manually and automatically verify all core functionalities before submission.

## 1. Wallet & Auth
- [ ] **UI:** RainbowKit modal opens correctly on all breakpoints.
- [ ] **Connection:** Wallet connects successfully with MetaMask.
- [ ] **Network:** App enforces connection to the designated Testnet (e.g., Base Sepolia).
- [ ] **Auth:** SIWE flow completes and backend successfully provisions a JWT.
- [ ] **Session:** JWT correctly attaches as a Bearer token to subsequent API requests.

## 2. AI Pipeline (LangGraph)
- [ ] **Intent Node:** Correctly parses conversational text (e.g., "Swap 100 USDC to WETH") into structured intent payloads.
- [ ] **Portfolio Node:** Accurately retrieves context for the LLM.
- [ ] **Risk Node:** Rejects execution plans that exceed predefined slippage or concentration risk limits.
- [ ] **Planner Node:** Output strictly adheres to the JSON execution schema without markdown wrappers or hallucinations.

## 3. KeeperHub Execution
- [ ] **API Gateway:** `/api/v1/execution/run` validates incoming payloads using Zod middleware.
- [ ] **Queue:** Jobs successfully enter the BullMQ `keeper-execution` queue.
- [ ] **Retry Logic:** `KeeperHubAdapter` triggers exponential backoff correctly upon simulated network failure.
- [ ] **DLQ:** Fatal job failures are routed correctly to the `keeper-dlq` Dead-Letter Queue.

## 4. Audit & Analytics
- [ ] **Backend Logging:** Every pipeline step emits a structured JSON log.
- [ ] **Audit UI:** The frontend Audit Timeline accurately renders the sequence of events (Intent -> Plan -> Approval -> Execution).
- [ ] **Portfolio UI:** Portfolio balances update reflecting the mock post-transaction state.

## 5. Notifications & SSE
- [ ] **WebSocket/SSE:** Frontend receives live state updates ("Pending", "Executing", "Confirmed") when a job progresses through BullMQ.
