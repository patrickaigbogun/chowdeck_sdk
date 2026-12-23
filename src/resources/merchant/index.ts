import type { ChowdeckRuntimeClient } from '../../client.js';
import type {
  GetMerchantProfileResponse,
  GetMerchantVirtualAccountResponse,
  GetMerchantWalletBalanceResponse,
  GetMerchantWalletHistoryResponse,
  GetVendorReviewsQueryParams,
  GetVendorReviewsResponse,
  UpdateMerchantPayload,
  UpdateMerchantResponse,
} from '../../types/index.js';
import { toPathSegment } from '../../utils/path.js';
import { BaseResource } from '../base.js';
import { MerchantDiscountsResource } from './discounts.js';
import { MerchantMenusResource } from './menus.js';
import { MerchantOrdersResource } from './orders.js';

export class MerchantResource extends BaseResource {
  public readonly orders: MerchantOrdersResource;
  public readonly menus: MerchantMenusResource;
  public readonly discounts: MerchantDiscountsResource;

  constructor(client: ChowdeckRuntimeClient) {
    super(client);
    this.orders = new MerchantOrdersResource(client);
    this.menus = new MerchantMenusResource(client);
    this.discounts = new MerchantDiscountsResource(client);
  }

  /**
   * Get merchant profile details.
   * GET /merchant/{merchantReference}
   */
  async getProfile(
    merchantReference: string,
  ): Promise<GetMerchantProfileResponse> {
    const merchantRef = toPathSegment(merchantReference, 'merchantReference');
    return this.httpGet<GetMerchantProfileResponse>(`/merchant/${merchantRef}`);
  }

  /**
   * Update merchant profile details.
   * PUT /merchant/{merchantReference}
   */
  async updateProfile(
    merchantReference: string,
    payload: UpdateMerchantPayload,
  ): Promise<UpdateMerchantResponse> {
    const merchantRef = toPathSegment(merchantReference, 'merchantReference');
    return this.httpPut<UpdateMerchantResponse>(
      `/merchant/${merchantRef}`,
      payload,
    );
  }

  /**
   * Get customer reviews and ratings for a merchant.
   * GET /merchant/{merchantReference}/reviews
   */
  async getReviews(
    merchantReference: string,
    query?: GetVendorReviewsQueryParams,
  ): Promise<GetVendorReviewsResponse> {
    const merchantRef = toPathSegment(merchantReference, 'merchantReference');
    return this.httpGet<GetVendorReviewsResponse>(
      `/merchant/${merchantRef}/reviews`,
      {
        query: query as Record<string, string | number | boolean | undefined>,
      },
    );
  }

  /**
   * Get virtual bank account details associated with the merchant's wallet.
   * GET /merchant/{merchantReference}/wallet/virtual-account
   */
  async getVirtualAccount(
    merchantReference: string,
  ): Promise<GetMerchantVirtualAccountResponse> {
    const merchantRef = toPathSegment(merchantReference, 'merchantReference');
    return this.httpGet<GetMerchantVirtualAccountResponse>(
      `/merchant/${merchantRef}/wallet/virtual-account`,
    );
  }

  /**
   * Get the current balance of the merchant's wallet.
   * GET /merchant/{merchantReference}/wallet/balance
   */
  async getWalletBalance(
    merchantReference: string,
  ): Promise<GetMerchantWalletBalanceResponse> {
    const merchantRef = toPathSegment(merchantReference, 'merchantReference');
    return this.httpGet<GetMerchantWalletBalanceResponse>(
      `/merchant/${merchantRef}/wallet/balance`,
    );
  }

  /**
   * Get the transaction history of the merchant's wallet.
   * GET /merchant/{merchantReference}/wallet/history
   */
  async getWalletHistory(
    merchantReference: string,
  ): Promise<GetMerchantWalletHistoryResponse> {
    const merchantRef = toPathSegment(merchantReference, 'merchantReference');
    return this.httpGet<GetMerchantWalletHistoryResponse>(
      `/merchant/${merchantRef}/wallet/history`,
    );
  }
}
