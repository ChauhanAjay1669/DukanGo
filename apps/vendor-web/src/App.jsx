import React, { useEffect, useState } from 'react';
import {
  Barcode,
  Package,
  ShoppingBag,
  Store,
  PlusCircle,
  CheckCircle2,
  AlertCircle,
  LogOut,
} from 'lucide-react';
import { api, formatRupees } from './lib/api';
import { useVendorAuth } from './store/useVendorAuth';

export default function App() {
  const { user, setAuth, clearAuth } = useVendorAuth();
  const [tab, setTab] = useState('dashboard'); // dashboard | scanner | inventory | orders
  const [shops, setShops] = useState([]);
  const [selectedShopId, setSelectedShopId] = useState('');
  const [categories, setCategories] = useState([]);
  const [listings, setListings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [offers, setOffers] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Auth state
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ name: '', phone: '', password: '' });

  // Shop creation state
  const [shopForm, setShopForm] = useState({
    name: '',
    phone: '',
    line1: '',
    city: 'Indore',
    state: 'Madhya Pradesh',
    pincode: '452001',
    deliveryRadiusKm: 3,
  });

  // Barcode scan state
  const [barcodeInput, setBarcodeInput] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [newProductForm, setNewProductForm] = useState({
    name: '',
    brand: '',
    categoryId: '',
    variant: '',
    packageSize: '500',
    unit: 'ml',
  });
  const [listingForm, setListingForm] = useState({
    sellingPriceRupees: '',
    mrpRupees: '',
    stockQuantity: '20',
  });

  useEffect(() => {
    if (user) loadVendorData();
  }, [user?.id, selectedShopId]);

  async function loadVendorData() {
    setError('');
    try {
      const [shopData, catData] = await Promise.all([
        api.get('/shops/my-shops'),
        api.get('/categories'),
      ]);
      const myShops = shopData.shops || [];
      setShops(myShops);
      setCategories(catData.categories || []);
      if (catData.categories?.length > 0 && !newProductForm.categoryId) {
        setNewProductForm((p) => ({ ...p, categoryId: catData.categories[0]._id }));
      }

      const activeId = selectedShopId || myShops[0]?._id || '';
      if (activeId && activeId !== selectedShopId) {
        setSelectedShopId(activeId);
      }

      if (activeId) {
        const [invData, ordData, offerData] = await Promise.all([
          api.get(`/vendor-listings/my-shop?shopId=${activeId}`),
          api.get(`/orders?shopId=${activeId}`),
          api.get(`/offers/shop/${activeId}`),
        ]);
        setListings(invData.listings || []);
        setOrders(ordData.orders || []);
        setOffers(offerData.offers || []);
      }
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
              role: 'VENDOR',
            });
      setAuth(data);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateShop(e) {
    e.preventDefault();
    setError('');
    try {
      const data = await api.post('/shops', {
        name: shopForm.name,
        phone: shopForm.phone || user.phone,
        categories: ['grocery', 'dairy'],
        address: {
          line1: shopForm.line1,
          city: shopForm.city,
          state: shopForm.state,
          pincode: shopForm.pincode,
        },
        location: { latitude: 22.7196, longitude: 75.8577 },
        deliveryRadiusKm: Number(shopForm.deliveryRadiusKm),
      });
      setNotice('Shop registered! Awaiting Admin approval.');
      setSelectedShopId(data.shop._id);
      await loadVendorData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleBarcodeLookup(e) {
    e.preventDefault();
    if (!barcodeInput.trim() || !selectedShopId) return;
    setError('');
    setNotice('');
    try {
      const data = await api.get(
        `/barcodes/${encodeURIComponent(barcodeInput.trim())}/lookup?shopId=${selectedShopId}`
      );
      setScanResult(data);
      if (data.existingListing) {
        setListingForm({
          sellingPriceRupees: String(data.existingListing.sellingPricePaise / 100),
          mrpRupees: data.existingListing.mrpPaise ? String(data.existingListing.mrpPaise / 100) : '',
          stockQuantity: String(data.existingListing.stockQuantity),
        });
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleRegisterAndList(e) {
    e.preventDefault();
    setError('');
    try {
      let productId = scanResult?.product?._id;
      if (!productId) {
        const reg = await api.post('/barcodes/register', {
          barcode: scanResult.barcode,
          shopId: selectedShopId,
          ...newProductForm,
        });
        productId = reg.product._id;
      }

      if (scanResult?.existingListing) {
        await api.patch(`/vendor-listings/${scanResult.existingListing._id}`, {
          sellingPricePaise: Math.round(Number(listingForm.sellingPriceRupees) * 100),
          mrpPaise: listingForm.mrpRupees ? Math.round(Number(listingForm.mrpRupees) * 100) : null,
          stockQuantity: Number(listingForm.stockQuantity),
        });
        setNotice('Existing listing price & stock updated!');
      } else {
        await api.post('/vendor-listings', {
          shopId: selectedShopId,
          productId,
          sellingPricePaise: Math.round(Number(listingForm.sellingPriceRupees) * 100),
          mrpPaise: listingForm.mrpRupees ? Math.round(Number(listingForm.mrpRupees) * 100) : null,
          stockQuantity: Number(listingForm.stockQuantity),
        });
        setNotice('Product listed in your shop!');
      }

      setBarcodeInput('');
      setScanResult(null);
      await loadVendorData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleOrderStatus(orderId, status) {
    setError('');
    try {
      await api.patch(`/orders/${orderId}/status`, { status });
      setNotice(`Order marked ${status}`);
      await loadVendorData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleRespondOffer(offerId, action, counterRupees) {
    setError('');
    try {
      await api.patch(`/offers/${offerId}/respond`, {
        action,
        ...(action === 'COUNTER'
          ? { counterUnitPricePaise: Math.round(Number(counterRupees) * 100) }
          : {}),
      });
      setNotice(`Offer ${action.toLowerCase()}ed!`);
      await loadVendorData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggleShopOpen(shop) {
    setError('');
    try {
      await api.patch(`/shops/${shop._id}`, { isOpenNow: !shop.isOpenNow });
      setNotice(`Shop is now ${!shop.isOpenNow ? 'OPEN' : 'CLOSED'}`);
      await loadVendorData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleQuickStockUpdate(listing) {
    const nextStock = window.prompt(
      `Update stock quantity for ${listing.productId?.name}:`,
      String(listing.stockQuantity)
    );
    if (nextStock === null) return;
    setError('');
    try {
      await api.patch(`/vendor-listings/${listing._id}/stock`, {
        stockQuantity: Number(nextStock),
      });
      setNotice('Stock updated!');
      await loadVendorData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleQuickPriceUpdate(listing) {
    const nextPrice = window.prompt(
      `Update selling price (₹) for ${listing.productId?.name}:`,
      String(listing.sellingPricePaise / 100)
    );
    if (nextPrice === null) return;
    setError('');
    try {
      await api.patch(`/vendor-listings/${listing._id}/price`, {
        sellingPricePaise: Math.round(Number(nextPrice) * 100),
      });
      setNotice('Price updated!');
      await loadVendorData();
    } catch (err) {
      setError(err.message);
    }
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] p-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF8A00] font-bold text-white">
              DG
            </div>
            <div>
              <h1 className="text-lg font-bold text-[#14213D]">DukaanGo Vendor</h1>
              <p className="text-xs text-[#697586]">Har Dukaan, Ab Online!</p>
            </div>
          </div>
          {error && <p className="mb-3 text-sm text-[#D64545]">{error}</p>}
          <form onSubmit={handleAuthSubmit} className="space-y-3">
            {authMode === 'register' && (
              <input
                value={authForm.name}
                onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                placeholder="Shopkeeper Name"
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
              placeholder="Password"
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              required
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-[#14213D] py-2.5 text-sm font-bold text-white"
            >
              {authMode === 'login' ? 'Login to Shop Dashboard' : 'Register as Shopkeeper'}
            </button>
          </form>
          <button
            onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
            className="mt-4 w-full text-center text-xs text-[#14213D] underline"
          >
            {authMode === 'login' ? 'New Shopkeeper? Register' : 'Already registered? Login'}
          </button>
        </div>
      </div>
    );
  }

  const activeShop = shops.find((s) => s._id === selectedShopId);

  return (
    <div className="min-h-screen bg-[#F7F8FA]">
      <header className="bg-[#14213D] text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <Store className="h-6 w-6 text-[#FF8A00]" />
            <div>
              <h1 className="font-bold">DukaanGo Shopkeeper</h1>
              <p className="text-xs text-slate-300">{activeShop?.name || 'Setup your shop'}</p>
            </div>
          </div>

          <nav className="flex flex-wrap items-center gap-2">
            {[
              ['dashboard', 'Dashboard'],
              ['scanner', 'Barcode Scan'],
              ['inventory', `Inventory (${listings.length})`],
              ['orders', `Orders (${orders.length})`],
              ['offers', `Bargains (${offers.filter((o) => o.status === 'PENDING').length})`],
            ].map(([key, label]) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium ${tab === key ? 'bg-[#FF8A00] text-white' : 'hover:bg-white/10'}`}
              >
                {label}
              </button>
            ))}
            <button onClick={clearAuth} className="rounded-lg p-2 hover:bg-white/10">
              <LogOut className="h-4 w-4" />
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 space-y-6">
        {error && (
          <div className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-[#D64545]">
            <AlertCircle className="h-4 w-4" />
            <span>{error}</span>
          </div>
        )}
        {notice && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-[#16865C]">
            <CheckCircle2 className="h-4 w-4" />
            <span>{notice}</span>
          </div>
        )}

        {shops.length === 0 ? (
          <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-bold text-[#14213D]">Register Your Shop</h2>
            <form onSubmit={handleCreateShop} className="mt-4 space-y-3">
              <input
                value={shopForm.name}
                onChange={(e) => setShopForm({ ...shopForm, name: e.target.value })}
                placeholder="Shop Name (e.g. Gupta Kirana Store)"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                required
              />
              <input
                value={shopForm.line1}
                onChange={(e) => setShopForm({ ...shopForm, line1: e.target.value })}
                placeholder="Shop Address"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                required
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  value={shopForm.city}
                  onChange={(e) => setShopForm({ ...shopForm, city: e.target.value })}
                  placeholder="City"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  required
                />
                <input
                  value={shopForm.pincode}
                  onChange={(e) => setShopForm({ ...shopForm, pincode: e.target.value })}
                  placeholder="6-digit Pincode"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  required
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-[#FF8A00] py-2.5 text-sm font-bold text-white"
              >
                Submit Shop for Approval
              </button>
            </form>
          </div>
        ) : (
          <>
            {tab === 'dashboard' && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="text-xs text-[#697586]">Verification & Shop Status</p>
                  <p className="mt-1 text-xl font-bold text-[#14213D]">
                    {activeShop?.verificationStatus}
                  </p>
                  {activeShop && (
                    <button
                      onClick={() => handleToggleShopOpen(activeShop)}
                      className={`mt-2 rounded-lg px-3 py-1 text-xs font-semibold text-white ${
                        activeShop.isOpenNow ? 'bg-[#16865C]' : 'bg-[#D64545]'
                      }`}
                    >
                      {activeShop.isOpenNow ? 'Shop OPEN (Click to Close)' : 'Shop CLOSED (Click to Open)'}
                    </button>
                  )}
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="text-xs text-[#697586]">Listed Products</p>
                  <p className="mt-1 text-xl font-bold text-[#14213D]">{listings.length}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="text-xs text-[#697586]">Low Stock Items</p>
                  <p className="mt-1 text-xl font-bold text-[#FF8A00]">
                    {listings.filter((l) => l.availability === 'LOW_STOCK').length}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="text-xs text-[#697586]">Total Orders</p>
                  <p className="mt-1 text-xl font-bold text-[#16865C]">{orders.length}</p>
                </div>
              </div>
            )}

            {tab === 'scanner' && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
                <div className="flex items-center gap-2">
                  <Barcode className="h-6 w-6 text-[#FF8A00]" />
                  <h2 className="text-lg font-bold text-[#14213D]">
                    Smart Barcode Scanner (USB / Keyboard / Manual)
                  </h2>
                </div>
                <form onSubmit={handleBarcodeLookup} className="flex gap-3">
                  <input
                    value={barcodeInput}
                    onChange={(e) => setBarcodeInput(e.target.value)}
                    placeholder="Scan or enter barcode (e.g. 8901262010016)"
                    className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[#14213D] px-6 py-2.5 text-sm font-semibold text-white"
                  >
                    Lookup
                  </button>
                </form>

                {scanResult && (
                  <form onSubmit={handleRegisterAndList} className="space-y-4 border-t pt-4">
                    <div className="rounded-xl bg-slate-50 p-4 text-sm">
                      <p className="font-bold text-[#14213D]">
                        Status: {scanResult.status} ({scanResult.barcode})
                      </p>
                      {scanResult.product ? (
                        <p className="mt-1 text-[#16865C]">
                          Found: {scanResult.product.name} — {scanResult.product.packageSize}{' '}
                          {scanResult.product.unit} ({scanResult.product.brand})
                        </p>
                      ) : (
                        <p className="mt-1 text-[#697586]">
                          New product! Enter canonical details once so other shops can reuse it too.
                        </p>
                      )}
                    </div>

                    {!scanResult.product && (
                      <div className="grid gap-3 sm:grid-cols-3">
                        <input
                          value={newProductForm.name}
                          onChange={(e) =>
                            setNewProductForm({ ...newProductForm, name: e.target.value })
                          }
                          placeholder="Product Name"
                          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                          required
                        />
                        <input
                          value={newProductForm.brand}
                          onChange={(e) =>
                            setNewProductForm({ ...newProductForm, brand: e.target.value })
                          }
                          placeholder="Brand (e.g. Amul)"
                          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        />
                        <select
                          value={newProductForm.categoryId}
                          onChange={(e) =>
                            setNewProductForm({ ...newProductForm, categoryId: e.target.value })
                          }
                          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        >
                          {categories.map((c) => (
                            <option key={c._id} value={c._id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                        <input
                          value={newProductForm.variant}
                          onChange={(e) =>
                            setNewProductForm({ ...newProductForm, variant: e.target.value })
                          }
                          placeholder="Variant (e.g. Taaza)"
                          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        />
                        <input
                          value={newProductForm.packageSize}
                          onChange={(e) =>
                            setNewProductForm({ ...newProductForm, packageSize: e.target.value })
                          }
                          placeholder="Package Size (e.g. 500)"
                          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                          required
                        />
                        <select
                          value={newProductForm.unit}
                          onChange={(e) =>
                            setNewProductForm({ ...newProductForm, unit: e.target.value })
                          }
                          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        >
                          {['ml', 'litre', 'gram', 'kg', 'piece', 'packet', 'dozen', 'bundle'].map(
                            (u) => (
                              <option key={u} value={u}>
                                {u}
                              </option>
                            )
                          )}
                        </select>
                      </div>
                    )}

                    <div className="grid gap-3 sm:grid-cols-3">
                      <input
                        type="number"
                        step="0.01"
                        value={listingForm.sellingPriceRupees}
                        onChange={(e) =>
                          setListingForm({ ...listingForm, sellingPriceRupees: e.target.value })
                        }
                        placeholder="Selling Price (₹)"
                        className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        required
                      />
                      <input
                        type="number"
                        step="0.01"
                        value={listingForm.mrpRupees}
                        onChange={(e) =>
                          setListingForm({ ...listingForm, mrpRupees: e.target.value })
                        }
                        placeholder="MRP (₹ optional)"
                        className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                      <input
                        type="number"
                        value={listingForm.stockQuantity}
                        onChange={(e) =>
                          setListingForm({ ...listingForm, stockQuantity: e.target.value })
                        }
                        placeholder="Stock Quantity"
                        className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      className="rounded-xl bg-[#FF8A00] px-6 py-2.5 text-sm font-bold text-white"
                    >
                      {scanResult.existingListing ? 'Update Price & Stock' : 'Save to My Shop'}
                    </button>
                  </form>
                )}
              </div>
            )}

            {tab === 'inventory' && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="mb-4 text-lg font-bold text-[#14213D]">Shop Inventory</h2>
                {listings.length === 0 ? (
                  <p className="text-sm text-[#697586]">No products listed yet. Use Barcode Scan to add products.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b text-xs text-[#697586]">
                        <tr>
                          <th className="py-2">Product</th>
                          <th className="py-2">Price</th>
                          <th className="py-2">Stock</th>
                          <th className="py-2">Status</th>
                          <th className="py-2">Quick Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {listings.map((l) => (
                          <tr key={l._id} className="border-b border-slate-100">
                            <td className="py-3 font-medium">
                              {l.productId?.name} ({l.productId?.packageSize} {l.productId?.unit})
                            </td>
                            <td className="py-3">{formatRupees(l.sellingPricePaise)}</td>
                            <td className="py-3">{l.stockQuantity}</td>
                            <td className="py-3 text-xs font-semibold">{l.availability}</td>
                            <td className="py-3 flex gap-2">
                              <button
                                onClick={() => handleQuickPriceUpdate(l)}
                                className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold hover:bg-slate-50"
                              >
                                Edit Price
                              </button>
                              <button
                                onClick={() => handleQuickStockUpdate(l)}
                                className="rounded-lg bg-[#14213D] px-2.5 py-1 text-xs font-semibold text-white"
                              >
                                Update Stock
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {tab === 'offers' && (
              <div className="space-y-3">
                <h2 className="text-lg font-bold text-[#14213D]">Customer Price Offers (Bargains)</h2>
                {offers.length === 0 ? (
                  <p className="text-sm text-[#697586]">No bargain offers yet.</p>
                ) : (
                  offers.map((offer) => (
                    <div
                      key={offer._id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5"
                    >
                      <div>
                        <p className="font-bold">
                          {offer.productId?.name} ({offer.quantity} units) — {offer.reason}
                        </p>
                        <p className="text-xs text-[#697586]">
                          Customer: {offer.customerId?.name} · Original:{' '}
                          {formatRupees(offer.originalUnitPricePaise)} · Proposed:{' '}
                          <strong>{formatRupees(offer.proposedUnitPricePaise)}</strong> · Status:{' '}
                          <strong>{offer.status}</strong>
                        </p>
                      </div>
                      {offer.status === 'PENDING' && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleRespondOffer(offer._id, 'ACCEPT')}
                            className="rounded-lg bg-[#16865C] px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => {
                              const val = window.prompt(
                                'Enter counter price per unit (₹):',
                                String(Math.round((offer.originalUnitPricePaise + offer.proposedUnitPricePaise) / 200))
                              );
                              if (val) handleRespondOffer(offer._id, 'COUNTER', val);
                            }}
                            className="rounded-lg bg-[#FF8A00] px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            Counter
                          </button>
                          <button
                            onClick={() => handleRespondOffer(offer._id, 'REJECT')}
                            className="rounded-lg bg-[#D64545] px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'orders' && (
              <div className="space-y-3">
                <h2 className="text-lg font-bold text-[#14213D]">Incoming Orders</h2>
                {orders.map((order) => (
                  <div
                    key={order._id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5"
                  >
                    <div>
                      <p className="font-bold">{order.orderNumber}</p>
                      <p className="text-xs text-[#697586]">
                        Customer: {order.customerId?.name} · Total: {formatRupees(order.totalPaise)} ·{' '}
                        Status: <strong>{order.status}</strong>
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {order.status === 'PLACED' && (
                        <>
                          <button
                            onClick={() => handleOrderStatus(order._id, 'ACCEPTED')}
                            className="rounded-lg bg-[#16865C] px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => handleOrderStatus(order._id, 'REJECTED')}
                            className="rounded-lg bg-[#D64545] px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {order.status === 'ACCEPTED' && (
                        <button
                          onClick={() => handleOrderStatus(order._id, 'PREPARING')}
                          className="rounded-lg bg-[#14213D] px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          Mark Preparing
                        </button>
                      )}
                      {order.status === 'PREPARING' && (
                        <button
                          onClick={() => handleOrderStatus(order._id, 'READY')}
                          className="rounded-lg bg-[#FF8A00] px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          Mark Ready for Pickup
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
