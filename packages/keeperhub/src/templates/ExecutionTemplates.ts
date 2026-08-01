export interface ExecutionTemplate {
  action: string;
  parameters: Record<string, any>;
  description: string;
}

export const SwapTemplate: ExecutionTemplate = {
  action: 'SWAP',
  parameters: {
    fromToken: '<TOKEN_ADDRESS_OR_SYMBOL>',
    toToken: '<TOKEN_ADDRESS_OR_SYMBOL>',
    amountIn: '<AMOUNT>',
    slippageBps: '<MAX_SLIPPAGE_BPS>'
  },
  description: 'Swap one token for another on a decentralized exchange.'
};

export const TransferTemplate: ExecutionTemplate = {
  action: 'TRANSFER',
  parameters: {
    token: '<TOKEN_ADDRESS_OR_SYMBOL>',
    to: '<DESTINATION_WALLET_ADDRESS>',
    amount: '<AMOUNT>'
  },
  description: 'Transfer native or ERC20 tokens to another address.'
};

export const StakeTemplate: ExecutionTemplate = {
  action: 'STAKE',
  parameters: {
    protocol: '<PROTOCOL_NAME>',
    token: '<TOKEN_ADDRESS_OR_SYMBOL>',
    amount: '<AMOUNT>'
  },
  description: 'Stake tokens into a yield-bearing protocol (e.g. Lido, Aave).'
};

export const UnstakeTemplate: ExecutionTemplate = {
  action: 'UNSTAKE',
  parameters: {
    protocol: '<PROTOCOL_NAME>',
    token: '<TOKEN_ADDRESS_OR_SYMBOL>',
    amount: '<AMOUNT>'
  },
  description: 'Unstake or withdraw tokens from a yield protocol.'
};

export const ClaimRewardsTemplate: ExecutionTemplate = {
  action: 'CLAIM_REWARDS',
  parameters: {
    protocol: '<PROTOCOL_NAME>'
  },
  description: 'Claim accumulated yield or governance rewards from a protocol.'
};

export const BridgeTemplate: ExecutionTemplate = {
  action: 'BRIDGE',
  parameters: {
    fromChain: '<SOURCE_CHAIN_ID>',
    toChain: '<DESTINATION_CHAIN_ID>',
    token: '<TOKEN_ADDRESS_OR_SYMBOL>',
    amount: '<AMOUNT>'
  },
  description: 'Bridge tokens cross-chain.'
};

export const BatchExecutionTemplate: ExecutionTemplate = {
  action: 'BATCH',
  parameters: {
    steps: [
      { action: '<SUB_ACTION_1>', parameters: {} },
      { action: '<SUB_ACTION_2>', parameters: {} }
    ]
  },
  description: 'Execute multiple actions atomically.'
};

export const TemplateRegistry = {
  SWAP: SwapTemplate,
  TRANSFER: TransferTemplate,
  STAKE: StakeTemplate,
  UNSTAKE: UnstakeTemplate,
  CLAIM_REWARDS: ClaimRewardsTemplate,
  BRIDGE: BridgeTemplate,
  BATCH: BatchExecutionTemplate
};
