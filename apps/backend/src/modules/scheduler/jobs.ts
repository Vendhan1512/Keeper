import { MarketIntelligenceService } from '../market/service';
import { StrategyRegistry, StrategyType } from '../strategy/StrategyRegistry';
import { logger } from '../../utils/logger';

export class PortfolioScheduler {
  private static intervalId: NodeJS.Timeout | null = null;
  
  /**
   * Initializes background jobs for portfolio monitoring.
   */
  static startMonitoring() {
    if (this.intervalId) {
      logger.warn('Scheduler: Portfolio monitoring is already running.');
      return;
    }

    logger.info('Scheduler: Starting Portfolio Monitoring Background Jobs');

    // Run every 5 minutes (mocked to 10 seconds for demo observability)
    this.intervalId = setInterval(async () => {
      try {
        await this.runMonitoringCycle();
      } catch (error) {
        logger.error('Scheduler: Error in monitoring cycle', error);
      }
    }, 10000); 
  }

  static stopMonitoring() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      logger.info('Scheduler: Stopped Portfolio Monitoring.');
    }
  }

  private static async runMonitoringCycle() {
    logger.debug('Scheduler: Running portfolio analysis cycle...');

    // 1. Refresh Prices (from Market Intelligence cache)
    const marketData = await MarketIntelligenceService.getMarketData();
    
    // 2. Refresh Balances via WalletStateService (RPC)
    const { WalletStateService } = await import('../../../../packages/blockchain/src/wallet/WalletStateService');
    const defaultWallet = process.env.ORGANIZATION_WALLET_ADDRESS || '0x0000000000000000000000000000000000000000';
    const walletStateService = WalletStateService.getInstance(defaultWallet, '1');
    const ethBalanceWei = walletStateService.getNativeBalance();
    const currentEthBalance = parseFloat(ethBalanceWei) / 1e18;
    const ethPrice = marketData.tokenPrices['ETH'] || 3000;
    const ethValue = currentEthBalance * ethPrice;
    
    // 3. Recalculate Allocation
    const totalPortfolioValue = ethValue;
    const ethAllocation = totalPortfolioValue > 0 ? (ethValue / totalPortfolioValue) * 100 : 0;
    
    // 4. Recompute Risk & Detect Drift
    // Assume the user is currently on a BALANCED strategy
    const activeStrategy = StrategyRegistry.getStrategy(StrategyType.BALANCED);
    
    let driftDetected = false;
    let driftReason = '';

    if (activeStrategy.id === StrategyType.BALANCED && ethAllocation > 65) {
      driftDetected = true;
      driftReason = `ETH allocation (${ethAllocation.toFixed(1)}%) exceeds Balanced strategy thresholds. Rebalance recommended.`;
    }

    if (driftDetected) {
      logger.warn(`Scheduler: Drift Detected - ${driftReason}`);
      // Here we would push to the Event Bus (SSE) to notify the frontend
    } else {
      logger.debug(`Scheduler: Portfolio is aligned with ${activeStrategy.name} strategy.`);
    }

    await this.processScheduledExecutions();
  }

  private static async processScheduledExecutions() {
    // In a real implementation, we would query the Prisma DB for ScheduledExecution where status = 'pending'
    // and triggerType = 'time' and triggerValue <= Date.now() 
    // OR triggerType = 'condition' and condition is met.
    logger.debug('Scheduler: Checking for pending Scheduled Executions...');
    // Simulated check...
  }
}
