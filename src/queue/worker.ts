import { Worker, Job } from 'bullmq';
import { redis } from '../lib/redis';
import { prisma } from '../lib/prisma';
import { dexRouter } from '../services/dexRouter';
import { socketService } from '../services/socketService';

interface OrderJobData {
  orderId: string;
  tokenIn: string;
  tokenOut: string;
  amount: number;
}

export const orderWorker = new Worker<OrderJobData>(
  'order-execution',
  async (job: Job<OrderJobData>) => {
    const { orderId, tokenIn, tokenOut, amount } = job.data;

    try {
      console.log(`Processing order ${orderId}`);
      
      // 1. ROUTING
      await prisma.order.update({ where: { id: orderId }, data: { status: 'ROUTING' } });
      await socketService.publishUpdate(orderId, 'routing');
      
      const bestQuote = await dexRouter.getBestQuote(tokenIn, tokenOut, amount);
      console.log(`Selected DEX: ${bestQuote.dex} for order ${orderId}`);
      
      // 2. BUILDING (Simulating transaction creation)
      await prisma.order.update({ where: { id: orderId }, data: { status: 'BUILDING' } });
      await socketService.publishUpdate(orderId, 'building', { dex: bestQuote.dex, price: bestQuote.price });
      
      await new Promise(resolve => setTimeout(resolve, 500)); // Simulate build time

      // 3. SUBMITTED
      await prisma.order.update({ where: { id: orderId }, data: { status: 'SUBMITTED' } });
      await socketService.publishUpdate(orderId, 'submitted');

      // 4. CONFIRMATION (Execute Swap)
      const result = await dexRouter.executeSwap(bestQuote.dex, tokenIn, tokenOut, amount, bestQuote.estimatedOutput);

      if (result.status === 'success') {
        await prisma.order.update({
          where: { id: orderId },
          data: {
            status: 'CONFIRMED',
            txHash: result.txHash,
            price: result.executedPrice
          }
        });
        const solanaExplorerUrl = `https://solscan.io/tx/${result.txHash}`;
        await socketService.publishUpdate(orderId, 'confirmed', { 
          txHash: result.txHash, 
          price: result.executedPrice,
          solanaExplorerUrl 
        });
      } else {
        throw new Error(result.error || 'Swap execution failed');
      }

    } catch (error: any) {
      console.error(`Order ${orderId} failed:`, error);
      // If retries exhausted (handled by BullMQ config in queue), mark as FAILED
      // Note: Worker throws to trigger BullMQ retry.
      // We need to check attemptsMade to know if it's final failure? 
      // BullMQ handles 'failed' event. We can listen to it.
      // But for "intermediate" failure updates or if we want to persist error now:
      await prisma.order.update({
        where: { id: orderId },
        data: { error: error.message }
      });
      // We throw so BullMQ retries.
      throw error;
    }
  },
  {
    connection: {
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379')
    },
    concurrency: 10,
    limiter: {
      max: 100,
      duration: 60000
    }
  }
);

// Listen to completion/failure to update final DB state if needed or log
orderWorker.on('failed', async (job, err) => {
  if (job) {
    // Check if retries exhausted
    if (job.attemptsMade >= (job.opts.attempts || 3)) {
      await prisma.order.update({
        where: { id: job.data.orderId },
        data: { status: 'FAILED', error: err.message }
      });
      await socketService.publishUpdate(job.data.orderId, 'failed', { error: err.message });
    }
  }
});
