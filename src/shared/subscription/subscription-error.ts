/**
 * Subscription Error Types - Story 6.4 Implementation
 * RFC 7807 compliant error handling for subscription operations
 */

import { BaseError } from '../errors/base-error.js';

export enum SubscriptionErrorCode {
  INVALID_DEVICE = 'invalid-device-id',
  CHECKOUT_FAILED = 'checkout-failed',
  SESSION_EXPIRED = 'checkout-session-expired',
  INVALID_SESSION = 'invalid-checkout-session',
  PAYMENT_REQUIRED = 'payment-required',
  SUBSCRIPTION_NOT_FOUND = 'subscription-not-found',
  SUBSCRIPTION_EXPIRED = 'subscription-expired',
  STRIPE_ERROR = 'stripe-error',
  VALIDATION_ERROR = 'subscription-validation-error'
}

export class SubscriptionError extends BaseError {
  public readonly code: SubscriptionErrorCode;
  public readonly deviceId?: string;

  constructor(
    code: SubscriptionErrorCode,
    message: string,
    details?: {
      deviceId?: string;
      stripeError?: string;
      suggestion?: string;
    }
  ) {
    const title = getTitleForCode(code);
    const suggestion = details?.suggestion || getSuggestionForCode(code);
    const status = getStatusForCode(code);

    super({
      type: `urn:chaos-gen:error:${code}`,
      title,
      detail: message,
      status,
      suggestion,
      documentation: `https://chaos-gen.dev/docs/errors/${code}`
    });

    this.code = code;
    this.deviceId = details?.deviceId;

    Object.setPrototypeOf(this, SubscriptionError.prototype);
  }
}

function getTitleForCode(code: SubscriptionErrorCode): string {
  const titles: Record<SubscriptionErrorCode, string> = {
    [SubscriptionErrorCode.INVALID_DEVICE]: 'Invalid Device ID',
    [SubscriptionErrorCode.CHECKOUT_FAILED]: 'Checkout Failed',
    [SubscriptionErrorCode.SESSION_EXPIRED]: 'Checkout Session Expired',
    [SubscriptionErrorCode.INVALID_SESSION]: 'Invalid Checkout Session',
    [SubscriptionErrorCode.PAYMENT_REQUIRED]: 'Payment Required',
    [SubscriptionErrorCode.SUBSCRIPTION_NOT_FOUND]: 'Subscription Not Found',
    [SubscriptionErrorCode.SUBSCRIPTION_EXPIRED]: 'Subscription Expired',
    [SubscriptionErrorCode.STRIPE_ERROR]: 'Stripe Service Error',
    [SubscriptionErrorCode.VALIDATION_ERROR]: 'Subscription Validation Error'
  };

  return titles[code];
}

function getStatusForCode(code: SubscriptionErrorCode): number {
  const statuses: Record<SubscriptionErrorCode, number> = {
    [SubscriptionErrorCode.INVALID_DEVICE]: 400,
    [SubscriptionErrorCode.CHECKOUT_FAILED]: 402,
    [SubscriptionErrorCode.SESSION_EXPIRED]: 410,
    [SubscriptionErrorCode.INVALID_SESSION]: 400,
    [SubscriptionErrorCode.PAYMENT_REQUIRED]: 402,
    [SubscriptionErrorCode.SUBSCRIPTION_NOT_FOUND]: 404,
    [SubscriptionErrorCode.SUBSCRIPTION_EXPIRED]: 402,
    [SubscriptionErrorCode.STRIPE_ERROR]: 502,
    [SubscriptionErrorCode.VALIDATION_ERROR]: 400
  };

  return statuses[code];
}

function getSuggestionForCode(code: SubscriptionErrorCode): string {
  const suggestions: Record<SubscriptionErrorCode, string> = {
    [SubscriptionErrorCode.INVALID_DEVICE]:
      'Device ID is invalid or not initialized.\n' +
      'Try running a command to initialize your device first.',

    [SubscriptionErrorCode.CHECKOUT_FAILED]:
      'Failed to create Stripe Checkout session.\n' +
      'Please try again or contact support if the issue persists.',

    [SubscriptionErrorCode.SESSION_EXPIRED]:
      'Your checkout session has expired.\n' +
      'Please run `chaos-gen subscribe` again to start a new session.',

    [SubscriptionErrorCode.INVALID_SESSION]:
      'The checkout session is invalid or no longer exists.\n' +
      'Please run `chaos-gen subscribe` to create a new session.',

    [SubscriptionErrorCode.PAYMENT_REQUIRED]:
      'Payment failed. Please check your payment method and try again.',

    [SubscriptionErrorCode.SUBSCRIPTION_NOT_FOUND]:
      'No active subscription found for this device.\n' +
      'Run `chaos-gen subscribe` to start your Pro subscription.',

    [SubscriptionErrorCode.SUBSCRIPTION_EXPIRED]:
      'Your Pro subscription has expired.\n' +
      'Visit https://chaos-gen.dev/account to renew your subscription.',

    [SubscriptionErrorCode.STRIPE_ERROR]:
      'Stripe service error. Please try again later or contact support.',

    [SubscriptionErrorCode.VALIDATION_ERROR]:
      'Subscription data validation failed. Please contact support.'
  };

  return suggestions[code];
}

export { SubscriptionError as default };
