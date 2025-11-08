import axios from 'axios';
import { GatewayPaymentRequest, GatewayPaymentResponse } from '../types/payment';

/**
 * Serviço genérico para integração com gateway de pagamento
 * 
 * Este é um exemplo de implementação que pode ser adaptado para diferentes gateways:
 * - Stripe
 * - Mercado Pago
 * - PagSeguro
 * - PayPal
 * - etc.
 */
export class PaymentGatewayService {
  private apiKey: string;
  private apiSecret: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = process.env.PAYMENT_GATEWAY_API_KEY || '';
    this.apiSecret = process.env.PAYMENT_GATEWAY_SECRET || '';
    this.baseUrl = process.env.PAYMENT_GATEWAY_URL || '';

    if (!this.apiKey || !this.apiSecret) {
      console.warn('⚠️  Credenciais do gateway de pagamento não configuradas');
    }
  }

  /**
   * Processa um pagamento através do gateway
   */
  async processPayment(
    request: GatewayPaymentRequest
  ): Promise<GatewayPaymentResponse> {
    try {
      // Exemplo de implementação genérica
      // Adapte este método conforme o gateway escolhido
      
      const response = await axios.post(
        `${this.baseUrl}/payments`,
        {
          amount: request.amount,
          currency: request.currency,
          payment_method: request.paymentMethod,
          customer_id: request.customerId,
          metadata: request.metadata,
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
          auth: {
            username: this.apiKey,
            password: this.apiSecret,
          },
        }
      );

      const data = response.data as any;
      return {
        transactionId: data.id || data.transaction_id,
        status: this.mapGatewayStatus(data.status),
        gatewayResponse: data,
      };
    } catch (error: any) {
      console.error('Erro ao processar pagamento no gateway:', error);
      
      throw new Error(
        `Falha ao processar pagamento: ${error.response?.data?.message || error.message}`
      );
    }
  }

  /**
   * Verifica o status de uma transação
   */
  async getTransactionStatus(transactionId: string): Promise<GatewayPaymentResponse> {
    try {
      const response = await axios.get(
        `${this.baseUrl}/payments/${transactionId}`,
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
          },
          auth: {
            username: this.apiKey,
            password: this.apiSecret,
          },
        }
      );

      const data = response.data as any;
      return {
        transactionId: data.id || transactionId,
        status: this.mapGatewayStatus(data.status),
        gatewayResponse: data,
      };
    } catch (error: any) {
      throw new Error(
        `Falha ao verificar status da transação: ${error.response?.data?.message || error.message}`
      );
    }
  }

  /**
   * Mapeia o status do gateway para o status interno
   */
  private mapGatewayStatus(gatewayStatus: string): 'pending' | 'processing' | 'succeeded' | 'failed' {
    const statusMap: Record<string, 'pending' | 'processing' | 'succeeded' | 'failed'> = {
      'pending': 'pending',
      'processing': 'processing',
      'succeeded': 'succeeded',
      'completed': 'succeeded',
      'approved': 'succeeded',
      'failed': 'failed',
      'rejected': 'failed',
      'cancelled': 'failed',
    };

    return statusMap[gatewayStatus.toLowerCase()] || 'pending';
  }

  /**
   * Exemplo de implementação para Stripe
   * Descomente e adapte se usar Stripe
   */
  /*
  async processPaymentStripe(request: GatewayPaymentRequest): Promise<GatewayPaymentResponse> {
    const stripe = require('stripe')(this.apiSecret);
    
    const paymentIntent = await stripe.paymentIntents.create({
      amount: request.amount,
      currency: request.currency,
      payment_method: request.paymentMethod,
      confirm: true,
      metadata: request.metadata,
    });

    return {
      transactionId: paymentIntent.id,
      status: this.mapGatewayStatus(paymentIntent.status),
      gatewayResponse: paymentIntent,
    };
  }
  */
}

export const paymentGatewayService = new PaymentGatewayService();

