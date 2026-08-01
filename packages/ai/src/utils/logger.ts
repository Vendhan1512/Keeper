export const aiLogger = {
  info: (node: string, message: string, duration?: number) => {
    console.log(`[AI-AGENT][${node}] ${message} ${duration !== undefined ? `(${duration}ms)` : ''}`);
  },
  error: (node: string, message: string, error: any) => {
    console.error(`[AI-AGENT][${node}] ERROR: ${message}`, error);
  },
  warn: (node: string, message: string) => {
    console.warn(`[AI-AGENT][${node}] WARN: ${message}`);
  }
};
