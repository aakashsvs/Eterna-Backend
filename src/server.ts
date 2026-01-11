import Fastify from 'fastify';
import cors from '@fastify/cors';
import websocket from '@fastify/websocket';
import orderRoutes from './routes/orderRoutes';
import './queue/worker'; // Start worker
import 'dotenv/config';

export const buildServer = () => {
  const server = Fastify({
    logger: {
      transport: {
        target: 'pino-pretty'
      }
    }
  });

  server.register(cors, { 
    origin: '*' 
  });

  server.register(websocket);

  server.register(orderRoutes, { prefix: '/api/orders' });
  
  return server;
}

const start = async () => {
  const server = buildServer();
  try {
    const port = parseInt(process.env.PORT || '3000');
    await server.listen({ port, host: '0.0.0.0' });
    console.log(`Server running at http://localhost:${port}`);
    console.log(`WebSocket endpoint: ws://localhost:${port}/api/orders/:id/ws`);
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
};

if (require.main === module) {
  start();
}
