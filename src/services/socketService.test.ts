import { socketService } from './socketService';
import { redis } from '../lib/redis';

// Mock Redis
jest.mock('../lib/redis', () => ({
  redis: {
    publish: jest.fn(),
  },
}));

// We need to mock the Redis constructor in socketService too, which is tricky since it's instantiated in the file.
// But we can test publishUpdate at least.

describe('SocketService', () => {
  it('should publish update to redis', async () => {
    await socketService.publishUpdate('123', 'CONFIRMED', { txHash: '0x123' });
    expect(redis.publish).toHaveBeenCalledWith(
      'order-updates',
      expect.stringContaining('"orderId":"123","status":"CONFIRMED"')
    );
  });
});
