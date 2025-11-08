import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth.middleware';

const createCouponSchema = z.object({
  body: z.object({
    code: z.string().min(1, 'Código é obrigatório'),
    description: z.string().optional(),
    discountType: z.enum(['PERCENTAGE', 'FIXED']),
    discountValue: z.number().positive('Valor do desconto deve ser positivo'),
    minAmount: z.number().positive().optional(),
    maxDiscount: z.number().positive().optional(),
    validFrom: z.string().datetime().optional(),
    validUntil: z.string().datetime().optional(),
    maxUses: z.number().int().positive().optional(),
    isActive: z.boolean().optional().default(true),
  }),
});

export async function couponRoutes(fastify: FastifyInstance) {
  // Criar cupom de desconto (protegido)
  fastify.post(
    '/coupons',
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Admin - Cupons'],
        description: 'Cria um novo cupom de desconto. Os cupons podem ser de tipo PERCENTAGE (porcentagem) ou FIXED (valor fixo). Requer autenticação de administrador.',
        summary: 'Criar cupom de desconto',
        security: [{ bearerAuth: [] }],
        body: {
          type: 'object',
          required: ['code', 'discountType', 'discountValue'],
          properties: {
            code: {
              type: 'string',
            },
            description: {
              type: 'string',
            },
            discountType: {
              type: 'string',
              enum: ['PERCENTAGE', 'FIXED'],
            },
            discountValue: {
              type: 'number',
            },
            minAmount: {
              type: 'number',
            },
            maxDiscount: {
              type: 'number',
            },
            validFrom: {
              type: 'string',
              format: 'date-time',
            },
            validUntil: {
              type: 'string',
              format: 'date-time',
            },
            maxUses: {
              type: 'integer',
            },
            isActive: {
              type: 'boolean',
            },
          },
        },
        response: {
          201: {
            description: 'Cupom criado com sucesso',
            type: 'object',
            properties: {
              code: { type: 'string' },
              description: { type: 'string' },
              discountType: { type: 'string' },
              discountValue: { type: 'number' },
              minAmount: { type: 'number' },
              maxDiscount: { type: 'number' },
              validFrom: { type: 'string', format: 'date-time' },
              validUntil: { type: 'string', format: 'date-time' },
              maxUses: { type: 'integer' },
              currentUses: { type: 'integer' },
              isActive: { type: 'boolean' },
              createdAt: { type: 'string', format: 'date-time' },
              updatedAt: { type: 'string', format: 'date-time' },
            },
          },
          400: {
            description: 'Erro ao criar cupom',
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
        let data: any = request.body;

        // Se o body for uma string, tentar fazer parse
        if (typeof data === 'string') {
          try {
            data = JSON.parse(data);
          } catch (parseError) {
            fastify.log.warn({
              error: 'Erro ao fazer parse do JSON',
              body: data,
              contentType: request.headers['content-type'],
            });
            return reply.status(400).send({
              error: 'Body deve ser um objeto JSON válido',
            });
          }
        }

        // Garantir que o body é um objeto
        if (!data || typeof data !== 'object' || Array.isArray(data)) {
          fastify.log.warn({
            body: data,
            bodyType: typeof data,
            contentType: request.headers['content-type'],
          });
          
          return reply.status(400).send({
            error: 'Body deve ser um objeto JSON válido. Certifique-se de enviar Content-Type: application/json e serializar o body com JSON.stringify()',
          });
        }

        const coupon = await prisma.coupon.create({
          data: {
            code: data.code.toUpperCase(),
            description: data.description,
            discountType: data.discountType,
            discountValue: data.discountValue,
            minAmount: data.minAmount,
            maxDiscount: data.maxDiscount,
            validFrom: data.validFrom ? new Date(data.validFrom) : new Date(),
            validUntil: data.validUntil ? new Date(data.validUntil) : null,
            maxUses: data.maxUses,
            isActive: data.isActive ?? true,
          },
        });

        return reply.status(201).send(coupon);
      } catch (error: any) {
        fastify.log.error(error);
        return reply.status(400).send({
          error: error.message || 'Erro ao criar cupom',
        });
      }
    }
  );

  // Listar cupons (protegido)
  fastify.get(
    '/coupons',
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Admin - Cupons'],
        security: [{ bearerAuth: [] }],
        description: 'Lista todos os cupons cadastrados no sistema, ordenados por data de criação (mais recentes primeiro).',
        summary: 'Listar todos os cupons',
        response: {
          200: {
            description: 'Lista de cupons',
            type: 'array',
            items: {
              type: 'object',
              properties: {
                code: { type: 'string' },
                description: { type: 'string' },
                discountType: { type: 'string' },
                discountValue: { type: 'number' },
                minAmount: { type: 'number' },
                maxDiscount: { type: 'number' },
                validFrom: { type: 'string', format: 'date-time' },
                validUntil: { type: 'string', format: 'date-time' },
                maxUses: { type: 'integer' },
                currentUses: { type: 'integer' },
                isActive: { type: 'boolean' },
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' },
              },
            },
          },
          500: {
            description: 'Erro ao listar cupons',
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
      const coupons = await prisma.coupon.findMany({
        orderBy: { createdAt: 'desc' },
      });

      return reply.send(coupons);
    } catch (error: any) {
      fastify.log.error(error);
      return reply.status(500).send({
        error: 'Erro ao listar cupons',
      });
    }
  });

  // Obter cupom por código (protegido)
  fastify.get(
    '/coupons/:code',
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Admin - Cupons'],
        security: [{ bearerAuth: [] }],
        description: 'Obtém informações detalhadas de um cupom específico pelo seu código.',
        summary: 'Obter cupom por código',
        params: {
          type: 'object',
          required: ['code'],
          properties: {
            code: {
              type: 'string',
            },
          },
        },
        response: {
          200: {
            description: 'Cupom encontrado',
            type: 'object',
            properties: {
              code: { type: 'string' },
              description: { type: 'string' },
              discountType: { type: 'string' },
              discountValue: { type: 'number' },
              minAmount: { type: 'number' },
              maxDiscount: { type: 'number' },
              validFrom: { type: 'string', format: 'date-time' },
              validUntil: { type: 'string', format: 'date-time' },
              maxUses: { type: 'integer' },
              currentUses: { type: 'integer' },
              isActive: { type: 'boolean' },
              createdAt: { type: 'string', format: 'date-time' },
              updatedAt: { type: 'string', format: 'date-time' },
            },
          },
          404: {
            description: 'Cupom não encontrado',
            type: 'object',
            properties: {
              error: { type: 'string' },
            },
          },
          500: {
            description: 'Erro ao buscar cupom',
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
      const { code } = request.params as any;

      const coupon = await prisma.coupon.findUnique({
        where: { code: code.toUpperCase() },
      });

      if (!coupon) {
        return reply.status(404).send({
          error: 'Cupom não encontrado',
        });
      }

      return reply.send(coupon);
    } catch (error: any) {
      fastify.log.error(error);
      return reply.status(500).send({
        error: 'Erro ao buscar cupom',
      });
    }
  });
}

