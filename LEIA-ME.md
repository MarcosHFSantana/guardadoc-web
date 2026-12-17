# GuardaDoc Web

Aplicativo web (React, Vite e TypeScript) do projeto extensionista GuardaDoc, da UniEVANGÉLICA.
Usa o Supabase (autenticação, banco PostgreSQL e armazenamento privado) e só deve ser testado com dados fictícios.

## Como executar
1. Instale o Node.js.
2. Na pasta do projeto: `npm install`
3. Crie o arquivo `.env` com base no `.env.example`, usando a URL e a chave pública (anon) do projeto do Supabase. Esse arquivo não é versionado.
4. `npm run dev` e abra o endereço mostrado no terminal (normalmente http://localhost:5173).

## Funcionalidades
- Login por e-mail e senha, com sessão mantida no navegador
- Novo relatório com título, descrição, local, data e foto (seleção de arquivo ou câmera do aparelho), com pré-visualização
- Envio com mensagem de falha, dados mantidos e novo envio
- Lista com filtros por status e por data
- Detalhes com a foto (endereço temporário assinado), marcar como revisado e excluir com confirmação

## Banco de dados
Usa a tabela `relatorios` e o bucket privado `relatorios` do Supabase, com políticas de acesso por usuário (RLS).

## Limitações
Sem perfis Operador e Supervisora, uma foto por relatório e sem filtro por categoria.
