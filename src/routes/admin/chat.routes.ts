import { FastifyInstance } from 'fastify';
import { requireAuth } from '../../middleware/auth.middleware';
import { OpenAIService } from '../../services/openai.service';
import type { Env } from '../../config/env';

export async function adminChatRoutes(fastify: FastifyInstance, env: Env) {
  const openAIService = new OpenAIService(env);

  // Chat com IA para análise de pagamentos
  fastify.post(
    '/admin/chat',
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Admin - Chat IA'],
        description: 'Chat com IA da OpenAI para análise de pagamentos. A IA tem acesso às estatísticas e dados recentes de pagamentos.',
        summary: 'Chat com IA para análise de pagamentos',
        security: [{ bearerAuth: [] }],
        body: {
          type: 'object',
          required: ['message'],
          properties: {
            message: {
              type: 'string',
              description: 'Mensagem/pergunta do administrador',
              minLength: 1,
            },
          },
        },
        response: {
          200: {
            description: 'Resposta da IA',
            type: 'object',
            properties: {
              response: {
                type: 'string',
                description: 'Resposta da IA sobre os pagamentos',
              },
            },
          },
          400: {
            description: 'Erro na requisição',
            type: 'object',
            properties: {
              error: { type: 'string' },
            },
          },
          503: {
            description: 'Serviço de IA não configurado',
            type: 'object',
            properties: {
              error: { type: 'string' },
            },
          },
        },
      },
    },
    async (request, reply) => {
      try {
        // Log para debug
        fastify.log.info({
          contentType: request.headers['content-type'],
          bodyType: typeof request.body,
          body: request.body,
          hasAuth: !!request.headers.authorization,
        });

        // Verificar se o serviço está configurado
        if (!openAIService.isConfigured()) {
          return reply.status(503).send({
            error: 'Serviço de IA não configurado. Configure OPENAI_API_KEY no .env',
          });
        }

        // Tratar body como string se necessário
        let body: any = request.body;
        if (typeof body === 'string') {
          try {
            body = JSON.parse(body);
          } catch (parseError) {
            fastify.log.warn({
              error: 'Erro ao fazer parse do JSON',
              body: body,
              contentType: request.headers['content-type'],
            });
            return reply.status(400).send({
              error: 'Body deve ser um objeto JSON válido. Certifique-se de enviar Content-Type: application/json',
            });
          }
        }

        // Garantir que o body é um objeto
        if (!body || typeof body !== 'object' || Array.isArray(body)) {
          fastify.log.warn({
            body: body,
            bodyType: typeof body,
            contentType: request.headers['content-type'],
          });
          return reply.status(400).send({
            error: 'Body deve ser um objeto JSON válido. Certifique-se de enviar Content-Type: application/json e serializar o body com JSON.stringify()',
          });
        }

        const { message } = body;

        if (!message || typeof message !== 'string' || message.trim().length === 0) {
          return reply.status(400).send({
            error: 'Campo "message" é obrigatório e deve ser uma string não vazia',
          });
        }

        // Chamar serviço de IA
        const response = await openAIService.chatWithAI(message.trim());

        return reply.status(200).send({
          response,
        });
      } catch (error: any) {
        fastify.log.error(error);
        
        if (error.message?.includes('não configurada')) {
          return reply.status(503).send({
            error: error.message,
          });
        }

        return reply.status(500).send({
          error: error.message || 'Erro ao processar mensagem',
        });
      }
    }
  );

  // Verificar se o serviço está configurado
  fastify.get(
    '/admin/chat/status',
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Admin - Chat IA'],
        description: 'Verifica se o serviço de chat com IA está configurado e disponível',
        summary: 'Status do serviço de chat',
        security: [{ bearerAuth: [] }],
        response: {
          200: {
            description: 'Status do serviço',
            type: 'object',
            properties: {
              configured: { type: 'boolean' },
              message: { type: 'string' },
            },
          },
        },
      },
    },
    async (request, reply) => {
      const isConfigured = openAIService.isConfigured();
      
      return reply.status(200).send({
        configured: isConfigured,
        message: isConfigured
          ? 'Serviço de IA configurado e disponível'
          : 'Serviço de IA não configurado. Configure OPENAI_API_KEY no .env',
      });
    }
  );
}

