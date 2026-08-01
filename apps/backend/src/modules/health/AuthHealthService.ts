import { loadSecureConfig } from '../../../../packages/keeperhub/src/config/secureConfig';
import { redisClient } from '../../services/redis';
import axios from 'axios';

export interface HealthCheckSummary {
  status: 'ok' | 'degraded' | 'error';
  keeperhubConnected: boolean;
  authConfigured: boolean;
  timestamp: string;
}

export class AuthHealthService {
  /**
   * Perform internal health verification (Module 8)
   * Verifies:
   * - Session validity (Redis session storage reachability)
   * - Organization API key presence (kh_...)
   * - Ability to reach KeeperHub
   * Exposes ONLY a summarized status to frontend consumers.
   */
  public static async verifyHealth(): Promise<HealthCheckSummary> {
    const config = loadSecureConfig();
    let authConfigured = false;
    let keeperhubConnected = false;
    let isRedisHealthy = false;

    // 1. Verify key presence and structure
    if (config.orgApiKey && config.orgApiKey.startsWith('kh_')) {
      authConfigured = true;
    }

    // 2. Check session storage reachability
    try {
      await redisClient.ping();
      isRedisHealthy = true;
    } catch {
      isRedisHealthy = false;
    }

    // 3. Ping KeeperHub base connectivity
    try {
      await axios.get(`${config.baseUrl}/health`, { timeout: 5000 });
      keeperhubConnected = true;
    } catch {
      // Degraded connectivity or non-responsive endpoint
      keeperhubConnected = false;
    }

    let status: 'ok' | 'degraded' | 'error' = 'ok';
    if (!authConfigured || !isRedisHealthy) {
      status = 'error';
    } else if (!keeperhubConnected) {
      status = 'degraded';
    }

    return {
      status,
      keeperhubConnected,
      authConfigured,
      timestamp: new Date().toISOString()
    };
  }
}
