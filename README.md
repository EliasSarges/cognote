# Cognote

App de notas com exercícios de revisão gerados a partir das próprias anotações: você escreve, transforma trechos em exercícios e revisa o conteúdo depois.

**Demo:** [cognote-seven.vercel.app](https://cognote-seven.vercel.app)

## Funcionalidades

- Editor de notas em blocos, com organização em árvore, arrastar e soltar e busca
- Exercícios de lacunas (cloze), múltipla escolha, verdadeiro/falso e resposta digitada
- Criação de lacunas selecionando trechos da própria nota
- Fila de revisão e sessões de prática, com resumo das respostas e prática livre
- Login com sessão e logout
- Layout adaptado para celular e telas de toque

## Stack

- **Front-end:** Next.js 16 (App Router), React 19, TypeScript
- **UI:** Material UI, BlockNote (editor) e dnd-kit (arrastar e soltar)
- **Qualidade:** ESLint, Prettier, Husky e lint-staged

## Arquitetura

O front-end se comunica com uma API própria por meio de um proxy no Next.js (`app/api/[...path]`), que repassa a sessão, aplica timeout e encaminha o IP do cliente. O cliente HTTP compartilhado trata sessão expirada (401, redirecionando para o login) e excesso de requisições (429, pausando novas chamadas).

## Como rodar

```bash
pnpm install
pnpm dev
```

Crie um arquivo `.env.local` com as variáveis:

```
API_URL=   # endereço da API
API_KEY=   # chave configurada na API
```

A aplicação fica disponível em http://localhost:3000.
