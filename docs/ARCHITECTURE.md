# DukaanGo Architecture

## Overview

DukaanGo uses a **modular monolith** backend (`server/`) serving five client applications (`apps/`) through a single versioned REST API (`/api/v1`).

## Key Architectural Principles

1. **Central Product Catalog**: Shared `products` and `productBarcodes` collections store canonical product identity (brand, variant, package size, unit).
2. **Independent Vendor Listings**: `vendorListings` stores shop-specific selling price (in integer paise), MRP, stock quantity, and availability with a unique `(shopId, productId)` compound index.
3. **Backend-Controlled Calculations**: Cart validation, discounts, delivery fees, taxes, and order totals are computed strictly on the backend.
4. **Geospatial Discovery**: Shops use GeoJSON `Point` (`[longitude, latitude]`) with MongoDB `2dsphere` indexes and delivery radius checks.
5. **Hybrid Delivery**: Supports both `SHOP_DELIVERY` and `PLATFORM_DELIVERY` with OTP verification.

## Monorepo Workspaces

- `server`: Express.js + Mongoose + Zod + JWT + bcryptjs
- `packages/shared-constants`: Shared enums and constants across backend and frontends
- `packages/api-client`: Shared API URL builders and client helpers
- `apps/*`: Customer Mobile, Delivery Mobile, Customer Web, Vendor Web, Admin Web
