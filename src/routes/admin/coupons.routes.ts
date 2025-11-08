import { FastifyInstance } from 'fastify';
import { requireAuth } from '../../middleware/auth.middleware';
import { prisma } from '../../lib/prisma';

export async function adminCouponsRoutes(fastify: FastifyInstance) {
  // Atualizar cupom
  fastify.patch(
    '/admin/coupons/:code',
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Admin - Cupons'],
        description: 'Atualiza um cupom de desconto existente',
        summary: 'Atualizar cupom',
        security: [{ bearerAuth: [] }],
        params: {
          type: 'object',
          required: ['code'],
          properties: {
            code: {
              type: 'string',
            },
          },
        },
        body: {
          type: 'object',
          properties: {
            description: { type: 'string' },
            discountValue: { type: 'number' },
            minAmount: { type: 'number' },
            maxDiscount: { type: 'number' },
            validFrom: { type: 'string', format: 'date-time' },
            validUntil: { type: 'string', format: 'date-time' },
            maxUses: { type: 'integer' },
            isActive: { type: 'boolean' },
          },
        },
        response: {
          200: {
            description: 'Cupom atualizado com sucesso',
            type: 'object',
          },
          404: {
            description: 'Cupom não encontrado',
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
        const { code } = request.params as { code: string };
        const data = request.body as any;

        const coupon = await prisma.coupon.findUnique({
          where: { code: code.toUpperCase() },
        });

        if (!coupon) {
          return reply.status(404).send({
            error: 'Cupom não encontrado',
          });
        }

        // Converter datas se fornecidas
        if (data.validFrom) {
          data.validFrom = new Date(data.validFrom);
        }
        if (data.validUntil) {
          data.validUntil = new Date(data.validUntil);
        }

        const updatedCoupon = await prisma.coupon.update({
          where: { code: code.toUpperCase() },
          data,
        });

        return reply.status(200).send(updatedCoupon);
      } catch (error: any) {
        fastify.log.error(error);
        return reply.status(500).send({
          error: error.message || 'Erro ao atualizar cupom',
        });
      }
    }
  );

  // Deletar cupom
  fastify.delete(
    '/admin/coupons/:code',
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Admin - Cupons'],
        description: 'Deleta um cupom de desconto',
        summary: 'Deletar cupom',
        security: [{ bearerAuth: [] }],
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
            description: 'Cupom deletado com sucesso',
            type: 'object',
            properties: {
              message: { type: 'string' },
            },
          },
          404: {
            description: 'Cupom não encontrado',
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
        const { code } = request.params as { code: string };

        const coupon = await prisma.coupon.findUnique({
          where: { code: code.toUpperCase() },
        });

        if (!coupon) {
          return reply.status(404).send({
            error: 'Cupom não encontrado',
          });
        }

        await prisma.coupon.delete({
          where: { code: code.toUpperCase() },
        });

        return reply.status(200).send({
          message: 'Cupom deletado com sucesso',
        });
      } catch (error: any) {
        fastify.log.error(error);
        return reply.status(500).send({
          error: error.message || 'Erro ao deletar cupom',
        });
      }
    }
  );
}

