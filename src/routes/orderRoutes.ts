import { FastifyInstance } from 'fastify';
import { createOrder, getOrder, handleOrderWebSocket } from '../controllers/orderController';

export default async function orderRoutes(fastify: FastifyInstance) {
  fastify.post('/execute', createOrder);
  fastify.get('/:id', getOrder);
  
  // WebSocket route
  fastify.get('/:id/ws', { websocket: true }, handleOrderWebSocket);
}
