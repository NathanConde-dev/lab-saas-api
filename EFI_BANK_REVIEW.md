# Revisão da Integração com Efí Bank

## 📋 Resumo Executivo

Esta revisão analisa a implementação atual da integração com o Efí Bank para identificar possíveis problemas, melhorias e garantir conformidade com a documentação oficial.

---

## ✅ Pontos Corretos

### 1. Autenticação OAuth
- ✅ Cache de token implementado corretamente
- ✅ Renovação automática com margem de segurança (1 minuto)
- ✅ Credenciais em Base64 corretas
- ✅ Endpoint `/oauth/token` correto

### 2. URLs e Ambientes
- ✅ Sandbox: `https://sandbox.efipay.com.br`
- ✅ Produção: `https://api.efipay.com.br`
- ✅ Configuração via variável de ambiente `EFI_SANDBOX`

### 3. Estrutura de Código
- ✅ Separação de responsabilidades (EfiBankService separado)
- ✅ Tratamento de erros básico implementado
- ✅ Normalização de dados (CPF, CEP)

---

## ⚠️ Problemas Identificados

### 1. **CRÍTICO: Endpoint de Cartão de Crédito Incorreto**

**Problema:**
```typescript
// Linha 253 - INCORRETO
const response = await fetch(`${this.baseUrl}/v1/charge`, {
```

**Correção Necessária:**
O endpoint correto do Efí Bank para cartão de crédito é `/v1/charge/one-step-billet` ou `/v1/charge/one-step`, dependendo do tipo de pagamento.

**Recomendação:**
Verificar a documentação oficial do Efí Bank para confirmar o endpoint exato. O endpoint pode variar conforme o tipo de pagamento (boleto, cartão, etc.).

### 2. **Formato do Request de Cartão de Crédito**

**Problema:**
A estrutura atual pode não estar completamente alinhada com a API do Efí Bank.

**Estrutura Atual:**
```typescript
{
  payment: {
    credit_card: { ... }
  },
  items: [...],
  metadata: {...}
}
```

**Verificar:**
- Se o campo `payment` está correto
- Se a estrutura de `billing_address` está no formato esperado
- Se `items` está no formato correto

### 3. **Mapeamento de Status**

**Problema:**
```typescript
const statusMap: Record<string, 'APPROVED' | 'REJECTED' | 'PENDING'> = {
  paid: 'APPROVED',
  unpaid: 'REJECTED',
  waiting: 'PENDING',
};
```

**Observação:**
Os status retornados pelo Efí Bank podem ser diferentes. Verificar na documentação oficial quais são os valores reais retornados.

**Possíveis valores do Efí Bank:**
- `paid` / `pago`
- `unpaid` / `nao_pago`
- `waiting` / `aguardando`
- `refunded` / `reembolsado`
- `contested` / `contestado`

### 4. **Tratamento de Erros Incompleto**

**Problema:**
```typescript
if (!response.ok) {
  const error = await response.text();
  throw new Error(`Erro ao criar cobrança Pix: ${error}`);
}
```

**Melhorias Necessárias:**
- Parsear resposta de erro como JSON quando possível
- Extrair mensagens de erro específicas da API
- Logar detalhes completos do erro para debug
- Retornar códigos de erro específicos

### 5. **Validação de Chave Pix**

**Problema:**
```typescript
const pixKey = params.pixKey || process.env.EFI_PIX_KEY || '';

if (!pixKey) {
  throw new Error('Chave Pix não configurada');
}
```

**Observação:**
Não há validação do formato da chave Pix. O Efí Bank aceita diferentes tipos:
- CPF/CNPJ
- Email
- Telefone
- Chave aleatória (UUID)

**Recomendação:**
Adicionar validação básica do formato da chave Pix.

### 6. **Consulta de Status Pix**

**Problema:**
```typescript
const response = await fetch(`${this.baseUrl}/v2/pix/${txid}`, {
```

**Verificar:**
- Se o endpoint correto é `/v2/pix/{txid}` ou `/v2/cob/{txid}`
- A documentação oficial indica que pode ser necessário usar `/v2/cob/{txid}` para consultar a cobrança

### 7. **Falta de Webhook/Notificação**

**Problema:**
Não há implementação de webhook para receber notificações do Efí Bank quando um pagamento Pix é confirmado.

**Impacto:**
- Dependência de polling manual
- Possível atraso na atualização de status
- Maior carga no servidor

**Recomendação:**
Implementar endpoint de webhook para receber notificações do Efí Bank.

---

## 🔧 Correções Recomendadas

### 1. Corrigir Endpoint de Cartão de Crédito

```typescript
// Verificar documentação oficial e corrigir
const response = await fetch(`${this.baseUrl}/v1/charge/one-step`, {
  // ou o endpoint correto conforme documentação
});
```

### 2. Melhorar Tratamento de Erros

