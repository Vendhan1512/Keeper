import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import { loadSecureConfig } from '../config/secureConfig';
import { clientLogger } from '../utils/logger';
import { parseKeeperHubError, PaymentRequiredError } from '../errors/KeeperHubAuthErrors';
import { X402PaymentModule } from '../payments/X402PaymentModule';

export enum AuthScope {
  ORG_SCOPED = 'ORG_SCOPED',       // Uses kh_ API key
  USER_SCOPED = 'USER_SCOPED',     // Uses Session Cookie / User JWT
  WEBHOOK_SCOPED = 'WEBHOOK_SCOPED' // Uses wfb_ Key
}

export interface RequestOptions extends AxiosRequestConfig {
  scope: AuthScope;
  sessionToken?: string;
  retryCount?: number;
}

export class KeeperHubRequestWrapper {
  private static instance: KeeperHubRequestWrapper;
  private axiosInstance: AxiosInstance;

  private constructor() {
    const config = loadSecureConfig();
    this.axiosInstance = axios.create({
      baseURL: config.baseUrl,
      timeout: config.timeoutMs,
    });
  }

  public static getInstance(): KeeperHubRequestWrapper {
    if (!KeeperHubRequestWrapper.instance) {
      KeeperHubRequestWrapper.instance = new KeeperHubRequestWrapper();
    }
    return KeeperHubRequestWrapper.instance;
  }

  /**
   * Universal KeeperHub Request Wrapper
   * Selects auth header, handles errors, retries on 5xx/network errors, never retries 401/403.
   */
  public async request<T = any>(options: RequestOptions): Promise<AxiosResponse<T>> {
    const { scope, sessionToken, retryCount = 0, ...axiosConfig } = options;
    const secureConfig = loadSecureConfig();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(axiosConfig.headers as Record<string, string> || {})
    };

    // Apply header based on Auth Scope (Module 4/5/9)
    switch (scope) {
      case AuthScope.ORG_SCOPED:
        if (!secureConfig.orgApiKey) {
          throw new Error('[KeeperHubRequestWrapper] Missing Organization API Key (kh_)');
        }
        headers['Authorization'] = secureConfig.orgApiKey.startsWith('Bearer ') 
          ? secureConfig.orgApiKey 
          : `Bearer ${secureConfig.orgApiKey}`;
        break;

      case AuthScope.WEBHOOK_SCOPED:
        if (!secureConfig.webhookKey) {
          throw new Error('[KeeperHubRequestWrapper] Missing Webhook API Key (wfb_)');
        }
        headers['Authorization'] = secureConfig.webhookKey.startsWith('Bearer ')
          ? secureConfig.webhookKey
          : `Bearer ${secureConfig.webhookKey}`;
        break;

      case AuthScope.USER_SCOPED:
        if (!sessionToken) {
          throw new Error('[KeeperHubRequestWrapper] Missing Session Token for User-Scoped request');
        }
        headers['Cookie'] = `keeperhub_session=${sessionToken}`;
        headers['Authorization'] = `Bearer ${sessionToken}`;
        break;

      default:
        throw new Error(`[KeeperHubRequestWrapper] Unknown AuthScope: ${scope}`);
    }

    try {
      clientLogger.info(`[KeeperHubRequestWrapper] Outbound ${axiosConfig.method || 'GET'} to ${axiosConfig.url} [Scope: ${scope}]`);
      const response = await this.axiosInstance.request<T>({
        ...axiosConfig,
        headers
      });
      return response;
    } catch (error: any) {
      const mappedError = parseKeeperHubError(error);

      // 402 Payment Required: X402 Auto-Payment Flow
      if (mappedError instanceof PaymentRequiredError) {
        clientLogger.info(`[KeeperHubRequestWrapper] Intercepted 402 Payment Required for ${axiosConfig.url}. Initiating Agentic Wallet payment.`);
        try {
          const x402 = new X402PaymentModule();
          await x402.connect();
          
          const receipt = await x402.settlePayment({
            serviceId: mappedError.serviceId,
            executionCost: mappedError.executionCost,
            currency: mappedError.currency,
            recipientUrl: axiosConfig.url
          });

          clientLogger.info(`[KeeperHubRequestWrapper] Payment successful (${receipt.transactionHash}). Retrying original request.`);
          
          // Append receipt and retry
          return this.request<T>({
            ...options,
            headers: {
              ...headers,
              'X-KeeperHub-Receipt': receipt.transactionHash
            }
          });
        } catch (paymentErr: any) {
          clientLogger.error(`[KeeperHubRequestWrapper] x402 Payment Flow failed: ${paymentErr.message}`);
          throw paymentErr;
        }
      }

      // 401/403 Security Errors: Log failure, NEVER retry
      if (mappedError.statusCode === 401 || mappedError.statusCode === 403) {
        clientLogger.error(`[KeeperHubRequestWrapper] Security Error [${mappedError.errorCode}] (${mappedError.statusCode}) on ${axiosConfig.url}: ${mappedError.message}`, {
          statusCode: mappedError.statusCode,
          errorCode: mappedError.errorCode,
          scope,
          details: mappedError.details
        });
        throw mappedError;
      }

      // 5xx / Network Errors: Exponential Retry (Max 3)
      const maxRetries = 3;
      if (retryCount < maxRetries && mappedError.statusCode >= 500) {
        const backoffMs = Math.pow(2, retryCount) * 1000;
        clientLogger.warn(`[KeeperHubRequestWrapper] Request to ${axiosConfig.url} failed with ${mappedError.statusCode}. Retrying ${retryCount + 1}/${maxRetries} in ${backoffMs}ms...`);
        await new Promise(r => setTimeout(r, backoffMs));
        return this.request<T>({
          ...options,
          retryCount: retryCount + 1
        });
      }

      clientLogger.error(`[KeeperHubRequestWrapper] Fatal request error to ${axiosConfig.url}:`, mappedError.message);
      throw mappedError;
    }
  }
}
