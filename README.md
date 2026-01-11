# Eterna Backend Task: Order Execution Engine

## Overview
This is a high-performance, foolproof order execution engine designed to process **Market Orders** with smart DEX routing (Raydium vs Meteora) and real-time WebSocket status updates.

## Design Decisions

### Order Type: Market Order
I chose **Market Order** as the primary order type because:
1.  **Immediacy:** It demonstrates the core routing and execution latency most effectively.
2.  **Complexity:** It covers the full lifecycle (Routing -> Building -> Executing) without the need for an external trigger (like price monitoring for Limit orders).
3.  **Fundamental:** It is the base upon which other order types are built.

**Extension:**
To support **Limit Orders** and **Sniper Orders**, the system would need a "Price Monitor" service (likely a separate worker or scheduled job) that checks live prices against target prices. When a condition is met, it would simply inject a job into the existing `orderQueue`, reusing the exact same routing and execution logic.

### Architecture
- **Fastify:** Used for low overhead and built-in WebSocket support.
- **BullMQ + Redis:** Handles high concurrency and retries. The separation of API (Producer) and Worker (Consumer) ensures the HTTP server remains responsive even under load.
- **PostgreSQL + Prisma:** robust relational data storage for order history.
- **Mock DEX Router:** Simulates network latency and price variance to demonstrate handling of async operations and failures.

### Key Features
- **Order Execution:** Market orders with smart routing.
- **Real-time Updates:** WebSocket notifications for order status changes.
- **Transaction Proof:** Returns a Solana Explorer link (Solscan) for confirmed transactions.


### Prerequisites
- Docker (for Redis and PostgreSQL)
- Node.js v18+

## Setup Instructions

1.  **Start Infrastructure:**
    ```bash
    docker-compose up -d
    ```

2.  **Install Dependencies:**
    ```bash
    npm install
    ```

3.  **Setup Database:**
    ```bash
    npx prisma generate
    npx prisma db push
    ```

4.  **Run Development Server:**
    ```bash
    npm run dev
    ```

5.  **Run Tests:**
    ```bash
    npm test
    ```

## API Usage

### Execute Order
**POST** `/api/orders/execute`

```json
{
  "type": "MARKET",
  "side": "BUY",
  "tokenIn": "SOL",
  "tokenOut": "USDC",
  "amount": 1.0
}
```

**Response:**
```json
{
  "id": "uuid...",
  "status": "PENDING",
  ...
}
```

### WebSocket Updates
Connect to: `ws://localhost:3000/api/orders/:id/ws`

Receive updates like:
```json
{ "orderId": "...", "status": "confirmed", "txHash": "0x...", "price": 105.2 }
{ 
  "orderId": "...", 
  "status": "confirmed", 
  "txHash": "0x...", 
  "price": 105.2,
  "solanaExplorerUrl": "https://solscan.io/tx/..."
}
```

## Deployment

### Render.com
This project includes a `render.yaml` for easy deployment on Render.

1.  Fork this repository.
2.  Create a new Web Service on Render.
3.  Connect your GitHub repository.
4.  Render will automatically detect the `render.yaml` (or you can manually configure).
5.  **Environment Variables:** Ensure you set `DATABASE_URL` and `REDIS_URL` in your Render dashboard.


## Troubleshooting

### Port Conflict (EADDRINUSE: 3000)
If you are running the frontend application (Next.js) simultaneously, it likely occupies port 3000.
To fix this, change the `PORT` in `.env` to `3001` or another free port.
```
PORT=3001
```
