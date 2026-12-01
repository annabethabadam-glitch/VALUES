# Reference research

Reviewed 2026-12-01. Public textual/workflow review, not authenticated merchant usability
research. No competitor account, checkout, source code or licensed asset was used.

## Sources retrieved and scope

1. [Shopify homepage](https://www.shopify.com/): first content chunk reviewed; storefront
   building and centralized payments/orders/customer commerce operations.
2. [Shopify digital products guide](https://help.shopify.com/en/manual/products/digital-service-product/selling-services-or-digital-products):
   full page; non-shippable items, delivery app configuration, notifications and test orders.
3. [Etsy homepage](https://www.etsy.com/): first chunk; curated interests, category discovery,
   imagery, prices, discounts, favourites and editorial collections.
4. [Etsy digital download help](https://help.etsy.com/hc/en-us/articles/115013328108-How-to-Download-a-Digital-Item?segment=shopping):
   primary article content; purchases library, payment-processing/download states, instant
   vs made-to-order delivery, compatibility/ZIP guidance and seller support. Initially requested
   seller-listing URL resolved to this buyer article; no listing-admin review is claimed.

## Original adaptation

| Reference observation | VALUES adaptation | Deliberately excluded |
| --- | --- | --- |
| Shopify unifies commerce operations | Focused products/orders/earnings workspace | POS, warehouses, shipping and extensive merchant menus |
| Digital delivery is distinct from shipping | Native versions/files/entitlements and no shipping UI | Plugin dependency for core delivery |
| Etsy blends search, curated collections and favourites | Original editorial digital marketplace, dynamic taxonomy and saved products | Branding, exact layout, imagery and seasonal copy |
| Downloads belong to purchase history and reflect payment state | Buyer library: processing/ready/revoked/help | Treating redirects as proof of payment |
| File compatibility and extraction affect support | Visible formats, software, included files, license and download guidance | Hiding essential technical detail beneath purchase CTA |

Buyer journey: discover → filter → assess preview/license/compatibility → cart → verified
payment → library → download/review/support. Seller journey: separate apply → approval/
verification → activate → upload/scan → submit listing → moderation → publish → earnings/payout.
Staff journey: MFA → permitted queue → evidence → reasoned decision → audit/notification.

Before implementation, validate wireframes for search, product, storefront, checkout,
library, seller editor and moderation with representative buyers/creators. These public
sources inform design but do not replace current provider documentation or user research.
