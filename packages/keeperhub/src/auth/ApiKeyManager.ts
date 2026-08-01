/**
 * ApiKeyManager — Singleton accessor for the KeeperHub organization API key.
 *
 * Reads ONLY from KEEPERHUB_ORG_API_KEY environment variable.
 * No file reads. No wallet.json. No KEEPERHUB_API_KEY fallback.
 * Throws immediately if the key is absent.
 */
declare var process: { env: Record<string, string | undefined> };

export class ApiKeyManager {
  private static instance: ApiKeyManager;
  private readonly apiKey: string;

  private constructor() {
    const key = process.env.KEEPERHUB_ORG_API_KEY;
    if (!key || key.trim() === '') {
      throw new Error(
        '[ApiKeyManager] KEEPERHUB_ORG_API_KEY is not set. ' +
        'This key is required for all KeeperHub MCP connections.'
      );
    }
    this.apiKey = key;
  }

  public static getInstance(): ApiKeyManager {
    if (!ApiKeyManager.instance) {
      ApiKeyManager.instance = new ApiKeyManager();
    }
    return ApiKeyManager.instance;
  }

  /**
   * Returns the Authorization header value: "Bearer kh_..."
   */
  public getAuthHeader(): string {
    return `Bearer ${this.apiKey}`;
  }

  /**
   * Returns the raw kh_ key value (for use in non-HTTP contexts).
   */
  public getRawKey(): string {
    return this.apiKey;
  }
}
