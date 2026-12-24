import { buildEtsyHeaders } from '@/lib/etsy/server';

export interface EtsyApiEndpointDef {
  id: string;
  category: string;
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  description: string;
  requiresOAuth: boolean;
  requiredScopes: string[];
  deprecated?: boolean;
  stub501?: boolean;
}

/**
 * Complete Etsy Open API v3 Endpoint Registry (OpenAPI 3.0.2).
 * Note: Two endpoints in the Etsy spec (`getListingProperty` and `getUserAddress`)
 * are marked as 501 stubs by Etsy and are flagged `stub501: true` so automated
 * sync routines skip them.
 */
export const ETSY_API_ENDPOINTS: EtsyApiEndpointDef[] = [
  // Other / Diagnostics
  { id: 'ping', category: 'Other', method: 'GET', path: '/v3/application/openapi-ping', description: 'Check that the Open API is up and that the x-api-key is valid.', requiresOAuth: false, requiredScopes: [] },
  { id: 'tokenScopes', category: 'Other', method: 'POST', path: '/v3/application/scopes', description: 'Return the OAuth scopes granted to a given token.', requiresOAuth: true, requiredScopes: [] },

  // BuyerTaxonomy
  { id: 'getBuyerTaxonomyNodes', category: 'BuyerTaxonomy', method: 'GET', path: '/v3/application/buyer-taxonomy/nodes', description: 'Retrieves the full hierarchy tree of buyer taxonomy nodes.', requiresOAuth: false, requiredScopes: [] },
  { id: 'getPropertiesByBuyerTaxonomyId', category: 'BuyerTaxonomy', method: 'GET', path: '/v3/application/buyer-taxonomy/nodes/{taxonomy_id}/properties', description: 'Retrieves product properties, scales, and values for a buyer taxonomy ID.', requiresOAuth: false, requiredScopes: [] },

  // SellerTaxonomy
  { id: 'getSellerTaxonomyNodes', category: 'SellerTaxonomy', method: 'GET', path: '/v3/application/seller-taxonomy/nodes', description: 'Retrieves the full hierarchy tree of seller taxonomy nodes.', requiresOAuth: false, requiredScopes: [] },
  { id: 'getPropertiesByTaxonomyId', category: 'SellerTaxonomy', method: 'GET', path: '/v3/application/seller-taxonomy/nodes/{taxonomy_id}/properties', description: 'Retrieves product properties, scales, and values for a seller taxonomy ID.', requiresOAuth: false, requiredScopes: [] },

  // ShopListing
  { id: 'findAllListingsActive', category: 'ShopListing', method: 'GET', path: '/v3/application/listings/active', description: 'Lists all active listings on Etsy matching query filters.', requiresOAuth: false, requiredScopes: [] },
  { id: 'getListingsByShop', category: 'ShopListing', method: 'GET', path: '/v3/application/shops/{shop_id}/listings', description: 'Lists listings belonging to a shop across states (active, inactive, draft, expired, sold_out).', requiresOAuth: true, requiredScopes: ['listings_r'] },
  { id: 'findAllActiveListingsByShop', category: 'ShopListing', method: 'GET', path: '/v3/application/shops/{shop_id}/listings/active', description: 'Retrieves active listings in a specific shop.', requiresOAuth: false, requiredScopes: [] },
  { id: 'getListingsByShopSectionId', category: 'ShopListing', method: 'GET', path: '/v3/application/shops/{shop_id}/shop-sections/listings', description: 'Retrieves listings within specified shop section IDs.', requiresOAuth: false, requiredScopes: [] },
  { id: 'getListingsByShopReceipt', category: 'ShopListing', method: 'GET', path: '/v3/application/shops/{shop_id}/receipts/{receipt_id}/listings', description: 'Retrieves listings associated with a specific shop receipt.', requiresOAuth: true, requiredScopes: ['transactions_r'] },
  { id: 'getListingsByShopReturnPolicy', category: 'ShopListing', method: 'GET', path: '/v3/application/shops/{shop_id}/policies/return/{return_policy_id}/listings', description: 'Retrieves listings associated with a specific return policy.', requiresOAuth: true, requiredScopes: ['listings_r'] },
  { id: 'getListing', category: 'ShopListing', method: 'GET', path: '/v3/application/listings/{listing_id}', description: 'Retrieves a listing record by listing ID.', requiresOAuth: false, requiredScopes: [] },
  { id: 'getListingsByListingIds', category: 'ShopListing', method: 'GET', path: '/v3/application/listings/batch', description: 'Queries up to 100 listing IDs at once.', requiresOAuth: false, requiredScopes: [] },
  { id: 'getFeaturedListingsByShop', category: 'ShopListing', method: 'GET', path: '/v3/application/shops/{shop_id}/listings/featured', description: 'Retrieves featured listings for a shop.', requiresOAuth: false, requiredScopes: [] },
  { id: 'getListingProperties', category: 'ShopListing', method: 'GET', path: '/v3/application/shops/{shop_id}/listings/{listing_id}/properties', description: 'Retrieves structured property values assigned to a listing.', requiresOAuth: false, requiredScopes: [] },
  { id: 'getListingProperty', category: 'ShopListing', method: 'GET', path: '/v3/application/listings/{listing_id}/properties/{property_id}', description: 'Not implemented by Etsy (501 stub).', requiresOAuth: false, requiredScopes: [], stub501: true },
  { id: 'createDraftListing', category: 'ShopListing', method: 'POST', path: '/v3/application/shops/{shop_id}/listings', description: 'Creates a draft listing in a shop.', requiresOAuth: true, requiredScopes: ['listings_w'] },
  { id: 'updateListing', category: 'ShopListing', method: 'PATCH', path: '/v3/application/shops/{shop_id}/listings/{listing_id}', description: 'Updates a listing for a specific shop.', requiresOAuth: true, requiredScopes: ['listings_w'] },
  { id: 'updateListingProperty', category: 'ShopListing', method: 'PUT', path: '/v3/application/shops/{shop_id}/listings/{listing_id}/properties/{property_id}', description: 'Updates or populates a listing property value.', requiresOAuth: true, requiredScopes: ['listings_w'] },
  { id: 'deleteListingProperty', category: 'ShopListing', method: 'DELETE', path: '/v3/application/shops/{shop_id}/listings/{listing_id}/properties/{property_id}', description: 'Deletes a listing property value.', requiresOAuth: true, requiredScopes: ['listings_w'] },
  { id: 'deleteListing', category: 'ShopListing', method: 'DELETE', path: '/v3/application/listings/{listing_id}', description: 'Deletes a ShopListing.', requiresOAuth: true, requiredScopes: ['listings_d'] },

  // ShopListing File
  { id: 'getAllListingFiles', category: 'ShopListing File', method: 'GET', path: '/v3/application/shops/{shop_id}/listings/{listing_id}/files', description: 'Retrieves all files associated with a digital listing.', requiresOAuth: true, requiredScopes: ['listings_r'] },
  { id: 'getListingFile', category: 'ShopListing File', method: 'GET', path: '/v3/application/shops/{shop_id}/listings/{listing_id}/files/{listing_file_id}', description: 'Retrieves a single file associated with a digital listing.', requiresOAuth: true, requiredScopes: ['listings_r'] },
  { id: 'uploadListingFile', category: 'ShopListing File', method: 'POST', path: '/v3/application/shops/{shop_id}/listings/{listing_id}/files', description: 'Uploads a new file for a digital listing.', requiresOAuth: true, requiredScopes: ['listings_w'] },
  { id: 'deleteListingFile', category: 'ShopListing File', method: 'DELETE', path: '/v3/application/shops/{shop_id}/listings/{listing_id}/files/{listing_file_id}', description: 'Deletes a file from a digital listing.', requiresOAuth: true, requiredScopes: ['listings_w'] },

  // ShopListing Image
  { id: 'getListingImages', category: 'ShopListing Image', method: 'GET', path: '/v3/application/listings/{listing_id}/images', description: 'Retrieves all listing image resources (colors, HSV, dimensions, alt text).', requiresOAuth: false, requiredScopes: [] },
  { id: 'getListingImage', category: 'ShopListing Image', method: 'GET', path: '/v3/application/listings/{listing_id}/images/{listing_image_id}', description: 'Retrieves metadata for a single listing image.', requiresOAuth: false, requiredScopes: [] },
  { id: 'uploadListingImage', category: 'ShopListing Image', method: 'POST', path: '/v3/application/shops/{shop_id}/listings/{listing_id}/images', description: 'Uploads or assigns an image to a listing.', requiresOAuth: true, requiredScopes: ['listings_w'] },
  { id: 'deleteListingImage', category: 'ShopListing Image', method: 'DELETE', path: '/v3/application/shops/{shop_id}/listings/{listing_id}/images/{listing_image_id}', description: 'Deletes a listing image.', requiresOAuth: true, requiredScopes: ['listings_w'] },

  // ShopListing VariationImage
  { id: 'getListingVariationImages', category: 'ShopListing VariationImage', method: 'GET', path: '/v3/application/shops/{shop_id}/listings/{listing_id}/variation-images', description: 'Retrieves variation image mappings for a listing.', requiresOAuth: false, requiredScopes: [] },
  { id: 'updateVariationImages', category: 'ShopListing VariationImage', method: 'POST', path: '/v3/application/shops/{shop_id}/listings/{listing_id}/variation-images', description: 'Creates or updates variation image mappings for a listing.', requiresOAuth: true, requiredScopes: ['listings_w'] },

  // ShopListing Video
  { id: 'getListingVideos', category: 'ShopListing Video', method: 'GET', path: '/v3/application/listings/{listing_id}/videos', description: 'Retrieves all videos associated with a listing.', requiresOAuth: false, requiredScopes: [] },
  { id: 'getListingVideo', category: 'ShopListing Video', method: 'GET', path: '/v3/application/listings/{listing_id}/videos/{video_id}', description: 'Retrieves metadata for a single listing video.', requiresOAuth: false, requiredScopes: [] },
  { id: 'uploadListingVideo', category: 'ShopListing Video', method: 'POST', path: '/v3/application/shops/{shop_id}/listings/{listing_id}/videos', description: 'Uploads a video to a listing.', requiresOAuth: true, requiredScopes: ['listings_w'] },
  { id: 'deleteListingVideo', category: 'ShopListing Video', method: 'DELETE', path: '/v3/application/shops/{shop_id}/listings/{listing_id}/videos/{video_id}', description: 'Deletes a video from a listing.', requiresOAuth: true, requiredScopes: ['listings_w'] },

  // ShopListing Translation
  { id: 'getListingTranslation', category: 'ShopListing Translation', method: 'GET', path: '/v3/application/shops/{shop_id}/listings/{listing_id}/translations/{language}', description: 'Retrieves a listing translation for a given language.', requiresOAuth: false, requiredScopes: [] },
  { id: 'createListingTranslation', category: 'ShopListing Translation', method: 'POST', path: '/v3/application/shops/{shop_id}/listings/{listing_id}/translations/{language}', description: 'Creates a listing translation.', requiresOAuth: true, requiredScopes: ['listings_w'] },
  { id: 'updateListingTranslation', category: 'ShopListing Translation', method: 'PUT', path: '/v3/application/shops/{shop_id}/listings/{listing_id}/translations/{language}', description: 'Updates a listing translation.', requiresOAuth: true, requiredScopes: ['listings_w'] },

  // ShopListing Inventory, Product & Offering
  { id: 'getListingInventory', category: 'ShopListing Inventory', method: 'GET', path: '/v3/application/listings/{listing_id}/inventory', description: 'Retrieves full SKU, variation, price, and quantity inventory for a listing.', requiresOAuth: true, requiredScopes: ['listings_r'] },
  { id: 'updateListingInventory', category: 'ShopListing Inventory', method: 'PUT', path: '/v3/application/listings/{listing_id}/inventory', description: 'Updates the inventory for a listing.', requiresOAuth: true, requiredScopes: ['listings_w'] },
  { id: 'getListingProduct', category: 'ShopListing Product', method: 'GET', path: '/v3/application/listings/{listing_id}/inventory/products/{product_id}', description: 'Retrieves a ListingProduct by ID.', requiresOAuth: true, requiredScopes: ['listings_r'] },
  { id: 'getListingOffering', category: 'ShopListing Offering', method: 'GET', path: '/v3/application/listings/{listing_id}/products/{product_id}/offerings/{product_offering_id}', description: 'Retrieves an Offering for a listing product.', requiresOAuth: false, requiredScopes: [] },

  // Shop & User
  { id: 'findShops', category: 'Shop', method: 'GET', path: '/v3/application/shops', description: 'Searches shops by name.', requiresOAuth: false, requiredScopes: [] },
  { id: 'getShop', category: 'Shop', method: 'GET', path: '/v3/application/shops/{shop_id}', description: 'Retrieves full shop details and metrics.', requiresOAuth: false, requiredScopes: [] },
  { id: 'updateShop', category: 'Shop', method: 'PUT', path: '/v3/application/shops/{shop_id}', description: 'Updates shop metadata.', requiresOAuth: true, requiredScopes: ['shops_r', 'shops_w'] },
  { id: 'getShopByOwnerUserId', category: 'Shop', method: 'GET', path: '/v3/application/users/{user_id}/shops', description: 'Retrieves the shop owned by a user ID.', requiresOAuth: false, requiredScopes: [] },
  { id: 'getMe', category: 'User', method: 'GET', path: '/v3/application/users/me', description: 'Returns basic info for the authenticated user.', requiresOAuth: true, requiredScopes: ['shops_r'] },
  { id: 'getUser', category: 'User', method: 'GET', path: '/v3/application/users/{user_id}', description: 'Retrieves a user profile by ID.', requiresOAuth: true, requiredScopes: ['email_r'] },
  { id: 'getUserAddresses', category: 'UserAddress', method: 'GET', path: '/v3/application/user/addresses', description: 'Retrieves addresses for the authenticated user.', requiresOAuth: true, requiredScopes: ['address_r'] },
  { id: 'getUserAddress', category: 'UserAddress', method: 'GET', path: '/v3/application/user/addresses/{user_address_id}', description: 'Not implemented by Etsy (501 stub).', requiresOAuth: true, requiredScopes: ['address_r'], stub501: true },

  // Shop Receipt & Transactions
  { id: 'getShopReceipts', category: 'Shop Receipt', method: 'GET', path: '/v3/application/shops/{shop_id}/receipts', description: 'Retrieves shop receipts (orders).', requiresOAuth: true, requiredScopes: ['transactions_r'] },
  { id: 'getShopReceipt', category: 'Shop Receipt', method: 'GET', path: '/v3/application/shops/{shop_id}/receipts/{receipt_id}', description: 'Retrieves a single receipt by ID.', requiresOAuth: true, requiredScopes: ['transactions_r'] },
  { id: 'updateShopReceipt', category: 'Shop Receipt', method: 'PUT', path: '/v3/application/shops/{shop_id}/receipts/{receipt_id}', description: 'Updates the status of a receipt.', requiresOAuth: true, requiredScopes: ['transactions_w'] },
  { id: 'createReceiptShipment', category: 'Shop Receipt', method: 'POST', path: '/v3/application/shops/{shop_id}/receipts/{receipt_id}/tracking', description: 'Submits tracking information for a receipt.', requiresOAuth: true, requiredScopes: ['transactions_w'] },
  { id: 'getShopReceiptTransactionsByShop', category: 'Shop Receipt Transactions', method: 'GET', path: '/v3/application/shops/{shop_id}/transactions', description: 'Retrieves transactions associated with a shop.', requiresOAuth: true, requiredScopes: ['transactions_r'] },
  { id: 'getShopReceiptTransactionsByListing', category: 'Shop Receipt Transactions', method: 'GET', path: '/v3/application/shops/{shop_id}/listings/{listing_id}/transactions', description: 'Retrieves transactions associated with a specific listing.', requiresOAuth: true, requiredScopes: ['transactions_r'] },
  { id: 'getShopReceiptTransactionsByReceipt', category: 'Shop Receipt Transactions', method: 'GET', path: '/v3/application/shops/{shop_id}/receipts/{receipt_id}/transactions', description: 'Retrieves transactions associated with a specific receipt.', requiresOAuth: true, requiredScopes: ['transactions_r'] },
  { id: 'getShopReceiptTransaction', category: 'Shop Receipt Transactions', method: 'GET', path: '/v3/application/shops/{shop_id}/transactions/{transaction_id}', description: 'Retrieves a transaction by ID.', requiresOAuth: true, requiredScopes: ['transactions_r'] },

  // Reviews, Payments & Ledger Entries
  { id: 'getReviewsByShop', category: 'Review', method: 'GET', path: '/v3/application/shops/{shop_id}/reviews', description: 'Retrieves reviews from a shop.', requiresOAuth: false, requiredScopes: [] },
  { id: 'getReviewsByListing', category: 'Review', method: 'GET', path: '/v3/application/listings/{listing_id}/reviews', description: 'Retrieves reviews for a listing.', requiresOAuth: false, requiredScopes: [] },
  { id: 'getPayments', category: 'Payment', method: 'GET', path: '/v3/application/shops/{shop_id}/payments', description: 'Retrieves payments for a shop by payment IDs.', requiresOAuth: true, requiredScopes: ['transactions_r'] },
  { id: 'getShopPaymentByReceiptId', category: 'Payment', method: 'GET', path: '/v3/application/shops/{shop_id}/receipts/{receipt_id}/payments', description: 'Retrieves payment records for a specific receipt.', requiresOAuth: true, requiredScopes: ['transactions_r'] },
  { id: 'getPaymentAccountLedgerEntryPayments', category: 'Payment', method: 'GET', path: '/v3/application/shops/{shop_id}/payment-account/ledger-entries/payments', description: 'Retrieves payments linked to ledger entries.', requiresOAuth: true, requiredScopes: ['transactions_r'] },
  { id: 'getShopPaymentAccountLedgerEntries', category: 'Ledger Entry', method: 'GET', path: '/v3/application/shops/{shop_id}/payment-account/ledger-entries', description: 'Retrieves payment account ledger entries (fees, deposits, refunds).', requiresOAuth: true, requiredScopes: ['transactions_r'] },
  { id: 'getShopPaymentAccountLedgerEntry', category: 'Ledger Entry', method: 'GET', path: '/v3/application/shops/{shop_id}/payment-account/ledger-entries/{ledger_entry_id}', description: 'Retrieves a single ledger entry by ID.', requiresOAuth: true, requiredScopes: ['transactions_r'] },

  // Shipping Profiles & Carriers
  { id: 'getShopShippingProfiles', category: 'Shop ShippingProfile', method: 'GET', path: '/v3/application/shops/{shop_id}/shipping-profiles', description: 'Retrieves shipping profiles for a shop.', requiresOAuth: true, requiredScopes: ['shops_r'] },
  { id: 'getShopShippingProfile', category: 'Shop ShippingProfile', method: 'GET', path: '/v3/application/shops/{shop_id}/shipping-profiles/{shipping_profile_id}', description: 'Retrieves a single shipping profile.', requiresOAuth: true, requiredScopes: ['shops_r'] },
  { id: 'getShopShippingProfileDestinationsByShippingProfile', category: 'Shop ShippingProfile', method: 'GET', path: '/v3/application/shops/{shop_id}/shipping-profiles/{shipping_profile_id}/destinations', description: 'Retrieves shipping destinations for a profile.', requiresOAuth: true, requiredScopes: ['shops_r'] },
  { id: 'getShopShippingProfileUpgrades', category: 'Shop ShippingProfile', method: 'GET', path: '/v3/application/shops/{shop_id}/shipping-profiles/{shipping_profile_id}/upgrades', description: 'Retrieves shipping upgrades for a profile.', requiresOAuth: true, requiredScopes: ['shops_r'] },
  { id: 'getShippingCarriers', category: 'Shop ShippingProfile', method: 'GET', path: '/v3/application/shipping-carriers', description: 'Retrieves shipping carriers and mail classes for an origin country.', requiresOAuth: false, requiredScopes: [] },

  // Return Policies, Sections, Production Partners, Readiness & Holiday Preferences
  { id: 'getShopReturnPolicies', category: 'Shop Return Policy', method: 'GET', path: '/v3/application/shops/{shop_id}/policies/return', description: 'Retrieves all return policies for a shop.', requiresOAuth: true, requiredScopes: ['shops_r'] },
  { id: 'getShopReturnPolicy', category: 'Shop Return Policy', method: 'GET', path: '/v3/application/shops/{shop_id}/policies/return/{return_policy_id}', description: 'Retrieves a single return policy.', requiresOAuth: true, requiredScopes: ['shops_r'] },
  { id: 'consolidateShopReturnPolicies', category: 'Shop Return Policy', method: 'POST', path: '/v3/application/shops/{shop_id}/policies/return/consolidate', description: 'Consolidates duplicate return policies.', requiresOAuth: true, requiredScopes: ['shops_w'] },
  { id: 'getShopSections', category: 'Shop Section', method: 'GET', path: '/v3/application/shops/{shop_id}/sections', description: 'Retrieves all sections of a shop.', requiresOAuth: false, requiredScopes: [] },
  { id: 'getShopSection', category: 'Shop Section', method: 'GET', path: '/v3/application/shops/{shop_id}/sections/{shop_section_id}', description: 'Retrieves a single shop section.', requiresOAuth: false, requiredScopes: [] },
  { id: 'getShopProductionPartners', category: 'Shop ProductionPartner', method: 'GET', path: '/v3/application/shops/{shop_id}/production-partners', description: 'Retrieves production partners linked to a shop.', requiresOAuth: true, requiredScopes: ['shops_r'] },
  { id: 'getShopReadinessStateDefinitions', category: 'Shop ProcessingProfiles', method: 'GET', path: '/v3/application/shops/{shop_id}/readiness-state-definitions', description: 'Retrieves processing/readiness state definitions for a shop.', requiresOAuth: true, requiredScopes: ['shops_r'] },
  { id: 'getShopReadinessStateDefinition', category: 'Shop ProcessingProfiles', method: 'GET', path: '/v3/application/shops/{shop_id}/readiness-state-definitions/{readiness_state_definition_id}', description: 'Retrieves a single readiness state definition.', requiresOAuth: true, requiredScopes: ['shops_r'] },
  { id: 'getHolidayPreferences', category: 'Shop HolidayPreferences', method: 'GET', path: '/v3/application/shops/{shop_id}/holiday-preferences', description: 'Retrieves holiday preferences for US/CA shops.', requiresOAuth: true, requiredScopes: ['shops_r'] },
  { id: 'updateHolidayPreferences', category: 'Shop HolidayPreferences', method: 'PUT', path: '/v3/application/shops/{shop_id}/holiday-preferences/{holiday_id}', description: 'Updates holiday preference for a shop.', requiresOAuth: true, requiredScopes: ['shops_w'] },
];

