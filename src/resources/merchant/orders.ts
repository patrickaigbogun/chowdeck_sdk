import type {
  AcceptOrderResponse,
  GetOrderResponse,
  ListOrdersQueryParams,
  ListOrdersResponse,
  MarkOrderReadyResponse,
  RejectOrderResponse,
  SubmitOrderSubstitutionPayload,
  SubmitOrderSubstitutionResponse,
} from '../../types/index.js';
import { toPathSegment } from '../../utils/path.js';
import { BaseResource } from '../base.js';

export class MerchantOrdersResource extends BaseResource {
  /** List orders for a merchant. */
  async list(
    merchantReference: string,
    query?: ListOrdersQueryParams,
  ): Promise<ListOrdersResponse> {
    const merchantRef = toPathSegment(merchantReference, 'merchantReference');
    return this.httpGet<ListOrdersResponse>(`/merchant/${merchantRef}/orders`, {
      query: query as Record<string, string | number | boolean | undefined>,
    });
  }

  /** Get details of a single order. */
  async get(
    merchantReference: string,
    orderReference: string,
  ): Promise<GetOrderResponse> {
    const merchantRef = toPathSegment(merchantReference, 'merchantReference');
    const orderRef = toPathSegment(orderReference, 'orderReference');
    return this.httpGet<GetOrderResponse>(
      `/merchant/${merchantRef}/order/${orderRef}`,
    );
  }

  /** Accept an order. */
  async accept(
    merchantReference: string,
    orderReference: string,
  ): Promise<AcceptOrderResponse> {
    const merchantRef = toPathSegment(merchantReference, 'merchantReference');
    const orderRef = toPathSegment(orderReference, 'orderReference');
    return this.httpPut<AcceptOrderResponse>(
      `/merchant/${merchantRef}/order/${orderRef}/accept`,
    );
  }

  /** Reject an order. */
  async reject(
    merchantReference: string,
    orderReference: string,
  ): Promise<RejectOrderResponse> {
    const merchantRef = toPathSegment(merchantReference, 'merchantReference');
    const orderRef = toPathSegment(orderReference, 'orderReference');
    return this.httpPut<RejectOrderResponse>(
      `/merchant/${merchantRef}/order/${orderRef}/reject`,
    );
  }

  /** Mark an order as ready for pickup. */
  async markReady(
    merchantReference: string,
    orderReference: string,
  ): Promise<MarkOrderReadyResponse> {
    const merchantRef = toPathSegment(merchantReference, 'merchantReference');
    const orderRef = toPathSegment(orderReference, 'orderReference');
    return this.httpPut<MarkOrderReadyResponse>(
      `/merchant/${merchantRef}/order/${orderRef}/ready`,
    );
  }

  /** Propose item substitutions for an order. */
  async substitute(
    merchantReference: string,
    orderReference: string,
    payload: SubmitOrderSubstitutionPayload,
  ): Promise<SubmitOrderSubstitutionResponse> {
    const merchantRef = toPathSegment(merchantReference, 'merchantReference');
    const orderRef = toPathSegment(orderReference, 'orderReference');
    return this.httpPost<SubmitOrderSubstitutionResponse>(
      `/merchant/${merchantRef}/order/${orderRef}/substitution`,
      payload,
    );
  }
}
