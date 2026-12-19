import crypto from 'crypto';
import { DELIVERY_MODES, ORDER_STATUS, USER_ROLES } from '@dukaango/shared-constants';
import { Address } from '../../models/Address.js';
import { Cart } from '../../models/Cart.js';
import { Delivery } from '../../models/Delivery.js';
import { Invoice } from '../../models/Invoice.js';
import { Order } from '../../models/Order.js';
import { Payment } from '../../models/Payment.js';
import { PriceOffer } from '../../models/PriceOffer.js';
import { Shop, SHOP_VERIFICATION_STATUS } from '../../models/Shop.js';
import { VendorListing } from '../../models/VendorListing.js';
import { AppError } from '../../utils/AppError.js';

const ALLOWED_TRANSITIONS = Object.freeze({
  [ORDER_STATUS.PLACED]: [ORDER_STATUS.ACCEPTED, ORDER_STATUS.REJECTED, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.ACCEPTED]: [ORDER_STATUS.PREPARING, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.PREPARING]: [ORDER_STATUS.READY, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.READY]: [ORDER_STATUS.PICKED_UP, ORDER_STATUS.OUT_FOR_DELIVERY],
  [ORDER_STATUS.PICKED_UP]: [ORDER_STATUS.OUT_FOR_DELIVERY],
  [ORDER_STATUS.OUT_FOR_DELIVERY]: [ORDER_STATUS.DELIVERED, ORDER_STATUS.DELIVERY_FAILED],
});

