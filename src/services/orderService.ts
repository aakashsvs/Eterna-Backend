import { prisma } from '../lib/prisma';
import { orderQueue } from '../queue';
import { z } from 'zod';

const createOrderSchema = z.object({
  type: z.enum(['MARKET', 'LIMIT', 'SNIPER']),
  side: z.enum(['BUY', 'SELL']),
  tokenIn: z.string(),
  tokenOut: z.string(),
  amount: z.number().positive(),
});

type CreateOrderInput = z.infer<typeof createOrderSchema>;

export class OrderService {
  async createOrder(data: CreateOrderInput) {
    // Validate input
    const validatedData = createOrderSchema.parse(data);

    // Create DB Record
    const order = await prisma.order.create({
      data: {
        type: validatedData.type,
        side: validatedData.side,
        tokenIn: validatedData.tokenIn,
        tokenOut: validatedData.tokenOut,
        amount: validatedData.amount,
        status: 'PENDING'
      }
    });

    // Add to Queue
    await orderQueue.add('execute-order', {
      orderId: order.id,
      tokenIn: order.tokenIn,
      tokenOut: order.tokenOut,
      amount: order.amount
    }, {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 1000
      }
    });

    return order;
  }

  async getOrder(id: string) {
    return prisma.order.findUnique({ where: { id } });
  }

  async getRecentOrders() {
    return prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50
    });
  }
}

export const orderService = new OrderService();
