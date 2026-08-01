import { KeeperHubRequestWrapper, AuthScope } from '../http/KeeperHubRequestWrapper';
import { loadSecureConfig } from '../config/secureConfig';
import { clientLogger } from '../utils/logger';

export class KeeperHubWebhookClient {
  private wrapper: KeeperHubRequestWrapper;

  constructor() {
    this.wrapper = KeeperHubRequestWrapper.getInstance();
    const config = loadSecureConfig();
    if (!config.webhookKey || !config.webhookKey.startsWith('wfb_')) {
      clientLogger.warn('[KeeperHubWebhookClient] Webhook API Key (wfb_) is missing or invalid. Webhook triggers will fail authorization.');
    }
  }

  /**
   * Triggers a webhook using strictly the user-scoped wfb_ key.
   * kh_ organization keys are explicitly rejected by KeeperHub for webhook triggers.
   */
  public async triggerWebhook(webhookId: string, payload: Record<string, any>): Promise<any> {
    clientLogger.info(`[KeeperHubWebhookClient] Triggering webhook [${webhookId}] via wfb_ user key`);

    const response = await this.wrapper.request({
      scope: AuthScope.WEBHOOK_SCOPED,
      url: `/api/v1/webhooks/${webhookId}/trigger`,
      method: 'POST',
      data: payload
    });

    return response.data;
  }
}
