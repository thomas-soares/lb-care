# LB Care

Aplicação web progressiva para organizar a rotina de cuidados, prescrições, estoque, observações diárias e histórico clínico.

## Requisitos

- Node.js compatível com Next.js 16
- `pnpm`
- Docker Desktop para executar o Supabase localmente

## Configuração local

```powershell
pnpm install
Copy-Item .env.example .env.local
pnpm exec supabase start
pnpm exec supabase db reset
pnpm dev
```

Preencha `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` em `.env.local` com os valores exibidos pelo Supabase local. O arquivo `.env.local` não deve ser versionado.

No painel do Supabase, permita os redirects `http://localhost:3000/auth/callback` e a URL de produção terminada em `/auth/callback` em **Authentication → URL Configuration**.

## Desenvolvimento

```powershell
pnpm typecheck
pnpm lint
pnpm format:check
pnpm test:coverage
pnpm test:stories
pnpm build
pnpm storybook
```

`pnpm test:coverage` preserves the current project-wide coverage baseline and requires 80% line coverage on changed production files, plus 80% branch coverage when the file contains branches.

## Publicação

O projeto usa Vercel. Pushes para `main` publicam a versão de produção; outras branches geram previews.
