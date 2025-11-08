# Guia de Integração - Chat com IA para Análise de Pagamentos

## 📋 Visão Geral

O chat com IA permite que administradores façam perguntas sobre os pagamentos e recebam análises inteligentes baseadas nos dados reais do sistema. A IA tem acesso às estatísticas e dados recentes de pagamentos.

---

## 🔐 Autenticação

**Obrigatório:** Todas as rotas requerem autenticação de administrador.

**Header:**
```
Authorization: Bearer <token>
```

---

## 📡 Endpoints Disponíveis

### 1. Enviar Mensagem para a IA

**Endpoint:** `POST /admin/chat`

**Descrição:** Envia uma mensagem/pergunta para a IA e recebe uma análise baseada nos dados de pagamentos.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "message": "Qual é a taxa de aprovação dos pagamentos?"
}
```

**Response 200:**
```json
{
  "response": "Com base nos dados atuais, a taxa de aprovação dos pagamentos é de aproximadamente 80%..."
}
```

**Response 400:**
```json
{
  "error": "Mensagem não pode estar vazia"
}
```

**Response 503:**
```json
{
  "error": "Serviço de IA não configurado. Configure OPENAI_API_KEY no .env"
}
```

### 2. Verificar Status do Serviço

**Endpoint:** `GET /admin/chat/status`

**Descrição:** Verifica se o serviço de chat está configurado e disponível.

**Headers:**
```
Authorization: Bearer <token>
```

**Response 200:**
```json
{
  "configured": true,
  "message": "Serviço de IA configurado e disponível"
}
```

**Response 200 (não configurado):**
```json
{
  "configured": false,
  "message": "Serviço de IA não configurado. Configure OPENAI_API_KEY no .env"
}
```

---

## 💬 Exemplos de Perguntas

A IA pode responder perguntas como:

- "Qual é a taxa de aprovação dos pagamentos?"
- "Quantos pagamentos foram feitos via Pix este mês?"
- "Qual método de pagamento é mais usado?"
- "Qual é o valor total processado?"
- "Quantos pagamentos estão pendentes?"
- "Me dê um resumo dos pagamentos recentes"
- "Qual é a média de valor dos pagamentos aprovados?"
- "Quantos pagamentos foram rejeitados?"

---

## 🔧 Configuração

### 1. Obter Chave da API OpenAI

1. Acesse https://platform.openai.com/api-keys
2. Crie uma nova chave de API
3. Copie a chave (formato: `sk-...`)

### 2. Configurar no .env

Adicione ao arquivo `.env`:

```env
OPENAI_API_KEY=sk-sua-chave-aqui
```

### 3. Instalar Dependências

```bash
npm install
```

---

## 🎨 Integração no Frontend

### Estrutura Básica

```typescript
// Exemplo de função para enviar mensagem
async function sendChatMessage(token: string, message: string) {
  const response = await fetch('http://localhost:3000/admin/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({ message }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Erro ao enviar mensagem');
  }

  return response.json();
}

// Exemplo de função para verificar status
async function checkChatStatus(token: string) {
  const response = await fetch('http://localhost:3000/admin/chat/status', {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  return response.json();
}
```

### Componente de Chat (Exemplo React)

```typescript
interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

function ChatComponent() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [configured, setConfigured] = useState(false);

  useEffect(() => {
    // Verificar se o serviço está configurado
    checkChatStatus(token).then((status) => {
      setConfigured(status.configured);
    });
  }, []);

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const { response } = await sendChatMessage(token, input);
      
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (error) {
      console.error('Erro:', error);
      // Exibir erro ao usuário
    } finally {
      setLoading(false);
    }
  };

  if (!configured) {
    return (
      <div>
        <p>Serviço de IA não configurado</p>
        <p>Configure OPENAI_API_KEY no .env do servidor</p>
      </div>
    );
  }

  return (
    <div className="chat-container">
      <div className="messages">
        {messages.map((msg) => (
          <div key={msg.id} className={`message ${msg.role}`}>
            <p>{msg.content}</p>
            <span>{msg.timestamp.toLocaleTimeString()}</span>
          </div>
        ))}
        {loading && <div className="loading">Pensando...</div>}
      </div>
      
      <div className="input-area">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Pergunte sobre os pagamentos..."
          disabled={loading}
        />
        <button onClick={handleSend} disabled={loading || !input.trim()}>
          Enviar
        </button>
      </div>
    </div>
  );
}
```

---

## 📊 Dados Disponíveis para a IA

A IA tem acesso aos seguintes dados:

### Estatísticas Gerais
- Total de pagamentos
- Valor total processado
- Valor aprovado
- Pagamentos por status (PENDING, APPROVED, REJECTED, etc.)
- Pagamentos por método (CREDIT_CARD, PIX)

### Pagamentos Recentes
- Últimos 10 pagamentos com:
  - Nome do cliente
  - Valor
  - Método de pagamento
  - Status
  - Data

---

## ⚠️ Tratamento de Erros

### Erro: Serviço não configurado (503)
- **Causa:** `OPENAI_API_KEY` não configurada
- **Solução:** Adicionar chave no `.env`

### Erro: Chave inválida
- **Causa:** Chave da API OpenAI inválida ou expirada
- **Solução:** Verificar chave no painel da OpenAI

### Erro: Mensagem vazia (400)
- **Causa:** Campo `message` vazio ou apenas espaços
- **Solução:** Validar mensagem antes de enviar

### Erro: Timeout
- **Causa:** Resposta da OpenAI demorou muito
- **Solução:** Implementar timeout e retry logic

---

## 🎯 Boas Práticas

1. **Validação no Frontend**
   - Validar mensagem antes de enviar
   - Limitar tamanho da mensagem (ex: 500 caracteres)
   - Prevenir envio duplicado

2. **Feedback Visual**
   - Mostrar indicador de carregamento
   - Exibir erros de forma clara
   - Confirmar quando serviço não está configurado

3. **Histórico de Conversa**
   - Manter histórico local (localStorage)
   - Permitir limpar histórico
   - Salvar conversas importantes

4. **Performance**
   - Debounce em digitação (opcional)
   - Limitar número de mensagens exibidas
   - Virtualização de lista (se muitas mensagens)

5. **UX**
   - Scroll automático para última mensagem
   - Formatação de texto da resposta
   - Sugestões de perguntas comuns

---

## 🔒 Segurança

- ✅ Autenticação obrigatória (Bearer Token)
- ✅ Apenas administradores podem acessar
- ✅ Validação de entrada no servidor
- ✅ Rate limiting recomendado (implementar se necessário)
- ✅ Logs de uso (opcional)

---

## 📝 Exemplo de Fluxo Completo

1. **Usuário abre o chat**
   - Frontend verifica status (`GET /admin/chat/status`)
   - Se não configurado, exibe mensagem informativa

2. **Usuário digita pergunta**
   - Frontend valida mensagem
   - Exibe indicador de carregamento

3. **Envio da mensagem**
   - Frontend envia `POST /admin/chat` com token
   - Backend busca dados de pagamentos
   - Backend envia para OpenAI com contexto
   - OpenAI retorna resposta

4. **Exibição da resposta**
   - Frontend recebe resposta
   - Adiciona mensagem ao histórico
   - Remove indicador de carregamento

---

## 🚀 Próximos Passos (Opcional)

- [ ] Implementar histórico persistente no banco
- [ ] Adicionar sugestões de perguntas
- [ ] Implementar streaming de resposta (SSE)
- [ ] Adicionar análise de sentimentos
- [ ] Criar relatórios automáticos
- [ ] Implementar alertas inteligentes

---

**Última atualização:** Janeiro 2025

