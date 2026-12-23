import type {
  BulkCreateMenuItemsPayload,
  BulkCreateMenuItemsResponse,
  BulkUpdateMenuItemsPayload,
  BulkUpdateMenuItemsResponse,
  CreateMenuCategoryPayload,
  CreateMenuCategoryResponse,
  CreateMenuItemPayload,
  CreateMenuItemResponse,
  GetMenuItemResponse,
  ListMenuCategoriesResponse,
  ListMenuItemsResponse,
  UpdateMenuCategoryPayload,
  UpdateMenuCategoryResponse,
} from '../../types/index.js';
import { toPathSegment } from '../../utils/path.js';
import { BaseResource } from '../base.js';

export class MerchantMenusResource extends BaseResource {
  async listCategories(
    merchantReference: string,
  ): Promise<ListMenuCategoriesResponse> {
    const merchantRef = toPathSegment(merchantReference, 'merchantReference');
    return this.httpGet<ListMenuCategoriesResponse>(
      `/merchant/${merchantRef}/menucategory`,
    );
  }

  async createCategory(
    merchantReference: string,
    payload: CreateMenuCategoryPayload,
  ): Promise<CreateMenuCategoryResponse> {
    const merchantRef = toPathSegment(merchantReference, 'merchantReference');
    return this.httpPost<CreateMenuCategoryResponse>(
      `/merchant/${merchantRef}/menucategory`,
      payload,
    );
  }

  async updateCategory(
    merchantReference: string,
    categoryReference: string,
    payload: UpdateMenuCategoryPayload,
  ): Promise<UpdateMenuCategoryResponse> {
    const merchantRef = toPathSegment(merchantReference, 'merchantReference');
    const categoryRef = toPathSegment(categoryReference, 'categoryReference');
    return this.httpPut<UpdateMenuCategoryResponse>(
      `/merchant/${merchantRef}/menucategory/${categoryRef}`,
      payload,
    );
  }

  async listItems(merchantReference: string): Promise<ListMenuItemsResponse> {
    const merchantRef = toPathSegment(merchantReference, 'merchantReference');
    return this.httpGet<ListMenuItemsResponse>(
      `/merchant/${merchantRef}/menu/items`,
    );
  }

  async createItem(
    merchantReference: string,
    payload: CreateMenuItemPayload,
  ): Promise<CreateMenuItemResponse> {
    const merchantRef = toPathSegment(merchantReference, 'merchantReference');
    return this.httpPost<CreateMenuItemResponse>(
      `/merchant/${merchantRef}/menu/items`,
      payload,
    );
  }

  async getItem(
    merchantReference: string,
    itemReference: string,
  ): Promise<GetMenuItemResponse> {
    const merchantRef = toPathSegment(merchantReference, 'merchantReference');
    const itemRef = toPathSegment(itemReference, 'itemReference');
    return this.httpGet<GetMenuItemResponse>(
      `/merchant/${merchantRef}/menu/items/${itemRef}`,
    );
  }

  async bulkCreateItems(
    merchantReference: string,
    payload: BulkCreateMenuItemsPayload,
  ): Promise<BulkCreateMenuItemsResponse> {
    const merchantRef = toPathSegment(merchantReference, 'merchantReference');
    return this.httpPost<BulkCreateMenuItemsResponse>(
      `/merchant/${merchantRef}/menu/items/bulk`,
      payload,
    );
  }

  async bulkUpdateItems(
    merchantReference: string,
    payload: BulkUpdateMenuItemsPayload,
  ): Promise<BulkUpdateMenuItemsResponse> {
    const merchantRef = toPathSegment(merchantReference, 'merchantReference');
    return this.httpPut<BulkUpdateMenuItemsResponse>(
      `/merchant/${merchantRef}/menu/items/bulk`,
      payload,
    );
  }
}
