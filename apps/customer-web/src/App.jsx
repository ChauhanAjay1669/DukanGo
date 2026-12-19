import React, { useEffect, useState } from 'react';
import {
  MapPin,
  Search,
  ShoppingCart,
  Store,
  Package,
  CheckCircle2,
  AlertCircle,
  LogOut,
  FileText,
  Star,
} from 'lucide-react';
import { api, formatRupees } from './lib/api';
import { useAuthStore } from './store/useAuthStore';

export default function App() {
  const { user, setAuth, clearAuth } = useAuthStore();
  const [tab, setTab] = useState('home'); // home | cart | orders | auth
  const [coords, setCoords] = useState({ lat: 22.7196, lng: 75.8577, label: 'Indore (MG Road)' });
  const [searchQuery, setSearchQuery] = useState('');
  const [categories, setCategories] = useState([]);
  const [nearbyShops, setNearbyShops] = useState([]);
  const [comparisonResults, setComparisonResults] = useState([]);
  const [cart, setCart] = useState({ items: [], subtotalPaise: 0, deliveryFeePaise: 0, totalPaise: 0 });
  const [orders, setOrders] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [deliveryMode, setDeliveryMode] = useState('PLATFORM_DELIVERY');
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [offers, setOffers] = useState([]);
  const [stockAlerts, setStockAlerts] = useState([]);
  const [selectedShopView, setSelectedShopView] = useState(null);
  const [selectedShopListings, setSelectedShopListings] = useState([]);
  const [reviewOrder, setReviewOrder] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [bargainListing, setBargainListing] = useState(null);
  const [bargainForm, setBargainForm] = useState({
    quantity: '1',
    proposedRupees: '',
    reason: 'BARGAIN',
    customerNote: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Auth form state
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ name: '', phone: '', password: '' });

  // Address form state
  const [newAddr, setNewAddr] = useState({
    label: 'Home',
    line1: '101 MG Road',
    city: 'Indore',
    state: 'Madhya Pradesh',
    pincode: '452001',
  });

  useEffect(() => {
    loadInitialData();
  }, [coords.lat, coords.lng, user?.id]);

  async function loadInitialData() {
    setLoading(true);
    setError('');
    try {
      const [catData, shopData] = await Promise.all([
        api.get('/categories'),
        api.get(`/shops/nearby?lat=${coords.lat}&lng=${coords.lng}&radiusKm=10`),
      ]);
      setCategories(catData.categories || []);
      setNearbyShops(shopData.shops || []);

      if (user) {
        const [cartData, orderData, addrData, offerData, alertData] = await Promise.all([
          api.get('/cart'),
          api.get('/orders'),
          api.get('/addresses'),
          api.get('/offers/my'),
          api.get('/stock-alerts/my'),
        ]);
        setCart(cartData.cart);
        setOrders(orderData.orders || []);
        setOffers(offerData.offers || []);
        setStockAlerts(alertData.alerts || []);
        const addrs = addrData.addresses || [];
        setAddresses(addrs);
        if (addrs.length > 0 && !selectedAddressId) {
          setSelectedAddressId(addrs[0]._id);
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSearch(e) {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setLoading(true);
    setError('');
    try {
      const data = await api.get(
        `/comparison/search?q=${encodeURIComponent(searchQuery)}&lat=${coords.lat}&lng=${coords.lng}&includeOutOfStock=true`
      );
      setComparisonResults(data.results || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleUseGps() {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
          label: `GPS (${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)})`,
        });
        setNotice('Location updated via GPS!');
      },
      () => setError('Location permission denied. Using default location.')
    );
  }

  async function handleOpenShop(shop) {
    setError('');
    try {
      const data = await api.get(`/shops/${shop._id}/products`);
      setSelectedShopView(shop);
      setSelectedShopListings(data.listings || []);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleNotifyRestock(listingId) {
    if (!user) {
      setTab('auth');
      return;
    }
    setError('');
    try {
      await api.post('/stock-alerts', { listingId });
      setNotice('Restock alert set! We will notify you when this shop restocks.');
      await loadInitialData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCancelOrder(orderId) {
    setError('');
    try {
      await api.patch(`/orders/${orderId}/status`, { status: 'CANCELLED', note: 'Cancelled by customer' });
      setNotice('Order cancelled and stock released.');
      await loadInitialData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSubmitReview(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/reviews', {
        orderId: reviewOrder._id,
        rating: Number(reviewForm.rating),
        comment: reviewForm.comment,
      });
      setReviewOrder(null);
      setNotice('Thank you for your review!');
      await loadInitialData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAddToCart(listingId) {
    if (!user) {
      setTab('auth');
      setNotice('Please login as a customer to add items to your cart.');
      return;
    }
    setError('');
    setNotice('');
    try {
      const data = await api.post('/cart/items', { listingId, quantity: 1 });
      setCart(data.cart);
      setNotice('Added to cart!');
    } catch (err) {
      if (err.code === 'DIFFERENT_SHOP_IN_CART') {
        if (window.confirm('Your cart has items from another shop. Replace cart with this shop?')) {
          const data = await api.post('/cart/items', { listingId, quantity: 1, replaceCart: true });
          setCart(data.cart);
          setNotice('Cart updated with new shop!');
        }
      } else {
        setError(err.message);
      }
    }
  }

  async function handleUpdateQty(itemId, qty) {
    try {
      const data = await api.patch(`/cart/items/${itemId}`, { quantity: qty });
      setCart(data.cart);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSaveAddress(e) {
    e.preventDefault();
    try {
      const data = await api.post('/addresses', {
        ...newAddr,
        latitude: coords.lat,
        longitude: coords.lng,
        isDefault: true,
      });
      setAddresses((prev) => [data.address, ...prev]);
      setSelectedAddressId(data.address._id);
      setNotice('Delivery address saved!');
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCheckout() {
    if (deliveryMode !== 'STORE_PICKUP' && !selectedAddressId) {
      setError('Please add or select a delivery address first.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await api.post('/checkout', {
        ...(deliveryMode !== 'STORE_PICKUP' ? { addressId: selectedAddressId } : {}),
        deliveryMode,
        paymentMethod,
        idempotencyKey: `web-${Date.now()}`,
      });
      setNotice('Order placed successfully!');
      await loadInitialData();
      setTab('orders');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmitBargain(e) {
    e.preventDefault();
    if (!user) {
      setTab('auth');
      return;
    }
    setError('');
    try {
      await api.post('/offers', {
        listingId: bargainListing.listingId,
        quantity: Number(bargainForm.quantity),
        proposedUnitPricePaise: Math.round(Number(bargainForm.proposedRupees) * 100),
        reason: bargainForm.reason,
        customerNote: bargainForm.customerNote,
      });
      setBargainListing(null);
      setNotice('Bargain offer sent to the shopkeeper!');
      await loadInitialData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAcceptCounter(offerId) {
    setError('');
    try {
      await api.patch(`/offers/${offerId}/accept-counter`);
      setNotice('Counter-offer accepted! Add the item to cart & checkout to use this price.');
      await loadInitialData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAuthSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      const data =
        authMode === 'login'
          ? await api.post('/auth/login', {
              identifier: authForm.phone,
              password: authForm.password,
            })
          : await api.post('/auth/register', {
              name: authForm.name,
              phone: authForm.phone,
              password: authForm.password,
              role: 'CUSTOMER',
            });
      setAuth(data);
      setTab('home');
      setNotice(`Welcome, ${data.user.name}!`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#182230]">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-[#14213D] text-white shadow-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setTab('home')}>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF8A00] font-bold text-white">
              DG
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight">DukaanGo</h1>
              <p className="text-xs text-slate-300">Har Dukaan, Ab Online!</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleUseGps}
            className="flex items-center gap-2 rounded-lg bg-white/10 px-3 py-1.5 text-sm hover:bg-white/20"
            title="Update location via GPS"
          >
            <MapPin className="h-4 w-4 text-[#FF8A00]" />
            <span>{coords.label}</span>
          </button>

          <nav className="flex items-center gap-2">
            <button
              onClick={() => setTab('home')}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium ${tab === 'home' ? 'bg-[#FF8A00] text-white' : 'hover:bg-white/10'}`}
            >
              Compare & Shop
            </button>
            <button
              onClick={() => setTab('cart')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium ${tab === 'cart' ? 'bg-[#FF8A00] text-white' : 'hover:bg-white/10'}`}
            >
              <ShoppingCart className="h-4 w-4" />
              Cart ({cart.items?.reduce((s, i) => s + i.quantity, 0) || 0})
            </button>
            {user ? (
              <>
                <button
                  onClick={() => setTab('orders')}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium ${tab === 'orders' ? 'bg-[#FF8A00] text-white' : 'hover:bg-white/10'}`}
                >
                  Orders ({orders.length})
                </button>
                <button
                  onClick={clearAuth}
                  className="flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm text-slate-200 hover:bg-white/10"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <button
                onClick={() => setTab('auth')}
                className="rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-[#14213D]"
              >
                Login
              </button>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-[#D64545]/30 bg-red-50 px-4 py-3 text-sm text-[#D64545]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>

          </div>
        )}
        {notice && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-[#16865C]/30 bg-emerald-50 px-4 py-3 text-sm text-[#16865C]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{notice}</span>

          </div>
        )}

        {tab === 'home' && (
          <div className="space-y-8">
            {/* Hero Search */}
            <section className="rounded-2xl bg-white p-6 shadow-sm border border-slate-200">
              <h2 className="text-2xl font-bold text-[#14213D]">
                Compare Prices Across Nearby Independent Shops
              </h2>
              <p className="mt-1 text-sm text-[#697586]">
                Search groceries & daily essentials, compare real-time prices & delivery fees, and order from your trusted local dukaan.
              </p>
              <form onSubmit={handleSearch} className="mt-4 flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-3 h-5 w-5 text-[#697586]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search e.g. Amul Taaza Milk, Atta, Rice..."
                    className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-4 text-sm focus:border-[#FF8A00] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-xl bg-[#FF8A00] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#e67c00] disabled:opacity-60"
                >
                  {loading ? 'Searching...' : 'Compare Prices'}
                </button>
              </form>
            </section>

            {/* Price Comparison Results */}
            {comparisonResults.length > 0 && (
              <section className="space-y-4">
                <h3 className="text-lg font-bold text-[#14213D]">Price Comparison Results</h3>
                {comparisonResults.map(({ product, offers }) => (
                  <div
                    key={product._id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div>
                        <span className="text-xs font-semibold uppercase tracking-wide text-[#FF8A00]">
                          {product.brand || 'Local'}
                        </span>
                        <h4 className="text-lg font-bold">
                          {product.name} — {product.packageSize} {product.unit}
                        </h4>
                      </div>
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-[#697586]">
                        Available in {offers.length} nearby shop{offers.length > 1 ? 's' : ''}
                      </span>
                    </div>

                    <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                      {offers.map((offer, idx) => (
                        <div
                          key={offer.listingId}
                          className={`flex flex-col justify-between rounded-xl border p-4 ${
                            idx === 0
                              ? 'border-[#16865C] bg-emerald-50/40'
                              : 'border-slate-200 bg-white'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-[#14213D]">{offer.shopName}</span>
                              {idx === 0 && (
                                <span className="rounded-full bg-[#16865C] px-2 py-0.5 text-[11px] font-semibold text-white">
                                  Lowest Payable
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-xs text-[#697586]">
                              {offer.distanceKm} km away · Stock: {offer.stockQuantity}
                            </p>
                            <div className="mt-3 space-y-1 text-sm">
                              <div className="flex justify-between">
                                <span className="text-[#697586]">Item Price</span>
                                <span className="font-semibold">
                                  {formatRupees(offer.effectivePricePaise)}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-[#697586]">Delivery Fee</span>
                                <span>
                                  {offer.deliveryFeePaise === 0
                                    ? 'FREE'
                                    : formatRupees(offer.deliveryFeePaise)}
                                </span>
                              </div>
                              <div className="flex justify-between border-t border-slate-200 pt-1 font-bold text-[#14213D]">
                                <span>Final Payable</span>
                                <span>{formatRupees(offer.finalPayablePaise)}</span>
                              </div>
                            </div>
                          </div>
                          {offer.stockQuantity > 0 ? (
                            <>
                              <button
                                onClick={() => handleAddToCart(offer.listingId)}
                                className="mt-4 w-full rounded-lg bg-[#14213D] py-2 text-xs font-semibold text-white hover:bg-[#1e3159]"
                              >
                                Add from {offer.shopName}
                              </button>
                              <button
                                onClick={() => {
                                  setBargainListing(offer);
                                  setBargainForm({
                                    quantity: '1',
                                    proposedRupees: String(
                                      Math.max(1, Math.floor(offer.effectivePricePaise / 100) - 2)
                                    ),
                                    reason: offer.expiryDate ? 'NEAR_EXPIRY' : 'BARGAIN',
                                    customerNote: '',
                                  });
                                }}
                                className="mt-2 w-full rounded-lg border border-[#FF8A00] py-1.5 text-xs font-semibold text-[#FF8A00] hover:bg-orange-50"
                              >
                                Make an Offer / Bargain
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() => handleNotifyRestock(offer.listingId)}
                              className="mt-4 w-full rounded-lg border border-slate-300 bg-slate-50 py-2 text-xs font-semibold text-[#14213D] hover:bg-slate-100"
                            >
                              Out of Stock — Notify Me
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </section>
            )}

            {bargainListing && (
              <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/40 p-4">
                <form
                  onSubmit={handleSubmitBargain}
                  className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-3"
                >
                  <h3 className="text-lg font-bold text-[#14213D]">
                    Make an Offer — {bargainListing.shopName}
                  </h3>
                  <p className="text-xs text-[#697586]">
                    Current price: {formatRupees(bargainListing.effectivePricePaise)} · Stock:{' '}
                    {bargainListing.stockQuantity}
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="number"
                      min="1"
                      max={bargainListing.stockQuantity}
                      value={bargainForm.quantity}
                      onChange={(e) => setBargainForm({ ...bargainForm, quantity: e.target.value })}
                      placeholder="Qty"
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      required
                    />
                    <input
                      type="number"
                      step="0.01"
                      value={bargainForm.proposedRupees}
                      onChange={(e) =>
                        setBargainForm({ ...bargainForm, proposedRupees: e.target.value })
                      }
                      placeholder="Offer ₹ / unit"
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      required
                    />
                  </div>
                  <select
                    value={bargainForm.reason}
                    onChange={(e) => setBargainForm({ ...bargainForm, reason: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="BARGAIN">Regular Bargain</option>
                    <option value="BULK_PURCHASE">Bulk Purchase Discount</option>
                    <option value="NEAR_EXPIRY">Older / Near-Expiry Stock</option>
                  </select>
                  <input
                    value={bargainForm.customerNote}
                    onChange={(e) =>
                      setBargainForm({ ...bargainForm, customerNote: e.target.value })
                    }
                    placeholder="Optional note to shopkeeper"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <div className="flex gap-2 pt-2">
                    <button
                      type="submit"
                      className="flex-1 rounded-xl bg-[#FF8A00] py-2 text-sm font-bold text-white"
                    >
                      Send Offer
                    </button>
                    <button
                      type="button"
                      onClick={() => setBargainListing(null)}
                      className="rounded-xl border border-slate-300 px-4 py-2 text-sm"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Categories */}
            {categories.length > 0 && (
              <section>
                <h3 className="mb-3 text-lg font-bold text-[#14213D]">Categories</h3>
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => (
                    <span
                      key={cat._id}
                      className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-[#182230]"
                    >
                      {cat.name}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {/* Nearby Shops */}
            <section>
              <h3 className="mb-3 text-lg font-bold text-[#14213D]">
                Nearby Approved Shops ({nearbyShops.length})
              </h3>
              {nearbyShops.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-[#697586]">
                  No approved shops found delivering to {coords.label} yet.
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {nearbyShops.map((shop) => (
                    <div
                      key={shop._id}
                      onClick={() => handleOpenShop(shop)}
                      className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-[#FF8A00]"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          <Store className="h-5 w-5 text-[#FF8A00]" />
                          <h4 className="font-bold text-[#14213D]">{shop.name}</h4>
                        </div>
                        <span className="flex items-center gap-1 text-xs font-semibold text-amber-600">
                          <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                          {shop.ratingAverage || 'New'}
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-[#697586]">
                        {shop.address?.line1}, {shop.address?.city} · {shop.distanceKm} km away
                      </p>
                      <div className="mt-3 flex items-center justify-between text-xs">
                        <span className={shop.isOpenNow ? 'text-[#16865C] font-semibold' : 'text-[#D64545]'}>
                          {shop.isOpenNow ? 'Open Now' : 'Closed'}
                        </span>
                        <span className="text-[#697586]">
                          Delivers within {shop.deliveryRadiusKm} km
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

          </div>
        )}

        {tab === 'cart' && (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-xl font-bold text-[#14213D]">Your Cart</h2>
              {cart.items?.length === 0 ? (
                <p className="mt-4 text-sm text-[#697586]">Your cart is empty. Search a product to compare prices and add items.</p>
              ) : (
                <div className="mt-4 space-y-4">
                  <p className="text-sm font-semibold text-[#FF8A00]">
                    Ordering from: {cart.shop?.name}
                  </p>
                  {cart.items.map((item) => (
                    <div
                      key={item.itemId}
                      className="flex items-center justify-between border-b border-slate-100 pb-3"
                    >
                      <div>
                        <p className="font-semibold">{item.product?.name}</p>
                        <p className="text-xs text-[#697586]">
                          {item.product?.packageSize} {item.product?.unit} ·{' '}
                          {formatRupees(item.unitPricePaise)} each
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => handleUpdateQty(item.itemId, item.quantity - 1)}
                          className="h-7 w-7 rounded-lg border border-slate-300 text-sm font-bold"
                        >
                          -
                        </button>
                        <span className="text-sm font-semibold">{item.quantity}</span>
                        <button
                          onClick={() => handleUpdateQty(item.itemId, item.quantity + 1)}
                          className="h-7 w-7 rounded-lg border border-slate-300 text-sm font-bold"
                        >
                          +
                        </button>
                        <span className="w-20 text-right font-bold">
                          {formatRupees(item.lineTotalPaise)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="font-bold text-[#14213D]">Delivery Address</h3>
                {addresses.length > 0 ? (
                  <select
                    value={selectedAddressId}
                    onChange={(e) => setSelectedAddressId(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-slate-300 p-2 text-sm"
                  >
                    {addresses.map((a) => (
                      <option key={a._id} value={a._id}>
                        {a.label}: {a.line1}, {a.city}
                      </option>
                    ))}
                  </select>
                ) : (
                  <form onSubmit={handleSaveAddress} className="mt-3 space-y-2">
                    <input
                      value={newAddr.line1}
                      onChange={(e) => setNewAddr({ ...newAddr, line1: e.target.value })}
                      placeholder="Address line 1"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      required
                    />
                    <input
                      value={newAddr.pincode}
                      onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value })}
                      placeholder="6-digit Pincode"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      required
                    />
                    <button
                      type="submit"
                      className="w-full rounded-lg bg-slate-800 py-2 text-xs font-semibold text-white"
                    >
                      Save Delivery Address
                    </button>
                  </form>
                )}

                <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#697586]">Subtotal</span>
                    <span>{formatRupees(cart.subtotalPaise)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#697586]">Delivery Fee</span>
                    <span>{formatRupees(cart.deliveryFeePaise)}</span>
                  </div>
                  <div className="flex justify-between text-base font-bold text-[#14213D]">
                    <span>Total Payable</span>
                    <span>{formatRupees(cart.totalPaise)}</span>
                  </div>
                </div>

                <div className="mt-4">
                  <label className="text-xs font-semibold text-[#697586]">Fulfillment Mode</label>
                  <select
                    value={deliveryMode}
                    onChange={(e) => setDeliveryMode(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 p-2 text-sm"
                  >
                    <option value="PLATFORM_DELIVERY">Home Delivery</option>
                    <option value="STORE_PICKUP">Store Pickup — Reserve Shelf Stock (₹0 Fee)</option>
                  </select>
                </div>

                <div className="mt-4">
                  <label className="text-xs font-semibold text-[#697586]">Payment Method</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 p-2 text-sm"
                  >
                    <option value="COD">Cash on Delivery (COD)</option>
                    <option value="RAZORPAY">Online Payment (Razorpay / UPI)</option>
                  </select>
                </div>

                <button
                  onClick={handleCheckout}
                  disabled={loading || cart.items?.length === 0}
                  className="mt-5 w-full rounded-xl bg-[#FF8A00] py-3 text-sm font-bold text-white hover:bg-[#e67c00] disabled:opacity-50"
                >
                  Place Order
                </button>
              </div>
            </div>

          </div>
        )}

        {tab === 'orders' && (
          <div className="space-y-6">
            {offers.length > 0 && (
              <div className="space-y-3">
                <h2 className="text-xl font-bold text-[#14213D]">My Price Offers (Bargains)</h2>
                {offers.map((o) => (
                  <div
                    key={o._id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm"
                  >
                    <div>
                      <p className="font-bold">
                        {o.productId?.name} ({o.quantity} units) — {o.shopId?.name}
                      </p>
                      <p className="text-xs text-[#697586]">
                        Proposed: {formatRupees(o.proposedUnitPricePaise)} · Status:{' '}
                        <strong>{o.status}</strong>
                        {o.counterUnitPricePaise
                          ? ` · Counter: ${formatRupees(o.counterUnitPricePaise)}`
                          : ''}
                      </p>
                    </div>
                    {o.status === 'COUNTERED' && (
                      <button
                        onClick={() => handleAcceptCounter(o._id)}
                        className="rounded-lg bg-[#16865C] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Accept Counter ({formatRupees(o.counterUnitPricePaise)})
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            <h2 className="text-xl font-bold text-[#14213D]">My Orders</h2>
            {orders.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-[#697586]">
                No orders placed yet.
              </div>
            ) : (
              orders.map((order) => (
                <div
                  key={order._id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-[#14213D]">{order.orderNumber}</p>
                      <p className="text-xs text-[#697586]">
                        Shop: {order.shopId?.name} · Payment: {order.paymentMethod} ({order.paymentStatus})
                      </p>
                    </div>
                    <span className="rounded-full bg-[#14213D]/10 px-3 py-1 text-xs font-bold text-[#14213D]">
                      {order.status}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-sm">
                    <span>{order.items.length} item(s)</span>
                    <div className="flex items-center gap-3">
                      {(order.status === 'PLACED' || order.status === 'ACCEPTED') && (
                        <button
                          onClick={() => handleCancelOrder(order._id)}
                          className="rounded-lg border border-[#D64545] px-2.5 py-1 text-xs font-semibold text-[#D64545]"
                        >
                          Cancel Order
                        </button>
                      )}
                      {order.status === 'DELIVERED' && (
                        <button
                          onClick={() => setReviewOrder(order)}
                          className="rounded-lg bg-[#FF8A00] px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          Rate Shop
                        </button>
                      )}
                      <span className="font-bold">{formatRupees(order.totalPaise)}</span>
                    </div>
                  </div>
                </div>
              ))
            )}

            {stockAlerts.length > 0 && (
              <div className="space-y-2 pt-4">
                <h3 className="text-lg font-bold text-[#14213D]">Restock Alerts</h3>
                {stockAlerts.map((a) => (
                  <div
                    key={a._id}
                    className="flex items-center justify-between rounded-xl border bg-white p-3 text-sm"
                  >
                    <span>
                      {a.productId?.name} at {a.shopId?.name}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        a.status === 'NOTIFIED'
                          ? 'bg-emerald-100 text-[#16865C]'
                          : 'bg-slate-100 text-[#697586]'
                      }`}
                    >
                      {a.status === 'NOTIFIED' ? 'Back in Stock!' : 'Waiting for Restock'}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {reviewOrder && (
              <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/40 p-4">
                <form
                  onSubmit={handleSubmitReview}
                  className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-3"
                >
                  <h3 className="text-lg font-bold text-[#14213D]">
                    Rate {reviewOrder.shopId?.name}
                  </h3>
                  <select
                    value={reviewForm.rating}
                    onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    {[5, 4, 3, 2, 1].map((r) => (
                      <option key={r} value={r}>
                        {r} Star{r > 1 ? 's' : ''}
                      </option>
                    ))}
                  </select>
                  <textarea
                    value={reviewForm.comment}
                    onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                    placeholder="Share your experience..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    rows={3}
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="flex-1 rounded-xl bg-[#FF8A00] py-2 text-sm font-bold text-white"
                    >
                      Submit Review
                    </button>
                    <button
                      type="button"
                      onClick={() => setReviewOrder(null)}
                      className="rounded-xl border px-4 py-2 text-sm"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}

        {tab === 'auth' && (
          <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-[#14213D]">
              {authMode === 'login' ? 'Customer Login' : 'Create Customer Account'}
            </h2>
            <form onSubmit={handleAuthSubmit} className="mt-4 space-y-3">
              {authMode === 'register' && (
                <input
                  value={authForm.name}
                  onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                  placeholder="Full Name"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  required
                />
              )}
              <input
                value={authForm.phone}
                onChange={(e) => setAuthForm({ ...authForm, phone: e.target.value })}
                placeholder="10-digit Mobile Number"
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                required
              />
              <input
                type="password"
                value={authForm.password}
                onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                placeholder="Password (min 8 chars)"
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                required
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-[#FF8A00] py-2.5 text-sm font-bold text-white"
              >
                {authMode === 'login' ? 'Login' : 'Register'}
              </button>
            </form>
            <button
              onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
              className="mt-4 w-full text-center text-xs font-medium text-[#14213D] underline"
            >
              {authMode === 'login'
                ? 'New to DukaanGo? Register here'
                : 'Already have an account? Login'}
            </button>
          </div>
        )}

        {/* Shop Shelf Browser Modal */}
        {selectedShopView && (
          <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/40 p-4">
            <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <div>
                  <h3 className="text-lg font-bold text-[#14213D]">{selectedShopView.name}</h3>
                  <p className="text-xs text-[#697586]">
                    {selectedShopView.address?.line1} · Live Shelf Inventory
                  </p>
                </div>
                <button
                  onClick={() => setSelectedShopView(null)}
                  className="rounded-lg border px-3 py-1 text-xs font-semibold"
                >
                  Close
                </button>
              </div>
              {selectedShopListings.length === 0 ? (
                <p className="text-sm text-[#697586]">No products listed in this shop yet.</p>
              ) : (
                <div className="space-y-2">
                  {selectedShopListings.map((l) => (
                    <div
                      key={l._id}
                      className="flex items-center justify-between rounded-xl border border-slate-100 p-3 text-sm"
                    >
                      <div>
                        <p className="font-semibold">
                          {l.productId?.name} ({l.productId?.packageSize} {l.productId?.unit})
                        </p>
                        <p className="text-xs text-[#697586]">
                          {formatRupees(l.clearancePricePaise ?? l.offerPricePaise ?? l.sellingPricePaise)} · Stock: {l.stockQuantity}
                        </p>
                      </div>
                      {l.stockQuantity > 0 ? (
                        <button
                          onClick={() => handleAddToCart(l._id)}
                          className="rounded-lg bg-[#14213D] px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          Add
                        </button>
                      ) : (
                        <button
                          onClick={() => handleNotifyRestock(l._id)}
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold"
                        >
                          Notify Me
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
