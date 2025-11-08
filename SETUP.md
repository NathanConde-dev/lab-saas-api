# Guia de Configuração - Variáveis de Ambiente

Este guia ajuda você a configurar as variáveis de ambiente necessárias para executar a API.

## Passo 1: Criar arquivo .env

Na pasta `api`, crie um arquivo chamado `.env` (sem extensão).

## Passo 2: Configurar variáveis obrigatórias

### DATABASE_URL (Obrigatório)

Esta é a única variável obrigatória para iniciar o servidor. Configure a connection string do PostgreSQL:

**Formato:**
```
postgresql://usuario:senha@host:porta/banco
```

**Exemplos:**

- **PostgreSQL Local:**
```env
DATABASE_URL="postgresql://postgres:senha123@localhost:5432/lab_saas"
```

- **PostgreSQL Remoto (ex: Railway, Render, AWS RDS):**
```env
DATABASE_URL="postgresql://usuario:senha@host.railway.app:5432/railway"
```

**Como obter:**
- Se estiver usando PostgreSQL local, configure usuário e senha
- Se estiver usando um serviço cloud (Railway, Render, AWS RDS, etc.), eles fornecem a connection string no painel

## Passo 3: Configurar variáveis opcionais (mas recomendadas)

### Efí Bank (Para processamento de pagamentos)

1. Acesse https://app.sejaefi.com.br
2. Vá em Configurações > API
3. Copie o Client ID e Client Secret

```env
EFI_CLIENT_ID=seu_client_id_aqui
EFI_CLIENT_SECRET=seu_client_secret_aqui
EFI_SANDBOX=true
EFI_PIX_KEY=sua_chave_pix_aqui
```

**Nota:** Se não configurar, os endpoints de pagamento não funcionarão.


## Passo 4: Configurar servidor (opcional)

```env
PORT=3000
HOST=0.0.0.0
```

## Exemplo completo de .env

```env
# Database (OBRIGATÓRIO)
DATABASE_URL="postgresql://postgres:senha123@localhost:5432/lab_saas"

# Efí Bank (Opcional - necessário para pagamentos)
EFI_CLIENT_ID=seu_client_id
EFI_CLIENT_SECRET=seu_client_secret
EFI_SANDBOX=true
EFI_PIX_KEY=sua-chave-pix@email.com

# Server (Opcional)
PORT=3000
HOST=0.0.0.0
```

## Validação

Após criar o arquivo `.env`, execute:

```bash
npm run dev
```

Se houver algum erro relacionado a variáveis de ambiente, verifique:
1. Se o arquivo `.env` está na pasta `api/`
2. Se todas as variáveis obrigatórias estão preenchidas
3. Se não há espaços extras ou aspas incorretas

## Segurança

⚠️ **IMPORTANTE:**
- Nunca commite o arquivo `.env` no Git
- O arquivo `.env` já está no `.gitignore`
- Mantenha suas chaves secretas seguras
- Use variáveis de ambiente diferentes para desenvolvimento e produção

