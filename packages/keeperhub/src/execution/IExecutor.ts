import { ExecutionRequest } from "../types";
import { ExecutionTracker } from "./ExecutionTracker";

export interface IExecutor {
  /**
   * Executes a normalized ExecutionRequest completely asynchronously,
   * returning a state-machine tracker to observe its lifecycle.
   */
  execute(request: ExecutionRequest): Promise<ExecutionTracker>;
}
