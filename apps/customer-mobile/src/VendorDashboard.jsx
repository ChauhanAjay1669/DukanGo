import React, { useEffect, useState } from 'react';
import {
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';

function formatRupees(paise) {
  return `₹${(Number(paise || 0) / 100).toFixed(2).replace(/\.00$/, '')}`;
}

const STATUS_COLORS = {
  APPROVED: { bg: '#E6F4EE', fg: '#16865C' },
  PENDING: { bg: '#FFF4E5', fg: '#B86200' },
  REJECTED: { bg: '#FDECEC', fg: '#D64545' },
  IN_STOCK: { bg: '#E6F4EE', fg: '#16865C' },
  LOW_STOCK: { bg: '#FFF4E5', fg: '#B86200' },
  OUT_OF_STOCK: { bg: '#FDECEC', fg: '#D64545' },
  PLACED: { bg: '#EEF2FF', fg: '#14213D' },
  ACCEPTED: { bg: '#E6F4EE', fg: '#16865C' },
  PREPARING: { bg: '#FFF4E5', fg: '#B86200' },
  READY: { bg: '#E6F4EE', fg: '#16865C' },
  DELIVERED: { bg: '#E6F4EE', fg: '#16865C' },
  COUNTERED: { bg: '#EEF2FF', fg: '#3B5BDB' },
};

function StatusPill({ status }) {
  const c = STATUS_COLORS[status] || { bg: '#F1F5F9', fg: '#475569' };
  return (
    <View style={[styles.pill, { backgroundColor: c.bg }]}>
      <Text style={[styles.pillText, { color: c.fg }]}>{status.replace(/_/g, ' ')}</Text>
    </View>
  );
}

export default function VendorDashboard({ api, user, onLogout }) {
  const [tab, setTab] = useState('dashboard'); // dashboard | barcode | inventory | orders | bargains
  const [shops, setShops] = useState([]);
  const [activeShopId, setActiveShopId] = useState('');
  const [categories, setCategories] = useState([]);
  const [listings, setListings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [offers, setOffers] = useState([]);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Camera barcode scanner state
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraOpen, setCameraOpen] = useState(false);
  const [scanLock, setScanLock] = useState(false);

  // Forms
  const [shopForm, setShopForm] = useState({ name: '', line1: '', city: 'Indore', pincode: '452001' });
  const [barcode, setBarcode] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [prodForm, setProdForm] = useState({ name: '', brand: '', variant: '', packageSize: '500', unit: 'ml', categoryId: '' });
  const [priceForm, setPriceForm] = useState({ sellingRupees: '', stock: '20' });
  const [counterMap, setCounterMap] = useState({});
  const [stockFilter, setStockFilter] = useState('ALL'); // ALL | LOW_STOCK | OUT_OF_STOCK

  useEffect(() => {
    loadData();
  }, [activeShopId]);

  async function loadData() {
    setError('');
    try {
      const [sData, cData] = await Promise.all([api.get('/shops/my-shops'), api.get('/categories')]);
      const myShops = sData.shops || [];
      setShops(myShops);
      setCategories(cData.categories || []);

      const id = activeShopId || myShops[0]?._id || '';
      if (id && id !== activeShopId) setActiveShopId(id);

      if (id) {
        const [inv, ord, off] = await Promise.all([
          api.get(`/vendor-listings/my-shop?shopId=${id}`),
          api.get(`/orders?shopId=${id}`),
          api.get(`/offers/shop/${id}`),
        ]);
        setListings(inv.listings || []);
        setOrders(ord.orders || []);
        setOffers(off.offers || []);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function openCameraScanner() {
    setError('');
    if (!permission?.granted) {
      const res = await requestPermission();
      if (!res.granted) {
        setError('Camera permission is required to scan barcodes. You can also enter the barcode manually.');
        return;
      }
    }
    setScanLock(false);
    setCameraOpen(true);
  }

  async function handleBarcodeScanned({ data }) {
    if (scanLock || !data) return;
    setScanLock(true);
    setCameraOpen(false);
    setBarcode(String(data));
    await lookupCode(String(data));
  }

  async function lookupCode(code) {
    if (!code.trim() || !activeShopId) return;
    setError('');
    setNotice('');
    try {
      const data = await api.get(`/barcodes/${encodeURIComponent(code.trim())}/lookup?shopId=${activeShopId}`);
      setScanResult(data);
      if (data.existingListing) {
        setPriceForm({
          sellingRupees: String(data.existingListing.sellingPricePaise / 100),
          stock: String(data.existingListing.stockQuantity),
        });
      }
      setNotice(`Barcode scanned: ${data.barcode}`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateShop() {
    setError('');
    try {
      const res = await api.post('/shops', {
        name: shopForm.name.trim(),
        phone: user.phone,
        categories: ['grocery', 'dairy'],
        address: {
          line1: shopForm.line1.trim(),
          city: shopForm.city.trim(),
          state: 'MP',
          pincode: shopForm.pincode.trim(),
        },
        location: { latitude: 22.7196, longitude: 75.8577 },
        deliveryRadiusKm: 4,
      });
      setActiveShopId(res.shop._id);
      setNotice('Shop registered! Waiting for Admin approval.');
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggleOpen(shop) {
    setError('');
    try {
      await api.patch(`/shops/${shop._id}`, { isOpenNow: !shop.isOpenNow });
      setNotice(`Shop is now ${!shop.isOpenNow ? 'OPEN' : 'CLOSED'}`);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSaveProduct() {
    setError('');
    try {
      let productId = scanResult?.product?._id;
      let categoryId = prodForm.categoryId || categories[0]?._id;
      if (!productId && !categoryId) {
        const freshCats = await api.get('/categories');
        const list = freshCats.categories || [];
        setCategories(list);
        categoryId = list[0]?._id;
      }
      if (!productId) {
        if (!categoryId) {
          setError('No category found. Please ask Admin to create a category first.');
          return;
        }
        const reg = await api.post('/barcodes/register', {
          barcode: scanResult.barcode,
          shopId: activeShopId,
          ...prodForm,
          categoryId,
        });
        productId = reg.product._id;
      }

      if (scanResult?.existingListing) {
        await api.patch(`/vendor-listings/${scanResult.existingListing._id}`, {
          sellingPricePaise: Math.round(Number(priceForm.sellingRupees) * 100),
          stockQuantity: Number(priceForm.stock),
        });
        setNotice('Product price & stock updated!');
      } else {
        await api.post('/vendor-listings', {
          shopId: activeShopId,
          productId,
          sellingPricePaise: Math.round(Number(priceForm.sellingRupees) * 100),
          stockQuantity: Number(priceForm.stock),
        });
        setNotice('Product added to your live shop shelf!');
      }
      setBarcode('');
      setScanResult(null);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleOrderStatus(orderId, status) {
    setError('');
    try {
      await api.patch(`/orders/${orderId}/status`, { status });
      setNotice(`Order marked ${status}`);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleOfferAction(offerId, action) {
    setError('');
    try {
      await api.patch(`/offers/${offerId}/respond`, {
        action,
        ...(action === 'COUNTER'
          ? { counterUnitPricePaise: Math.round(Number(counterMap[offerId]) * 100) }
          : {}),
      });
      setNotice(`Offer ${action.toLowerCase()}ed!`);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAdjustStock(listing, delta) {
    const next = Math.max(0, listing.stockQuantity + delta);
    try {
      await api.patch(`/vendor-listings/${listing._id}/stock`, { stockQuantity: next });
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  const activeShop = shops.find((s) => s._id === activeShopId);
  const pendingOrders = orders.filter((o) => o.status === 'PLACED').length;
  const pendingOffers = offers.filter((o) => o.status === 'PENDING').length;
  const lowStockCount = listings.filter((l) => l.availability === 'LOW_STOCK').length;
  const totalSalesPaise = orders
    .filter((o) => !['CANCELLED', 'REJECTED'].includes(o.status))
    .reduce((sum, o) => sum + (o.totalPaise || 0), 0);

  const filteredListings = listings.filter((l) => {
    if (stockFilter === 'ALL') return true;
    return l.availability === stockFilter;
  });

  return (
    <View style={styles.root}>
      {/* Studio Navy Header */}
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoText}>DG</Text>
          </View>
          <View>
            <Text style={styles.title}>{activeShop?.name || 'DukaanGo Vendor'}</Text>
            <Text style={styles.subtitle}>Shopkeeper Control Center</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.logoutChip} onPress={onLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {error ? (
          <View style={styles.alertError}>
            <Text style={styles.alertErrorText}>{error}</Text>
          </View>
        ) : null}
        {notice ? (
          <View style={styles.alertOk}>
            <Text style={styles.alertOkText}>{notice}</Text>
          </View>
        ) : null}

        {shops.length === 0 ? (
          <View style={styles.heroCard}>
            <Text style={styles.heroTitle}>Open Your Digital Dukaan</Text>
            <Text style={styles.heroSub}>Register your shop once and reach nearby customers instantly.</Text>
            <View style={{ gap: 10, marginTop: 12 }}>
              <TextInput style={styles.input} placeholder="Shop Name (e.g. Gupta Kirana Store)" value={shopForm.name} onChangeText={(v) => setShopForm({ ...shopForm, name: v })} />
              <TextInput style={styles.input} placeholder="Street Address" value={shopForm.line1} onChangeText={(v) => setShopForm({ ...shopForm, line1: v })} />
              <View style={styles.rowGap}>
                <TextInput style={[styles.input, { flex: 1 }]} placeholder="City" value={shopForm.city} onChangeText={(v) => setShopForm({ ...shopForm, city: v })} />
                <TextInput style={[styles.input, { flex: 1 }]} placeholder="Pincode" keyboardType="number-pad" value={shopForm.pincode} onChangeText={(v) => setShopForm({ ...shopForm, pincode: v })} />
              </View>
              <TouchableOpacity style={styles.accentBtn} onPress={handleCreateShop}>
                <Text style={styles.btnText}>Submit Shop for Approval</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <>
            {tab === 'dashboard' && (
              <View style={{ gap: 14 }}>
                {/* First-Time Admin Approval Banner */}
                {activeShop?.verificationStatus === 'PENDING' && (
                  <View style={styles.pendingBanner}>
                    <Text style={styles.pendingTitle}>Waiting for First-Time Admin Approval</Text>
                    <Text style={styles.pendingSub}>
                      Your shop is submitted and pending Admin review. You cannot go live or publish products until Admin approves it.
                    </Text>
                    <TouchableOpacity style={styles.primaryBtn} onPress={loadData}>
                      <Text style={styles.btnText}>Refresh Approval Status</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {activeShop?.verificationStatus === 'REJECTED' && (
                  <View style={styles.alertError}>
                    <Text style={styles.alertErrorText}>
                      Shop Rejected by Admin{activeShop.rejectionReason ? `: ${activeShop.rejectionReason}` : '.'}
                    </Text>
                  </View>
                )}

                {/* Shop Live Status Card */}
                <View style={styles.heroBanner}>
                  <View style={styles.rowBetween}>
                    <View>
                      <Text style={styles.bannerLabel}>SHOP STATUS</Text>
                      <Text style={styles.bannerTitle}>
                        {activeShop?.verificationStatus !== 'APPROVED'
                          ? 'Awaiting Approval'
                          : activeShop?.isOpenNow
                            ? 'Open for Orders'
                            : 'Currently Closed'}
                      </Text>
                    </View>
                    <StatusPill status={activeShop?.verificationStatus || 'PENDING'} />
                  </View>
                  {activeShop?.verificationStatus === 'APPROVED' && (
                    <TouchableOpacity
                      style={[styles.toggleBtn, { backgroundColor: activeShop?.isOpenNow ? '#16865C' : '#D64545' }]}
                      onPress={() => handleToggleOpen(activeShop)}
                    >
                      <Text style={styles.btnText}>
                        {activeShop?.isOpenNow ? '● Live — Tap to Close Shop' : '○ Closed — Tap to Open Shop'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>

                {/* KPI Grid */}
                <View style={styles.kpiGrid}>
                  <View style={styles.kpiCard}>
                    <Text style={styles.kpiLabel}>Total Sales</Text>
                    <Text style={[styles.kpiValue, { color: '#16865C' }]}>{formatRupees(totalSalesPaise)}</Text>
                  </View>
                  <View style={styles.kpiCard}>
                    <Text style={styles.kpiLabel}>New Orders</Text>
                    <Text style={[styles.kpiValue, { color: '#14213D' }]}>{pendingOrders}</Text>
                  </View>
                  <View style={styles.kpiCard}>
                    <Text style={styles.kpiLabel}>Low Stock</Text>
                    <Text style={[styles.kpiValue, { color: '#FF8A00' }]}>{lowStockCount}</Text>
                  </View>
                  <View style={styles.kpiCard}>
                    <Text style={styles.kpiLabel}>Bargain Offers</Text>
                    <Text style={[styles.kpiValue, { color: '#3B5BDB' }]}>{pendingOffers}</Text>
                  </View>
                </View>

                {/* Quick Actions */}
                <View style={styles.card}>
                  <Text style={styles.sectionTitle}>Quick Actions</Text>
                  <View style={styles.rowGap}>
                    <TouchableOpacity style={[styles.accentBtn, { flex: 1 }]} onPress={() => setTab('barcode')}>
                      <Text style={styles.btnText}>Scan Barcode</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.primaryBtn, { flex: 1 }]} onPress={() => setTab('inventory')}>
                      <Text style={styles.btnText}>Manage Stock</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}

            {tab === 'barcode' && (
              <View style={{ gap: 14 }}>
                {activeShop?.verificationStatus !== 'APPROVED' && (
                  <View style={styles.pendingBanner}>
                    <Text style={styles.pendingTitle}>Shop Approval Required</Text>
                    <Text style={styles.pendingSub}>
                      Once Admin approves your shop, you can scan barcodes and list products live.
                    </Text>
                  </View>
                )}
                {/* Camera Hero Card */}
                <View style={styles.scannerHero}>
                  <View style={styles.scanFrameIcon}>
                    <Text style={styles.scanFrameText}>[ |||| ]</Text>
                  </View>
                  <Text style={styles.scannerHeroTitle}>Smart Barcode Scanner</Text>
                  <Text style={styles.scannerHeroSub}>
                    Point your camera at any EAN-13, UPC, or Code-128 barcode to instantly load product details.
                  </Text>
                  <TouchableOpacity style={styles.accentBtn} onPress={openCameraScanner}>
                    <Text style={styles.btnText}>Open Camera Scanner</Text>
                  </TouchableOpacity>
                </View>

                {/* Manual Entry Fallback */}
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>Or Enter Barcode Manually</Text>
                  <View style={styles.rowGap}>
                    <TextInput
                      style={[styles.input, { flex: 1 }]}
                      placeholder="e.g. 8901262010016"
                      value={barcode}
                      onChangeText={setBarcode}
                    />
                    <TouchableOpacity style={styles.primaryBtn} onPress={() => lookupCode(barcode)}>
                      <Text style={styles.btnText}>Lookup</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {scanResult && (
                  <View style={styles.card}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.cardTitle}>Scanned: {scanResult.barcode}</Text>
                      <StatusPill status={scanResult.status === 'PRODUCT_FOUND' ? 'APPROVED' : 'PENDING'} />
                    </View>
                    {scanResult.product ? (
                      <View style={styles.foundBox}>
                        <Text style={styles.foundTitle}>{scanResult.product.name}</Text>
                        <Text style={styles.muted}>
                          {scanResult.product.brand} · {scanResult.product.packageSize} {scanResult.product.unit}
                        </Text>
                      </View>
                    ) : (
                      <View style={{ gap: 8 }}>
                        <Text style={styles.muted}>New product! Register it once for all shops:</Text>
                        <TextInput style={styles.input} placeholder="Product Name" value={prodForm.name} onChangeText={(v) => setProdForm({ ...prodForm, name: v })} />
                        <TextInput style={styles.input} placeholder="Brand (e.g. Amul)" value={prodForm.brand} onChangeText={(v) => setProdForm({ ...prodForm, brand: v })} />
                        <View style={styles.rowGap}>
                          <TextInput style={[styles.input, { flex: 1 }]} placeholder="Size (e.g. 500)" value={prodForm.packageSize} onChangeText={(v) => setProdForm({ ...prodForm, packageSize: v })} />
                          <TextInput style={[styles.input, { flex: 1 }]} placeholder="Unit (ml/kg/piece)" value={prodForm.unit} onChangeText={(v) => setProdForm({ ...prodForm, unit: v })} />
                        </View>
                        {categories.length > 0 && (
                          <View style={{ gap: 6 }}>
                            <Text style={styles.muted}>Select Category:</Text>
                            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                              {categories.map((cat) => {
                                const selected = (prodForm.categoryId || categories[0]?._id) === cat._id;
                                return (
                                  <TouchableOpacity
                                    key={cat._id}
                                    style={[styles.chip, selected && styles.chipActive]}
                                    onPress={() => setProdForm({ ...prodForm, categoryId: cat._id })}
                                  >
                                    <Text style={[styles.chipText, selected && styles.chipTextActive]}>
                                      {cat.name}
                                    </Text>
                                  </TouchableOpacity>
                                );
                              })}
                            </View>
                          </View>
                        )}
                      </View>
                    )}

                    <View style={styles.rowGap}>
                      <TextInput style={[styles.input, { flex: 1 }]} placeholder="Selling Price (₹)" keyboardType="numeric" value={priceForm.sellingRupees} onChangeText={(v) => setPriceForm({ ...priceForm, sellingRupees: v })} />
                      <TextInput style={[styles.input, { flex: 1 }]} placeholder="Shelf Stock" keyboardType="numeric" value={priceForm.stock} onChangeText={(v) => setPriceForm({ ...priceForm, stock: v })} />
                    </View>
                    <TouchableOpacity style={styles.accentBtn} onPress={handleSaveProduct}>
                      <Text style={styles.btnText}>
                        {scanResult.existingListing ? 'Update Price & Stock' : 'Save to Live Shelf'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}

            {tab === 'inventory' && (
              <View style={{ gap: 12 }}>
                {/* Filter Chips */}
                <View style={styles.rowGap}>
                  {[
                    ['ALL', `All (${listings.length})`],
                    ['LOW_STOCK', `Low (${lowStockCount})`],
                    ['OUT_OF_STOCK', 'Out of Stock'],
                  ].map(([key, label]) => (
                    <TouchableOpacity
                      key={key}
                      style={[styles.chip, stockFilter === key && styles.chipActive]}
                      onPress={() => setStockFilter(key)}
                    >
                      <Text style={[styles.chipText, stockFilter === key && styles.chipTextActive]}>
                        {label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {filteredListings.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Text style={styles.emptyTitle}>No products here</Text>
                    <Text style={styles.muted}>Scan a barcode to add items to your shop shelf.</Text>
                  </View>
                ) : (
                  filteredListings.map((l) => (
                    <View key={l._id} style={styles.card}>
                      <View style={styles.rowBetween}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.cardTitle}>{l.productId?.name}</Text>
                          <Text style={styles.muted}>
                            {l.productId?.brand || 'Local'} · {l.productId?.packageSize} {l.productId?.unit}
                          </Text>
                        </View>
                        <StatusPill status={l.availability} />
                      </View>
                      <View style={styles.rowBetween}>
                        <Text style={styles.priceBig}>{formatRupees(l.sellingPricePaise)}</Text>
                        <View style={styles.qtyRow}>
                          <TouchableOpacity style={styles.qtyBtn} onPress={() => handleAdjustStock(l, -1)}>
                            <Text style={styles.qtyBtnText}>-</Text>
                          </TouchableOpacity>
                          <Text style={styles.qtyText}>{l.stockQuantity} in stock</Text>
                          <TouchableOpacity style={[styles.qtyBtn, { backgroundColor: '#14213D' }]} onPress={() => handleAdjustStock(l, 5)}>
                            <Text style={[styles.qtyBtnText, { color: '#FFFFFF' }]}>+5</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  ))
                )}
              </View>
            )}

            {tab === 'orders' && (
              <View style={{ gap: 12 }}>
                {orders.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Text style={styles.emptyTitle}>No incoming orders yet</Text>
                    <Text style={styles.muted}>Keep your shop OPEN so nearby customers can order.</Text>
                  </View>
                ) : (
                  orders.map((o) => (
                    <View key={o._id} style={styles.card}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.cardTitle}>{o.orderNumber}</Text>
                        <StatusPill status={o.status} />
                      </View>
                      <Text style={styles.muted}>
                        {o.customerId?.name} · {o.items?.length || 0} item(s) · {o.deliveryMode?.replace('_', ' ')}
                      </Text>
                      <View style={styles.rowBetween}>
                        <Text style={styles.priceBig}>{formatRupees(o.totalPaise)}</Text>
                        <Text style={styles.muted}>{o.paymentMethod}</Text>
                      </View>
                      <View style={styles.rowGap}>
                        {o.status === 'PLACED' && (
                          <>
                            <TouchableOpacity style={[styles.successBtn, { flex: 1 }]} onPress={() => handleOrderStatus(o._id, 'ACCEPTED')}>
                              <Text style={styles.btnText}>Accept Order</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.dangerBtn, { flex: 1 }]} onPress={() => handleOrderStatus(o._id, 'REJECTED')}>
                              <Text style={styles.btnText}>Reject</Text>
                            </TouchableOpacity>
                          </>
                        )}
                        {o.status === 'ACCEPTED' && (
                          <TouchableOpacity style={[styles.primaryBtn, { flex: 1 }]} onPress={() => handleOrderStatus(o._id, 'PREPARING')}>
                            <Text style={styles.btnText}>Start Preparing</Text>
                          </TouchableOpacity>
                        )}
                        {o.status === 'PREPARING' && (
                          <TouchableOpacity style={[styles.accentBtn, { flex: 1 }]} onPress={() => handleOrderStatus(o._id, 'READY')}>
                            <Text style={styles.btnText}>Mark Ready for Pickup</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  ))
                )}
              </View>
            )}

            {tab === 'bargains' && (
              <View style={{ gap: 12 }}>
                {offers.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Text style={styles.emptyTitle}>No bargain offers yet</Text>
                    <Text style={styles.muted}>Customer bulk & near-expiry offers will appear here.</Text>
                  </View>
                ) : (
                  offers.map((of) => (
                    <View key={of._id} style={styles.card}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.cardTitle}>
                          {of.productId?.name} × {of.quantity}
                        </Text>
                        <StatusPill status={of.status} />
                      </View>
                      <Text style={styles.muted}>
                        {of.customerId?.name} · {of.reason?.replace('_', ' ')}
                      </Text>
                      <View style={styles.offerCompareRow}>
                        <View style={styles.offerBox}>
                          <Text style={styles.muted}>Your Price</Text>
                          <Text style={styles.offerAmt}>{formatRupees(of.originalUnitPricePaise)}</Text>
                        </View>
                        <View style={[styles.offerBox, { backgroundColor: '#FFF4E5' }]}>
                          <Text style={styles.muted}>Customer Offer</Text>
                          <Text style={[styles.offerAmt, { color: '#B86200' }]}>
                            {formatRupees(of.proposedUnitPricePaise)}
                          </Text>
                        </View>
                      </View>
                      {of.status === 'PENDING' && (
                        <>
                          <TextInput
                            style={styles.input}
                            placeholder="Counter price ₹ / unit (optional)"
                            keyboardType="numeric"
                            value={counterMap[of._id] || ''}
                            onChangeText={(v) => setCounterMap({ ...counterMap, [of._id]: v })}
                          />
                          <View style={styles.rowGap}>
                            <TouchableOpacity style={[styles.successBtn, { flex: 1 }]} onPress={() => handleOfferAction(of._id, 'ACCEPT')}>
                              <Text style={styles.btnText}>Accept</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.accentBtn, { flex: 1 }]} onPress={() => handleOfferAction(of._id, 'COUNTER')}>
                              <Text style={styles.btnText}>Counter</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.dangerBtn, { flex: 1 }]} onPress={() => handleOfferAction(of._id, 'REJECT')}>
                              <Text style={styles.btnText}>Reject</Text>
                            </TouchableOpacity>
                          </View>
                        </>
                      )}
                    </View>
                  ))
                )}
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* Live Camera Barcode Scanner Modal */}
      <Modal visible={cameraOpen} animationType="slide">
        <View style={styles.cameraContainer}>
          <CameraView
            style={styles.camera}
            facing="back"
            barcodeScannerSettings={{
              barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128'],
            }}
            onBarcodeScanned={handleBarcodeScanned}
          />
          <View style={styles.cameraOverlay}>
            <Text style={styles.cameraHint}>Align product barcode inside the frame</Text>
            <View style={styles.reticle} />
            <TouchableOpacity style={styles.cameraCloseBtn} onPress={() => setCameraOpen(false)}>
              <Text style={styles.btnText}>Close Camera</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modern Bottom Tab Bar */}
      <View style={styles.tabBar}>
        {[
          ['dashboard', 'Home'],
          ['barcode', 'Scan'],
          ['inventory', 'Stock'],
          ['orders', pendingOrders > 0 ? `Orders (${pendingOrders})` : 'Orders'],
          ['bargains', pendingOffers > 0 ? `Offers (${pendingOffers})` : 'Offers'],
        ].map(([k, label]) => (
          <TouchableOpacity key={k} style={styles.tabBtn} onPress={() => setTab(k)}>
            <View style={[styles.tabDot, tab === k && styles.tabDotActive]} />
            <Text style={[styles.tabText, tab === k && styles.tabActive]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const TOP_PAD = Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 10 : 14;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F4F6FA' },
  header: { backgroundColor: '#14213D', paddingTop: TOP_PAD, paddingHorizontal: 16, paddingBottom: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoBadge: { width: 38, height: 38, borderRadius: 11, backgroundColor: '#FF8A00', justifyContent: 'center', alignItems: 'center' },
  logoText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
  title: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
  subtitle: { color: '#B6C2D9', fontSize: 11 },
  logoutChip: { backgroundColor: 'rgba(255,255,255,0.14)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  logoutText: { color: '#FF8A00', fontWeight: '700', fontSize: 12 },
  body: { padding: 14, gap: 12, paddingBottom: 26 },
  alertError: { backgroundColor: '#FDECEC', borderRadius: 10, padding: 10, borderWidth: 1, borderColor: '#F5C2C2' },
  alertErrorText: { color: '#D64545', fontWeight: '600', fontSize: 13 },
  alertOk: { backgroundColor: '#E6F4EE', borderRadius: 10, padding: 10, borderWidth: 1, borderColor: '#B5E0CE' },
  alertOkText: { color: '#16865C', fontWeight: '600', fontSize: 13 },
  pendingBanner: { backgroundColor: '#FFF4E5', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#F5C98B', gap: 6 },
  pendingTitle: { color: '#B86200', fontWeight: '800', fontSize: 14 },
  pendingSub: { color: '#7A4300', fontSize: 12, lineHeight: 17 },
  heroCard: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 18, borderWidth: 1, borderColor: '#E2E8F0' },
  heroTitle: { fontSize: 20, fontWeight: '800', color: '#14213D' },
  heroSub: { fontSize: 13, color: '#697586', marginTop: 4 },
  heroBanner: { backgroundColor: '#14213D', borderRadius: 18, padding: 18, gap: 12 },
  bannerLabel: { color: '#FF8A00', fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  bannerTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '800', marginTop: 2 },
  toggleBtn: { paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: { width: '48%', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#E5EAF2' },
  kpiLabel: { fontSize: 12, color: '#697586', fontWeight: '600' },
  kpiValue: { fontSize: 24, fontWeight: '800', marginTop: 4 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 15, borderWidth: 1, borderColor: '#E5EAF2', gap: 10 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: '#14213D' },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#14213D' },
  muted: { color: '#697586', fontSize: 12 },
  priceBig: { fontSize: 18, fontWeight: '800', color: '#14213D' },
  scannerHero: { backgroundColor: '#14213D', borderRadius: 18, padding: 20, alignItems: 'center', gap: 10 },
  scanFrameIcon: { width: 64, height: 64, borderRadius: 18, backgroundColor: 'rgba(255,138,0,0.2)', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#FF8A00' },
  scanFrameText: { color: '#FF8A00', fontWeight: '800', fontSize: 14 },
  scannerHeroTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
  scannerHeroSub: { color: '#CBD5E1', fontSize: 12, textAlign: 'center' },
  foundBox: { backgroundColor: '#E6F4EE', borderRadius: 10, padding: 10 },
  foundTitle: { color: '#14213D', fontWeight: '800', fontSize: 15 },
  input: { borderWidth: 1, borderColor: '#CBD5E1', backgroundColor: '#F8FAFC', borderRadius: 10, padding: 11, fontSize: 14, color: '#182230' },
  primaryBtn: { backgroundColor: '#14213D', paddingHorizontal: 14, paddingVertical: 11, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  accentBtn: { backgroundColor: '#FF8A00', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 10, alignItems: 'center', justifyContent: 'center', width: '100%' },
  successBtn: { backgroundColor: '#16865C', paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  dangerBtn: { backgroundColor: '#D64545', paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  rowGap: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  pillText: { fontSize: 10, fontWeight: '800' },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E8F0' },
  chipActive: { backgroundColor: '#14213D', borderColor: '#14213D' },
  chipText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  chipTextActive: { color: '#FFFFFF' },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  qtyBtn: { width: 34, height: 34, borderRadius: 10, backgroundColor: '#F1F5F9', justifyContent: 'center', alignItems: 'center' },
  qtyBtnText: { fontWeight: '800', color: '#14213D', fontSize: 13 },
  qtyText: { fontWeight: '700', color: '#182230', fontSize: 13 },
  offerCompareRow: { flexDirection: 'row', gap: 8 },
  offerBox: { flex: 1, backgroundColor: '#F4F6FA', borderRadius: 10, padding: 10 },
  offerAmt: { fontSize: 16, fontWeight: '800', color: '#14213D', marginTop: 2 },
  emptyCard: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 28, alignItems: 'center', borderWidth: 1, borderColor: '#E5EAF2', gap: 4 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#14213D' },
  cameraContainer: { flex: 1, backgroundColor: '#000000' },
  camera: { flex: 1 },
  cameraOverlay: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, justifyContent: 'space-between', alignItems: 'center', paddingVertical: 60 },
  cameraHint: { color: '#FFFFFF', fontWeight: '700', fontSize: 15, backgroundColor: 'rgba(20,33,61,0.75)', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  reticle: { width: 260, height: 150, borderWidth: 3, borderColor: '#FF8A00', borderRadius: 16 },
  cameraCloseBtn: { backgroundColor: '#D64545', paddingHorizontal: 28, paddingVertical: 14, borderRadius: 28 },
  tabBar: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#E5EAF2', backgroundColor: '#FFFFFF', paddingBottom: 6, paddingTop: 6 },
  tabBtn: { flex: 1, alignItems: 'center', gap: 3 },
  tabDot: { width: 18, height: 3, borderRadius: 2, backgroundColor: 'transparent' },
  tabDotActive: { backgroundColor: '#FF8A00' },
  tabText: { fontSize: 11, fontWeight: '600', color: '#697586' },
  tabActive: { color: '#14213D', fontWeight: '800' },
});
