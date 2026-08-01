import axios from 'axios';

export class KeeperHubClient {
  private baseUrl: string;
  private apiKey: string;

  constructor(apiKey: string, baseUrl: string = 'https://api.keeperhub.io/v1') {
    this.apiKey = apiKey;
    this.baseUrl = baseUrl;
  }

  async getExecutionStatus(executionId: string) {
    const res = await axios.get(`${this.baseUrl}/execution/${executionId}`, {
      headers: { Authorization: `Bearer ${this.apiKey}` }
    });
    return res.data;
  }

  async triggerAgentAnalysis(wallet: string) {
    const res = await axios.post(`${this.baseUrl}/agent/analyze`, { wallet }, {
      headers: { Authorization: `Bearer ${this.apiKey}` }
    });
    return res.data;
  }
}
