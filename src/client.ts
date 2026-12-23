import { MerchantResource } from './resources/merchant.js';
import { RelayResource } from './resources/relay.js';

const DEFAULT_BASE_URL = 'https://api.chowdeck.com';
const DEFAULT_TIMEOUT_MS = 30_000;

export interface ChowdeckConfig {
  /**
   * The secret API key used for authenticating requests.
   */
  apiKey: string;

  /**
   * Optional base URL override for the Chowdeck API.
   * Defaults to 'https://api.chowdeck.com'.
   */
  baseUrl?: string;

  /**
   * Optional request timeout for SDK HTTP calls.
   * Defaults to 30,000 ms.
   */
  timeoutMs?: number;
}

export interface ChowdeckRuntimeClient {
  apiKey: string;
  baseUrl: string;
  baseOrigin: string;
  timeoutMs: number;
}

function hasOwn<T extends object>(obj: T, key: PropertyKey): boolean {
  return Object.hasOwn(obj, key);
}

function normalizeBaseUrl(baseUrl: string): {
  normalized: string;
  origin: string;
} {
  let parsed: URL;
  try {
    parsed = new URL(baseUrl);
  } catch {
    throw new Error('Invalid baseUrl provided. Expected a valid absolute URL.');
  }

  const isLocalHttpHost =
    parsed.hostname === 'localhost' ||
    parsed.hostname === '127.0.0.1' ||
    parsed.hostname === '::1';

  if (
    parsed.protocol !== 'https:' &&
    !(parsed.protocol === 'http:' && isLocalHttpHost)
  ) {
    throw new Error(
      'Invalid baseUrl protocol. Use https:// URLs (or http:// only for localhost/127.0.0.1).',
    );
  }

  if (parsed.username || parsed.password) {
    throw new Error(
      'Invalid baseUrl provided. Credentials in baseUrl are not allowed.',
    );
  }

  if (parsed.search || parsed.hash) {
    throw new Error(
      'Invalid baseUrl provided. Query strings and fragments are not allowed.',
    );
  }

  const normalized = parsed.toString().replace(/\/+$/, '');
  return { normalized, origin: parsed.origin };
}

/**
 * Main Chowdeck SDK Client.
 * Provides access to all API resources (Merchant and Relay).
 */
export class Chowdeck {
  public readonly apiKey!: string;
  public readonly baseUrl: string;
  public readonly timeoutMs: number;

  /**
   * Resource group for Chowdeck Merchant API endpoints.
   */
  public readonly merchant: MerchantResource;

  /**
   * Resource group for Chowdeck Relay API endpoints.
   */
  public readonly relay: RelayResource;

  /**
   * Alias for the merchant resource group.
   */
  public readonly m: MerchantResource;

  /**
   * Alias for the relay resource group.
   */
  public readonly r: RelayResource;

  constructor(config: ChowdeckConfig) {
    if (!config || typeof config !== 'object') {
      throw new Error('Chowdeck configuration is required.');
    }

    if (
      !hasOwn(config, 'apiKey') ||
      typeof config.apiKey !== 'string' ||
      config.apiKey.trim() === ''
    ) {
      throw new Error(
        'Chowdeck API key is required. Make sure to provide a valid apiKey.',
      );
    }

    const hasOwnBaseUrl = hasOwn(config, 'baseUrl');
    const rawBaseUrl = hasOwnBaseUrl ? config.baseUrl : DEFAULT_BASE_URL;

    if (rawBaseUrl !== undefined && typeof rawBaseUrl !== 'string') {
      throw new Error('Invalid baseUrl provided. Expected a string URL.');
    }

    const { normalized, origin } = normalizeBaseUrl(
      rawBaseUrl ?? DEFAULT_BASE_URL,
    );

    const hasOwnTimeoutMs = hasOwn(config, 'timeoutMs');
    const timeoutMs = hasOwnTimeoutMs ? config.timeoutMs : DEFAULT_TIMEOUT_MS;
    if (
      timeoutMs !== undefined &&
      (typeof timeoutMs !== 'number' ||
        !Number.isFinite(timeoutMs) ||
        timeoutMs <= 0)
    ) {
      throw new Error(
        'Invalid timeoutMs provided. Expected a positive finite number.',
      );
    }

    Object.defineProperty(this, 'apiKey', {
      value: config.apiKey,
      enumerable: false,
      writable: false,
      configurable: false,
    });

    this.baseUrl = normalized;
    this.timeoutMs = timeoutMs ?? DEFAULT_TIMEOUT_MS;

    const runtimeClient: ChowdeckRuntimeClient = {
      apiKey: config.apiKey,
      baseUrl: this.baseUrl,
      baseOrigin: origin,
      timeoutMs: this.timeoutMs,
    };

    this.merchant = new MerchantResource(runtimeClient);
    this.relay = new RelayResource(runtimeClient);

    // Fluent aliases
    this.m = this.merchant;
    this.r = this.relay;
  }
}

/**
 * Factory function to create a new Chowdeck client instance.
 *
 * @param config - The client configuration object.
 * @returns A new Chowdeck client instance.
 */
export function chowdeck(config: ChowdeckConfig): Chowdeck {
  return new Chowdeck(config);
}
