# API de Checkout de Pagamento - Lab SaaS

API desenvolvida com Fastify, Prisma e PostgreSQL para processamento de pagamentos com integração ao gateway Efí Bank.

## 🚀 Funcionalidades

- ✅ Checkout com campos de usuário (Nome, Email, Telefone, CPF)
- ✅ Pagamento via Cartão de Crédito (até 12 parcelas)
- ✅ Pagamento via Pix (QR Code com expiração de 60 minutos)
- ✅ Sistema de cupons de desconto
- ✅ Integração completa com Efí Bank
- ✅ Documentação Swagger/OpenAPI completa

## 📋 Pré-requisitos

- Node.js 18+ 
- PostgreSQL (banco de dados)
- Conta no Efí Bank com credenciais de API (opcional)

## 🛠️ Instalação

1. Instale as dependências:
```bash
npm install
```

2. Configure as variáveis de ambiente:

**Opção 1: Usar o script interativo (recomendado)**
```bash
npm run setup:env
```

**Opção 2: Criar manualmente**

Crie um arquivo `.env` na pasta `api/` com as variáveis obrigatórias:

```env
# OBRIGATÓRIO - Database
DATABASE_URL="postgresql://usuario:senha@host:5432/banco"

# Opcionais - Efí Bank (necessário para pagamentos)
EFI_CLIENT_ID=seu_client_id
EFI_CLIENT_SECRET=seu_client_secret
EFI_SANDBOX=true
EFI_PIX_KEY=sua_chave_pix

# Opcionais - Ambiente
NODE_ENV=development  # development, staging ou production

# Opcionais - Servidor
PORT=3000
HOST=0.0.0.0
```

**Nota:** Em produção (`NODE_ENV=production`), o Swagger será automaticamente desabilitado por segurança.

**Onde obter as credenciais:**

- **DATABASE_URL**: 
  - Formato: `postgresql://usuario:senha@host:porta/banco`
  - Exemplo local: `postgresql://postgres:senha123@localhost:5432/lab_saas`
  - Para PostgreSQL remoto, use a connection string fornecida pelo seu provedor

- **Efí Bank** (para pagamentos):
  - Acesse https://app.sejaefi.com.br
  - Vá em Configurações > API
  - Copie o Client ID e Client Secret

📖 **Guia completo:** Veja [SETUP.md](./SETUP.md) para instruções detalhadas.

3. Configure o banco de dados PostgreSQL:

**Opção 1: Setup completo (recomendado)**
```bash
npm run db:setup
```

**Opção 2: Passo a passo**
```bash
# Gerar cliente Prisma
npm run prisma:generate

# Criar e aplicar migrações no PostgreSQL
npm run prisma:migrate

# (Opcional) Popular com dados iniciais
npm run prisma:seed
```

📖 **Guia completo:** Veja [DATABASE.md](./DATABASE.md) para instruções detalhadas sobre migrações e gerenciamento do banco.

## 🏃 Executando

### Desenvolvimento
```bash
npm run dev
```

### Produção
```bash
npm run build
npm start
```


## 📖 Documentação Swagger

A API possui documentação Swagger/OpenAPI completa e interativa. Após iniciar o servidor, acesse:

**Swagger UI:** `http://localhost:3000/docs`

A documentação inclui:
- Descrição detalhada de todos os endpoints
- Schemas de requisição e resposta
- Exemplos de uso
- Possibilidade de testar os endpoints diretamente pela interface

**JSON da documentação:** `http://localhost:3000/docs/json`

## 📚 Endpoints da API

### 1. Criar Checkout

**POST** `/checkout`

Cria um novo checkout e processa o pagamento.

**Body:**
```json
{
  "customer": {
    "name": "João Silva",
    "email": "joao@email.com",
    "phone": "(11) 99999-9999",
    "cpf": "123.456.789-00"
  },
  "amount": 154.80,
  "paymentMethod": "PIX",
  "installments": 1,
  "couponCode": "DESCONTO15",
  "pixKey": "sua-chave-pix@email.com"
}
```

