import { FastifyRequest, FastifyReply } from 'fastify';
import { orderService } from '../services/orderService';
import { socketService } from '../services/socketService';
import { WebSocket } from 'ws';

export const createOrder = async (req: FastifyRequest, reply: FastifyReply) => {
  try {
    const order = await orderService.createOrder(req.body as any);
    reply.code(201).send(order);
  } catch (error: any) {
    req.log.error(error);
    reply.code(400).send({ error: error.message });
  }
};

export const getOrder = async (req: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
  const order = await orderService.getOrder(req.params.id);
  if (!order) return reply.code(404).send({ error: 'Order not found' });
  reply.send(order);
};

export const handleOrderWebSocket = (connection: any, req: FastifyRequest<{ Params: { id: string } }>) => {
  const { id } = req.params;
  // fastify-websocket v11 change or type mismatch: sometimes connection IS the socket or has .socket
  const socket = connection.socket || connection; 
  socketService.handleConnection(id, socket as WebSocket);
};
