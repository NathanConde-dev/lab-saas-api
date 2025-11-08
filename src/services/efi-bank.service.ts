import type { Env } from '../config/env';

interface EfiTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

interface PixChargeRequest {
  calendario: {
    expiracao: number; // em segundos (3600 = 60 minutos)
  };
  devedor: {
    cpf: string;
    nome: string;
  };
  valor: {
    original: string;
  };
  chave: string; // chave pix da conta
  solicitacaoPagador?: string;
}

interface PixChargeResponse {
  txid: string;
  calendario: {
    criacao: string;
    expiracao: number;
  };
  revisao: number;
  loc: {
    id: number;
    location: string;
    tipoCob: string;
    criacao: string;
  };
  location: string;
  status: string;
  devedor: {
    cpf: string;
    nome: string;
  };
  valor: {
    original: string;
  };
  chave: string;
  pixCopiaECola: string;
}

interface CreditCardChargeRequest {
  payment: {
    credit_card: {
      installments: number;
      payment_token: string;
      billing_address: {
        street: string;
        number: string;
        neighborhood: string;
        zipcode: string;
        city: string;
        state: string;
      };
      customer: {
        name: string;
        email: string;
        document: string;
        phone_number: string;
      };
    };
  };
  items: Array<{
    name: string;
    value: number;
    amount: number;
  }>;
  metadata?: {
    custom_id: string;
  };
}

interface CreditCardChargeResponse {
  charge_id: number;
  status: string;
  total: number;
  payment_method: string;
}

export class EfiBankService {
  private baseUrl: string;
  private clientId: string;
  private clientSecret: string;
  private accessToken: string | null = null;
  private tokenExpiresAt: number = 0;

  constructor(env: Env) {
    this.baseUrl = env.EFI_SANDBOX
      ? 'https://sandbox.efipay.com.br'
      : 'https://api.efipay.com.br';
    this.clientId = env.EFI_CLIENT_ID;
    this.clientSecret = env.EFI_CLIENT_SECRET;
  }

  private async getAccessToken(): Promise<string> {
    const now = Date.now();
    
    if (this.accessToken && this.tokenExpiresAt > now) {
      return this.accessToken;
    }

    const credentials = Buffer.from(
      `${this.clientId}:${this.clientSecret}`
    ).toString('base64');

    const response = await fetch(`${this.baseUrl}/oauth/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${credentials}`,
      },
      body: JSON.stringify({
        grant_type: 'client_credentials',
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Erro ao obter token Efí: ${error}`);
    }

    const data: EfiTokenResponse = await response.json();
    this.accessToken = data.access_token;
    this.tokenExpiresAt = now + (data.expires_in * 1000) - 60000; // -1 minuto de margem

    return this.accessToken;
  }

  async createPixCharge(params: {
    amount: number;
    cpf: string;
    name: string;
    pixKey: string;
    expiresInMinutes?: number;
  }): Promise<{
    txid: string;
    qrCode: string;
    pixKey: string;
    expiresAt: Date;
  }> {
    const token = await this.getAccessToken();
    const expiresInSeconds = (params.expiresInMinutes || 60) * 60;

    const requestBody: PixChargeRequest = {
      calendario: {
        expiracao: expiresInSeconds,
      },
      devedor: {
        cpf: params.cpf.replace(/\D/g, ''),
        nome: params.name,
      },
      valor: {
        original: params.amount.toFixed(2),
      },
      chave: params.pixKey,
      solicitacaoPagador: `Pagamento - ${params.name}`,
    };

    const response = await fetch(`${this.baseUrl}/v2/cob`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Erro ao criar cobrança Pix: ${error}`);
    }

    const data: PixChargeResponse = await response.json();

    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + (params.expiresInMinutes || 60));

    return {
      txid: data.txid,
      qrCode: data.pixCopiaECola,
      pixKey: params.pixKey,
      expiresAt,
    };
  }

  async createCreditCardCharge(params: {
    amount: number;
    installments: number;
    paymentToken: string;
    customer: {
      name: string;
      email: string;
      cpf: string;
      phone: string;
    };
    billingAddress: {
      street: string;
      number: string;
      neighborhood: string;
      zipcode: string;
      city: string;
      state: string;
    };
    metadata?: {
      custom_id: string;
    };
  }): Promise<{
    chargeId: string;
    status: string;
    total: number;
  }> {
    const token = await this.getAccessToken();

    const requestBody: CreditCardChargeRequest = {
      payment: {
        credit_card: {
          installments: params.installments,
          payment_token: params.paymentToken,
          billing_address: {
            street: params.billingAddress.street,
            number: params.billingAddress.number,
            neighborhood: params.billingAddress.neighborhood,
            zipcode: params.billingAddress.zipcode.replace(/\D/g, ''),
            city: params.billingAddress.city,
            state: params.billingAddress.state,
          },
          customer: {
            name: params.customer.name,
            email: params.customer.email,
            document: params.customer.cpf.replace(/\D/g, ''),
            phone_number: params.customer.phone.replace(/\D/g, ''),
          },
        },
      },
      items: [
        {
          name: 'Assinatura',
          value: params.amount,
          amount: 1,
        },
      ],
      metadata: params.metadata,
    };

    const response = await fetch(`${this.baseUrl}/v1/charge`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Erro ao processar pagamento com cartão: ${error}`);
    }

    const data: CreditCardChargeResponse = await response.json();

    return {
      chargeId: String(data.charge_id),
      status: data.status,
      total: data.total,
    };
  }

  async getPixChargeStatus(txid: string): Promise<{
    status: string;
    paid: boolean;
  }> {
    const token = await this.getAccessToken();

    const response = await fetch(`${this.baseUrl}/v2/pix/${txid}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Erro ao consultar status Pix: ${error}`);
    }

    const data = await response.json();

    return {
      status: data.status,
      paid: data.status === 'CONCLUIDA',
    };
  }
}

