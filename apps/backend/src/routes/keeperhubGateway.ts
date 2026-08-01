import { Router, Response } from 'express';
import { classifyAuthScope, ClassifiedRequest } from '../middleware/authClassifier';
import { KeeperHubRequestWrapper, AuthScope } from '../../../packages/keeperhub/src/http/KeeperHubRequestWrapper';
import { parseKeeperHubError } from '../../../packages/keeperhub/src/errors/KeeperHubAuthErrors';

export const gatewayRouter = Router();

// Apply classification middleware to all gateway endpoints
gatewayRouter.use(classifyAuthScope);

/**
 * Authentication Router (Module 5)
 * Dynamically proxies requests to KeeperHub using the credential matching the target scope.
 */
gatewayRouter.all('*', async (req: ClassifiedRequest, res: Response) => {
  const scope = req.targetAuthScope || AuthScope.ORG_SCOPED;
  const sessionToken = req.cookies?.keeperhub_session || req.headers.authorization?.split(' ')[1];

  try {
    const wrapper = KeeperHubRequestWrapper.getInstance();
    const response = await wrapper.request({
      scope,
      sessionToken,
      url: req.path,
      method: req.method as any,
      data: req.body,
      params: req.query
    });

    res.status(response.status).json(response.data);
  } catch (error: any) {
    const mappedError = parseKeeperHubError(error);
    res.status(mappedError.statusCode).json({
      status: 'error',
      code: mappedError.errorCode,
      message: mappedError.message,
      ...(mappedError.details && { details: mappedError.details })
    });
  }
});
