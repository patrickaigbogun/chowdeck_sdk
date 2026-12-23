export type { ChowdeckConfig } from './client.js';
export { Chowdeck, chowdeck } from './client.js';

export {
  ChowdeckAPIError,
  ChowdeckConnectionError,
  ChowdeckError,
} from './errors.js';
export type { RequestOptions } from './resources/base.js';
export { BaseResource } from './resources/base.js';
export { MerchantResource } from './resources/merchant.js';
export { RelayResource } from './resources/relay.js';
export type * from './types/index.js';
export { koboToNaira, nairaToKobo } from './utils/currency.js';
export { verifySignature } from './utils/signature.js';
