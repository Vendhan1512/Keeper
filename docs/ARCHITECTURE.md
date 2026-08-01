# Architecture Diagrams

## 1. High Level Architecture

```mermaid
flowchart LR
    A[User] -->|Intent| B[AI Agent]
    B -->|Execution Plan| C[KeeperHub]
    C -->|Transactions| D[Blockchain]
```

## 2. Backend Flow

```mermaid
flowchart TD
    A[Frontend] -->|JSON/REST| B[API Gateway]
    B -->|Validated Request| C[Execution Engine]
    C -->|MCP Command| D[KeeperHub]
    D -->|Signed Tx| E[Ethereum / EVM]
```

## 3. AI Pipeline

```mermaid
flowchart LR
    A[Planner Node] -->|Draft Plan| B[Risk Node]
    B -->|Risk Assessment| C[Decision Engine]
    C -->|Final Approval| D[Execution]
```

## 4. Database ER Diagram

```mermaid
erDiagram
    USER ||--o{ SESSION : creates
    USER ||--o{ WALLET : owns
    USER {
        string id PK
        string address
        string role
        datetime createdAt
    }
    WALLET {
        string id PK
        string userId FK
        string chainId
        decimal balance
    }
    SESSION {
        string jwt PK
        string userId FK
        datetime expiry
        string permissions
    }
    EXECUTION_LOG ||--|{ SESSION : tracks
    EXECUTION_LOG {
        string id PK
        string sessionId FK
        string intent
        string txHash
        string status
    }
```

## Core Strategy
This project is structured as a monorepo utilizing Turborepo and `pnpm` workspaces. It segregates logic strictly across isolated domains.

## Security Boundaries
**Zero Trust Frontend**: The frontend React application operates in a zero-trust environment. 
- It **NEVER** possesses, reads, or transmits API keys, private keys, or MCP server credentials.
- All KeeperHub credentials are strictly isolated to the backend Node.js environment.
- The frontend only communicates via the structured Execution API (`/api/v1/execution/run`).
