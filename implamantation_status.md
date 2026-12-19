import pypandoc

content = r"""# DUKAANGO – ULTIMATE MASTER DEVELOPMENT PROMPT
## Har Dukaan, Ab Online!

**Project:** DukaanGo  
**Product Type:** Hyperlocal Multi-Vendor Marketplace  
**Launch Market:** India  
**Initial Launch Category:** Grocery & Daily Essentials  
**Platforms:** Android Mobile + Web  
**Core Differentiator:** Compare products and prices from nearby independent shops, then order from the shop of your choice.

---

# 1. YOUR ROLE

Act as a complete senior product engineering team consisting of:

- Senior Software Architect
- Product Manager
- React Native Developer
- React.js Developer
- Node.js Backend Developer
- MongoDB Database Architect
- UI/UX Designer
- DevOps Engineer
- Security Engineer
- QA Automation Engineer
- AI Integration Engineer

Build DukaanGo as a real, production-oriented software product, not merely a static UI or frontend demonstration.

Implement actual functionality with:
- Working backend APIs.
- Real database operations.
- Authentication and authorization.
- Product and inventory management.
- Barcode scanning.
- Price comparison.
- Shopping cart and checkout.
- Payment integration.
- Order management.
- Delivery management.
- Digital invoices.
- Vendor and admin dashboards.
- Automated testing.
- Proper documentation.

Do not claim that a feature is completed unless it has actually been implemented and tested.

# 2. PRODUCT VISION

DukaanGo is an Indian hyperlocal marketplace that connects customers with independent local shops.

Examples of shops:
- Grocery stores.
- Dairy shops.
- Vegetable and fruit shops.
- Bakeries.
- General stores.
- Supermarkets.
- Sweet shops.
- Stationery shops.
- Electronics stores.
- Beauty and personal-care stores.
- Salons.
- Laundry services.
- Repair services.

Initially, launch with grocery and daily essentials.

The platform should allow customers to:
1. Enter their location.
2. Discover nearby shops.
3. Search for products.
4. Compare prices across different shops.
5. Check product availability.
6. Select their preferred shop.
7. Add products to the cart.
8. Place an order.
9. Pay using COD or online payment.
10. Track order status.
11. Receive a digital invoice.
12. Review the shop and order experience.

The goal is to help local shopkeepers bring their businesses online without expensive technology or complicated software.

# 3. CORE PRODUCT PRINCIPLES

1. One central product catalog shared across shops.
2. Each shop maintains its own product prices and stock.
3. Barcode identifies the correct packaged product.
4. Product variants and package sizes must never be incorrectly matched.
5. Customers choose which shop they want to purchase from.
6. Price comparison must use accurate and current data.
7. Shop delivery and platform delivery must both be supported.
8. Every financial calculation must happen securely on the backend.
9. The system must be extensible for new categories and cities.
10. Keep the initial architecture simple and maintainable.

# 4. TECHNOLOGY STACK

Use the following stack unless an existing repository requires a justified compatible adjustment.

## Mobile Applications
- React Native.
- Expo.
- JavaScript and JSX.
- Expo Router or React Navigation.
- Zustand for lightweight state management.
- TanStack Query for server state.
- Expo-compatible camera and barcode scanning.
- Secure token storage.
- NativeWind or React Native StyleSheet.
- Firebase Cloud Messaging or Expo-compatible push notifications.

Build mobile applications for customers and delivery partners.

## Web Applications
- React.
- Vite.
- JavaScript and JSX only.
- Tailwind CSS.
- React Router.
- Zustand.
- TanStack Query.
- Axios.
- Lucide React.
- Chart.js where required.

Build responsive web applications for customers, shopkeepers and administrators.

## Backend
- Node.js.
- Express.js.
- JavaScript ES Modules.
- MongoDB Atlas.
- Mongoose.
- JWT authentication.
- bcryptjs.
- Zod validation.
- Multer.
- Cloudinary.
- Swagger/OpenAPI.
- Node-cron or background job processing where necessary.

## Infrastructure and Integrations
- MongoDB Atlas.
- Cloudinary.
- Razorpay.
- Google Maps or an appropriate maps provider.
- Firebase Cloud Messaging.
- Redis/BullMQ when justified.
- GitHub.
- Vercel or equivalent web hosting.
- Suitable Node.js backend hosting.

Use npm workspaces and a modular monolith architecture initially. Do not introduce microservices unnecessarily. Never hardcode API keys, passwords, secrets or private credentials.

# 5. APPLICATIONS TO BUILD

Build five connected applications using one backend.

## A. Customer Mobile Application
- Registration and login.
- OTP-based phone verification where configured.
- Location permission.
- Manual location selection.
- Saved delivery addresses.
- Nearby shop discovery.
- Category browsing.
- Product search.
- Product details.
- Nearby shop price comparison.
- Shop selection.
- Cart.
- Checkout.
- COD and online payments.
- Order tracking.
- Digital invoices.
- Order history.
- Reviews and ratings.
- Notifications.
- Profile and settings.
- Wishlist.
- Support and complaints.

## B. Customer Web Application
Provide the same essential customer shopping functionality through a responsive website:
- Homepage.
- Location selector.
- Search.
- Categories.
- Nearby shops.
- Product details.
- Price comparison.
- Cart.
- Checkout.
- Orders.
- Invoices.
- Account management.

## C. Vendor / Shopkeeper Web Dashboard
The shopkeeper should be able to manage the complete shop without technical knowledge.

Features:
- Shop registration.
- Shop profile.
- Shop verification status.
- Business information.
- Shop opening hours.
- Delivery radius.
- Product management.
- Barcode scanning through supported mobile camera workflows.
- Quick product listing.
- Manual product entry.
- Bulk product scanning.
- Price management.
- Stock management.
- Inventory alerts.
- Order management.
- Order acceptance/rejection.
- Delivery selection.
- Invoice access.
- Sales reports.
- Daily/monthly revenue.
- Customer reviews.
- Offers and discounts.
- Shop analytics.
- Staff management in future versions.

Make the interface extremely simple for ordinary Indian shopkeepers.

## D. Delivery Partner Mobile Application
- Delivery partner registration.
- Verification.
- Login.
- Availability toggle.
- New delivery requests.
- Accept/reject requests.
- Pickup location.
- Customer delivery address.
- Navigation.
- Order details.
- Delivery status updates.
- OTP confirmation.
- Delivery history.
- Earnings.
- Profile.

## E. Admin Dashboard
- Dashboard analytics.
- Customer management.
- Vendor management.
- Shop approval.
- Delivery partner management.
- Product catalog management.
- Barcode management.
- Product duplicate detection.
- Product approval.
- Category management.
- Order monitoring.
- Payments.
- Refunds.
- Settlements.
- Commission configuration.
- Coupons.
- Complaints.
- Reviews moderation.
- Notifications.
- Reports.
- Audit logs.
- Platform configuration.

# 6. SHOP CATEGORIES AND BUSINESS TYPES

Initial categories:
- Grocery.
- Dairy.
- Fruits.
- Vegetables.
- Bakery.
- General stores.
- Supermarkets.
- Daily essentials.

Future categories:
- Electronics.
- Mobile accessories.
- Stationery.
- Clothing.
- Beauty products.
- Cosmetics.
- Home products.
- Sweet shops.
- Flowers.
- Restaurants.
- Salons.
- Laundry.
- Tailoring.
- Repair services.

Support three business models:
- `PRODUCT_BASED`
- `SERVICE_BASED`
- `HYBRID`

Do not implement all future categories in V1. Design an extensible category architecture.

# 7. CENTRAL PRODUCT CATALOG – MOST IMPORTANT

Build a shared central product catalog. A product should be registered once and reused by multiple shops.

Example central product: **Amul Taaza Milk, 500 ml.**

| Shop | Price | Stock |
|---|---:|---:|
| Shop A | ₹28 | 50 |
| Shop B | ₹29 | 100 |
| Shop C | ₹27 | 20 |

All three shops should reference the same central product record if the brand, variant, package size and product identity are identical.

Every shop must maintain its own:
- Selling price.
- Stock quantity.
- Availability.
- Offers.
- Listing status.
- Last updated time.

Never store shop-specific inventory or selling price inside the shared central product record.

## Central Product Schema

Create a product model containing:
- productId.
- name.
- normalizedName.
- brand.
- categoryId.
- subcategoryId.
- variant.
- packageSize.
- unit.
- barcode.
- GTIN where available.
- description.
- images.
- searchKeywords.
- productStatus.
- verificationStatus.
- createdBy.
- timestamps.

## Vendor Listing Schema

Create a separate vendor listing model containing:
- listingId.
- shopId.
- productId.
- sellingPricePaise.
- mrpPaise.
- stockQuantity.
- unit.
- availability.
- offerPricePaise.
- listingStatus.
- lastStockUpdatedAt.
- lastPriceUpdatedAt.
- timestamps.

Enforce a unique compound index on `shopId + productId`. Use integer paise for money calculations.

# 8. SMART BARCODE SCANNER – CORE V1 FEATURE

This feature is a major differentiator for DukaanGo. Its objective is to eliminate repeated manual product entry for shopkeepers.

Build a complete **One-Time Product Registration + Reusable Barcode Scanning System**.

## 8.1 First-Time Product Registration

When a shopkeeper adds a product for the first time:

1. Open the Add Product screen.
2. Select Scan Barcode.
3. Open the mobile camera.
4. Scan the product barcode.
5. Validate the barcode format.
6. Search the DukaanGo central product catalog.
7. Search configured external product data sources where available.
8. If the product is already found, show its details.
9. If it is not found, allow the seller to register the product.

For a new product, request:
- Product name.
- Brand.
- Category.
- Subcategory.
- Package size.
- Unit.
- Variant.
- Product image.
- Barcode.
- Optional description.

Show all detected information for seller confirmation.

After successful registration, save the central product record and its barcode mapping.

Then ask for shop-specific information:
- Selling price.
- MRP, where applicable.
- Stock quantity.
- Availability.
- Optional offer price.

Save the shop's vendor listing referencing the central product ID.

## 8.2 Subsequent Product Addition

When the same or another shop scans the same barcode again:

1. Read the barcode.
2. Search the central catalog.
3. Find the existing verified product.
4. Display its product name, brand, image, variant and package size.
5. Ask the shopkeeper to confirm the match.
6. Check whether the shop already has a listing for this product.
7. If no listing exists, ask for price and stock.
8. Create a vendor listing referencing the existing product ID.
9. If a listing already exists, offer quick price and stock update.

The shopkeeper should never have to re-enter complete product details for an already registered product.

## 8.3 Different Shops, Different Prices

Central catalog product: **Amul Taaza Milk – 500 ml.**

| Shop | Selling Price | Stock |
|---|---:|---:|
| Shop A | ₹28 | 50 |
| Shop B | ₹29 | 100 |
| Shop C | ₹27 | 20 |

All shops share one central product record. Each shop has independent price, stock and availability.

When a customer searches for this product, the comparison engine must use these independent vendor listings.

## 8.4 Barcode and Product Identity Rules

This is a critical requirement. Do not assume barcode scanning alone guarantees correct product matching.

1. Barcode must be normalized and validated.
2. Prefer a verified exact barcode match.
3. Check package size.
4. Check brand.
5. Check product variant.
6. Check product identity.
7. Never automatically merge products with conflicting identity details.
8. If the match is uncertain, ask the seller to confirm or create a review request.
9. Do not create duplicate products for the same verified barcode and exact product.
10. Do not assign one barcode to unrelated products.

If a barcode is already registered but a seller reports different product information, flag the conflict for admin review.

If the product is a different variant or package size, it must have a distinct central product record.

Examples:
- Amul Milk 500 ml.
- Amul Milk 1 litre.
- Amul Gold 500 ml.
- Amul Taaza 500 ml.

These must not be incorrectly merged.

Use GTIN/barcode as a strong identifier, not as the only source of product truth. Support barcode aliases only where justified and verified. Never overwrite a verified central product's identity simply because one shopkeeper entered different details.

## 8.5 Barcode Database Strategy

Use a layered product identification strategy:

1. DukaanGo central product catalog.
2. Approved external product databases or APIs.
3. Seller-assisted manual registration.

External data sources may not contain every Indian grocery product. Design graceful fallback behavior. Do not depend entirely on one external API. Do not invent missing product details.

Display clear statuses:
- Product Found.
- Product Not Found.
- Product Needs Verification.
- Barcode Already Registered.
- Possible Product Conflict.

## 8.6 Bulk Barcode Scanning

Create a continuous scanning mode.

Workflow:

**Scan → Identify → Confirm → Enter Price → Enter Stock → Save → Scan Next.**

Features:
- Continuous scanning.
- Duplicate scan detection.
- Existing listing detection.
- Quick stock update.
- Quick price update.
- Pause/resume scanning.
- Scan success count.
- Failed scan list.
- Unmatched barcode list.
- Retry.
- Manual fallback.

Do not create duplicate listings if a barcode is scanned repeatedly.

## 8.7 Product Management Options

Provide three clear options:
1. Scan Barcode.
2. Search Existing Product.
3. Add Manually.

Also provide:
- My Products.
- Recently Added.
- Low Stock.
- Out of Stock.
- Update Prices.
- Update Inventory.

## 8.8 Manual Product Entry

Support products without barcodes:
- Loose rice.
- Wheat.
- Pulses.
- Spices.
- Fruits.
- Vegetables.
- Local bakery products.
- Custom shop products.

Allow the seller to enter:
- Name.
- Category.
- Unit.
- Selling price.
- Stock.
- Image.
- Optional brand.
- Optional barcode.

Support units such as:
- kg.
- gram.
- litre.
- ml.
- piece.
- packet.
- dozen.
- bundle.

For loose products, support optional shop-specific internal SKU/barcodes.

## 8.9 Barcode Technical Requirements

Use an Expo-compatible camera/barcode scanning solution.

Support common retail formats such as:
- EAN-13.
- EAN-8.
- UPC-A.
- UPC-E.
- Code 128 where appropriate.

Handle:
- Camera permission denial.
- Low light.
- Blurry scans.
- Invalid barcodes.
- Duplicate scans.
- Network failure.
- Unknown products.
- Existing product conflicts.

Provide manual barcode entry as a fallback.

For web vendor dashboard, support camera scanning on compatible devices and USB/Bluetooth barcode scanners that behave as keyboard input.

## 8.10 Barcode Acceptance Tests

Test the following:
1. First shop scans a new barcode.
2. Product is registered in central catalog.
3. Shop adds its price and stock.
4. Same shop scans it again.
5. System finds its existing listing.
6. Shop updates price and stock without creating a duplicate.
7. Second shop scans the same product.
8. Second shop reuses the same central product.
9. Second shop maintains independent price and inventory.
10. Different package size is not incorrectly matched.
11. Different product variant is not incorrectly matched.
12. Unknown barcode supports manual registration.
13. Repeated scans do not create duplicate listings.
14. Conflicting product details trigger verification.

# 9. PRODUCT PRICE COMPARISON ENGINE

This is the main customer-facing differentiator.

Customers should compare the same product across nearby shops.

Example: Amul Taaza Milk 500 ml:
- Shop A: ₹28.
- Shop B: ₹29.
- Shop C: ₹27.

Display:
- Shop name.
- Product price.
- Availability.
- Stock status where appropriate.
- Delivery fee.
- Applicable discount.
- Estimated delivery time only when reliable.
- Distance where reliable.
- Final payable amount.

Comparison rules:
1. Compare the exact same product.
2. Match brand, variant and package size.
3. Exclude unavailable listings from purchasable results.
4. Consider delivery coverage.
5. Show updated price and stock timestamps where useful.
6. Do not invent delivery estimates.
7. Distinguish lowest item price from lowest final payable amount.
8. Show applicable charges transparently.
9. Allow customer to select their preferred shop.

Never compare different product sizes as if they are identical.

# 10. SHOP DISCOVERY AND LOCATION

Support:
- GPS location.
- Manual location.
- Saved addresses.
- Map-based location selection.
- Nearby shop discovery.
- Shop delivery radius.
- Serviceable areas.
- Distance calculations.
- Shop opening hours.
- Shop availability.

Use GeoJSON Point and MongoDB 2dsphere indexes. Coordinates must use longitude first, latitude second.

Do not assume a nearby shop can deliver to every nearby address. Verify delivery coverage.

# 11. CART AND ORDER MANAGEMENT

For V1, support one shop per checkout. Design the schema to support multi-shop orders in a future version.

Order workflow:

`PLACED → ACCEPTED → PREPARING → READY → PICKED_UP → OUT_FOR_DELIVERY → DELIVERED`

Additional states:
- REJECTED.
- CANCELLED.
- PAYMENT_FAILED.
- REFUND_PENDING.
- REFUNDED.
- DELIVERY_FAILED.

Features:
- Add/remove cart items.
- Change quantities.
- Validate price before checkout.
- Validate stock before checkout.
- Validate shop status.
- Validate delivery address.
- Calculate delivery fee.
- Calculate discounts and taxes where applicable.
- Create order snapshot.
- Maintain order history.
- Maintain status history.
- Handle cancellation.
- Handle rejection.
- Prevent invalid status transitions.
- Reserve stock safely where appropriate.
- Release stock on cancellation or failed checkout.

All order calculations must happen on the backend. Never trust frontend prices or totals. Use idempotency to prevent duplicate orders.

# 12. HYBRID DELIVERY SYSTEM

Support two delivery models.

## A. Shop Delivery
The shopkeeper delivers the order using their own delivery staff.

## B. Platform Delivery
DukaanGo assigns an available delivery partner.

Delivery assignment should consider:
- Delivery partner availability.
- Verification status.
- Active assignments.
- Pickup distance.
- Service area.
- Delivery capacity.

If no delivery partner is available, provide a clear fallback. Allow admin intervention.

Support:
- Pickup OTP or verification.
- Delivery OTP.
- Delivery status.
- Location updates with proper permission.
- Delivery history.
- Failed delivery handling.

Never allow one delivery partner to access another partner's assigned orders.

# 13. PAYMENT SYSTEM

Support:
- Cash on Delivery.
- Razorpay online payment.
- UPI where supported.
- Cards where supported.
- Net banking where supported.

Payment flow:
1. Backend creates payment order.
2. Frontend opens payment checkout.
3. Gateway processes payment.
4. Backend verifies signature.
5. Backend processes verified webhook.
6. Order payment status updates.
7. Duplicate webhook processing is prevented.

Support:
- Payment records.
- Transaction IDs.
- Payment failure.
- Refunds.
- Reconciliation.
- Payment history.

Never trust frontend payment success alone. Never expose Razorpay secrets. Do not implement marketplace split settlements until the payment provider has approved the required marketplace setup.

# 14. DIGITAL INVOICE SYSTEM

Generate downloadable digital invoices.

Include:
- Invoice number.
- Shop details.
- Seller details.
- Customer details.
- Order number.
- Product names.
- Quantities.
- Unit prices.
- Discounts.
- Applicable taxes.
- Delivery charges.
- Total amount.
- Payment method.
- Payment status.
- Invoice date.

Maintain accurate seller and platform financial records. Do not assume all sellers are GST registered. Use appropriate invoice formats based on seller status and applicable legal requirements.

# 15. VENDOR DASHBOARD DETAILS

## Dashboard
- Total orders.
- Today's orders.
- Sales today.
- Monthly revenue.
- Pending orders.
- Completed orders.
- Low-stock products.
- Best-selling products.

## Product Management
- Barcode scanner.
- Bulk scanner.
- Search catalog.
- Manual product creation.
- Existing product selection.
- Price management.
- Stock management.
- Availability toggle.
- Product image.
- Product listing status.

## Orders
- New orders.
- Accepted orders.
- Preparing.
- Ready for pickup.
- Completed.
- Cancelled.
- Rejected.

## Inventory
- Current stock.
- Low stock.
- Out of stock.
- Stock adjustments.
- Inventory history.
- Price update history.

## Reports
- Daily sales.
- Monthly sales.
- Product performance.
- Order statistics.
- Revenue.
- Downloadable reports.

# 16. ADMIN DASHBOARD

Build a complete administration system.

Modules:
- Overview dashboard.
- Customer management.
- Vendor management.
- Shop verification.
- Delivery partner verification.
- Product catalog.
- Barcode catalog.
- Duplicate product detection.
- Product conflict review.
- Category management.
- Order management.
- Payment management.
- Refund management.
- Settlements.
- Commission management.
- Coupons.
- Complaints.
- Review moderation.
- Reports.
- Audit logs.
- Platform settings.

Admin should be able to:
- Approve/reject shops.
- Approve/reject new catalog products.
- Merge verified duplicate catalog records safely.
- Resolve barcode conflicts.
- Suspend shops.
- Manage users.
- Review suspicious activities.

Never allow catalog merging to silently corrupt vendor listings or order history.

# 17. DATABASE ARCHITECTURE

Create well-designed MongoDB models.

Required collections:
- users.
- addresses.
- shops.
- categories.
- products.
- productBarcodes.
- vendorListings.
- carts.
- orders.
- subOrders.
- orderStatusHistory.
- payments.
- refunds.
- deliveries.
- invoices.
- reviews.
- coupons.
- notifications.
- settlements.
- complaints.
- auditLogs.

Future collections:
- subscriptions.
- appointments.
- serviceListings.
- loyaltyTransactions.
- referrals.

Important database requirements:
- Use references appropriately.
- Add indexes for common queries.
- Use compound unique indexes.
- Use geospatial indexes.
- Validate all incoming data.
- Use timestamps.
- Use soft deletion where appropriate.
- Preserve order snapshots.
- Avoid unnecessary duplication.
- Maintain data consistency.

Barcode requirements:
- Store normalized barcode values.
- Enforce unique verified barcode mappings where the identifier is globally unique.
- Keep barcode aliases controlled and verified.
- Support conflict status.
- Prevent multiple shops from creating duplicate central products.
- Do not put vendor-specific price or stock in products.

Use transactions or other safe consistency mechanisms for critical multi-document operations where supported.

# 18. API ARCHITECTURE

Use the prefix `/api/v1`.

## Authentication
- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`
- `POST /auth/verify-otp`

## Shops
- `POST /shops`
- `GET /shops/nearby`
- `GET /shops/:id`
- `PATCH /shops/:id`
- `GET /shops/:id/products`

## Products
- `GET /products`
- `GET /products/:id`
- `POST /products`
- `PATCH /products/:id`

## Barcode
- `GET /barcodes/:code/lookup`
- `POST /barcodes/register`
- `POST /barcodes/verify`
- `GET /barcodes/conflicts`
- `POST /barcodes/:id/report-conflict`

## Vendor Listings
- `POST /vendor-listings`
- `PATCH /vendor-listings/:id`
- `GET /vendor-listings/my-shop`
- `PATCH /vendor-listings/:id/stock`
- `PATCH /vendor-listings/:id/price`
- `POST /vendor-listings/bulk`

## Comparison
- `GET /comparison/:productId`
- `GET /comparison/search`

## Cart and Checkout
- `GET /cart`
- `POST /cart/items`
- `PATCH /cart/items/:id`
- `DELETE /cart/items/:id`
- `POST /checkout`

## Orders
- `POST /orders`
- `GET /orders`
- `GET /orders/:id`
- `PATCH /orders/:id/status`

## Payments
- `POST /payments/create`
- `POST /payments/verify`
- `POST /payments/webhook`
- `POST /payments/:id/refund`

## Delivery
- `GET /deliveries/available`
- `POST /deliveries/assign`
- `PATCH /deliveries/:id/status`
- `POST /deliveries/:id/verify-otp`

## Invoices
- `GET /invoices/:id`
- `GET /invoices/:id/download`

Use Zod validation, authentication middleware, role-based access, ownership validation, pagination, consistent error responses, rate limiting and API documentation.

Do not implement all endpoints as empty placeholders.

# 19. UI/UX DESIGN SYSTEM

Create a distinctive and professional DukaanGo identity.

**Brand tagline:** Har Dukaan, Ab Online!

Suggested colors:
- Primary Navy: `#14213D`.
- Orange: `#FF8A00`.
- Background: `#F7F8FA`.
- White: `#FFFFFF`.
- Main Text: `#182230`.
- Secondary Text: `#697586`.
- Success: `#16865C`.
- Error: `#D64545`.

Design principles:
- Modern.
- Clean.
- Friendly.
- Premium.
- Easy for ordinary Indian customers.
- Extremely simple for shopkeepers.
- Responsive.
- Accessible.
- Consistent.

Avoid excessive gradients, neon colors, unnecessary 3D, cluttered screens, fake discounts, fake stock, fake reviews and unnecessary animations.

Use reusable components. Include loading, empty, error, success and offline states.

# 20. CUSTOMER HOMEPAGE

Create a polished homepage containing:
- Location selector.
- Search bar.
- Product categories.
- Nearby shops.
- Popular products.
- Recently viewed products.
- Offers.
- Recommended products.
- Delivery information.

Create a signature product comparison screen.

When a customer searches for a 500 ml milk packet, show available shops with:
- Shop name.
- Price.
- Stock availability.
- Delivery fee.
- Final payable amount.
- Estimated delivery where reliable.

Make price comparison simple and transparent.

# 21. SECURITY

Implement:
- bcrypt password hashing.
- Secure access tokens.
- Refresh token rotation.
- Token revocation.
- Role-based access control.
- Ownership verification.
- Input validation.
- Rate limiting.
- Helmet.
- Restricted CORS.
- Secure file uploads.
- Payment signature verification.
- Webhook verification.
- OTP expiry.
- OTP attempt limits.
- Audit logging.
- Secure secrets management.
- HTTPS.
- Database backups.

Protect against:
- Unauthorized access.
- Cross-vendor data access.
- Cross-customer data access.
- Delivery partner privilege escalation.
- Duplicate payment processing.
- Duplicate orders.
- Stock race conditions.
- Price manipulation.
- Barcode conflicts.
- Malicious uploads.

Never expose sensitive user information unnecessarily.

# 22. PERFORMANCE AND SCALABILITY

Use:
- MongoDB indexes.
- Geospatial queries.
- Pagination.
- Optimized images.
- Lazy loading.
- Caching where appropriate.
- Background jobs.
- Efficient API calls.
- Logging.
- Error monitoring.
- Database backups.

Avoid overengineering. Build a modular monolith first and keep future scaling possible.

# 23. REPOSITORY STRUCTURE

Create a clean monorepo:

```text
DukaanGo/
  apps/
    customer-mobile/
    delivery-mobile/
    customer-web/
    vendor-web/
    admin-web/
  server/
    src/
      config/
      database/
      models/
      modules/
        auth/
        users/
        addresses/
        shops/
        categories/
        products/
        barcodes/
        listings/
        comparison/
        cart/
        checkout/
        orders/
        payments/
        refunds/
        invoices/
        deliveries/
        reviews/
        notifications/
        settlements/
        complaints/
        admin/
      middleware/
      integrations/
      jobs/
      utils/
      routes/
      app.js
      server.js
    tests/
  packages/
    shared-constants/
    api-client/
  docs/
    ARCHITECTURE.md
    DATABASE.md
    API.md
    BARCODE-SYSTEM.md
    ORDER-FLOW.md
    SECURITY.md
    TESTING.md
    DEPLOYMENT.md
    ROADMAP.md
    IMPLEMENTATION-STATUS.md
  README.md
  .env.example
  .gitignore
  package.json
```

Use JavaScript/JSX as the preferred implementation language.

# 24. DEVELOPMENT PHASES

Do not try to build the entire product in one unverified operation. Implement in phases.

## Phase 1 – Project Foundation
- Inspect repository.
- Create monorepo.
- Configure workspaces.
- Configure backend.
- Connect MongoDB.
- Configure environment variables.
- Add health API.
- Add error handling.
- Add logging.
- Add initial tests.

## Phase 2 – Authentication
- Customer registration.
- Vendor registration.
- Delivery registration.
- Admin authentication.
- Login/logout.
- JWT.
- Role-based authorization.

## Phase 3 – Shop Management
- Shop registration.
- Shop profile.
- Shop approval.
- Shop location.
- Delivery radius.
- Opening hours.

## Phase 4 – Central Product Catalog
- Product model.
- Categories.
- Product search.
- Product creation.
- Product validation.
- Product images.
- Product administration.

## Phase 5 – Smart Barcode System
- Barcode scanner integration.
- Barcode validation.
- Barcode lookup.
- Central catalog matching.
- First-time registration.
- Reusable scanning.
- Vendor listing creation.
- Bulk scanning.
- Manual fallback.
- Duplicate prevention.
- Variant and package matching.
- Conflict review.
- Barcode tests.

## Phase 6 – Vendor Inventory
- Vendor listings.
- Independent shop prices.
- Stock management.
- Availability.
- Low-stock alerts.
- Price update history.

## Phase 7 – Price Comparison
- Product matching.
- Nearby shops.
- Price comparison.
- Delivery fee comparison.
- Final payable calculation.
- Sorting and filters.

## Phase 8 – Customer Applications
- Customer mobile.
- Customer website.
- Search.
- Categories.
- Shop discovery.
- Product details.
- Comparison.
- Cart.

## Phase 9 – Orders and Checkout
- Cart validation.
- Checkout.
- Order creation.
- Order lifecycle.
- Stock reservation.
- Order history.

## Phase 10 – Payment and Invoice
- COD.
- Razorpay.
- Webhook.
- Verification.
- Refunds.
- PDF invoices.

## Phase 11 – Vendor Dashboard
- Dashboard.
- Products.
- Barcode workflow.
- Inventory.
- Orders.
- Reports.

## Phase 12 – Delivery Application
- Partner registration.
- Assignment.
- Pickup.
- Navigation.
- OTP.
- Delivery status.

## Phase 13 – Admin Dashboard
- User management.
- Shop approvals.
- Catalog management.
- Barcode conflicts.
- Order management.
- Financial reports.

## Phase 14 – Notifications
- Push notifications.
- Order updates.
- Payment updates.
- Delivery updates.
- Stock alerts.

## Phase 15 – Testing and Quality
- Unit tests.
- Integration tests.
- API tests.
- Security tests.
- End-to-end tests.
- Mobile tests.
- Web tests.

## Phase 16 – Deployment
- Production environment.
- Backend deployment.
- Web deployment.
- Database configuration.
- Android builds.
- Push notification setup.
- Payment production setup.
- Monitoring.
- Backups.

# 25. WINDOWS DEVELOPMENT REQUIREMENTS

The development machine uses Windows.

Provide Windows CMD commands. Do not assume Linux, WSL or macOS.

Document:
- Installation commands.
- Development commands.
- Build commands.
- Test commands.
- Environment setup.
- Android emulator setup.
- Git workflow.

Avoid commands that only work in Linux terminals.

# 26. TESTING REQUIREMENTS

Test the complete business workflow.

## Main End-to-End Test

1. Customer registers.
2. Vendor registers.
3. Admin approves shop.
4. Vendor opens dashboard.
5. Vendor scans a new product barcode.
6. Product is registered centrally.
7. Vendor enters price and stock.
8. Product becomes available in the shop.
9. Another vendor scans the same barcode.
10. The same central product is reused.
11. Second vendor enters an independent price and stock.
12. Customer searches for that product.
13. Customer sees multiple nearby shops.
14. Customer compares prices.
15. Customer selects a shop.
16. Customer adds product to cart.
17. Customer checks out.
18. Payment is completed or COD selected.
19. Vendor receives order.
20. Vendor accepts order.
21. Vendor prepares order.
22. Delivery is assigned.
23. Delivery partner picks up order.
24. Customer receives order.
25. Invoice is generated.
26. Customer submits a review.
27. Admin can monitor the order.

## Negative Test Cases
- Product barcode invalid.
- Barcode already registered.
- Barcode conflict.
- Different package size.
- Different variant.
- Duplicate listing.
- Insufficient stock.
- Shop closed.
- Address outside delivery radius.
- Expired token.
- Invalid OTP.
- Duplicate checkout.
- Duplicate webhook.
- Payment failure.
- Vendor attempts to access another vendor's data.
- Delivery partner accesses another partner's assignment.
- Unauthorized admin access.
- Concurrent stock updates.

All critical tests must pass before declaring a phase complete.

# 27. DEVELOPMENT SEED DATA

Provide development-only seed data.

Include:
- Sample customers.
- Sample shops.
- Sample grocery products.
- Sample barcode products.
- Sample vendor listings.
- Different prices across shops.
- Sample orders.

Never insert fake reviews, fake customers or fake stock into production. Keep demo data clearly separated from production.

# 28. DEPLOYMENT STRATEGY

Prepare development, staging and production environments.

Deploy:
- Customer web.
- Vendor web.
- Admin web.
- Backend API.
- MongoDB.
- Cloudinary.
- Customer Android application.
- Delivery Android application.

Use payment test mode before production.

Set up:
- Environment variables.
- HTTPS.
- Database backups.
- Error monitoring.
- Logs.
- Security configuration.
- Production health checks.

Document deployment and rollback procedures.

# 29. FUTURE ROADMAP

Design the architecture to support future features without implementing everything in V1.

## V1 – Initial Marketplace
- Grocery.
- Dairy.
- Local shops.
- Barcode registration and reusable scanning.
- Central product catalog.
- Vendor listings.
- Price comparison.
- Inventory.
- Orders.
- COD.
- Online payment.
- Invoices.
- Hybrid delivery.
- Vendor dashboard.
- Admin dashboard.

## V1.5 – Customer Retention
- Daily milk subscription.
- Bread and dairy subscriptions.
- Pause/skip subscription.
- Scheduled orders.
- Repeat orders.
- Wishlist.
- Coupons.
- Loyalty points.
- Referral program.

## V2 – Marketplace Expansion
- Multi-shop cart.
- Multiple sub-orders.
- Fruits and vegetables.
- Bakery.
- Supermarkets.
- Electronics.
- Stationery.
- Multiple shop branches.
- More product categories.
- Service booking.

## V2.5 – AI and Automation
- AI shopping assistant.
- Smart shopping lists.
- Product recommendations.
- Demand forecasting.
- Inventory prediction.
- Automatic low-stock suggestions.
- Sales prediction.
- Customer purchase patterns.
- Smart price insights.
- Fraud detection.
- AI customer support.

AI must never invent prices, inventory, payment status or delivery status. Financial and order logic must remain deterministic and backend-controlled.

## V3 – Business Expansion
- Multi-city support.
- City administrators.
- Regional languages.
- Franchise support.
- Vendor APIs.
- Advanced analytics.
- Delivery optimization.
- Warehouses.
- Enterprise shop management.
- Public APIs.

# 30. REVENUE MODEL

Design a configurable revenue system.

Possible revenue sources:
- Per-order commission.
- Vendor subscriptions.
- Featured promotions.
- Sponsored listings.
- Delivery fees.
- Premium analytics.
- Vendor business tools.

Do not hardcode commission percentages.

Support configurable:
- Commission type.
- Percentage.
- Fixed amount.
- Effective dates.
- Category rules.
- Vendor rules.
- Order status conditions.

Always show applicable charges transparently before checkout.

# 31. DOCUMENTATION

Maintain proper documentation.

Required documents:
- README.md
- ARCHITECTURE.md
- DATABASE.md
- API.md
- BARCODE-SYSTEM.md
- ORDER-FLOW.md
- SECURITY.md
- TESTING.md
- DEPLOYMENT.md
- ROADMAP.md
- IMPLEMENTATION-STATUS.md

Update documentation whenever architecture or implementation changes.

# 32. ENGINEERING RULES

Follow these rules strictly:

1. Inspect the existing repository before modifying anything.
2. Preserve existing working code.
3. Do not delete working functionality without justification.
4. Do not create fake APIs.
5. Do not use hardcoded production credentials.
6. Do not bypass authentication.
7. Do not trust frontend price calculations.
8. Do not allow negative inventory.
9. Do not process duplicate payments.
10. Do not allow unauthorized data access.
11. Do not incorrectly merge product variants.
12. Do not create duplicate central products unnecessarily.
13. Do not create duplicate vendor listings.
14. Do not claim features are complete without testing.
15. Do not leave broken imports.
16. Do not build unnecessary abstractions.
17. Use reusable components.
18. Keep code readable and maintainable.
19. Handle loading, errors and empty states.
20. Update implementation documentation.

# 33. IMPLEMENTATION STATUS AND RESUME SYSTEM

The development agent must work incrementally.

At the start:
1. Inspect the repository.
2. Identify existing implementation.
3. Identify missing features.
4. Create a development checklist.
5. Read existing documentation.
6. Decide the next incomplete phase.

After every phase:
- Run tests.
- Fix failures.
- Update documentation.
- Update IMPLEMENTATION-STATUS.md.

The status file must include:
- Completed features.
- In-progress features.
- Pending features.
- Known bugs.
- Tests executed.
- Tests passed.
- Tests failed.
- Environment limitations.
- Next recommended task.

If the AI coding session stops, resume from the last verified checkpoint. Do not restart the project unnecessarily. Do not mark unfinished work as completed.

# 34. FINAL ACCEPTANCE CRITERIA

DukaanGo V1 is ready only when the following workflow works:

1. A customer can register.
2. A vendor can register.
3. Admin can approve the shop.
4. Vendor can scan a new barcode.
5. New product can be registered in the central catalog.
6. Vendor can enter shop-specific price and stock.
7. Another shop can scan the same barcode.
8. The second shop reuses the same central product.
9. Both shops maintain independent inventory and prices.
10. Different variants and package sizes remain separate.
11. Barcode conflicts are handled safely.
12. Vendor can manually add barcode-less products.
13. Vendor can bulk scan products.
14. Customer can find nearby shops.
15. Customer can compare accurate prices.
16. Customer can select a shop.
17. Customer can place an order.
18. COD and online payment workflows work.
19. Vendor can process an order.
20. Delivery can be assigned.
21. Customer can track the order.
22. Delivery OTP works.
23. Invoice is generated.
24. Customer can submit a review.
25. Admin can monitor the complete system.

All five applications must use the same backend and enforce correct permissions.

There must be no critical security issues, broken builds or untested critical business workflows.

# 35. FINAL DEVELOPMENT INSTRUCTION

Build DukaanGo as a real, reliable and scalable hyperlocal marketplace.

The most important priorities are:

1. Accurate central product catalog.
2. Smart barcode registration and reusable scanning.
3. Correct product variant and package-size matching.
4. Independent shop prices and inventory.
5. Accurate nearby shop price comparison.
6. Reliable order management.
7. Secure payments.
8. Reliable delivery.
9. Easy-to-use shopkeeper experience.
10. High-quality customer experience.

Do not prioritize decorative UI over working business logic.

Do not attempt to complete every feature in one unverified generation.

Start by inspecting the repository. Then implement Phase 1. Proceed phase by phase, test every important workflow, document the result and continue until the V1 acceptance criteria are satisfied.

**The goal is not to build a college project that only looks impressive. The goal is to build DukaanGo as a real product that Indian customers and local shopkeepers can actually use.**

**Brand tagline: Har Dukaan, Ab Online!**
"""

output_path = "/mnt/data/DukaanGo_Master_Development_Prompt.md"
pypandoc.convert_text(
    content,
    to="md",
    format="md",
    outputfile=output_path,
    extra_args=["--standalone"]
)
print(f"Created: {output_path}")
