import { FastifyInstance } from 'fastify';
import { requireAuth } from '../../middleware/auth.middleware';
import { prisma } from '../../lib/prisma';

export async function adminPaymentsRoutes(fastify: FastifyInstance) {
  // Listar todos os pagamentos
  fastify.get(
    '/admin/payments',
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Admin - Pagamentos'],
        description: 'Lista todos os pagamentos com filtros opcionais',
        summary: 'Listar pagamentos',
        security: [{ bearerAuth: [] }],
        querystring: {
          type: 'object',
          properties: {
            status: {
              type: 'string',
              enum: ['PENDING', 'PROCESSING', 'APPROVED', 'REJECTED', 'EXPIRED', 'CANCELLED'],
            },
            paymentMethod: {
              type: 'string',
              enum: ['CREDIT_CARD', 'PIX'],
            },
            page: {
              type: 'integer',
              minimum: 1,
              default: 1,
            },
            limit: {
              type: 'integer',
              minimum: 1,
              maximum: 100,
              default: 20,
            },
          },
        },
        response: {
          200: {
            description: 'Lista de pagamentos',
            type: 'object',
            properties: {
              payments: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    userId: { type: 'string' },
                    amount: { type: 'number' },
                    discountAmount: { type: 'number' },
                    finalAmount: { type: 'number' },
                    paymentMethod: { type: 'string' },
                    installments: { type: 'integer' },
                    status: { type: 'string' },
                    couponCode: { type: 'string' },
                    efiTransactionId: { type: 'string' },
                    createdAt: { type: 'string', format: 'date-time' },
                    updatedAt: { type: 'string', format: 'date-time' },
                    user: {
                      type: 'object',
                      properties: {
                        id: { type: 'string' },
                        name: { type: 'string' },
                        email: { type: 'string' },
                        cpf: { type: 'string' },
                      },
                    },
                  },
                },
              },
              pagination: {
                type: 'object',
                properties: {
                  page: { type: 'integer' },
                  limit: { type: 'integer' },
                  total: { type: 'integer' },
                  totalPages: { type: 'integer' },
                },
              },
            },
          },
        },
      },
    },
    async (request, reply) => {
      try {
        const { status, paymentMethod, page = 1, limit = 20 } = request.query as {
          status?: string;
          paymentMethod?: string;
          page?: number;
          limit?: number;
        };

        const skip = (page - 1) * limit;

        const where: any = {};
        if (status) where.status = status;
        if (paymentMethod) where.paymentMethod = paymentMethod;

        const [payments, total] = await Promise.all([
          prisma.payment.findMany({
            where,
            skip,
            take: limit,
            orderBy: { createdAt: 'desc' },
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  cpf: true,
                },
              },
            },
          }),
          prisma.payment.count({ where }),
        ]);

        return reply.status(200).send({
          payments,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
          },
        });
      } catch (error: any) {
        fastify.log.error(error);
        return reply.status(500).send({
          error: error.message || 'Erro ao listar pagamentos',
        });
      }
    }
  );

  // Obter detalhes de um pagamento específico
  fastify.get(
    '/admin/payments/:id',
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Admin - Pagamentos'],
        description: 'Obtém detalhes completos de um pagamento específico',
        summary: 'Obter detalhes do pagamento',
        security: [{ bearerAuth: [] }],
        params: {
          type: 'object',
          required: ['id'],
          properties: {
            id: {
              type: 'string',
              format: 'uuid',
            },
          },
        },
        response: {
          200: {
            description: 'Detalhes do pagamento',
            type: 'object',
          },
          404: {
            description: 'Pagamento não encontrado',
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
        const { id } = request.params as { id: string };

        const payment = await prisma.payment.findUnique({
          where: { id },
          include: {
            user: true,
            coupon: true,
          },
        });

        if (!payment) {
          return reply.status(404).send({
            error: 'Pagamento não encontrado',
          });
        }

        return reply.status(200).send(payment);
      } catch (error: any) {
        fastify.log.error(error);
        return reply.status(500).send({
          error: error.message || 'Erro ao buscar pagamento',
        });
      }
    }
  );

  // Atualizar status de um pagamento
  fastify.patch(
    '/admin/payments/:id/status',
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Admin - Pagamentos'],
        description: 'Atualiza o status de um pagamento',
        summary: 'Atualizar status do pagamento',
        security: [{ bearerAuth: [] }],
        params: {
          type: 'object',
          required: ['id'],
          properties: {
            id: {
              type: 'string',
              format: 'uuid',
            },
          },
        },
        body: {
          type: 'object',
          required: ['status'],
          properties: {
            status: {
              type: 'string',
              enum: ['PENDING', 'PROCESSING', 'APPROVED', 'REJECTED', 'EXPIRED', 'CANCELLED'],
            },
          },
        },
        response: {
          200: {
            description: 'Status atualizado com sucesso',
            type: 'object',
          },
          404: {
            description: 'Pagamento não encontrado',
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
        const { id } = request.params as { id: string };
        const { status } = request.body as { status: string };

        const payment = await prisma.payment.findUnique({
          where: { id },
        });

        if (!payment) {
          return reply.status(404).send({
            error: 'Pagamento não encontrado',
          });
        }

        const updatedPayment = await prisma.payment.update({
          where: { id },
          data: { status: status as any },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                cpf: true,
              },
            },
          },
        });

        return reply.status(200).send(updatedPayment);
      } catch (error: any) {
        fastify.log.error(error);
        return reply.status(500).send({
          error: error.message || 'Erro ao atualizar status',
        });
      }
    }
  );

  // Estatísticas de pagamentos
  fastify.get(
    '/admin/payments/stats',
    {
      preHandler: [requireAuth],
      schema: {
        tags: ['Admin - Pagamentos'],
        description: 'Retorna estatísticas dos pagamentos',
        summary: 'Estatísticas de pagamentos',
        security: [{ bearerAuth: [] }],
        response: {
          200: {
            description: 'Estatísticas',
            type: 'object',
            properties: {
              total: { type: 'integer' },
              byStatus: { type: 'object' },
              byMethod: { type: 'object' },
              totalAmount: { type: 'number' },
              approvedAmount: { type: 'number' },
            },
          },
        },
      },
    },
    async (request, reply) => {
      try {
        const [
          total,
          byStatus,
          byMethod,
          totalAmountResult,
          approvedAmountResult,
        ] = await Promise.all([
          prisma.payment.count(),
          prisma.payment.groupBy({
            by: ['status'],
            _count: true,
          }),
          prisma.payment.groupBy({
            by: ['paymentMethod'],
            _count: true,
          }),
          prisma.payment.aggregate({
            _sum: {
              finalAmount: true,
            },
          }),
          prisma.payment.aggregate({
            where: {
              status: 'APPROVED',
            },
            _sum: {
              finalAmount: true,
            },
          }),
        ]);

        const statsByStatus: Record<string, number> = {};
        byStatus.forEach((item) => {
          statsByStatus[item.status] = item._count;
        });

        const statsByMethod: Record<string, number> = {};
        byMethod.forEach((item) => {
          statsByMethod[item.paymentMethod] = item._count;
        });

        return reply.status(200).send({
          total,
          byStatus: statsByStatus,
          byMethod: statsByMethod,
          totalAmount: totalAmountResult._sum.finalAmount || 0,
          approvedAmount: approvedAmountResult._sum.finalAmount || 0,
        });
      } catch (error: any) {
        fastify.log.error(error);
        return reply.status(500).send({
          error: error.message || 'Erro ao buscar estatísticas',
        });
      }
    }
  );
}

