import { prisma } from '../lib/prisma';
import { EfiBankService } from './efi-bank.service';
import { CouponService } from './coupon.service';
import type { Env } from '../config/env';

interface CreatePaymentParams {
  userId: string;
  amount: number;
  paymentMethod: 'CREDIT_CARD' | 'PIX';
  installments?: number;
  couponCode?: string;
  customer: {
    name: string;
    email: string;
    cpf: string;
    phone: string;
  };
  creditCardData?: {
    paymentToken: string;
    billingAddress: {
      street: string;
      number: string;
      neighborhood: string;
      zipcode: string;
      city: string;
      state: string;
    };
  };
  pixKey?: string;
}

export class PaymentService {
  private efiBankService: EfiBankService;
  private couponService: CouponService;

  constructor(env: Env) {
    this.efiBankService = new EfiBankService(env);
    this.couponService = new CouponService();
  }

  async createPayment(params: CreatePaymentParams) {
    // Validar e aplicar cupom de desconto
    let discountAmount = 0;
    let finalAmount = params.amount;

    if (params.couponCode) {
      const couponValidation = await this.couponService.validateCoupon(
        params.couponCode,
        params.amount
      );

      if (!couponValidation.valid) {
        throw new Error(couponValidation.error || 'Cupom inválido');
      }

      discountAmount = couponValidation.discountAmount;
      finalAmount = params.amount - discountAmount;
    }

    // Validar parcelas para cartão de crédito
    if (params.paymentMethod === 'CREDIT_CARD') {
      const installments = params.installments || 1;
      if (installments < 1 || installments > 12) {
        throw new Error('Número de parcelas inválido. Deve ser entre 1 e 12.');
      }
    }

    // Criar registro de pagamento no banco
    const payment = await prisma.payment.create({
      data: {
        userId: params.userId,
        amount: params.amount,
        discountAmount,
        finalAmount,
        paymentMethod: params.paymentMethod,
        installments: params.installments || 1,
        status: 'PENDING',
        couponCode: params.couponCode,
      },
    });

    try {
      if (params.paymentMethod === 'PIX') {
        // Criar cobrança Pix
        const pixKey = params.pixKey || process.env.EFI_PIX_KEY || '';
        
        if (!pixKey) {
          throw new Error('Chave Pix não configurada');
        }

        const pixCharge = await this.efiBankService.createPixCharge({
          amount: finalAmount,
          cpf: params.customer.cpf,
          name: params.customer.name,
          pixKey,
          expiresInMinutes: 60,
        });

        // Atualizar pagamento com dados do Pix
        const updatedPayment = await prisma.payment.update({
          where: { id: payment.id },
          data: {
            pixQrCode: pixCharge.qrCode,
            pixKey: pixCharge.pixKey,
            pixExpiresAt: pixCharge.expiresAt,
            efiTransactionId: pixCharge.txid,
            status: 'PENDING',
          },
        });

        // Incrementar uso do cupom
        if (params.couponCode) {
          await this.couponService.incrementCouponUsage(params.couponCode);
        }

        return updatedPayment;
      } else {
        // Processar pagamento com cartão de crédito
        if (!params.creditCardData) {
          throw new Error('Dados do cartão de crédito são obrigatórios');
        }

        const charge = await this.efiBankService.createCreditCardCharge({
          amount: finalAmount,
          installments: params.installments || 1,
          paymentToken: params.creditCardData.paymentToken,
          customer: params.customer,
          billingAddress: params.creditCardData.billingAddress,
          metadata: {
            custom_id: payment.id,
          },
        });

        // Atualizar status do pagamento
        const statusMap: Record<string, 'APPROVED' | 'REJECTED' | 'PENDING'> = {
          paid: 'APPROVED',
          unpaid: 'REJECTED',
          waiting: 'PENDING',
        };

        const updatedPayment = await prisma.payment.update({
          where: { id: payment.id },
          data: {
            efiTransactionId: charge.chargeId,
            status: statusMap[charge.status.toLowerCase()] || 'PENDING',
          },
        });

        // Incrementar uso do cupom
        if (params.couponCode) {
          await this.couponService.incrementCouponUsage(params.couponCode);
        }

        return updatedPayment;
      }
    } catch (error) {
      // Atualizar status para rejeitado em caso de erro
      await prisma.payment.update({
        where: { id: payment.id },
        data: { status: 'REJECTED' },
      });
      throw error;
    }
  }

  async getPaymentStatus(paymentId: string) {
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        user: true,
        coupon: true,
      },
    });

    if (!payment) {
      throw new Error('Pagamento não encontrado');
    }

    // Se for Pix e ainda estiver pendente, verificar status no Efí
    if (
      payment.paymentMethod === 'PIX' &&
      payment.status === 'PENDING' &&
      payment.efiTransactionId
    ) {
      try {
        const pixStatus = await this.efiBankService.getPixChargeStatus(
          payment.efiTransactionId
        );

        if (pixStatus.paid && (payment.status as string) !== 'APPROVED') {
          await prisma.payment.update({
            where: { id: payment.id },
            data: { status: 'APPROVED' },
          });
          // Atualizar o objeto local para refletir a mudança
          const updatedPayment = await prisma.payment.findUnique({
            where: { id: payment.id },
          });
          if (updatedPayment) {
            payment.status = updatedPayment.status;
          }
        }
      } catch (error) {
        console.error('Erro ao verificar status Pix:', error);
      }
    }

    return payment;
  }
}

