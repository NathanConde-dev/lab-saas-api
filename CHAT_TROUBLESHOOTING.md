# Troubleshooting - Erro 400 no Chat

## 🔍 Diagnóstico do Erro 400

O erro 400 "Bad Request" pode ter várias causas. Siga este guia para identificar e resolver:

---

## ✅ Checklist de Verificação

### 1. Verificar Headers da Requisição

Certifique-se de que está enviando:

```javascript
headers: {
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${token}`
}
```

**❌ Errado:**
```javascript
headers: {
  'Content-Type': 'text/plain',  // ERRADO
  // ou sem Content-Type
}
```

**✅ Correto:**
```javascript
headers: {
  'Content-Type': 'application/json',  // CORRETO
  'Authorization': `Bearer ${token}`
}
```

### 2. Verificar Formato do Body

**❌ Errado:**
```javascript
// Enviando string diretamente
body: '{"message": "teste"}'

// Ou enviando objeto sem stringify
body: { message: "teste" }
```

**✅ Correto:**
```javascript
body: JSON.stringify({ message: "teste" })
```

### 3. Verificar Token de Autenticação

O token deve ser válido e estar no formato correto:

```javascript
// Verificar se o token existe
console.log('Token:', token);

// Verificar formato
if (!token || !token.startsWith('Bearer ')) {
  // Token inválido
}
```

### 4. Verificar Estrutura do Body

O body deve ter exatamente esta estrutura:

```json
{
  "message": "sua pergunta aqui"
}
```

**Campos obrigatórios:**
- `message` (string, não vazia)

---

## 🐛 Possíveis Causas e Soluções

### Causa 1: Content-Type Incorreto

**Sintoma:** Erro 400 genérico

**Solução:**
```javascript
// Certifique-se de incluir Content-Type
fetch('http://localhost:3000/admin/chat', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',  // IMPORTANTE!
    'Authorization': `Bearer ${token}`,
  },
  body: JSON.stringify({ message: 'teste' }),
});
```

### Causa 2: Body Não Serializado

**Sintoma:** Erro 400 "body must be object"

**Solução:**
```javascript
// SEMPRE usar JSON.stringify
body: JSON.stringify({ message: 'teste' })

// NUNCA enviar objeto direto
// body: { message: 'teste' }  // ERRADO!
```

### Causa 3: Campo Message Ausente ou Vazio

**Sintoma:** Erro 400 "Campo message é obrigatório"

**Solução:**
```javascript
// Verificar antes de enviar
if (!message || message.trim().length === 0) {
  alert('Mensagem não pode estar vazia');
  return;
}

// Enviar apenas se válido
body: JSON.stringify({ message: message.trim() })
```

### Causa 4: Token Inválido ou Ausente

**Sintoma:** Erro 401 (não 400, mas pode aparecer como 400 em alguns casos)

**Solução:**
```javascript
// Verificar se token existe
const token = localStorage.getItem('adminToken');
if (!token) {
  // Redirecionar para login
  redirectToLogin();
  return;
}

// Incluir no header
headers: {
  'Authorization': `Bearer ${token}`,
}
```

### Causa 5: Validação do Fastify

**Sintoma:** Erro 400 antes de chegar no handler

**Solução:**
O Fastify valida o schema antes de executar o handler. Certifique-se de:
- Enviar exatamente `{ "message": "string" }`
- `message` deve ser string não vazia
- Não enviar campos extras que não estão no schema

---

## 🔧 Exemplo Completo e Correto

```javascript
async function sendChatMessage(token, message) {
  // 1. Validar entrada
  if (!message || typeof message !== 'string' || message.trim().length === 0) {
    throw new Error('Mensagem não pode estar vazia');
  }

  if (!token) {
    throw new Error('Token de autenticação não fornecido');
  }

  // 2. Preparar requisição
  const response = await fetch('http://localhost:3000/admin/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',  // OBRIGATÓRIO
      'Authorization': `Bearer ${token}`,  // OBRIGATÓRIO
    },
    body: JSON.stringify({                // OBRIGATÓRIO usar stringify
      message: message.trim(),           // Campo obrigatório
    }),
  });

  // 3. Tratar resposta
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || `HTTP ${response.status}`);
  }

  return response.json();
}
```

---

## 📊 Verificação no Console do Navegador

Abra o DevTools (F12) e verifique:

### Network Tab

1. Selecione a requisição `POST /admin/chat`
2. Verifique **Headers**:
   - ✅ `Content-Type: application/json`
   - ✅ `Authorization: Bearer ...`
3. Verifique **Payload**:
   - ✅ Deve mostrar `{"message": "..."}`
   - ❌ Não deve estar vazio ou malformado

### Console Tab

Adicione logs para debug:

```javascript
console.log('Token:', token);
console.log('Message:', message);
console.log('Body:', JSON.stringify({ message }));

const response = await fetch(...);
console.log('Response Status:', response.status);
console.log('Response:', await response.json());
```

---

## 🧪 Teste com cURL

Teste diretamente no terminal para isolar o problema:

```bash
# Substitua YOUR_TOKEN pelo token real
curl -X POST http://localhost:3000/admin/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"message": "teste"}'
```

Se funcionar com cURL mas não no frontend, o problema está no código do frontend.

---

## 📝 Logs do Servidor

O servidor agora loga informações detalhadas. Verifique o console do servidor:

```
{
  contentType: 'application/json',
  bodyType: 'object',
  body: { message: '...' },
  hasAuth: true
}
```

Se `bodyType` for `string` ou `undefined`, o problema está no envio do frontend.

---

## 🎯 Solução Rápida

Se ainda não funcionar, use este código testado:

```javascript
const response = await fetch('http://localhost:3000/admin/chat', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
  },
  body: JSON.stringify({
    message: message.trim(),
  }),
});

const data = await response.json();

if (!response.ok) {
  console.error('Erro:', data);
  throw new Error(data.error || 'Erro desconhecido');
}

return data;
```

---

## ⚠️ Erros Comuns

1. **Esquecer JSON.stringify()** → Erro 400
2. **Esquecer Content-Type** → Erro 400
3. **Token inválido** → Erro 401
4. **Mensagem vazia** → Erro 400
5. **Campo com nome errado** → Erro 400 (deve ser `message`, não `msg` ou `text`)

---

**Verifique os logs do servidor para ver exatamente o que está sendo recebido!**

