import { BaseMessage } from "@langchain/core/messages";

export class ConversationMemory {
  /**
   * Handles storing and retrieving chat history for the agent.
   */
  static formatHistory(messages: BaseMessage[]): string {
    return messages.map(m => `${m.getType()}: ${m.content}`).join("\n");
  }
}
