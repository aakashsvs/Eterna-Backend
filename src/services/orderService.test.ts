import { OrderService } from './orderService';
import { prisma } from '../lib/prisma';
import { orderQueue } from '../queue';

// Mock dependencies
jest.mock('../lib/prisma', () => ({
  prisma: {
    order: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
    },
  },
}));

jest.mock('../queue', () => ({
  orderQueue: {
    add: jest.fn(),
  },
}));

describe('OrderService', () => {
  const orderService = new OrderService();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should create an order and add to queue', async () => {
    const input = {
      type: 'MARKET' as const,
      side: 'BUY' as const,
      tokenIn: 'SOL',
      tokenOut: 'USDC',
      amount: 10,
    };

    const mockOrder = { id: '123', ...input, status: 'PENDING' };
    (prisma.order.create as jest.Mock).mockResolvedValue(mockOrder);

    const result = await orderService.createOrder(input);

    expect(prisma.order.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        type: 'MARKET',
        amount: 10,
        status: 'PENDING'
      })
    });

    expect(orderQueue.add).toHaveBeenCalledWith('execute-order', 
      expect.objectContaining({ orderId: '123' }),
      expect.any(Object)
    );

    expect(result).toEqual(mockOrder);
  });

  it('should get an order by id', async () => {
    (prisma.order.findUnique as jest.Mock).mockResolvedValue({ id: '123' });
    await orderService.getOrder('123');
    expect(prisma.order.findUnique).toHaveBeenCalledWith({ where: { id: '123' } });
  });
});
