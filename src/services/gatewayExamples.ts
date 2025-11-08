/**
 * Exemplos de implementação para diferentes gateways de pagamento
 * 
 * Este arquivo contém exemplos comentados de como integrar com diferentes gateways.
 * Descomente e adapte conforme o gateway escolhido.
 */

// ============================================
// EXEMPLO 1: STRIPE
// ============================================
/*
import Stripe from 'stripe';

export class StripeGatewayService {
  private stripe: Stripe;

  constructor() {
    this.stripe = new Stripe(process.env.PAYMENT_GATEWAY_SECRET || '', {
      apiVersion: '2023-10-16',
    });
  }

  async processPayment(request: GatewayPaymentRequest): Promise<GatewayPaymentResponse> {
    try {
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount: Math.round(request.amount * 100), // Stripe usa centavos
        currency: request.currency.toLowerCase(),
        payment_method: request.paymentMethod,
        confirm: true,
        metadata: request.metadata || {},
      });

      return {
        transactionId: paymentIntent.id,
        status: this.mapStripeStatus(paymentIntent.status),
        gatewayResponse: paymentIntent as any,
      };
    } catch (error: any) {
      throw new Error(`Erro Stripe: ${error.message}`);
    }
  }

  async getTransactionStatus(transactionId: string): Promise<GatewayPaymentResponse> {
    const paymentIntent = await this.stripe.paymentIntents.retrieve(transactionId);
    
    return {
      transactionId: paymentIntent.id,
      status: this.mapStripeStatus(paymentIntent.status),
      gatewayResponse: paymentIntent as any,
    };
  }

  private mapStripeStatus(status: string): 'pending' | 'processing' | 'succeeded' | 'failed' {
    const statusMap: Record<string, 'pending' | 'processing' | 'succeeded' | 'failed'> = {
      'requires_payment_method': 'pending',
      'requires_confirmation': 'pending',
      'requires_action': 'processing',
      'processing': 'processing',
      'succeeded': 'succeeded',
      'requires_capture': 'succeeded',
      'canceled': 'failed',
    };
    return statusMap[status] || 'pending';
  }
}
*/

// ============================================
// EXEMPLO 2: MERCADO PAGO
// ============================================
/*
import { MercadoPagoConfig, Payment } from 'mercadopago';

export class MercadoPagoGatewayService {
  private client: MercadoPagoConfig;
  private payment: Payment;

  constructor() {
    this.client = new MercadoPagoConfig({
      accessToken: process.env.PAYMENT_GATEWAY_SECRET || '',
    });
    this.payment = new Payment(this.client);
  }

  async processPayment(request: GatewayPaymentRequest): Promise<GatewayPaymentResponse> {
    try {
      const paymentData = {
        transaction_amount: request.amount,
        currency: request.currency,
        payment_method_id: request.paymentMethod,
        payer: {
          email: request.metadata?.email || 'customer@example.com',
        },
        metadata: request.metadata || {},
      };

      const response = await this.payment.create({ body: paymentData });

      return {
        transactionId: response.id?.toString() || '',
        status: this.mapMercadoPagoStatus(response.status || ''),
        gatewayResponse: response as any,
      };
    } catch (error: any) {
      throw new Error(`Erro Mercado Pago: ${error.message}`);
    }
  }

  async getTransactionStatus(transactionId: string): Promise<GatewayPaymentResponse> {
    const response = await this.payment.get({ id: parseInt(transactionId) });
    
    return {
      transactionId: response.id?.toString() || transactionId,
      status: this.mapMercadoPagoStatus(response.status || ''),
      gatewayResponse: response as any,
    };
  }

  private mapMercadoPagoStatus(status: string): 'pending' | 'processing' | 'succeeded' | 'failed' {
    const statusMap: Record<string, 'pending' | 'processing' | 'succeeded' | 'failed'> = {
      'pending': 'pending',
      'in_process': 'processing',
      'approved': 'succeeded',
      'rejected': 'failed',
      'cancelled': 'failed',
      'refunded': 'failed',
    };
    return statusMap[status] || 'pending';
  }
}
*/