```typescript
if (!response.ok) {
  let errorMessage = 'Erro desconhecido';
  try {
    const errorData = await response.json();
    errorMessage = errorData.message || errorData.error_description || JSON.stringify(errorData);
  } catch {
    const errorText = await response.text();
    errorMessage = errorText || `HTTP ${response.status}`;
  }
  
  fastify.log.error({
    url: `${this.baseUrl}/v2/cob`,
    status: response.status,
    error: errorMessage,
  });
  
  throw new Error(`Erro ao criar cobrança Pix: ${errorMessage}`);
}
```

### 3. Adicionar Validação de Chave Pix

```typescript
private validatePixKey(key: string): boolean {
  // CPF/CNPJ (apenas números)
  if (/^\d{11}$|^\d{14}$/.test(key)) return true;
  
  // Email
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(key)) return true;
  
  // Telefone (formato: +5511999999999)
  if (/^\+55\d{10,11}$/.test(key)) return true;
  
  // UUID (chave aleatória)
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key)) return true;
  
  return false;
}
```

### 4. Corrigir Consulta de Status Pix

```typescript
// Usar endpoint de cobrança ao invés de pix
const response = await fetch(`${this.baseUrl}/v2/cob/${txid}`, {
  method: 'GET',
  headers: {
    Authorization: `Bearer ${token}`,
  },
});
```

### 5. Melhorar Mapeamento de Status

```typescript
// Verificar valores reais retornados pela API
const statusMap: Record<string, 'APPROVED' | 'REJECTED' | 'PENDING' | 'EXPIRED' | 'CANCELLED'> = {
  paid: 'APPROVED',
  pago: 'APPROVED',
  unpaid: 'REJECTED',
  nao_pago: 'REJECTED',
  waiting: 'PENDING',
  aguardando: 'PENDING',
  expired: 'EXPIRED',
  expirado: 'EXPIRED',
  cancelled: 'CANCELLED',
  cancelado: 'CANCELLED',
};
```

### 6. Adicionar Logging Detalhado

```typescript
fastify.log.info({
  service: 'EfiBank',
  method: 'createPixCharge',
  params: {
    amount: params.amount,
    cpf: params.cpf.replace(/\D/g, '').substring(0, 3) + '***', // Log parcial
  },
});
```

---

## 📝 Checklist de Validação

### Autenticação
- [x] OAuth token implementado corretamente
- [x] Cache de token funcionando
- [x] Renovação automática implementada
- [ ] Tratamento de erro de autenticação melhorado

### Pix (Cobrança Imediata)
- [x] Endpoint `/v2/cob` correto
- [x] Formato de request correto
- [x] Expiração configurada (60 minutos)
- [ ] Validação de chave Pix
- [ ] Consulta de status corrigida (`/v2/cob/{txid}`)
- [ ] Webhook implementado

### Cartão de Crédito
- [ ] Endpoint verificado e corrigido
- [ ] Formato de request validado
- [ ] Estrutura de dados confirmada
- [ ] Mapeamento de status corrigido
- [ ] Tratamento de erros melhorado

### Tratamento de Erros
- [ ] Parse de erros JSON implementado
- [ ] Logging detalhado adicionado
- [ ] Mensagens de erro específicas
- [ ] Retry logic (opcional)

### Segurança
- [x] Credenciais em variáveis de ambiente
- [x] Token não exposto em logs
- [ ] Validação de dados de entrada
- [ ] Rate limiting (considerar)

---

## 🚀 Próximos Passos

1. **Verificar Documentação Oficial**
   - Acessar https://dev.efipay.com.br
   - Confirmar endpoints exatos
   - Validar formato de requests/responses

2. **Testes no Sandbox**
   - Testar criação de cobrança Pix
   - Testar pagamento com cartão
   - Verificar status retornados
   - Validar tratamento de erros

3. **Implementar Webhook**
   - Criar endpoint `/webhooks/efi`
   - Validar assinatura do webhook
   - Atualizar status automaticamente

4. **Melhorar Monitoramento**
   - Adicionar métricas de sucesso/falha
   - Alertas para erros recorrentes
   - Dashboard de transações

---

## 📚 Referências

- Documentação Oficial: https://dev.efipay.com.br
- Ambiente Sandbox: https://sandbox.efipay.com.br
- Suporte: Através do painel do Efí Bank

---

## ⚠️ Ações Imediatas Necessárias

1. **URGENTE**: Verificar e corrigir endpoint de cartão de crédito
2. **IMPORTANTE**: Validar formato de request de cartão de crédito
3. **IMPORTANTE**: Corrigir endpoint de consulta de status Pix
4. **RECOMENDADO**: Implementar webhook para notificações
5. **RECOMENDADO**: Melhorar tratamento de erros

---

**Última atualização:** Janeiro 2025
**Status:** Requer correções antes de produção