**Para Cartão de Crédito:**
```json
{
  "customer": {
    "name": "João Silva",
    "email": "joao@email.com",
    "phone": "(11) 99999-9999",
    "cpf": "123.456.789-00"
  },
  "amount": 154.80,
  "paymentMethod": "CREDIT_CARD",
  "installments": 12,
  "couponCode": "DESCONTO15",
  "creditCard": {
    "paymentToken": "token_gerado_pelo_frontend",
    "billingAddress": {
      "street": "Rua Exemplo",
      "number": "123",
      "neighborhood": "Centro",
      "zipcode": "01234-567",
      "city": "São Paulo",
      "state": "SP"
    }
  }
}
```

**Resposta (Pix):**
```json
{
  "id": "uuid",
  "status": "PENDING",
  "amount": 154.80,
  "discountAmount": 23.22,
  "finalAmount": 131.58,
  "paymentMethod": "PIX",
  "installments": 1,
  "pix": {
    "qrCode": "00020101021126600014br.gov.bcb.pix...",
    "key": "sua-chave-pix@email.com",
    "expiresAt": "2025-01-01T12:00:00.000Z"
  },
  "createdAt": "2025-01-01T11:00:00.000Z"
}
```

### 2. Validar Cupom

**POST** `/checkout/validate-coupon`

Valida um cupom de desconto antes de criar o checkout.

**Body:**
```json
{
  "code": "DESCONTO15",
  "amount": 154.80
}
```

**Resposta:**
```json
{
  "valid": true,
  "discountAmount": 23.22,
  "finalAmount": 131.58,
  "coupon": {
    "code": "DESCONTO15",
    "discountType": "PERCENTAGE",
    "discountValue": 15
  }
}
```

### 3. Consultar Status do Pagamento

**GET** `/checkout/payment/:id`

Consulta o status atual de um pagamento.

**Resposta:**
```json
{
  "id": "uuid",
  "status": "APPROVED",
  "amount": 154.80,
  "discountAmount": 23.22,
  "finalAmount": 131.58,
  "paymentMethod": "PIX",
  "installments": 1,
  "pix": {
    "qrCode": "00020101021126600014br.gov.bcb.pix...",
    "key": "sua-chave-pix@email.com",
    "expiresAt": "2025-01-01T12:00:00.000Z"
  },
  "createdAt": "2025-01-01T11:00:00.000Z",
  "updatedAt": "2025-01-01T11:05:00.000Z"
}
```

### 4. Criar Cupom

**POST** `/coupons`

Cria um novo cupom de desconto.

**Body:**
```json
{
  "code": "DESCONTO15",
  "description": "Desconto de 15%",
  "discountType": "PERCENTAGE",
  "discountValue": 15,
  "minAmount": 100,
  "maxDiscount": 50,
  "validFrom": "2025-01-01T00:00:00.000Z",
  "validUntil": "2025-12-31T23:59:59.000Z",
  "maxUses": 100,
  "isActive": true
}
```

### 5. Listar Cupons

**GET** `/coupons`

Lista todos os cupons cadastrados.

### 6. Obter Cupom

**GET** `/coupons/:code`

Obtém informações de um cupom específico.

## 🔐 Status de Pagamento

- `PENDING`: Aguardando pagamento
- `PROCESSING`: Processando pagamento
- `APPROVED`: Pagamento aprovado
- `REJECTED`: Pagamento rejeitado
- `EXPIRED`: Pagamento expirado (Pix)
- `CANCELLED`: Pagamento cancelado

## 📝 Notas Importantes

1. **Token de Pagamento**: Para pagamentos com cartão de crédito, você precisa gerar um token de pagamento no frontend usando o SDK do Efí Bank antes de enviar para a API.

2. **Chave Pix**: Configure a variável `EFI_PIX_KEY` no `.env` com sua chave Pix cadastrada no Efí Bank.

3. **Sandbox**: Use `EFI_SANDBOX=true` para testes. Em produção, altere para `false`.

4. **Parcelamento**: Apenas pagamentos com cartão de crédito suportam parcelamento (até 12x).

5. **Cupons**: Os cupons podem ser de tipo `PERCENTAGE` (porcentagem) ou `FIXED` (valor fixo).

## 🧪 Testes

Para testar a API, você pode usar ferramentas como:
- Postman
- Insomnia
- curl
- Thunder Client (VS Code)

## 📖 Documentação Efí Bank

Consulte a documentação oficial do Efí Bank para mais detalhes sobre a integração:
- [Documentação Efí Bank](https://dev.sejaefi.com.br/)

## 🤝 Contribuindo

1. Faça um fork do projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

## 📄 Licença

Este projeto está sob a licença ISC.
