import { EventEmitter } from 'events';

class ExecutionEmitter extends EventEmitter {}

export const executionEmitter = new ExecutionEmitter();
