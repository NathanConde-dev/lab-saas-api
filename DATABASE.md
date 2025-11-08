# Guia de Configuração do Banco de Dados - PostgreSQL

Este guia explica como criar e gerenciar o esquema do banco de dados PostgreSQL usando Prisma.

## 📋 Pré-requisitos

1. ✅ PostgreSQL instalado e rodando (local ou remoto)
2. ✅ Arquivo `.env` configurado com:
   - `DATABASE_URL` (connection string do PostgreSQL)

## 🚀 Passo a Passo

### 1. Gerar o Cliente Prisma

Primeiro, gere o cliente Prisma baseado no schema:

```bash
npm run prisma:generate
```

### 2. Criar a Primeira Migração

Crie a primeira migração do banco de dados:

```bash
npm run prisma:migrate
```

Este comando irá:
- Criar a pasta `prisma/migrations/` (se não existir)
- Gerar os arquivos SQL de migração
- Aplicar as migrações no banco PostgreSQL
- Criar as tabelas: `users`, `payments`, `coupons`

**Nota:** O Prisma vai pedir um nome para a migração. Use algo como: `init` ou `initial_schema`

### 3. (Opcional) Popular com Dados Iniciais

Execute o seed para popular o banco com dados de exemplo:

```bash
npm run prisma:seed
```

Isso criará cupons de exemplo no banco.

## 📝 Comandos Disponíveis

### Desenvolvimento

```bash
# Criar uma nova migração
npm run prisma:migrate

# Aplicar migrações pendentes (produção)
npm run prisma:migrate:deploy

# Sincronizar schema sem criar migração (útil para prototipagem)
npm run prisma:push

# Gerar cliente Prisma
npm run prisma:generate

# Abrir Prisma Studio (interface visual do banco)
npm run prisma:studio

# Popular banco com dados iniciais
npm run prisma:seed
```

### Setup Completo (Tudo de uma vez)

```bash
npm run db:setup
```

Este comando executa:
1. `prisma:generate` - Gera o cliente
2. `prisma:migrate` - Cria e aplica migrações
3. `prisma:seed` - Popula dados iniciais

## 🔍 Verificar se Funcionou

### Opção 1: Prisma Studio

```bash
npm run prisma:studio
```

Isso abrirá uma interface web em `http://localhost:5555` onde você pode visualizar e editar os dados.

### Opção 2: Cliente PostgreSQL

Use qualquer cliente PostgreSQL (pgAdmin, DBeaver, TablePlus, etc.):

1. Conecte-se ao seu banco PostgreSQL
2. Navegue até o schema `public`
3. Você deve ver as tabelas: `users`, `payments`, `coupons`

### Opção 3: Verificar via SQL

Conecte-se ao PostgreSQL e execute:

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_type = 'BASE TABLE';
```

Você deve ver: `users`, `payments`, `coupons`, `_prisma_migrations`

## 📊 Estrutura das Tabelas

### users
- `id` (UUID, Primary Key)
- `name` (String)
- `email` (String, Unique)
- `phone` (String)
- `cpf` (String, Unique)
- `createdAt` (DateTime)
- `updatedAt` (DateTime)

### payments
- `id` (UUID, Primary Key)
- `userId` (UUID, Foreign Key → users.id)
- `amount` (Float)
- `discountAmount` (Float)
- `finalAmount` (Float)
- `paymentMethod` (Enum: CREDIT_CARD, PIX)
- `installments` (Int)
- `status` (Enum: PENDING, PROCESSING, APPROVED, REJECTED, EXPIRED, CANCELLED)
- `pixQrCode` (String, nullable)
- `pixKey` (String, nullable)
- `pixExpiresAt` (DateTime, nullable)
- `efiTransactionId` (String, nullable)
- `couponCode` (String, nullable, Foreign Key → coupons.code)
- `createdAt` (DateTime)
- `updatedAt` (DateTime)

### coupons
- `code` (String, Primary Key)
- `description` (String, nullable)
- `discountType` (Enum: PERCENTAGE, FIXED)
- `discountValue` (Float)
- `minAmount` (Float, nullable)
- `maxDiscount` (Float, nullable)
- `validFrom` (DateTime)
- `validUntil` (DateTime, nullable)
- `maxUses` (Int, nullable)
- `currentUses` (Int)
- `isActive` (Boolean)
- `createdAt` (DateTime)
- `updatedAt` (DateTime)

## 🔄 Atualizar o Schema

Quando você modificar o `schema.prisma`:

1. **Criar nova migração:**
   ```bash
   npm run prisma:migrate
   ```

2. **Ou sincronizar diretamente (sem migração):**
   ```bash
   npm run prisma:push
   ```

## ⚠️ Troubleshooting

### Erro: "Can't reach database server"

- Verifique se o `.env` está configurado corretamente
- Confirme que `DATABASE_URL` está correta
- Teste a conexão com o PostgreSQL usando um cliente (psql, pgAdmin, etc.)

### Erro: "Migration failed"

- Verifique se há conflitos com tabelas existentes
- Use `prisma:push` para sincronizar sem criar migração
- Ou delete as tabelas no PostgreSQL e rode novamente

### Erro: "Schema validation error"

- Verifique se o `schema.prisma` está correto
- Execute `npm run prisma:generate` primeiro

## 📚 Recursos

- [Documentação Prisma](https://www.prisma.io/docs)
- [Prisma Migrate](https://www.prisma.io/docs/concepts/components/prisma-migrate)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)