function haversineKm([lng1, lat1], [lng2, lat2]) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function generateInvoiceForOrder(order, shop, customer) {
  const existing = await Invoice.findOne({ orderId: order._id });
  if (existing) return existing;

  const invoiceNumber = `INV-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  return Invoice.create({
    invoiceNumber,
    orderId: order._id,
    shopId: shop._id,
    customerId: customer._id,
    sellerSnapshot: {
      shopName: shop.name,
      phone: shop.phone,
      address: `${shop.address.line1}, ${shop.address.city}, ${shop.address.state} - ${shop.address.pincode}`,
      isGstRegistered: shop.isGstRegistered,
      gstNumber: shop.gstNumber || '',
    },
    customerSnapshot: {
      name: customer.name,
      phone: customer.phone,
      deliveryAddress: `${order.deliveryAddress.line1}, ${order.deliveryAddress.city} - ${order.deliveryAddress.pincode}`,
    },
    items: order.items.map((i) => ({
      productName: i.productName,
      packageSize: i.packageSize,
      unit: i.unit,
      quantity: i.quantity,
      unitPricePaise: i.unitPricePaise,
      lineTotalPaise: i.lineTotalPaise,
    })),
    subtotalPaise: order.subtotalPaise,
    deliveryFeePaise: order.deliveryFeePaise,
    discountPaise: order.discountPaise,
    taxPaise: order.taxPaise,
    totalPaise: order.totalPaise,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
  });
}

export async function checkoutCart(customer, input) {
  if (input.idempotencyKey) {
    const existingOrder = await Order.findOne({
      customerId: customer._id,
      idempotencyKey: input.idempotencyKey,
    });
    if (existingOrder) {
      return { order: existingOrder, idempotentReplay: true };
    }
  }

  const cart = await Cart.findOne({ customerId: customer._id }).populate('items.productId');
  if (!cart || !cart.shopId || cart.items.length === 0) {
    throw new AppError('Your cart is empty', 400, 'EMPTY_CART');
  }

  const shop = await Shop.findOne({ _id: cart.shopId, isDeleted: false });
  if (!shop || shop.verificationStatus !== SHOP_VERIFICATION_STATUS.APPROVED) {
    throw new AppError('Shop is not available', 400, 'SHOP_UNAVAILABLE');
  }
  if (!shop.isOpenNow) {
    throw new AppError('Shop is currently closed', 400, 'SHOP_CLOSED');
  }

  const isStorePickup = input.deliveryMode === DELIVERY_MODES.STORE_PICKUP;
  let deliveryAddressSnapshot;

  if (isStorePickup) {
    deliveryAddressSnapshot = {
      label: 'Store Pickup',
      line1: shop.address.line1,
      line2: shop.address.line2 || '',
      landmark: shop.address.landmark || '',
      city: shop.address.city,
      state: shop.address.state,
      pincode: shop.address.pincode,
      coordinates: shop.location.coordinates,
    };
  } else {
    const address = await Address.findOne({ _id: input.addressId, userId: customer._id });
    if (!address) {
      throw new AppError('Delivery address not found', 404, 'ADDRESS_NOT_FOUND');
    }

    const distanceKm = haversineKm(shop.location.coordinates, address.location.coordinates);
    if (distanceKm > shop.deliveryRadiusKm) {
      throw new AppError(
        `Delivery address is ${distanceKm.toFixed(1)} km away, outside shop's ${shop.deliveryRadiusKm} km radius`,
        400,
        'OUTSIDE_DELIVERY_RADIUS'
      );
    }

    deliveryAddressSnapshot = {
      label: address.label,
      line1: address.line1,
      line2: address.line2,
      landmark: address.landmark,
      city: address.city,
      state: address.state,
      pincode: address.pincode,
      coordinates: address.location.coordinates,
    };
  }

  // Atomically reserve stock for each item; rollback on any failure
  const reserved = [];
  const orderItems = [];
  let subtotalPaise = 0;

  try {
    for (const cartItem of cart.items) {
      const updatedListing = await VendorListing.findOneAndUpdate(
        {
          _id: cartItem.listingId,
          shopId: shop._id,
          listingStatus: 'ACTIVE',
          stockQuantity: { $gte: cartItem.quantity },
        },
        {
          $inc: { stockQuantity: -cartItem.quantity },
          $set: { lastStockUpdatedAt: new Date() },
        },
        { new: true }
      );

      if (!updatedListing) {
        throw new AppError(
          `Insufficient stock or unavailable listing for ${cartItem.productId?.name || 'item'}`,
          400,
          'INSUFFICIENT_STOCK'
        );
      }

      // Trigger pre-save availability recalculation
      await updatedListing.save();
      reserved.push({ listingId: updatedListing._id, quantity: cartItem.quantity });

      let unitPricePaise =
        updatedListing.clearancePricePaise ??
        updatedListing.offerPricePaise ??
        updatedListing.sellingPricePaise;

      // Apply bulk tier discount if applicable
      if (Array.isArray(updatedListing.bulkTiers) && updatedListing.bulkTiers.length > 0) {
        const matchingTiers = updatedListing.bulkTiers
          .filter((t) => cartItem.quantity >= t.minQuantity)
          .sort((a, b) => b.minQuantity - a.minQuantity);
        if (matchingTiers.length > 0 && matchingTiers[0].unitPricePaise < unitPricePaise) {
          unitPricePaise = matchingTiers[0].unitPricePaise;
        }
      }

      // Apply accepted customer price offer if active & unexpired
      const acceptedOffer = await PriceOffer.findOne({
        customerId: customer._id,
        listingId: updatedListing._id,
        status: 'ACCEPTED',
        expiresAt: { $gt: new Date() },
        quantity: { $lte: cartItem.quantity },
      }).sort({ agreedUnitPricePaise: 1 });

      if (acceptedOffer && acceptedOffer.agreedUnitPricePaise < unitPricePaise) {
        unitPricePaise = acceptedOffer.agreedUnitPricePaise;
        acceptedOffer.status = 'USED';
        await acceptedOffer.save();
      }

      const lineTotalPaise = unitPricePaise * cartItem.quantity;
      subtotalPaise += lineTotalPaise;

      orderItems.push({
        listingId: updatedListing._id,
        productId: cartItem.productId._id,
        productName: cartItem.productId.name,
        brand: cartItem.productId.brand || '',
        variant: cartItem.productId.variant || '',
        packageSize: cartItem.productId.packageSize,
        unit: cartItem.productId.unit,
        quantity: cartItem.quantity,
        unitPricePaise,
        lineTotalPaise,
      });
    }
  } catch (err) {
    // Rollback any already-reserved stock
    for (const r of reserved) {
      const doc = await VendorListing.findByIdAndUpdate(
        r.listingId,
        { $inc: { stockQuantity: r.quantity } },
        { new: true }
      );
      if (doc) await doc.save();
    }
    throw err;
  }

  const baseFee = shop.deliveryConfig?.baseDeliveryFeePaise ?? 0;
  const freeAbove = shop.deliveryConfig?.freeDeliveryAbovePaise ?? 0;
  const deliveryFeePaise = isStorePickup
    ? 0
    : freeAbove > 0 && subtotalPaise >= freeAbove
      ? 0
      : baseFee;
  const totalPaise = subtotalPaise + deliveryFeePaise;

  const orderNumber = `DG-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

  const order = await Order.create({
    orderNumber,
    customerId: customer._id,
    shopId: shop._id,
    ...(input.idempotencyKey ? { idempotencyKey: input.idempotencyKey } : {}),
    items: orderItems,
    deliveryAddress: deliveryAddressSnapshot,
    deliveryMode: input.deliveryMode || DELIVERY_MODES.PLATFORM_DELIVERY,
    paymentMethod: input.paymentMethod,
    paymentStatus: input.paymentMethod === 'COD' ? 'PENDING' : 'PENDING',
    status: ORDER_STATUS.PLACED,
    subtotalPaise,
    deliveryFeePaise,
    totalPaise,
    statusHistory: [
      {
        status: ORDER_STATUS.PLACED,
        changedBy: customer._id,
        note: 'Order placed',
      },
    ],
  });

  await Payment.create({
    orderId: order._id,
    customerId: customer._id,
    method: input.paymentMethod,
    amountPaise: totalPaise,
    status: 'CREATED',
  });

  const deliveryOtp = String(crypto.randomInt(100000, 1000000));
  const delivery = await Delivery.create({
    orderId: order._id,
    shopId: shop._id,
    status: isStorePickup
      ? 'SELF_PICKUP'
      : input.deliveryMode === DELIVERY_MODES.SHOP_DELIVERY
        ? 'ASSIGNED'
        : 'AVAILABLE',
    deliveryOtp,
  });

  const invoice =
    input.paymentMethod === 'COD' ? await generateInvoiceForOrder(order, shop, customer) : null;

  // Clear cart
  cart.items = [];
  cart.shopId = null;
  await cart.save();

  return {
    order,
    deliveryId: delivery._id,
    ...(process.env.NODE_ENV !== 'production' ? { devDeliveryOtp: deliveryOtp } : {}),
    invoice,
    idempotentReplay: false,
  };
}

export async function listOrdersForUser(user, { shopId, status, page = 1, limit = 20 }) {
  const filter = {};
  if (user.role === USER_ROLES.CUSTOMER) {
    filter.customerId = user._id;
  } else if (user.role === USER_ROLES.VENDOR) {
    const ownedShops = await Shop.find({ ownerId: user._id, isDeleted: false }).select('_id');
    const ownedIds = ownedShops.map((s) => s._id);
    if (shopId) {
      if (!ownedIds.some((id) => id.equals(shopId))) {
        throw new AppError('You do not own this shop', 403, 'FORBIDDEN');
      }
      filter.shopId = shopId;
    } else {
      filter.shopId = { $in: ownedIds };
    }
  } else if (shopId) {
    filter.shopId = shopId;
  }

  if (status) filter.status = status;

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('shopId', 'name phone')
      .populate('customerId', 'name phone')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Order.countDocuments(filter),
  ]);

  return { orders, total, page, limit };
}

export async function getOrderById(orderId, user) {
  const order = await Order.findById(orderId)
    .populate('shopId', 'name ownerId phone address')
    .populate('customerId', 'name phone');

  if (!order) {
    throw new AppError('Order not found', 404, 'ORDER_NOT_FOUND');
  }

  const isCustomer = order.customerId._id.equals(user._id);
  const isShopOwner = order.shopId.ownerId && order.shopId.ownerId.equals(user._id);
  const isAdmin = user.role === USER_ROLES.ADMIN;

  if (!isCustomer && !isShopOwner && !isAdmin) {
    throw new AppError('You do not have access to this order', 403, 'FORBIDDEN');
  }

  return order;
}

export async function updateOrderStatus(orderId, user, { status, note = '' }) {
  const order = await Order.findById(orderId).populate('shopId', 'ownerId');
  if (!order) {
    throw new AppError('Order not found', 404, 'ORDER_NOT_FOUND');
  }

  const isCustomer = order.customerId.equals(user._id);
  const isShopOwner = order.shopId.ownerId && order.shopId.ownerId.equals(user._id);
  const isAdmin = user.role === USER_ROLES.ADMIN;

  if (!isCustomer && !isShopOwner && !isAdmin) {
    throw new AppError('You do not have permission to update this order', 403, 'FORBIDDEN');
  }

  // Customers can only cancel their own placed/accepted orders
  if (isCustomer && !isAdmin && !isShopOwner && status !== ORDER_STATUS.CANCELLED) {
    throw new AppError('Customers can only cancel orders', 403, 'FORBIDDEN');
  }

  const allowedNext = ALLOWED_TRANSITIONS[order.status] || [];
  if (!allowedNext.includes(status)) {
    throw new AppError(
      `Invalid status transition from ${order.status} to ${status}`,
      400,
      'INVALID_STATUS_TRANSITION'
    );
  }

  order.status = status;
  order.statusHistory.push({ status, changedBy: user._id, note });

  if ((status === ORDER_STATUS.CANCELLED || status === ORDER_STATUS.REJECTED) && !order.stockRestored) {
    for (const item of order.items) {
      const listing = await VendorListing.findByIdAndUpdate(
        item.listingId,
        { $inc: { stockQuantity: item.quantity } },
        { new: true }
      );
      if (listing) await listing.save();
    }
    order.stockRestored = true;
  }

  await order.save();
  return order;
}

export { generateInvoiceForOrder };
