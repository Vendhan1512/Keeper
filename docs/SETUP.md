# Setup Guide

## Prerequisites
- Node.js 22 LTS
- pnpm and turborepo
- Docker Desktop

## Initialization
1. Start the databases: \`docker-compose up -d\`
2. Install dependencies: \`pnpm install\`
3. Setup the database: \`cd apps/backend && npx prisma db push\`
4. Start development: \`pnpm dev\`
