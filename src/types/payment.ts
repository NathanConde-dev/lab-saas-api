export interface PaymentItem {
  id: string;
  name: string;
  description?: string;
  quantity: number;
  price: number;
}

export interface CheckoutRequest {
  userId: string;
  items: PaymentItem[];
  currency?: string;
  metadata?: Record<string, any>;
}

export interface PaymentIntent {
  id: string;
  amount: number;
  currency: string;
  status: 'pending' | 'processing' | 'succeeded' | 'failed' | 'canceled';
  gatewayTransactionId?: string;
  gatewayResponse?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface GatewayPaymentRequest {
  amount: number;
  currency: string;
  paymentMethod: string;
  customerId?: string;
  metadata?: Record<string, any>;
}

export interface GatewayPaymentResponse {
  transactionId: string;
  status: 'pending' | 'processing' | 'succeeded' | 'failed';
  gatewayResponse: Record<string, any>;
}

