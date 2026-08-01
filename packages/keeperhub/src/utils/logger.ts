export const clientLogger = {
  info: (msg: string, meta?: any) => console.log(`[KeeperHub][INFO] ${msg}`, meta ? meta : ''),
  error: (msg: string, err?: any) => console.error(`[KeeperHub][ERROR] ${msg}`, err ? err : ''),
  warn: (msg: string, meta?: any) => console.warn(`[KeeperHub][WARN] ${msg}`, meta ? meta : '')
};
