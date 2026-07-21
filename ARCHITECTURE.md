# Architecture

## Monorepo Structure
- **apps/**: Contains the main application surfaces.
  - `frontend/`: Next.js web application.
  - `backend/`: Express Node.js application.
- **packages/**: Shared logic and utilities.
  - `ai/`: AI reasoning and tool-calling using LangGraph.
  - `blockchain/`: Viem and ethers.js interactions.
  - `keeperhub/`: SDK for interacting with KeeperHub.
  - `shared/`: Shared types and constants.
- **services/**: Containerized infrastructure configurations (PostgreSQL, Redis).
