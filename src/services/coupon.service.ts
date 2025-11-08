import { prisma } from '../lib/prisma';

export class CouponService {
  async validateCoupon(
    code: string,
    amount: number
  ): Promise<{
    valid: boolean;
    discountAmount: number;
    coupon?: {
      code: string;
      discountType: string;
      discountValue: number;
    };
    error?: string;
  }> {
    const coupon = await prisma.coupon.findUnique({
      where: { code: code.toUpperCase() },
    });

    if (!coupon) {
      return {
        valid: false,
        discountAmount: 0,
        error: 'Cupom não encontrado',
      };
    }

    if (!coupon.isActive) {
      return {
        valid: false,
        discountAmount: 0,
        error: 'Cupom inativo',
      };
    }

    const now = new Date();
    if (coupon.validUntil && coupon.validUntil < now) {
      return {
        valid: false,
        discountAmount: 0,
        error: 'Cupom expirado',
      };
    }

    if (coupon.validFrom > now) {
      return {
        valid: false,
        discountAmount: 0,
        error: 'Cupom ainda não está válido',
      };
    }

    if (coupon.minAmount && amount < coupon.minAmount) {
      return {
        valid: false,
        discountAmount: 0,
        error: `Valor mínimo de R$ ${coupon.minAmount.toFixed(2)}`,
      };
    }

    if (coupon.maxUses && coupon.currentUses >= coupon.maxUses) {
      return {
        valid: false,
        discountAmount: 0,
        error: 'Cupom esgotado',
      };
    }

    let discountAmount = 0;

    if (coupon.discountType === 'PERCENTAGE') {
      discountAmount = (amount * coupon.discountValue) / 100;
      if (coupon.maxDiscount) {
        discountAmount = Math.min(discountAmount, coupon.maxDiscount);
      }
    } else {
      discountAmount = coupon.discountValue;
    }

    return {
      valid: true,
      discountAmount,
      coupon: {
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
      },
    };
  }

  async incrementCouponUsage(code: string): Promise<void> {
    await prisma.coupon.update({
      where: { code },
      data: {
        currentUses: {
          increment: 1,
        },
      },
    });
  }
}