export async function executeEtsyApiCall(
  endpointId: string,
  accessToken: string | null,
  pathParams: Record<string, string | number>,
  queryParams: Record<string, string | number | boolean | Array<string | number>> = {},
  options?: { timeoutMs?: number }
): Promise<{ ok: boolean; status: number; data: unknown }> {
  const def = ETSY_API_ENDPOINTS.find((e) => e.id === endpointId);
  if (!def) {
    return { ok: false, status: 404, data: { error: 'Unknown Etsy endpoint ID' } };
  }
  if (def.stub501) {
    return { ok: false, status: 501, data: { error: 'Endpoint not implemented by Etsy (501 stub)' } };
  }

  let resolvedPath = def.path;
  for (const [key, val] of Object.entries(pathParams)) {
    resolvedPath = resolvedPath.replace(`{${key}}`, encodeURIComponent(String(val)));
  }

  const url = new URL(`https://openapi.etsy.com${resolvedPath}`);
  for (const [key, val] of Object.entries(queryParams)) {
    if (val !== undefined && val !== null) {
      if (Array.isArray(val)) {
        for (const item of val) {
          url.searchParams.append(key, String(item));
        }
      } else {
        url.searchParams.set(key, String(val));
      }
    }
  }

  // Always send `keystring:shared_secret` when ETSY_SHARED_SECRET is configured
  const headers: Record<string, string> = {
    ...buildEtsyHeaders(def.requiresOAuth ? accessToken : null),
    Accept: 'application/json',
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options?.timeoutMs ?? 12_000);

  try {
    const res = await fetch(url.toString(), {
      method: def.method,
      headers,
      cache: 'no-store',
      signal: controller.signal,
    });
    const text = await res.text();
    let json: unknown = null;
    try {
      json = JSON.parse(text);
    } catch {
      json = { raw: text };
    }

    return {
      ok: res.ok,
      status: res.status,
      data: json,
    };
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : String(err);
    return { ok: false, status: 500, data: { error: errMsg } };
  } finally {
    clearTimeout(timeout);
  }
}
