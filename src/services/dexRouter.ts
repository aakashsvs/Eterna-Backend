interface Quote {
  dex: 'raydium' | 'meteora';
  price: number;
  fee: number;
  estimatedOutput: number;
}

interface SwapResult {
  txHash: string;
  executedPrice: number;
  status: 'success' | 'failed';
  error?: string;
}

export class MockDexRouter {
  // Simulate base price around $100 for example
  private basePrice = 100;

  private async sleep(ms: number) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async getRaydiumQuote(tokenIn: string, tokenOut: string, amount: number): Promise<Quote> {
    await this.sleep(200); // Simulate network delay
    // Raydium often has slightly different liquidity/price
    const variance = 0.98 + Math.random() * 0.04;
    const price = this.basePrice * variance;
    return {
      dex: 'raydium',
      price: price,
      fee: 0.003, // 0.3%
      estimatedOutput: (amount / price) * (1 - 0.003) // Simple calc for demo
    };
  }

  async getMeteoraQuote(tokenIn: string, tokenOut: string, amount: number): Promise<Quote> {
    await this.sleep(200);
    const variance = 0.97 + Math.random() * 0.05; // Slightly different variance
    const price = this.basePrice * variance;
    return {
      dex: 'meteora',
      price: price,
      fee: 0.002, // Dynamic AMM often lower fee? Just mocking.
      estimatedOutput: (amount / price) * (1 - 0.002)
    };
  }

  async getBestQuote(tokenIn: string, tokenOut: string, amount: number): Promise<Quote> {
    const [raydium, meteora] = await Promise.all([
      this.getRaydiumQuote(tokenIn, tokenOut, amount),
      this.getMeteoraQuote(tokenIn, tokenOut, amount)
    ]);

    // Better quote means more output for input (or lower price if buying, logic depends)
    // Assuming we are buying tokenOut with tokenIn (amount is input)
    // Higher estimatedOutput is better.
    return raydium.estimatedOutput > meteora.estimatedOutput ? raydium : meteora;
  }

  async executeSwap(dex: 'raydium' | 'meteora', tokenIn: string, tokenOut: string, amount: number, minOutput: number): Promise<SwapResult> {
    await this.sleep(2000 + Math.random() * 1000); // 2-3 sec execution

    // 10% chance of failure to test error handling
    if (Math.random() < 0.1) {
       return {
         txHash: '',
         executedPrice: 0,
         status: 'failed',
         error: 'Slippage tolerance exceeded'
       };
    }

    const txHash = '2z' + Math.random().toString(36).substring(7) + '...' + Math.random().toString(36).substring(7);
    return {
      txHash,
      executedPrice: this.basePrice, // Simplify final price
      status: 'success'
    };
  }
}

export const dexRouter = new MockDexRouter();
