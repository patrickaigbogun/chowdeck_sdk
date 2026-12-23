import type { ChowdeckRuntimeClient } from '../client.js';
import { ChowdeckAPIError, ChowdeckConnectionError } from '../errors.js';

const RESERVED_HEADER_NAMES = new Set([
  'authorization',
  'host',
  'content-length',
]);

export interface RequestOptions {
  headers?: Record<string, string>;
  query?: Record<string, string | number | boolean | undefined>;
  timeoutMs?: number;
  signal?: AbortSignal;
}

function hasOwn<T extends object>(obj: T, key: PropertyKey): boolean {
  return Object.hasOwn(obj, key);
}

function toError(value: unknown): Error {
  return value instanceof Error ? value : new Error(String(value));
}

function isJsonMediaType(contentType: string | null): boolean {
  if (!contentType) return false;

  const mediaType = contentType.split(';', 1)[0]?.trim().toLowerCase();
  if (!mediaType) return false;

  return mediaType === 'application/json' || mediaType.endsWith('+json');
}

/**
 * Base class for Chowdeck API resource groups.
 * Provides helper methods for making standard HTTP requests using native fetch.
 */
export abstract class BaseResource {
  protected client: ChowdeckRuntimeClient;

  constructor(client: ChowdeckRuntimeClient) {
    this.client = client;
  }

  private createAbortSignal(
    timeoutMs: number,
    externalSignal?: AbortSignal,
  ): { signal: AbortSignal; cleanup: () => void } {
    const controller = new AbortController();

    const onExternalAbort = () => {
      controller.abort(
        externalSignal?.reason ?? new Error('Request aborted by caller.'),
      );
    };

    if (externalSignal) {
      if (externalSignal.aborted) {
        onExternalAbort();
      } else {
        externalSignal.addEventListener('abort', onExternalAbort, {
          once: true,
        });
      }
    }

    const timeout = setTimeout(() => {
      controller.abort(new Error(`Request timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    return {
      signal: controller.signal,
      cleanup: () => {
        clearTimeout(timeout);
        if (externalSignal) {
          externalSignal.removeEventListener('abort', onExternalAbort);
        }
      },
    };
  }

  /**
   * Helper method to perform a HTTP request.
   */
  protected async request<T>(
    method: string,
    path: string,
    body?: unknown,
    options?: RequestOptions,
  ): Promise<T> {
    const normalizedPath = path.startsWith('/') ? path.slice(1) : path;
    const url = new URL(normalizedPath, `${this.client.baseUrl}/`);

    if (url.origin !== this.client.baseOrigin) {
      throw new Error(
        'Resolved request URL origin does not match configured baseUrl origin.',
      );
    }

    const query =
      options &&
      hasOwn(options, 'query') &&
      options.query &&
      typeof options.query === 'object' &&
      !Array.isArray(options.query)
        ? options.query
        : undefined;

    if (query) {
      Object.entries(query).forEach(([key, value]) => {
        if (value !== undefined) {
          url.searchParams.append(key, String(value));
        }
      });
    }

    const customHeaders =
      options &&
      hasOwn(options, 'headers') &&
      options.headers &&
      typeof options.headers === 'object' &&
      !Array.isArray(options.headers)
        ? options.headers
        : undefined;

    const headers = new Headers({
      Accept: 'application/json',
      'Content-Type': 'application/json',
    });

    if (customHeaders) {
      for (const [headerName, headerValue] of Object.entries(customHeaders)) {
        if (typeof headerValue !== 'string') {
          throw new TypeError(
            `Header "${headerName}" must have a string value.`,
          );
        }

        const normalizedHeaderName = headerName.trim().toLowerCase();
        if (RESERVED_HEADER_NAMES.has(normalizedHeaderName)) {
          throw new TypeError(
            `Header "${headerName}" is reserved and cannot be overridden.`,
          );
        }

        headers.set(headerName, headerValue);
      }
    }

    headers.set('Authorization', `Bearer ${this.client.apiKey}`);

    let requestBody: string | undefined;
    if (body !== undefined) {
      requestBody = JSON.stringify(body);
    }

    const timeoutMs =
      options && hasOwn(options, 'timeoutMs') && options.timeoutMs !== undefined
        ? options.timeoutMs
        : this.client.timeoutMs;

    if (
      typeof timeoutMs !== 'number' ||
      !Number.isFinite(timeoutMs) ||
      timeoutMs <= 0
    ) {
      throw new TypeError('timeoutMs must be a positive finite number.');
    }

    const externalSignal =
      options && hasOwn(options, 'signal') ? options.signal : undefined;
    const { signal, cleanup } = this.createAbortSignal(
      timeoutMs,
      externalSignal,
    );

    let response: Response;
    try {
      response = await fetch(url.toString(), {
        method,
        headers,
        body: requestBody,
        signal,
      });
    } catch (error) {
      cleanup();
      if (signal.aborted) {
        throw new ChowdeckConnectionError(
          `Request to Chowdeck API was aborted for ${method} ${url.toString()}`,
          toError(signal.reason ?? error),
        );
      }

      throw new ChowdeckConnectionError(
        `Failed to establish connection to Chowdeck API at ${url.toString()}`,
        toError(error),
      );
    }

    try {
      const expectsJson = isJsonMediaType(response.headers.get('content-type'));

      let responseData: unknown = null;
      let responseReadError: Error | undefined;

      try {
        responseData = expectsJson
          ? await response.json()
          : await response.text();
      } catch (error) {
        responseReadError = toError(error);
      }

      if (!response.ok) {
        throw new ChowdeckAPIError(
          `Chowdeck API Request Failed: ${method} ${path}`,
          response.status,
          responseReadError
            ? {
                message:
                  'Failed to parse error response body from Chowdeck API.',
                parseError: responseReadError.message,
              }
            : responseData,
          { url: url.toString(), method },
        );
      }

      if (responseReadError) {
        throw new ChowdeckConnectionError(
          `Failed to parse successful response from Chowdeck API for ${method} ${url.toString()}`,
          responseReadError,
        );
      }

      return responseData as T;
    } finally {
      cleanup();
    }
  }

  protected httpGet<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>('GET', path, undefined, options);
  }

  protected httpPost<T>(
    path: string,
    body?: unknown,
    options?: RequestOptions,
  ): Promise<T> {
    return this.request<T>('POST', path, body, options);
  }

  protected httpPut<T>(
    path: string,
    body?: unknown,
    options?: RequestOptions,
  ): Promise<T> {
    return this.request<T>('PUT', path, body, options);
  }

  protected httpPatch<T>(
    path: string,
    body?: unknown,
    options?: RequestOptions,
  ): Promise<T> {
    return this.request<T>('PATCH', path, body, options);
  }

  protected httpDelete<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>('DELETE', path, undefined, options);
  }
}
