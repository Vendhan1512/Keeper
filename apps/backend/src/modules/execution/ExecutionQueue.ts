import { ExecutionRequest, ExecutionPriority } from "@keeperhub/sdk";

/**
 * High-performance Priority Queue (In-Memory replacement for BullMQ)
 * Guarantees CRITICAL > HIGH > NORMAL > LOW jobs are processed first.
 */
export class ExecutionQueue {
  private static queue: ExecutionRequest[] = [];

  private static getPriorityWeight(priority: ExecutionPriority): number {
    switch (priority) {
      case ExecutionPriority.CRITICAL: return 4;
      case ExecutionPriority.HIGH: return 3;
      case ExecutionPriority.NORMAL: return 2;
      case ExecutionPriority.LOW: return 1;
      default: return 0;
    }
  }

  static enqueue(req: ExecutionRequest) {
    this.queue.push(req);
    // Sort queue by priority weight (descending) so CRITICAL gets processed next
    this.queue.sort((a, b) => this.getPriorityWeight(b.priority) - this.getPriorityWeight(a.priority));
    console.log(`[Queue] Job ${req.executionId} queued [Priority: ${req.priority}]. Backlog size: ${this.queue.length}`);
  }

  static dequeue(): ExecutionRequest | undefined {
    return this.queue.shift();
  }

  static removeFromQueue(executionId: string) {
    this.queue = this.queue.filter(req => req.executionId !== executionId);
  }
}
