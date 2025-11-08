import { FastifyInstance } from 'fastify';
import { PaymentService } from '../services/payment.service';
import { CouponService } from '../services/coupon.service';
import { prisma } from '../lib/prisma';
import {
  createCheckoutSchema,
  validateCouponSchema,
  getPaymentStatusSchema,
} from '../schemas/checkout.schema';
import type { Env } from '../config/env';

export async function checkoutRoutes(fastify: FastifyInstance, env: Env) {
  const paymentService = new PaymentService(env);
  const couponService = new CouponService();

  // Criar checkout e processar pagamento
  fastify.post(
    '/checkout',
    {
      schema: {
        tags: ['Checkout'],
        description: 'Cria um novo checkout e processa o pagamento. Suporta pagamento via Pix e Cartão de Crédito.',
        summary: 'Criar checkout e processar pagamento',
        body: {
          type: 'object',
          required: ['customer', 'amount', 'paymentMethod'],
          properties: {
            customer: {
              type: 'object',
              required: ['name', 'email', 'phone', 'cpf'],
              properties: {
                name: { type: 'string' },
                email: { type: 'string', format: 'email' },
                phone: { type: 'string' },
                cpf: { type: 'string' },
              },
            },
            amount: {
              type: 'number',
            },
            paymentMethod: {
              type: 'string',
              enum: ['CREDIT_CARD', 'PIX'],
            },
            installments: {
              type: 'integer',
              minimum: 1,
              maximum: 12,
            },
            couponCode: {
              type: 'string',
            },
            creditCard: {
              type: 'object',
              properties: {
                paymentToken: { type: 'string' },
                billingAddress: {
                  type: 'object',
                  required: ['street', 'number', 'neighborhood', 'zipcode', 'city', 'state'],
                  properties: {
                    street: { type: 'string' },
                    number: { type: 'string' },
                    neighborhood: { type: 'string' },
                    zipcode: { type: 'string' },
                    city: { type: 'string' },
                    state: { type: 'string' },
                  },
                },
              },
            },
            pixKey: {
              type: 'string',
            },
          },
        },
        response: {
          201: {
            description: 'Checkout criado com sucesso',
            type: 'object',
            properties: {
              id: { type: 'string' },
              status: { type: 'string' },
              amount: { type: 'number' },
              discountAmount: { type: 'number' },
              finalAmount: { type: 'number' },
              paymentMethod: { type: 'string' },
              installments: { type: 'integer' },
              createdAt: { type: 'string', format: 'date-time' },
            },
          },
          400: {
            description: 'Erro na validação dos dados',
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
        const {
          customer,
          amount,
          paymentMethod,
          installments,
          couponCode,
          creditCard,
          pixKey,
        } = request.body as any;

        // Validar parcelas para cartão de crédito
        if (paymentMethod === 'CREDIT_CARD') {
          if (!installments || installments < 1 || installments > 12) {
            return reply.status(400).send({
              error: 'Número de parcelas inválido. Deve ser entre 1 e 12.',
            });
          }

          if (!creditCard) {
            return reply.status(400).send({
              error: 'Dados do cartão de crédito são obrigatórios',
            });
          }
        }

        // Normalizar CPF (remover caracteres não numéricos)
        const normalizedCpf = customer.cpf.replace(/\D/g, '');

        // Buscar usuário por email ou CPF
        let user = await prisma.user.findFirst({
          where: {
            OR: [
              { email: customer.email },
              { cpf: normalizedCpf },
            ],
          },
        });

        if (!user) {
          // Criar novo usuário se não existir
          user = await prisma.user.create({
            data: {
              name: customer.name,
              email: customer.email,
              phone: customer.phone,
              cpf: normalizedCpf,
            },
          });
        } else {
          // Atualizar dados do usuário existente
          // Verificar se precisa atualizar email ou CPF
          const updateData: any = {
            name: customer.name,
            phone: customer.phone,
          };

          // Se o email mudou, atualizar
          if (user.email !== customer.email) {
            updateData.email = customer.email;
          }

          // Se o CPF mudou, atualizar (mas já verificamos que não existe outro com esse CPF)
          if (user.cpf !== normalizedCpf) {
            // Verificar se o novo CPF já existe em outro usuário
            const existingCpf = await prisma.user.findUnique({
              where: { cpf: normalizedCpf },
            });
            
            if (existingCpf && existingCpf.id !== user.id) {
              return reply.status(400).send({
                error: 'CPF já cadastrado para outro usuário',
              });
            }
            
            updateData.cpf = normalizedCpf;
          }

          user = await prisma.user.update({
            where: { id: user.id },
            data: updateData,
          });
        }

        // Criar pagamento
        const payment = await paymentService.createPayment({
          userId: user.id,
          amount,
          paymentMethod,
          installments,
          couponCode,
          customer: {
            name: customer.name,
            email: customer.email,
            cpf: customer.cpf,
            phone: customer.phone,
          },
          creditCardData: creditCard,
          pixKey,
        });

        // Preparar resposta
        const response: any = {
          id: payment.id,
          status: payment.status,
          amount: payment.amount,
          discountAmount: payment.discountAmount,
          finalAmount: payment.finalAmount,
          paymentMethod: payment.paymentMethod,
          installments: payment.installments,
          createdAt: payment.createdAt,
        };

        // Adicionar dados específicos do Pix
        if (paymentMethod === 'PIX') {
          response.pix = {
            qrCode: payment.pixQrCode,
            key: payment.pixKey,
            expiresAt: payment.pixExpiresAt,
          };
        }

        return reply.status(201).send(response);
      } catch (error: any) {
        fastify.log.error(error);
        return reply.status(400).send({
          error: error.message || 'Erro ao processar checkout',
        });
      }
    }
  );

  // Validar cupom de desconto
  fastify.post(
    '/checkout/validate-coupon',
    {
      schema: {
        tags: ['Checkout'],
        description: 'Valida um cupom de desconto antes de criar o checkout. Retorna o valor do desconto e o valor final.',
        summary: 'Validar cupom de desconto',
        body: {
          type: 'object',
          required: ['code', 'amount'],
          properties: {
            code: {
              type: 'string',
            },
            amount: {
              type: 'number',
            },
          },
        },
        response: {
          200: {
            description: 'Cupom validado com sucesso',
            type: 'object',
            properties: {
              valid: { type: 'boolean' },
              discountAmount: { type: 'number' },
              finalAmount: { type: 'number' },
              coupon: {
                type: 'object',
                properties: {
                  code: { type: 'string' },
                  discountType: { type: 'string' },
                  discountValue: { type: 'number' },
                },
              },
              error: { type: 'string' },
            },
          },
          400: {
            description: 'Cupom inválido ou erro na validação',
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
        const { code, amount } = request.body as any;

        const validation = await couponService.validateCoupon(code, amount);

        if (!validation.valid) {
          return reply.status(400).send({
            valid: false,
            error: validation.error,
          });
        }

        return reply.send({
          valid: true,
          discountAmount: validation.discountAmount,
          finalAmount: amount - validation.discountAmount,
          coupon: validation.coupon,
        });
      } catch (error: any) {
        fastify.log.error(error);
        return reply.status(400).send({
          error: error.message || 'Erro ao validar cupom',
        });
      }
    }
  );

  // Consultar status do pagamento
  fastify.get(
    '/checkout/payment/:id',
    {
      schema: {
        tags: ['Checkout'],
        description: 'Consulta o status atual de um pagamento. Para pagamentos Pix, verifica automaticamente se o pagamento foi confirmado.',
        summary: 'Consultar status do pagamento',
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
            description: 'Status do pagamento encontrado',
            type: 'object',
            properties: {
              id: { type: 'string' },
              status: { type: 'string' },
              amount: { type: 'number' },
              discountAmount: { type: 'number' },
              finalAmount: { type: 'number' },
              paymentMethod: { type: 'string' },
              installments: { type: 'integer' },
              createdAt: { type: 'string', format: 'date-time' },
              updatedAt: { type: 'string', format: 'date-time' },
            },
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
        const { id } = request.params as any;

        const payment = await paymentService.getPaymentStatus(id);

        const response: any = {
          id: payment.id,
          status: payment.status,
          amount: payment.amount,
          discountAmount: payment.discountAmount,
          finalAmount: payment.finalAmount,
          paymentMethod: payment.paymentMethod,
          installments: payment.installments,
          createdAt: payment.createdAt,
          updatedAt: payment.updatedAt,
        };

        // Adicionar dados específicos do Pix se existir
        if (payment.paymentMethod === 'PIX' && payment.pixQrCode) {
          response.pix = {
            qrCode: payment.pixQrCode,
            key: payment.pixKey,
            expiresAt: payment.pixExpiresAt,
          };
        }

        return reply.send(response);
      } catch (error: any) {
        fastify.log.error(error);
        return reply.status(404).send({
          error: error.message || 'Pagamento não encontrado',
        });
      }
    }
  );
}

