import { buildServer } from '../server';
import { orderService } from '../services/orderService';

jest.mock('../services/orderService');
jest.mock('../queue/worker', () => ({})); // Prevent worker startup

describe('Order Routes', () => {
  const server = buildServer();

  beforeAll(async () => {
    await server.ready();
  });

  afterAll(async () => {
    await server.close();
  });

  it('POST /api/orders/execute should create order', async () => {
    (orderService.createOrder as jest.Mock).mockResolvedValue({ id: '123', status: 'PENDING' });

    const response = await server.inject({
      method: 'POST',
      url: '/api/orders/execute',
      payload: {
        type: 'MARKET',
        side: 'BUY',
        tokenIn: 'SOL',
        tokenOut: 'USDC',
        amount: 10
      }
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toEqual({ id: '123', status: 'PENDING' });
  });

  it('GET /api/orders/:id should return order', async () => {
    (orderService.getOrder as jest.Mock).mockResolvedValue({ id: '123', status: 'CONFIRMED' });

    const response = await server.inject({
      method: 'GET',
      url: '/api/orders/123'
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ id: '123', status: 'CONFIRMED' });
  });

  it('POST /api/orders/execute should return 400 for invalid input', async () => {
    (orderService.createOrder as jest.Mock).mockRejectedValue(new Error('Validation error'));

    const response = await server.inject({
      method: 'POST',
      url: '/api/orders/execute',
      payload: {
        // Missing fields
        type: 'MARKET'
      }
    });

    expect(response.statusCode).toBe(400);
  });
});