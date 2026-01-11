import { Queue } from 'bullmq';

export const orderQueue = new Queue('order-execution', {
  connection: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379')
  },
});