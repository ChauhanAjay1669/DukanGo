import { Cart } from '../../models/Cart.js';
import { PriceOffer } from '../../models/PriceOffer.js';
import { Shop, SHOP_VERIFICATION_STATUS } from '../../models/Shop.js';
import { VendorListing } from '../../models/VendorListing.js';
import { AppError } from '../../utils/AppError.js';

export async function getHydratedCart(customerId) {
  const cart = await Cart.findOne({ customerId })
    .populate('shopId', 'name deliveryConfig deliveryRadiusKm isOpenNow verificationStatus')
    .populate('items.listingId')
    .populate('items.productId', 'name brand variant packageSize unit images');

  if (!cart || cart.items.length === 0) {
    return {
      shop: null,
      items: [],
      subtotalPaise: 0,
      deliveryFeePaise: 0,
      totalPaise: 0,
    };
  }

  let subtotalPaise = 0;
  const hydratedItems = [];

  for (const item of cart.items) {
    const listing = item.listingId;
    if (!listing) continue;
    let unitPricePaise =
      listing.clearancePricePaise ?? listing.offerPricePaise ?? listing.sellingPricePaise;

    if (Array.isArray(listing.bulkTiers) && listing.bulkTiers.length > 0) {
      const matchingTiers = listing.bulkTiers
        .filter((t) => item.quantity >= t.minQuantity)
        .sort((a, b) => b.minQuantity - a.minQuantity);
      if (matchingTiers.length > 0 && matchingTiers[0].unitPricePaise < unitPricePaise) {
        unitPricePaise = matchingTiers[0].unitPricePaise;
      }
    }

    const acceptedOffer = await PriceOffer.findOne({
      customerId,
      listingId: listing._id,
      status: 'ACCEPTED',
      expiresAt: { $gt: new Date() },
      quantity: { $lte: item.quantity },
    }).sort({ agreedUnitPricePaise: 1 });

    if (acceptedOffer && acceptedOffer.agreedUnitPricePaise < unitPricePaise) {
      unitPricePaise = acceptedOffer.agreedUnitPricePaise;
    }

    const lineTotalPaise = unitPricePaise * item.quantity;
    subtotalPaise += lineTotalPaise;

    hydratedItems.push({
      itemId: item._id,
      listingId: listing._id,
      product: item.productId,
      quantity: item.quantity,
      unitPricePaise,
      lineTotalPaise,
      availableStock: listing.stockQuantity,
    });
  }

  const baseFee = cart.shopId?.deliveryConfig?.baseDeliveryFeePaise ?? 0;
  const freeAbove = cart.shopId?.deliveryConfig?.freeDeliveryAbovePaise ?? 0;
  const deliveryFeePaise =
    hydratedItems.length > 0 && !(freeAbove > 0 && subtotalPaise >= freeAbove) ? baseFee : 0;

  return {
    shop: cart.shopId,
    items: hydratedItems,
    subtotalPaise,
    deliveryFeePaise,
    totalPaise: subtotalPaise + deliveryFeePaise,
  };
}

export async function addCartItem(customerId, { listingId, quantity, replaceCart = false }) {
  const listing = await VendorListing.findById(listingId);
  if (!listing || listing.listingStatus !== 'ACTIVE') {
    throw new AppError('Product listing is unavailable', 404, 'LISTING_UNAVAILABLE');
  }
  if (listing.stockQuantity < quantity) {
    throw new AppError('Insufficient stock for requested quantity', 400, 'INSUFFICIENT_STOCK');
  }

  const shop = await Shop.findOne({ _id: listing.shopId, isDeleted: false });
  if (!shop || shop.verificationStatus !== SHOP_VERIFICATION_STATUS.APPROVED || !shop.isOpenNow) {
    throw new AppError('Shop is currently closed or unavailable', 400, 'SHOP_UNAVAILABLE');
  }

  let cart = await Cart.findOne({ customerId });
  if (!cart) {
    cart = new Cart({ customerId, shopId: shop._id, items: [] });
  }

  if (cart.shopId && !cart.shopId.equals(shop._id) && cart.items.length > 0) {
    if (!replaceCart) {
      throw new AppError(
        'Your cart contains items from another shop. Clear or replace cart to switch shops.',
        409,
        'DIFFERENT_SHOP_IN_CART'
      );
    }
    cart.items = [];
    cart.shopId = shop._id;
  }

  if (!cart.shopId) {
    cart.shopId = shop._id;
  }

  const existingItem = cart.items.find((i) => i.listingId.equals(listing._id));
  if (existingItem) {
    const newQty = existingItem.quantity + quantity;
    if (listing.stockQuantity < newQty) {
      throw new AppError('Insufficient stock for total cart quantity', 400, 'INSUFFICIENT_STOCK');
    }
    existingItem.quantity = newQty;
  } else {
    cart.items.push({
      listingId: listing._id,
      productId: listing.productId,
      quantity,
    });
  }

  await cart.save();
  return getHydratedCart(customerId);
}

export async function updateCartItemQuantity(customerId, itemId, quantity) {
  const cart = await Cart.findOne({ customerId });
  if (!cart) {
    throw new AppError('Cart not found', 404, 'CART_NOT_FOUND');
  }

  const item = cart.items.id(itemId);
  if (!item) {
    throw new AppError('Cart item not found', 404, 'CART_ITEM_NOT_FOUND');
  }

  if (quantity <= 0) {
    item.deleteOne();
  } else {
    const listing = await VendorListing.findById(item.listingId);
    if (!listing || listing.stockQuantity < quantity) {
      throw new AppError('Insufficient stock for requested quantity', 400, 'INSUFFICIENT_STOCK');
    }
    item.quantity = quantity;
  }

  if (cart.items.length === 0) {
    cart.shopId = null;
  }

  await cart.save();
  return getHydratedCart(customerId);
}

export async function removeCartItem(customerId, itemId) {
  return updateCartItemQuantity(customerId, itemId, 0);
}
