export enum StrategyType {
  CONSERVATIVE = 'conservative',
  BALANCED = 'balanced',
  AGGRESSIVE = 'aggressive'
}

export interface StrategyProfile {
  id: StrategyType;
  name: string;
  description: string;
  directives: string[];
  maxSlippageBps: number;
  allowedAssetTypes: string[];
}

export class StrategyRegistry {
  private static strategies: Record<StrategyType, StrategyProfile> = {
    [StrategyType.CONSERVATIVE]: {
      id: StrategyType.CONSERVATIVE,
      name: 'Conservative',
      description: 'Preserve capital. Prefer stable assets. Avoid high slippage.',
      directives: [
        'Prioritize capital preservation over yield generation.',
        'Always route to highly liquid pools to minimize slippage (max 0.1%).',
        'If market volatility is high, prefer holding stablecoins.',
        'Do not engage in speculative altcoin swaps.'
      ],
      maxSlippageBps: 10,
      allowedAssetTypes: ['stablecoin', 'large-cap']
    },
    [StrategyType.BALANCED]: {
      id: StrategyType.BALANCED,
      name: 'Balanced',
      description: 'Moderate risk. Diversified allocations.',
      directives: [
        'Maintain a balanced exposure between stable yield and large-cap growth.',
        'Slippage must be kept under 0.5%.',
        'Rebalance if any single volatile asset exceeds 40% of the portfolio.',
        'DeFi staking is permitted for top 5 protocols only.'
      ],
      maxSlippageBps: 50,
      allowedAssetTypes: ['stablecoin', 'large-cap', 'mid-cap']
    },
    [StrategyType.AGGRESSIVE]: {
      id: StrategyType.AGGRESSIVE,
      name: 'Aggressive',
      description: 'Maximize yield. Accept higher volatility.',
      directives: [
        'Prioritize maximum yield and capital growth.',
        'Accept higher volatility and impermanent loss risk.',
        'Slippage up to 2% is acceptable for low-liquidity pairs.',
        'Aggressively cycle into trending narratives if momentum is detected.'
      ],
      maxSlippageBps: 200,
      allowedAssetTypes: ['stablecoin', 'large-cap', 'mid-cap', 'small-cap']
    }
  };

  static getStrategy(type: StrategyType | string): StrategyProfile {
    const strategy = this.strategies[type as StrategyType];
    if (!strategy) {
      // Default to balanced if unknown
      return this.strategies[StrategyType.BALANCED];
    }
    return strategy;
  }

  static getAllStrategies(): StrategyProfile[] {
    return Object.values(this.strategies);
  }
}