// ============================================
// EXEMPLO 3: PAGSEGURO
// ============================================
/*
import axios from 'axios';

export class PagSeguroGatewayService {
  private email: string;
  private token: string;
  private baseUrl: string;

  constructor() {
    this.email = process.env.PAGSEGURO_EMAIL || '';
    this.token = process.env.PAYMENT_GATEWAY_SECRET || '';
    this.baseUrl = process.env.NODE_ENV === 'production' 
      ? 'https://ws.pagseguro.uol.com.br'
      : 'https://ws.sandbox.pagseguro.uol.com.br';
  }

  async processPayment(request: GatewayPaymentRequest): Promise<GatewayPaymentResponse> {
    try {
      const paymentData = {
        email: this.email,
        token: this.token,
        currency: 'BRL',
        itemId1: request.metadata?.itemId || '1',
        itemDescription1: request.metadata?.itemDescription || 'Item',
        itemAmount1: request.amount.toFixed(2),
        itemQuantity1: request.metadata?.quantity || 1,
        paymentMethod: request.paymentMethod,
        // Adicione outros campos conforme necessário
      };

      const response = await axios.post(
        `${this.baseUrl}/v2/checkout`,
        paymentData,
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        }
      );

      // Parse da resposta XML do PagSeguro
      const transactionId = this.parseXmlResponse(response.data, 'code');

      return {
        transactionId,
        status: 'pending',
        gatewayResponse: response.data,
      };
    } catch (error: any) {
      throw new Error(`Erro PagSeguro: ${error.message}`);
    }
  }

  async getTransactionStatus(transactionId: string): Promise<GatewayPaymentResponse> {
    const response = await axios.get(
      `${this.baseUrl}/v3/transactions/${transactionId}`,
      {
        params: {
          email: this.email,
          token: this.token,
        },
      }
    );

    const status = this.parseXmlResponse(response.data, 'status');
    
    return {
      transactionId,
      status: this.mapPagSeguroStatus(status),
      gatewayResponse: response.data,
    };
  }

  private parseXmlResponse(xml: string, tag: string): string {
    const regex = new RegExp(`<${tag}>(.*?)</${tag}>`, 'i');
    const match = xml.match(regex);
    return match ? match[1] : '';
  }

  private mapPagSeguroStatus(status: string): 'pending' | 'processing' | 'succeeded' | 'failed' {
    // Códigos de status do PagSeguro
    const statusMap: Record<string, 'pending' | 'processing' | 'succeeded' | 'failed'> = {
      '1': 'pending',      // Aguardando pagamento
      '2': 'processing',   // Em análise
      '3': 'succeeded',    // Paga
      '4': 'succeeded',    // Disponível
      '5': 'failed',       // Em disputa
      '6': 'failed',       // Devolvida
      '7': 'failed',       // Cancelada
    };
    return statusMap[status] || 'pending';
  }
}
*/

// ============================================
// EXEMPLO 4: ASAAAS (Gateway Brasileiro)
// ============================================
/*
import axios from 'axios';

export class AsaasGatewayService {
  private apiKey: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = process.env.PAYMENT_GATEWAY_SECRET || '';
    this.baseUrl = process.env.NODE_ENV === 'production'
      ? 'https://api.asaas.com/v3'
      : 'https://sandbox.asaas.com/api/v3';
  }

  async processPayment(request: GatewayPaymentRequest): Promise<GatewayPaymentResponse> {
    try {
      const paymentData = {
        customer: request.customerId,
        billingType: request.paymentMethod, // BOLETO, CREDIT_CARD, PIX, etc.
        value: request.amount,
        dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        description: request.metadata?.description || 'Pagamento',
        externalReference: request.metadata?.payment_id,
      };

      const response = await axios.post(
        `${this.baseUrl}/payments`,
        paymentData,
        {
          headers: {
            'access_token': this.apiKey,
            'Content-Type': 'application/json',
          },
        }
      );

      return {
        transactionId: response.data.id,
        status: this.mapAsaasStatus(response.data.status),
        gatewayResponse: response.data,
      };
    } catch (error: any) {
      throw new Error(`Erro Asaas: ${error.response?.data?.errors?.[0]?.description || error.message}`);
    }
  }

  async getTransactionStatus(transactionId: string): Promise<GatewayPaymentResponse> {
    const response = await axios.get(
      `${this.baseUrl}/payments/${transactionId}`,
      {
        headers: {
          'access_token': this.apiKey,
        },
      }
    );

    return {
      transactionId: response.data.id,
      status: this.mapAsaasStatus(response.data.status),
      gatewayResponse: response.data,
    };
  }

  private mapAsaasStatus(status: string): 'pending' | 'processing' | 'succeeded' | 'failed' {
    const statusMap: Record<string, 'pending' | 'processing' | 'succeeded' | 'failed'> = {
      'PENDING': 'pending',
      'CONFIRMED': 'processing',
      'RECEIVED': 'succeeded',
      'OVERDUE': 'failed',
      'REFUNDED': 'failed',
      'RECEIVED_IN_CASH_UNDONE': 'failed',
      'CHARGEBACK_REQUESTED': 'failed',
      'CHARGEBACK_DISPUTE': 'failed',
      'AWAITING_CHARGEBACK_REVERSAL': 'failed',
      'DUNNING_REQUESTED': 'failed',
      'DUNNING_RECEIVED': 'failed',
      'AWAITING_RISK_ANALYSIS': 'processing',
    };
    return statusMap[status] || 'pending';
  }
}
*/

