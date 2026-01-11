import { WebSocket } from 'ws';
import Redis from 'ioredis';
import { redis } from '../lib/redis'; // Publisher (reused)

class SocketService {
  private subscriber: Redis;
  private connections: Map<string, WebSocket> = new Map();

  constructor() {
    this.subscriber = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');
    
    this.subscriber.subscribe('order-updates', (err) => {
      if (err) console.error('Failed to subscribe to order-updates:', err);
    });

    this.subscriber.on('message', (channel, message) => {
      if (channel === 'order-updates') {
        const update = JSON.parse(message);
        this.sendUpdate(update.orderId, update);
      }
    });
  }

  handleConnection(orderId: string, socket: WebSocket) {
    this.connections.set(orderId, socket);
    console.log(`Client connected for order ${orderId}`);

    socket.on('close', () => {
      this.connections.delete(orderId);
      console.log(`Client disconnected for order ${orderId}`);
    });
  }

  // Called by Worker via Redis Pub/Sub (indirectly) or directly if in same process
  // We use Redis Pub/Sub to decouple.
  private sendUpdate(orderId: string, data: any) {
    const socket = this.connections.get(orderId);
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(data));
    }
  }

  // Method for other services to publish updates
  async publishUpdate(orderId: string, status: string, data?: any) {
    const payload = { orderId, status, ...data, timestamp: new Date() };
    await redis.publish('order-updates', JSON.stringify(payload));
  }
}

export const socketService = new SocketService();
