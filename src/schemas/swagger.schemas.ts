export const swaggerSchemas = {
  Customer: {
    type: 'object' as const,
    required: ['name', 'email', 'phone', 'cpf'],
    properties: {
      name: {
        type: 'string' as const,
        description: 'Nome completo do cliente',
        example: 'João Silva',
      },
      email: {
        type: 'string' as const,
        format: 'email',
        description: 'E-mail do cliente',
        example: 'joao@email.com',
      },
      phone: {
        type: 'string' as const,
        description: 'Telefone do cliente',
        example: '(11) 99999-9999',
      },
      cpf: {
        type: 'string' as const,
        description: 'CPF do cliente (com ou sem máscara)',
        example: '123.456.789-00',
      },
    },
  },
  BillingAddress: {
    type: 'object' as const,
    required: ['street', 'number', 'neighborhood', 'zipcode', 'city', 'state'],
    properties: {
      street: {
        type: 'string' as const,
        description: 'Nome da rua',
        example: 'Rua das Flores',
      },
      number: {
        type: 'string' as const,
        description: 'Número do endereço',
        example: '123',
      },
      neighborhood: {
        type: 'string' as const,
        description: 'Bairro',
        example: 'Centro',
      },
      zipcode: {
        type: 'string' as const,
        description: 'CEP',
        example: '01234-567',
      },
      city: {
        type: 'string' as const,
        description: 'Cidade',
        example: 'São Paulo',
      },
      state: {
        type: 'string' as const,
        description: 'Estado (UF)',
        example: 'SP',
      },
    },
  },
  CreditCard: {
    type: 'object' as const,
    required: ['paymentToken', 'billingAddress'],
    properties: {
      paymentToken: {
        type: 'string' as const,
        description: 'Token de pagamento gerado pelo SDK do Efí Bank',
        example: 'token_gerado_pelo_sdk_efi',
      },
      billingAddress: {
        $ref: '#/components/schemas/BillingAddress',
      },
    },
  },
  CreateCheckoutRequest: {
    type: 'object' as const,
    required: ['customer', 'amount', 'paymentMethod'],
    properties: {
      customer: {
        $ref: '#/components/schemas/Customer',
      },
      amount: {
        type: 'number' as const,
        description: 'Valor total do pagamento',
        example: 154.8,
      },
      paymentMethod: {
        type: 'string' as const,
        enum: ['CREDIT_CARD', 'PIX'],
        description: 'Método de pagamento',
        example: 'PIX',
      },
      installments: {
        type: 'integer' as const,
        minimum: 1,
        maximum: 12,
        description: 'Número de parcelas (apenas para cartão de crédito)',
        example: 12,
      },
      couponCode: {
        type: 'string' as const,
        description: 'Código do cupom de desconto',
        example: 'DESCONTO15',
      },
      creditCard: {
        $ref: '#/components/schemas/CreditCard',
        description: 'Dados do cartão de crédito (obrigatório se paymentMethod for CREDIT_CARD)',
      },
      pixKey: {
        type: 'string' as const,
        description: 'Chave Pix para recebimento (opcional, usa a configurada no servidor se não informada)',
        example: 'sua-chave-pix@email.com',
      },
    },
  },
  PixData: {
    type: 'object' as const,
    properties: {
      qrCode: {
        type: 'string' as const,
        description: 'Código QR Code do Pix (copia e cola)',
        example: '00020101021126600014br.gov.bcb.pix...',
      },
      key: {
        type: 'string' as const,
        description: 'Chave Pix utilizada',
        example: 'sua-chave-pix@email.com',
      },
      expiresAt: {
        type: 'string' as const,
        format: 'date-time',
        description: 'Data e hora de expiração do QR Code',
        example: '2025-01-01T12:00:00.000Z',
      },
    },
  },
  PaymentResponse: {
    type: 'object' as const,
    properties: {
      id: {
        type: 'string' as const,
        format: 'uuid',
        description: 'ID do pagamento',
        example: '123e4567-e89b-12d3-a456-426614174000',
      },
      status: {
        type: 'string' as const,
        enum: ['PENDING', 'PROCESSING', 'APPROVED', 'REJECTED', 'EXPIRED', 'CANCELLED'],
        description: 'Status do pagamento',
        example: 'PENDING',
      },
      amount: {
        type: 'number' as const,
        description: 'Valor original do pagamento',
        example: 154.8,
      },
      discountAmount: {
        type: 'number' as const,
        description: 'Valor do desconto aplicado',
        example: 23.22,
      },
      finalAmount: {
        type: 'number' as const,
        description: 'Valor final após desconto',
        example: 131.58,
      },
      paymentMethod: {
        type: 'string' as const,
        enum: ['CREDIT_CARD', 'PIX'],
        description: 'Método de pagamento utilizado',
        example: 'PIX',
      },
      installments: {
        type: 'integer' as const,
        description: 'Número de parcelas',
        example: 1,
      },
      pix: {
        $ref: '#/components/schemas/PixData',
        description: 'Dados do Pix (apenas se paymentMethod for PIX)',
      },
      createdAt: {
        type: 'string' as const,
        format: 'date-time',
        description: 'Data de criação do pagamento',
        example: '2025-01-01T11:00:00.000Z',
      },
      updatedAt: {
        type: 'string' as const,
        format: 'date-time',
        description: 'Data de atualização do pagamento',
        example: '2025-01-01T11:05:00.000Z',
      },
    },
  },
  ValidateCouponRequest: {
    type: 'object' as const,
    required: ['code', 'amount'],
    properties: {
      code: {
        type: 'string' as const,
        description: 'Código do cupom',
        example: 'DESCONTO15',
      },
      amount: {
        type: 'number' as const,
        description: 'Valor do pedido para validação do cupom',
        example: 154.8,
      },
    },
  },
  ValidateCouponResponse: {
    type: 'object' as const,
    properties: {
      valid: {
        type: 'boolean' as const,
        description: 'Se o cupom é válido',
        example: true,
      },
      discountAmount: {
        type: 'number' as const,
        description: 'Valor do desconto',
        example: 23.22,
      },
      finalAmount: {
        type: 'number' as const,
        description: 'Valor final após desconto',
        example: 131.58,
      },
      coupon: {
        type: 'object' as const,
        properties: {
          code: {
            type: 'string' as const,
            example: 'DESCONTO15',
          },
          discountType: {
            type: 'string' as const,
            enum: ['PERCENTAGE', 'FIXED'],
            example: 'PERCENTAGE',
          },
          discountValue: {
            type: 'number' as const,
            example: 15,
          },
        },
      },
      error: {
        type: 'string' as const,
        description: 'Mensagem de erro (apenas se valid for false)',
        example: 'Cupom não encontrado',
      },
    },
  },
  Coupon: {
    type: 'object' as const,
    properties: {
      code: {
        type: 'string' as const,
        description: 'Código do cupom',
        example: 'DESCONTO15',
      },
      description: {
        type: 'string' as const,
        description: 'Descrição do cupom',
        example: 'Desconto de 15% para novos clientes',
      },
      discountType: {
        type: 'string' as const,
        enum: ['PERCENTAGE', 'FIXED'],
        description: 'Tipo de desconto',
        example: 'PERCENTAGE',
      },
      discountValue: {
        type: 'number' as const,
        description: 'Valor do desconto',
        example: 15,
      },
      minAmount: {
        type: 'number' as const,
        nullable: true,
        description: 'Valor mínimo para usar o cupom',
        example: 100,
      },
      maxDiscount: {
        type: 'number' as const,
        nullable: true,
        description: 'Desconto máximo (para cupons percentuais)',
        example: 50,
      },
      validFrom: {
        type: 'string' as const,
        format: 'date-time',
        description: 'Data de início da validade',
        example: '2025-01-01T00:00:00.000Z',
      },
      validUntil: {
        type: 'string' as const,
        format: 'date-time',
        nullable: true,
        description: 'Data de fim da validade',
        example: '2025-12-31T23:59:59.000Z',
      },
      maxUses: {
        type: 'integer' as const,
        nullable: true,
        description: 'Número máximo de usos',
        example: 1000,
      },
      currentUses: {
        type: 'integer' as const,
        description: 'Número atual de usos',
        example: 42,
      },
      isActive: {
        type: 'boolean' as const,
        description: 'Se o cupom está ativo',
        example: true,
      },
      createdAt: {
        type: 'string' as const,
        format: 'date-time',
        description: 'Data de criação',
        example: '2025-01-01T00:00:00.000Z',
      },
      updatedAt: {
        type: 'string' as const,
        format: 'date-time',
        description: 'Data de atualização',
        example: '2025-01-01T00:00:00.000Z',
      },
    },
  },
  CreateCouponRequest: {
    type: 'object' as const,
    required: ['code', 'discountType', 'discountValue'],
    properties: {
      code: {
        type: 'string' as const,
        description: 'Código do cupom',
        example: 'PROMO2025',
      },
      description: {
        type: 'string' as const,
        description: 'Descrição do cupom',
        example: 'Promoção de Ano Novo',
      },
      discountType: {
        type: 'string' as const,
        enum: ['PERCENTAGE', 'FIXED'],
        description: 'Tipo de desconto',
        example: 'PERCENTAGE',
      },
      discountValue: {
        type: 'number' as const,
        description: 'Valor do desconto',
        example: 20,
      },
      minAmount: {
        type: 'number' as const,
        description: 'Valor mínimo para usar o cupom',
        example: 100,
      },
      maxDiscount: {
        type: 'number' as const,
        description: 'Desconto máximo (para cupons percentuais)',
        example: 50,
      },
      validFrom: {
        type: 'string' as const,
        format: 'date-time',
        description: 'Data de início da validade',
        example: '2025-01-01T00:00:00.000Z',
      },
      validUntil: {
        type: 'string' as const,
        format: 'date-time',
        description: 'Data de fim da validade',
        example: '2025-12-31T23:59:59.000Z',
      },
      maxUses: {
        type: 'integer' as const,
        description: 'Número máximo de usos',
        example: 1000,
      },
      isActive: {
        type: 'boolean' as const,
        description: 'Se o cupom está ativo',
        example: true,
      },
    },
  },
  ErrorResponse: {
    type: 'object' as const,
    properties: {
      error: {
        type: 'string' as const,
        description: 'Mensagem de erro',
        example: 'Erro ao processar checkout',
      },
    },
  },
  HealthResponse: {
    type: 'object' as const,
    properties: {
      status: {
        type: 'string' as const,
        example: 'ok',
      },
      timestamp: {
        type: 'string' as const,
        format: 'date-time',
        example: '2025-01-01T11:00:00.000Z',
      },
    },
  },
};

