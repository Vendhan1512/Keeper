import { executionEmitter } from "./ExecutionEventEmitter";

export class ExecutionStateMachine {
  static logState(executionId: string, state: string, details?: any) {
    const timestamp = new Date().toISOString();
    console.log(`[StateMachine][${executionId}] Transitioned to Phase: ${state}`);
    
    // Step 2.14 - Emit events for lifecycle changes
    executionEmitter.emit('transition', {
      executionId,
      state,
      timestamp,
      details
    });
  }
}
