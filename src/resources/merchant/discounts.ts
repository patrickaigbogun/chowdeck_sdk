import type {
  ActivateDiscountsPayload,
  ActivateDiscountsResponse,
  CreateDiscountPayload,
  CreateDiscountResponse,
  DeactivateDiscountsPayload,
  DeactivateDiscountsResponse,
  ListDiscountsResponse,
} from '../../types/index.js';
import { toPathSegment } from '../../utils/path.js';
import { BaseResource } from '../base.js';

export class MerchantDiscountsResource extends BaseResource {
  async list(merchantReference: string): Promise<ListDiscountsResponse> {
    const merchantRef = toPathSegment(merchantReference, 'merchantReference');
    return this.httpGet<ListDiscountsResponse>(
      `/merchant/${merchantRef}/discounts`,
    );
  }

  async create(
    merchantReference: string,
    payload: CreateDiscountPayload,
  ): Promise<CreateDiscountResponse> {
    const merchantRef = toPathSegment(merchantReference, 'merchantReference');
    return this.httpPost<CreateDiscountResponse>(
      `/merchant/${merchantRef}/discounts`,
      payload,
    );
  }

  async update(
    merchantReference: string,
    discountReference: string,
    payload: Partial<CreateDiscountPayload>,
  ): Promise<CreateDiscountResponse> {
    const merchantRef = toPathSegment(merchantReference, 'merchantReference');
    const discountRef = toPathSegment(discountReference, 'discountReference');
    return this.httpPut<CreateDiscountResponse>(
      `/merchant/${merchantRef}/discounts/${discountRef}`,
      payload,
    );
  }

  async activate(
    merchantReference: string,
    payload: ActivateDiscountsPayload,
  ): Promise<ActivateDiscountsResponse> {
    const merchantRef = toPathSegment(merchantReference, 'merchantReference');
    return this.httpPatch<ActivateDiscountsResponse>(
      `/merchant/${merchantRef}/discounts/activate`,
      payload,
    );
  }

  async deactivate(
    merchantReference: string,
    payload: DeactivateDiscountsPayload,
  ): Promise<DeactivateDiscountsResponse> {
    const merchantRef = toPathSegment(merchantReference, 'merchantReference');
    return this.request<DeactivateDiscountsResponse>(
      'DELETE',
      `/merchant/${merchantRef}/discounts/deactivate`,
      payload,
    );
  }
}
