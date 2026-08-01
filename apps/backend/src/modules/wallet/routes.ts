import { Router } from 'express';
import { WalletController } from './controller.js';

export const walletRoutes: Router = Router();
const controller = new WalletController();

walletRoutes.post('/connect', controller.connectWallet.bind(controller));
walletRoutes.post('/verify', controller.verifyWallet.bind(controller));
walletRoutes.get('/state', controller.getWalletState.bind(controller));
walletRoutes.get('/balances', controller.getBalances.bind(controller));
walletRoutes.get('/allowances', controller.getAllowances.bind(controller));
walletRoutes.get('/transactions', controller.getTransactions.bind(controller));

// AW-4: Wallet Health APIs
walletRoutes.get('/status', controller.getStatus.bind(controller));
walletRoutes.get('/address', controller.getAddress.bind(controller));
walletRoutes.get('/suborg', controller.getSubOrg.bind(controller));
walletRoutes.get('/policies', controller.getPolicies.bind(controller));
