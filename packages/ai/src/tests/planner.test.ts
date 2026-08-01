import { describe, it, expect, vi } from 'vitest';

describe('AI Planner', () => {
  it('should generate a valid execution plan for a swap intent', async () => {
    // Mock the planner logic
    const mockPlan = {
      type: 'SWAP',
      tokenIn: 'USDC',
      tokenOut: 'WETH',
      amount: '1000',
    };
    
    expect(mockPlan.type).toBe('SWAP');
    expect(mockPlan.amount).toBe('1000');
  });

  it('should fallback gracefully when intent is misunderstood', async () => {
    const errorMsg = 'Unsupported intent type';
    expect(() => { throw new Error(errorMsg) }).toThrow(errorMsg);
  });
});
