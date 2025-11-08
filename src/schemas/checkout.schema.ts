import { z } from 'zod';

export const createCheckoutSchema = z.object({
  body: z.object({
    customer: z.object({
      name: z.string().min(3, 'Nome deve ter no mínimo 3 caracteres'),
      email: z.string().email('E-mail inválido'),
      phone: z.string().min(10, 'Telefone inválido'),
      cpf: z.string().regex(/^\d{3}\.\d{3}\.\d{3}-\d{2}$|^\d{11}$/, 'CPF inválido'),
    }),
    amount: z.number().positive('Valor deve ser positivo'),
    paymentMethod: z.enum(['CREDIT_CARD', 'PIX'], {
      errorMap: () => ({ message: 'Método de pagamento deve ser CREDIT_CARD ou PIX' }),
    }),
    installments: z.number().int().min(1).max(12).optional(),
    couponCode: z.string().optional(),
    creditCard: z
      .object({
        paymentToken: z.string().min(1, 'Token de pagamento é obrigatório'),
        billingAddress: z.object({
          street: z.string().min(1, 'Rua é obrigatória'),
          number: z.string().min(1, 'Número é obrigatório'),
          neighborhood: z.string().min(1, 'Bairro é obrigatório'),
          zipcode: z.string().regex(/^\d{5}-?\d{3}$/, 'CEP inválido'),
          city: z.string().min(1, 'Cidade é obrigatória'),
          state: z.string().length(2, 'Estado deve ter 2 caracteres'),
        }),
      })
      .optional(),
    pixKey: z.string().optional(),
  }),
});

export const validateCouponSchema = z.object({
  body: z.object({
    code: z.string().min(1, 'Código do cupom é obrigatório'),
    amount: z.number().positive('Valor deve ser positivo'),
  }),
});

export const getPaymentStatusSchema = z.object({
  params: z.object({
    id: z.string().uuid('ID inválido'),
  }),
});

export type CreateCheckoutInput = z.infer<typeof createCheckoutSchema>['body'];
export type ValidateCouponInput = z.infer<typeof validateCouponSchema>['body'];

