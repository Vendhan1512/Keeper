export class KeeperHubBaseError extends Error {
  public statusCode: number;
  public errorCode: string;
  public details?: any;

  constructor(message: string, statusCode: number = 500, errorCode: string = 'ERR_KEEPERHUB_UNKNOWN', details?: any) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class MissingApiKeyError extends KeeperHubBaseError {
  constructor(details?: any) {
    super('KeeperHub Organization API key (kh_) is missing or unconfigured.', 401, 'ERR_MISSING_API_KEY', details);
  }
}

export class InvalidApiKeyError extends KeeperHubBaseError {
  constructor(details?: any) {
    super('The provided KeeperHub API key is malformed or invalid.', 401, 'ERR_INVALID_API_KEY', details);
  }
}

export class RevokedApiKeyError extends KeeperHubBaseError {
  constructor(details?: any) {
    super('The KeeperHub API key has been revoked by your organization administrator.', 403, 'ERR_REVOKED_API_KEY', details);
  }
}

export class SessionExpiredError extends KeeperHubBaseError {
  constructor(details?: any) {
    super('Your session has expired. Please re-authenticate via SIWE.', 401, 'ERR_SESSION_EXPIRED', details);
  }
}

export class InvalidAuthMethodError extends KeeperHubBaseError {
  constructor(details?: any) {
    super('Endpoint requires organization key (kh_), user session, or webhook key (wfb_).', 400, 'ERR_INVALID_AUTH_METHOD', details);
  }
}

export class OrganizationMismatchError extends KeeperHubBaseError {
  constructor(details?: any) {
    super('Resource does not belong to the authenticated organization context.', 403, 'ERR_ORG_MISMATCH', details);
  }
}

export class PaymentRequiredError extends KeeperHubBaseError {
  public executionCost: string;
  public currency: string;
  public serviceId: string;

  constructor(details?: any) {
    super('Payment required (x402) for this resource.', 402, 'ERR_PAYMENT_REQUIRED', details);
    this.executionCost = details?.executionCost || details?.amount || '0';
    this.currency = details?.currency || 'USD';
    this.serviceId = details?.serviceId || '';
  }
}


/**
 * Maps raw HTTP / SDK errors into structured KeeperHub domain errors
 */
export function parseKeeperHubError(error: any): KeeperHubBaseError {
  if (error instanceof KeeperHubBaseError) {
    return error;
  }

  const status = error?.response?.status || error?.statusCode;
  const rawMessage = (error?.response?.data?.message || error?.response?.data?.error || error?.message || '').toLowerCase();
  const rawCode = (error?.response?.data?.code || '').toUpperCase();

  if (rawCode === 'ERR_MISSING_API_KEY' || rawMessage.includes('missing api key') || rawMessage.includes('missing organization api key')) {
    return new MissingApiKeyError(error?.response?.data);
  }

  if (rawCode === 'ERR_REVOKED_API_KEY' || rawMessage.includes('revoked') || rawMessage.includes('key has been revoked')) {
    return new RevokedApiKeyError(error?.response?.data);
  }

  if (rawCode === 'ERR_INVALID_API_KEY' || rawMessage.includes('invalid api key') || rawMessage.includes('malformed key')) {
    return new InvalidApiKeyError(error?.response?.data);
  }

  if (rawCode === 'ERR_SESSION_EXPIRED' || rawMessage.includes('session expired') || rawMessage.includes('jwt expired') || rawMessage.includes('token expired')) {
    return new SessionExpiredError(error?.response?.data);
  }

  if (rawCode === 'ERR_INVALID_AUTH_METHOD' || rawMessage.includes('wrong authentication method') || rawMessage.includes('unsupported auth scope')) {
    return new InvalidAuthMethodError(error?.response?.data);
  }

  if (rawCode === 'ERR_ORG_MISMATCH' || rawMessage.includes('organization mismatch') || rawMessage.includes('org mismatch') || rawMessage.includes('forbidden org')) {
    return new OrganizationMismatchError(error?.response?.data);
  }

  // Fallback status checks
  if (status === 401) {
    return new InvalidApiKeyError(error?.response?.data || error?.message);
  }
  if (status === 402) {
    return new PaymentRequiredError(error?.response?.data || error?.message);
  }
  if (status === 403) {
    return new OrganizationMismatchError(error?.response?.data || error?.message);
  }

  return new KeeperHubBaseError(
    error?.message || 'An unexpected KeeperHub error occurred.',
    status || 500,
    rawCode || 'ERR_KEEPERHUB_UNKNOWN',
    error?.response?.data
  );
}
