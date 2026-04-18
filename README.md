# CampaignOS

> Intelligence-Led Campaign Operations — Agentic AI Marketing Platform

An autonomous multi-agent system that takes a campaign brief and independently researches, strategizes, creates content, publishes, monitors, and learns — across every marketing channel — while compounding client-specific intelligence over time.

## Architecture

```
campaignos/
├── apps/
│   ├── web/           # Next.js 15 — main UI (dark-luxury war room)
│   └── api/           # NestJS 11 — backend API + agent runtime
├── packages/
│   ├── agents/        # LangGraph agent definitions (12 agents)
│   ├── memory/        # 6-layer memory system
│   ├── rag/           # RAG pipeline (ingestion + retrieval)
│   ├── mcp-bus/       # MCP integration bus
│   ├── llm-router/    # LiteLLM multi-model router
│   ├── db/            # Supabase schema + migrations
│   ├── ui/            # Shadcn/ui component library
│   └── shared/        # Shared types, schemas, utils
└── infra/             # Docker, deployment configs
```

## Getting Started

```bash
pnpm install
pnpm dev         # Start all services
pnpm dev:web     # Start Next.js only
pnpm dev:api     # Start NestJS only
```

## Tech Stack

| Layer               | Technology                                         |
| ------------------- | -------------------------------------------------- |
| Frontend            | Next.js 15, TypeScript, Tailwind CSS v4, Shadcn/ui |
| Backend             | NestJS 11, TypeScript, Passport JWT                |
| Agent Orchestration | LangGraph.js                                       |
| LLM Interface       | LiteLLM (Claude Sonnet 4.5 primary)                |
| Database            | Supabase (Postgres + pgvector + RLS)               |
| Cache               | Upstash Redis                                      |
| Observability       | Pino, LangSmith, Sentry                            |
| Payments            | Stripe                                             |

## License

Proprietary — All rights reserved.
