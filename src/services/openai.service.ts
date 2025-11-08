import OpenAI from 'openai';
import type { Env } from '../config/env';
import { prisma } from '../lib/prisma';

interface PaymentStats {
  total: number;
  byStatus: Record<string, number>;
  byMethod: Record<string, number>;
  totalAmount: number;
  approvedAmount: number;
}

export class OpenAIService {
  private client: OpenAI | null = null;
  private env: Env;

  constructor(env: Env) {
    this.env = env;
    
    if (env.OPENAI_API_KEY && env.OPENAI_API_KEY.trim() !== '') {
      this.client = new OpenAI({
        apiKey: env.OPENAI_API_KEY,
      });
    }
  }

  /**
   * Verifica se o serviço está configurado
   */
  isConfigured(): boolean {
    return this.client !== null;
  }

  /**
   * Busca estatísticas de pagamentos do banco de dados
   */
  private async getPaymentStats(): Promise<PaymentStats> {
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

    return {
      total,
      byStatus: statsByStatus,
      byMethod: statsByMethod,
      totalAmount: totalAmountResult._sum.finalAmount || 0,
      approvedAmount: approvedAmountResult._sum.finalAmount || 0,
    };
  }

  /**
   * Busca dados adicionais de pagamentos recentes
   */
  private async getRecentPayments(limit: number = 10) {
    const payments = await prisma.payment.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        amount: true,
        finalAmount: true,
        discountAmount: true,
        paymentMethod: true,
        status: true,
        installments: true,
        createdAt: true,
        user: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    });

    return payments;
  }

  /**
   * Gera contexto sobre os pagamentos para a IA
   */
  private generateContext(stats: PaymentStats, recentPayments: any[]): string {
    const statusLabels: Record<string, string> = {
      PENDING: 'Pendente',
      PROCESSING: 'Processando',
      APPROVED: 'Aprovado',
      REJECTED: 'Rejeitado',
      EXPIRED: 'Expirado',
      CANCELLED: 'Cancelado',
    };

    const methodLabels: Record<string, string> = {
      CREDIT_CARD: 'Cartão de Crédito',
      PIX: 'Pix',
    };

    let context = `## Estatísticas de Pagamentos\n\n`;
    context += `- Total de pagamentos: ${stats.total}\n`;
    context += `- Valor total processado: R$ ${stats.totalAmount.toFixed(2)}\n`;
    context += `- Valor aprovado: R$ ${stats.approvedAmount.toFixed(2)}\n\n`;

    context += `### Pagamentos por Status:\n`;
    Object.entries(stats.byStatus).forEach(([status, count]) => {
      context += `- ${statusLabels[status] || status}: ${count}\n`;
    });

    context += `\n### Pagamentos por Método:\n`;
    Object.entries(stats.byMethod).forEach(([method, count]) => {
      context += `- ${methodLabels[method] || method}: ${count}\n`;
    });

    if (recentPayments.length > 0) {
      context += `\n### Pagamentos Recentes (últimos ${recentPayments.length}):\n`;
      recentPayments.forEach((payment, index) => {
        context += `${index + 1}. ${payment.user.name} - R$ ${payment.finalAmount.toFixed(2)} - ${methodLabels[payment.paymentMethod] || payment.paymentMethod} - ${statusLabels[payment.status] || payment.status}\n`;
      });
    }

    return context;
  }

  /**
   * Envia mensagem para a IA com contexto dos pagamentos
   */
  async chatWithAI(userMessage: string): Promise<string> {
    if (!this.client) {
      throw new Error('OpenAI API não configurada. Configure OPENAI_API_KEY no .env');
    }

    try {
      // Buscar dados de pagamentos
      const stats = await this.getPaymentStats();
      const recentPayments = await this.getRecentPayments(10);
      const context = this.generateContext(stats, recentPayments);

      // Criar mensagem do sistema com contexto
      const systemMessage = `Você é um assistente especializado em análise de dados de pagamentos. 
Você tem acesso às seguintes informações sobre os pagamentos do sistema:

${context}

Responda de forma clara, objetiva e útil. Use os dados fornecidos para dar insights e análises.
Se a pergunta não estiver relacionada aos pagamentos, informe educadamente que você só pode ajudar com análises de pagamentos.`;

      // Chamar API da OpenAI
      const completion = await this.client.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: systemMessage,
          },
          {
            role: 'user',
            content: userMessage,
          },
        ],
        temperature: 0.7,
        max_tokens: 1000,
      });

      const response = completion.choices[0]?.message?.content;

      if (!response) {
        throw new Error('Resposta vazia da OpenAI');
      }

      return response;
    } catch (error: any) {
      if (error.message?.includes('API key')) {
        throw new Error('Chave da API OpenAI inválida ou não configurada');
      }
      throw new Error(`Erro ao comunicar com OpenAI: ${error.message}`);
    }
  }
}

