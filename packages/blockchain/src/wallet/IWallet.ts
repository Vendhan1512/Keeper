export interface IWallet {
  /**
   * Retrieves the wallet address
   */
  getAddress(): Promise<string>;

  /**
   * Retrieves the current chain ID
   */
  getChainId(): Promise<number>;

  /**
   * Signs a raw message
   * @param message The message to sign
   */
  signMessage(message: string | Uint8Array): Promise<string>;

  /**
   * Signs a transaction without sending it
   * @param transaction The transaction object
   */
  signTransaction(transaction: any): Promise<string>;

  /**
   * Signs and sends a transaction to the network
   * @param transaction The transaction object
   */
  sendTransaction(transaction: any): Promise<any>;
}
