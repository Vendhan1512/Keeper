# KeeperHub AI Agent

## 🚀 Project
KeeperHub AI Agent is a next-generation intent-based execution engine that leverages Large Language Models (LLMs) to plan, validate, and execute complex on-chain DeFi strategies securely and autonomously. 

## 🚨 Problem
Interacting with decentralized finance is overwhelmingly manual, risky, and error-prone. Users must navigate multiple fragmented interfaces, understand deep technical concepts, and manage transactions sequentially. This friction prevents mass adoption and exposes users to significant operational risks.

## 💡 Solution
KeeperHub acts as a conversational co-pilot for your wallet. You simply state your intent (e.g., "Swap 100 USDC to ETH and deposit into Aave"), and our AI pipeline converts this human intent into a deterministically validated, multi-step transaction plan executed flawlessly on-chain.

## 🏗️ Architecture
The system is built as an enterprise-grade Turborepo monorepo encompassing:
- **Frontend**: Next.js 15, TailwindCSS, Wagmi, RainbowKit.
- **Backend**: Express, BullMQ, Redis, Zod, structured logging.
- **Execution Pipeline**: LangGraph orchestrated AI intent parsing and execution.

See [ARCHITECTURE.md](./docs/ARCHITECTURE.md) for deeper technical specifications.

## 🧠 AI Pipeline
The AI engine is strictly sandboxed. It follows a linear `LangGraph` flow:
`Intent Node` → `Context Node` → `Market Node` → `Portfolio Node` → `Risk Node` → `Decision Engine` → `Execution Planner`.
The AI output is deterministically validated before execution.

## ⛓️ KeeperHub
KeeperHub provides the secure execution layer. It abstracts the complexities of the Model Context Protocol (MCP), ensuring the frontend operates in a Zero-Trust environment without direct access to sensitive API keys or private execution contexts.

## ✨ Features
- **Conversational Interface**: Chat directly with your wallet.
- **Risk Validation**: Automated pre-execution security and liquidity checks.
- **Operations Dashboard**: Live queue status and transaction tracking.
- **Deterministic Execution**: Zero-hallucination strictly typed transaction payloads.

## 📸 Screenshots
*(Insert Screenshots Here)*
- `dashboard.png` (Live Operations View)
- `chat.png` (AI Intent Parsing)
- `audit.png` (Transaction Audit Timeline)

## 📦 Installation
```bash
# Clone the repository
git clone https://github.com/keeperhub/keeperhub-ai-agent.git

# Install dependencies
pnpm install

# Build workspace
pnpm run build
```

## 🚀 Deployment
- **Frontend**: Ready for Vercel deployment (`pnpm run build` from `apps/frontend`).
- **Backend**: Ready for Railway, Render, or Fly.io. A Redis instance is required for the BullMQ execution queue and route caching.

## 🎬 Demo
See [DEMO_SCRIPT.md](./docs/DEMO_SCRIPT.md) for the live walkthrough script and video links.

## 🔮 Future Work
- Intent-based cross-chain bridging (LayerZero integration).
- Automated yield farming loops based on market sentiment.
- Account Abstraction (EIP-4337) integration for gasless transactions.
