# Exemplos de Uso da API

Este arquivo contém exemplos de requisições para testar a API de checkout.

## 1. Criar Checkout com Pix

```bash
curl -X POST http://localhost:3000/checkout \
  -H "Content-Type: application/json" \
  -d '{
    "customer": {
      "name": "João Silva",
      "email": "joao@email.com",
      "phone": "(11) 99999-9999",
      "cpf": "123.456.789-00"
    },
    "amount": 154.80,
    "paymentMethod": "PIX",
    "couponCode": "DESCONTO15",
    "pixKey": "sua-chave-pix@email.com"
  }'
```

**Resposta esperada:**
```json
{
  "id": "uuid-do-pagamento",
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

## 2. Criar Checkout com Cartão de Crédito (12x)

```bash
curl -X POST http://localhost:3000/checkout \
  -H "Content-Type: application/json" \
  -d '{
    "customer": {
      "name": "Maria Santos",
      "email": "maria@email.com",
      "phone": "(11) 88888-8888",
      "cpf": "987.654.321-00"
    },
    "amount": 154.80,
    "paymentMethod": "CREDIT_CARD",
    "installments": 12,
    "couponCode": "DESCONTO15",
    "creditCard": {
      "paymentToken": "token_gerado_pelo_sdk_efi",
      "billingAddress": {
        "street": "Rua das Flores",
        "number": "123",
        "neighborhood": "Centro",
        "zipcode": "01234-567",
        "city": "São Paulo",
        "state": "SP"
      }
    }
  }'
```

**Resposta esperada:**
```json
{
  "id": "uuid-do-pagamento",
  "status": "APPROVED",
  "amount": 154.80,
  "discountAmount": 23.22,
  "finalAmount": 131.58,
  "paymentMethod": "CREDIT_CARD",
  "installments": 12,
  "createdAt": "2025-01-01T11:00:00.000Z"
}
```

## 3. Validar Cupom de Desconto

```bash
curl -X POST http://localhost:3000/checkout/validate-coupon \
  -H "Content-Type: application/json" \
  -d '{
    "code": "DESCONTO15",
    "amount": 154.80
  }'
```

**Resposta esperada:**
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

## 4. Consultar Status do Pagamento

```bash
curl -X GET http://localhost:3000/checkout/payment/uuid-do-pagamento
```

**Resposta esperada:**
```json
{
  "id": "uuid-do-pagamento",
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

## 5. Criar Cupom de Desconto

```bash
curl -X POST http://localhost:3000/coupons \
  -H "Content-Type: application/json" \
  -d '{
    "code": "PROMO2025",
    "description": "Promoção de Ano Novo",
    "discountType": "PERCENTAGE",
    "discountValue": 20,
    "minAmount": 100,
    "maxDiscount": 50,
    "validFrom": "2025-01-01T00:00:00.000Z",
    "validUntil": "2025-12-31T23:59:59.000Z",
    "maxUses": 1000,
    "isActive": true
  }'
```

## 6. Listar Todos os Cupons

```bash
curl -X GET http://localhost:3000/coupons
```

## 7. Obter Cupom Específico

```bash
curl -X GET http://localhost:3000/coupons/DESCONTO15
```

## 8. Health Check

```bash
curl -X GET http://localhost:3000/health
```

**Resposta esperada:**
```json
{
  "status": "ok",
  "timestamp": "2025-01-01T11:00:00.000Z"
}
```

## Notas Importantes

1. **Token de Pagamento**: Para pagamentos com cartão de crédito, você precisa gerar um token usando o SDK do Efí Bank no frontend antes de enviar para a API.

2. **Chave Pix**: Configure a variável `EFI_PIX_KEY` no arquivo `.env` com sua chave Pix cadastrada no Efí Bank.

3. **Formato de CPF**: Aceita tanto com máscara (123.456.789-00) quanto sem (12345678900).

4. **Formato de Telefone**: Aceita vários formatos, mas recomenda-se usar o formato brasileiro.

5. **Parcelas**: Apenas para cartão de crédito, entre 1 e 12 parcelas.
