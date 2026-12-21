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

const COLORS = {
  brand: '#0B6E4F',
  brandDark: '#084C37',
  mint: '#E6F4EE',
  mintBorder: '#BFE5D3',
  accent: '#F97316',
  bg: '#F4F7F6',
  card: '#FFFFFF',
  ink: '#0F172A',
  muted: '#64748B',
  border: '#E2E8F0',
  danger: '#DC2626',
  dangerBg: '#FEF2F2',
  warn: '#B45309',
  warnBg: '#FFFBEB',
  warnBorder: '#FDE68A',
};

const STATUS_STYLE = {
  APPROVED: { bg: '#E6F4EE', fg: '#0B6E4F' },
  IN_STOCK: { bg: '#E6F4EE', fg: '#0B6E4F' },
  ACCEPTED: { bg: '#E6F4EE', fg: '#0B6E4F' },
  READY: { bg: '#E6F4EE', fg: '#0B6E4F' },
  DELIVERED: { bg: '#E6F4EE', fg: '#0B6E4F' },
  PENDING: { bg: '#FFFBEB', fg: '#B45309' },
  LOW_STOCK: { bg: '#FFFBEB', fg: '#B45309' },
  PREPARING: { bg: '#FFF7ED', fg: '#C2410C' },
  COUNTERED: { bg: '#EFF6FF', fg: '#1D4ED8' },
  PLACED: { bg: '#EEF2FF', fg: '#312E81' },
  REJECTED: { bg: '#FEF2F2', fg: '#DC2626' },
  OUT_OF_STOCK: { bg: '#FEF2F2', fg: '#DC2626' },
};

function formatRupees(paise) {
  return `₹${(Number(paise || 0) / 100).toFixed(2).replace(/\.00$/, '')}`;
}

function StatusPill({ status }) {
  const s = STATUS_STYLE[status] || { bg: '#F1F5F9', fg: '#475569' };
  return (
    <View style={[styles.pill, { backgroundColor: s.bg }]}>
      <Text style={[styles.pillText, { color: s.fg }]}>{String(status).replace(/_/g, ' ')}</Text>
    </View>
  );
}

function EmptyState({ emoji, title, sub, actionLabel, onAction }) {
  return (
    <View style={styles.emptyHero}>
      <Text style={styles.emptyEmoji}>{emoji}</Text>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptySub}>{sub}</Text>
      {actionLabel ? (
        <TouchableOpacity style={styles.brandBtn} onPress={onAction}>
          <Text style={styles.brandBtnText}>{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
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
  const [searchTerm, setSearchTerm] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Camera barcode scanner
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraOpen, setCameraOpen] = useState(false);
  const [scanLock, setScanLock] = useState(false);

  // Forms
  const [shopForm, setShopForm] = useState({ name: '', line1: '', city: 'Indore', pincode: '452001' });
  const [barcode, setBarcode] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [prodForm, setProdForm] = useState({
    name: '',
    brand: '',
    variant: '',
    packageSize: '500',
    unit: 'ml',
    categoryId: '',
  });
  const [priceForm, setPriceForm] = useState({ sellingRupees: '', stock: '20' });
  const [priceEditMap, setPriceEditMap] = useState({});
  const [counterMap, setCounterMap] = useState({});
  const [stockFilter, setStockFilter] = useState('ALL');

  const PACK_SIZES = [
    ['100', 'gram'],
    ['250', 'gram'],
    ['500', 'gram'],
    ['1', 'kg'],
    ['2', 'kg'],
    ['5', 'kg'],
    ['250', 'ml'],
    ['500', 'ml'],
    ['1', 'litre'],
    ['1', 'piece'],
    ['1', 'packet'],
    ['1', 'dozen'],
  ];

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
        setError('Camera permission denied. Enter the barcode manually below.');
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
      const data = await api.get(
        `/barcodes/${encodeURIComponent(code.trim())}/lookup?shopId=${activeShopId}`
      );
      setScanResult(data);
      if (data.existingListing) {
        setPriceForm({
          sellingRupees: String(data.existingListing.sellingPricePaise / 100),
          stock: String(data.existingListing.stockQuantity),
        });
      }
      setNotice(`Barcode ready: ${data.barcode}`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateShop() {
    setError('');
    if (!shopForm.name.trim() || !shopForm.line1.trim()) {
      setError('Enter your shop name and address.');
      return;
    }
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
      setNotice('Shop submitted! Waiting for Admin approval.');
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
          setError('No category found. Please ask Admin to create a category.');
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
        setNotice('Listing updated!');
      } else {
        await api.post('/vendor-listings', {
          shopId: activeShopId,
          productId,
          sellingPricePaise: Math.round(Number(priceForm.sellingRupees) * 100),
          stockQuantity: Number(priceForm.stock),
        });
        setNotice('Product published to your live shelf!');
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

  async function handleUpdatePrice(listing) {
    const raw = priceEditMap[listing._id];
    const rupees = Number(raw);
    if (!rupees || rupees <= 0) {
      setError('Enter a valid price in ₹.');
      return;
    }
    setError('');
    try {
      await api.patch(`/vendor-listings/${listing._id}/price`, {
        sellingPricePaise: Math.round(rupees * 100),
      });
      setNotice(`Price updated to ₹${rupees}!`);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  const activeShop = shops.find((s) => s._id === activeShopId);
  const pendingOrders = orders.filter((o) => o.status === 'PLACED').length;
  const pendingOffers = offers.filter((o) => o.status === 'PENDING').length;
  const lowStockCount = listings.filter((l) => l.availability === 'LOW_STOCK').length;
  const outStockCount = listings.filter((l) => l.availability === 'OUT_OF_STOCK').length;
  const totalSalesPaise = orders
    .filter((o) => !['CANCELLED', 'REJECTED'].includes(o.status))
    .reduce((sum, o) => sum + (o.totalPaise || 0), 0);

  const filteredListings = listings.filter((l) => {
    const matchFilter = stockFilter === 'ALL' || l.availability === stockFilter;
    const matchSearch =
      !searchTerm.trim() ||
      String(l.productId?.name || '')
        .toLowerCase()
        .includes(searchTerm.trim().toLowerCase());
    return matchFilter && matchSearch;
  });

  return (
    <View style={styles.root}>
      {/* Unified Customer-Style Emerald Top Header */}
      <View style={styles.topHeader}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerEyebrow}>DukaanGo Shopkeeper</Text>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {activeShop?.name || 'My Digital Dukaan'}
            </Text>
            <Text style={styles.headerSub}>
              {activeShop
                ? `${activeShop.verificationStatus} • ${activeShop.isOpenNow ? 'Open for orders' : 'Currently closed'}`
                : 'Complete setup to start selling'}
            </Text>
          </View>
          <TouchableOpacity style={styles.avatarCircle} onPress={onLogout}>
            <Text style={styles.avatarText}>⎋</Text>
          </TouchableOpacity>
        </View>

        {shops.length > 0 && (
          <View style={styles.searchPill}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={styles.searchInput}
              placeholder="Search your shelf stock or scan barcode..."
              placeholderTextColor="#94A3B8"
              value={searchTerm}
              onChangeText={(v) => {
                setSearchTerm(v);
                if (tab !== 'inventory') setTab('inventory');
              }}
            />
            <TouchableOpacity style={styles.scanPillBtn} onPress={() => setTab('barcode')}>
              <Text style={styles.scanPillText}>Scan</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {error ? (
          <View style={styles.alertErr}>
            <Text style={styles.errText}>{error}</Text>
          </View>
        ) : null}
        {notice ? (
          <View style={styles.alertOk}>
            <Text style={styles.okText}>{notice}</Text>
          </View>
        ) : null}

        {shops.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Register Your Shop</Text>
            <Text style={styles.muted}>Submit your shop once. Admin will approve it for live orders.</Text>
            <TextInput style={styles.underlineInput} placeholder="Shop Name (e.g. Gupta Kirana)" placeholderTextColor="#94A3B8" value={shopForm.name} onChangeText={(v) => setShopForm({ ...shopForm, name: v })} />
            <TextInput style={styles.underlineInput} placeholder="Street Address" placeholderTextColor="#94A3B8" value={shopForm.line1} onChangeText={(v) => setShopForm({ ...shopForm, line1: v })} />
            <View style={styles.rowGap}>
              <TextInput style={[styles.underlineInput, { flex: 1 }]} placeholder="City" placeholderTextColor="#94A3B8" value={shopForm.city} onChangeText={(v) => setShopForm({ ...shopForm, city: v })} />
              <TextInput style={[styles.underlineInput, { flex: 1 }]} placeholder="Pincode" placeholderTextColor="#94A3B8" keyboardType="number-pad" value={shopForm.pincode} onChangeText={(v) => setShopForm({ ...shopForm, pincode: v })} />
            </View>
            <TouchableOpacity style={styles.brandBtn} onPress={handleCreateShop}>
              <Text style={styles.brandBtnText}>Submit for Admin Approval</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {tab === 'dashboard' && (
              <View style={{ gap: 14 }}>
                {activeShop?.verificationStatus === 'PENDING' && (
                  <View style={styles.warnBanner}>
                    <Text style={styles.warnTitle}>Waiting for First-Time Admin Approval</Text>
                    <Text style={styles.warnSub}>
                      Your shop is under review. Once approved by Admin, your shelf goes live to nearby buyers.
                    </Text>
                    <TouchableOpacity style={styles.brandBtn} onPress={loadData}>
                      <Text style={styles.brandBtnText}>Refresh Approval Status</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {activeShop?.verificationStatus === 'REJECTED' && (
                  <View style={styles.alertErr}>
                    <Text style={styles.errText}>
                      Shop Rejected{activeShop.rejectionReason ? `: ${activeShop.rejectionReason}` : '.'}
                    </Text>
                  </View>
                )}

                {/* Customer-Style Dark Emerald Metrics Strip */}
                <View style={styles.heroStrip}>
                  <View style={styles.rowBetween}>
                    <View>
                      <Text style={styles.stripLabel}>TOTAL SALES</Text>
                      <Text style={styles.stripValue}>{formatRupees(totalSalesPaise)}</Text>
                    </View>
                    <StatusPill status={activeShop?.verificationStatus || 'PENDING'} />
                  </View>
                  {activeShop?.verificationStatus === 'APPROVED' && (
                    <TouchableOpacity
                      style={[
                        styles.liveToggle,
                        { backgroundColor: activeShop?.isOpenNow ? '#14B8A6' : COLORS.danger },
                      ]}
                      onPress={() => handleToggleOpen(activeShop)}
                    >
                      <Text style={styles.brandBtnText}>
                        {activeShop?.isOpenNow
                          ? '● Shop is OPEN — Tap to Close'
                          : '○ Shop is CLOSED — Tap to Open'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>

                {/* 4-Column Quick Action Grid (matching Customer Category Grid) */}
                <View style={styles.sectionWrap}>
                  <Text style={styles.sectionTitle}>Quick Controls</Text>
                  <View style={styles.quickGrid}>
                    {[
                      { emoji: '📷', label: 'Scan\nBarcode', target: 'barcode' },
                      { emoji: '📦', label: 'Manage\nStock', target: 'inventory' },
                      { emoji: '🧾', label: 'Live\nOrders', target: 'orders' },
                      { emoji: '🤝', label: 'Bargain\nOffers', target: 'bargains' },
                    ].map((q) => (
                      <TouchableOpacity key={q.target} style={styles.quickItem} onPress={() => setTab(q.target)}>
                        <View style={styles.quickTile}>
                          <Text style={styles.quickEmoji}>{q.emoji}</Text>
                        </View>
                        <Text style={styles.quickLabel}>{q.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {/* Clean 2x2 KPI Cards */}
                <View style={styles.kpiGrid}>
                  <View style={styles.kpiCard}>
                    <Text style={styles.muted}>Shelf Products</Text>
                    <Text style={styles.kpiNum}>{listings.length}</Text>
                  </View>
                  <View style={styles.kpiCard}>
                    <Text style={styles.muted}>Pending Orders</Text>
                    <Text style={[styles.kpiNum, { color: COLORS.brand }]}>{pendingOrders}</Text>
                  </View>
                  <View style={styles.kpiCard}>
                    <Text style={styles.muted}>Low Stock</Text>
                    <Text style={[styles.kpiNum, { color: COLORS.accent }]}>{lowStockCount}</Text>
                  </View>
                  <View style={styles.kpiCard}>
                    <Text style={styles.muted}>Open Bargains</Text>
                    <Text style={[styles.kpiNum, { color: '#1D4ED8' }]}>{pendingOffers}</Text>
                  </View>
                </View>
              </View>
            )}

            {tab === 'barcode' && (
              <View style={{ gap: 14 }}>
                {activeShop?.verificationStatus !== 'APPROVED' && (
                  <View style={styles.warnBanner}>
                    <Text style={styles.warnTitle}>Admin Approval Needed</Text>
                    <Text style={styles.warnSub}>You can scan barcodes once Admin approves your shop.</Text>
                  </View>
                )}

                <View style={styles.scanHero}>
                  <Text style={styles.scanHeroEmoji}>📷</Text>
                  <Text style={styles.scanHeroTitle}>Smart Barcode Scanner</Text>
                  <Text style={styles.scanHeroSub}>
                    Scan EAN-13, UPC, or Code-128 barcodes to auto-load product details and publish in seconds.
                  </Text>
                  <TouchableOpacity style={styles.coralBtn} onPress={openCameraScanner}>
                    <Text style={styles.brandBtnText}>Open Camera Scanner</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.card}>
                  <Text style={styles.cardTitle}>Or Enter Barcode Manually</Text>
                  <View style={styles.rowGap}>
                    <TextInput
                      style={[styles.underlineInput, { flex: 1, marginBottom: 0 }]}
                      placeholder="e.g. 8901262010016"
                      placeholderTextColor="#94A3B8"
                      value={barcode}
                      onChangeText={setBarcode}
                    />
                    <TouchableOpacity style={styles.brandBtnSmall} onPress={() => lookupCode(barcode)}>
                      <Text style={styles.brandBtnText}>Lookup</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {scanResult && (
                  <View style={styles.card}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.cardTitle}>Barcode: {scanResult.barcode}</Text>
                      <StatusPill status={scanResult.product ? 'APPROVED' : 'PENDING'} />
                    </View>
                    {scanResult.product ? (
                      <View style={styles.foundBox}>
                        <Text style={styles.foundTitle}>{scanResult.product.name}</Text>
                        <Text style={styles.muted}>
                          {scanResult.product.brand} • {scanResult.product.packageSize} {scanResult.product.unit}
                        </Text>
                      </View>
                    ) : (
                      <View style={{ gap: 6 }}>
                        <Text style={styles.muted}>New product — enter details once for all shops:</Text>
                        <TextInput style={styles.underlineInput} placeholder="Product Name" placeholderTextColor="#94A3B8" value={prodForm.name} onChangeText={(v) => setProdForm({ ...prodForm, name: v })} />
                        <TextInput style={styles.underlineInput} placeholder="Brand (e.g. Amul)" placeholderTextColor="#94A3B8" value={prodForm.brand} onChangeText={(v) => setProdForm({ ...prodForm, brand: v })} />
                        <View style={styles.rowGap}>
                          <TextInput style={[styles.underlineInput, { flex: 1 }]} placeholder="Size (500)" placeholderTextColor="#94A3B8" value={prodForm.packageSize} onChangeText={(v) => setProdForm({ ...prodForm, packageSize: v })} />
                          <TextInput style={[styles.underlineInput, { flex: 1 }]} placeholder="Unit (ml/kg)" placeholderTextColor="#94A3B8" value={prodForm.unit} onChangeText={(v) => setProdForm({ ...prodForm, unit: v })} />
                        </View>
                        <Text style={styles.muted}>Quick Pack Size:</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                          {PACK_SIZES.map(([sz, un]) => {
                            const selected = prodForm.packageSize === sz && prodForm.unit === un;
                            return (
                              <TouchableOpacity
                                key={`${sz}-${un}`}
                                style={[styles.chip, selected && styles.chipActive]}
                                onPress={() => setProdForm({ ...prodForm, packageSize: sz, unit: un })}
                              >
                                <Text style={[styles.chipText, selected && styles.chipTextActive]}>
                                  {sz} {un}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </ScrollView>
                        {categories.length > 0 && (
                          <View style={styles.chipWrap}>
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
                        )}
                      </View>
                    )}

                    <View style={styles.rowGap}>
                      <TextInput style={[styles.underlineInput, { flex: 1 }]} placeholder="Price (₹)" placeholderTextColor="#94A3B8" keyboardType="numeric" value={priceForm.sellingRupees} onChangeText={(v) => setPriceForm({ ...priceForm, sellingRupees: v })} />
                      <TextInput style={[styles.underlineInput, { flex: 1 }]} placeholder="Shelf Stock" placeholderTextColor="#94A3B8" keyboardType="numeric" value={priceForm.stock} onChangeText={(v) => setPriceForm({ ...priceForm, stock: v })} />
                    </View>
                    <TouchableOpacity style={styles.brandBtn} onPress={handleSaveProduct}>
                      <Text style={styles.brandBtnText}>
                        {scanResult.existingListing ? 'Update Price & Stock' : 'Save to Live Shelf'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}

            {tab === 'inventory' && (
              <View style={{ gap: 12 }}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {[
                    ['ALL', `All (${listings.length})`],
                    ['LOW_STOCK', `Low (${lowStockCount})`],
                    ['OUT_OF_STOCK', `Out (${outStockCount})`],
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
                </ScrollView>

                {filteredListings.length === 0 ? (
                  <EmptyState
                    emoji="📦"
                    title="Your shelf is empty"
                    sub="Scan a product barcode to list your items with live stock."
                    actionLabel="Scan First Product"
                    onAction={() => setTab('barcode')}
                  />
                ) : (
                  filteredListings.map((l) => (
                    <View key={l._id} style={styles.card}>
                      <View style={styles.rowBetween}>
                        <View style={styles.prodThumb}><Text style={{ fontSize: 22 }}>🛍️</Text></View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.cardTitle}>{l.productId?.name}</Text>
                          <Text style={styles.muted}>
                            {l.productId?.brand || 'Local'} • {l.productId?.packageSize} {l.productId?.unit}
                          </Text>
                        </View>
                        <StatusPill status={l.availability} />
                      </View>
                      <View style={styles.rowBetween}>
                        <Text style={styles.priceBig}>{formatRupees(l.sellingPricePaise)}</Text>
                        <View style={styles.qtyRow}>
                          <TouchableOpacity style={styles.outlineSmallBtn} onPress={() => handleAdjustStock(l, -1)}>
                            <Text style={styles.outlineSmallText}>-1</Text>
                          </TouchableOpacity>
                          <Text style={styles.qtyText}>{l.stockQuantity} left</Text>
                          <TouchableOpacity style={styles.brandSmallBtn} onPress={() => handleAdjustStock(l, 5)}>
                            <Text style={styles.brandBtnText}>+5</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                      <View style={styles.rowGap}>
                        <TextInput
                          style={[styles.underlineInput, { flex: 1, marginBottom: 0 }]}
                          placeholder={`New price (₹${l.sellingPricePaise / 100})`}
                          placeholderTextColor="#94A3B8"
                          keyboardType="numeric"
                          value={priceEditMap[l._id] ?? ''}
                          onChangeText={(v) => setPriceEditMap({ ...priceEditMap, [l._id]: v })}
                        />
                        <TouchableOpacity style={styles.brandSmallBtn} onPress={() => handleUpdatePrice(l)}>
                          <Text style={styles.brandBtnText}>Save ₹</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))
                )}
              </View>
            )}

            {tab === 'orders' && (
              <View style={{ gap: 12 }}>
                {orders.length === 0 ? (
                  <EmptyState
                    emoji="🧾"
                    title="No incoming orders yet"
                    sub="Once your shop is open and approved, customer orders will appear here."
                  />
                ) : (
                  orders.map((o) => (
                    <View key={o._id} style={styles.card}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.cardTitle}>{o.orderNumber}</Text>
                        <StatusPill status={o.status} />
                      </View>
                      <Text style={styles.muted}>
                        {o.customerId?.name} • {o.items?.length || 0} item(s) • {o.deliveryMode?.replace('_', ' ')}
                      </Text>
                      <View style={styles.rowBetween}>
                        <Text style={styles.priceBig}>{formatRupees(o.totalPaise)}</Text>
                        <Text style={styles.muted}>{o.paymentMethod}</Text>
                      </View>
                      <View style={styles.rowGap}>
                        {o.status === 'PLACED' && (
                          <>
                            <TouchableOpacity style={[styles.brandBtn, { flex: 1 }]} onPress={() => handleOrderStatus(o._id, 'ACCEPTED')}>
                              <Text style={styles.brandBtnText}>Accept Order</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.dangerBtn, { flex: 1 }]} onPress={() => handleOrderStatus(o._id, 'REJECTED')}>
                              <Text style={styles.brandBtnText}>Reject</Text>
                            </TouchableOpacity>
                          </>
                        )}
                        {o.status === 'ACCEPTED' && (
                          <TouchableOpacity style={[styles.brandBtn, { flex: 1 }]} onPress={() => handleOrderStatus(o._id, 'PREPARING')}>
                            <Text style={styles.brandBtnText}>Start Preparing</Text>
                          </TouchableOpacity>
                        )}
                        {o.status === 'PREPARING' && (
                          <TouchableOpacity style={[styles.coralBtn, { flex: 1 }]} onPress={() => handleOrderStatus(o._id, 'READY')}>
                            <Text style={styles.brandBtnText}>Mark Ready</Text>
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
                  <EmptyState
                    emoji="🤝"
                    title="No bargain offers yet"
                    sub="Bulk discount & near-expiry customer offers will appear right here."
                  />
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
                        {of.customerId?.name} • {of.reason?.replace('_', ' ')}
                      </Text>
                      <View style={styles.rowGap}>
                        <View style={styles.offerBox}>
                          <Text style={styles.muted}>Your Price</Text>
                          <Text style={styles.offerVal}>{formatRupees(of.originalUnitPricePaise)}</Text>
                        </View>
                        <View style={[styles.offerBox, { backgroundColor: '#FFF7ED' }]}>
                          <Text style={styles.muted}>Offer</Text>
                          <Text style={[styles.offerVal, { color: COLORS.accent }]}>
                            {formatRupees(of.proposedUnitPricePaise)}
                          </Text>
                        </View>
                      </View>
                      {of.status === 'PENDING' && (
                        <>
                          <TextInput
                            style={styles.underlineInput}
                            placeholder="Counter price ₹ / unit"
                            placeholderTextColor="#94A3B8"
                            keyboardType="numeric"
                            value={counterMap[of._id] || ''}
                            onChangeText={(v) => setCounterMap({ ...counterMap, [of._id]: v })}
                          />
                          <View style={styles.rowGap}>
                            <TouchableOpacity style={[styles.brandBtn, { flex: 1 }]} onPress={() => handleOfferAction(of._id, 'ACCEPT')}>
                              <Text style={styles.brandBtnText}>Accept</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.coralBtn, { flex: 1 }]} onPress={() => handleOfferAction(of._id, 'COUNTER')}>
                              <Text style={styles.brandBtnText}>Counter</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.dangerBtn, { flex: 1 }]} onPress={() => handleOfferAction(of._id, 'REJECT')}>
                              <Text style={styles.brandBtnText}>Reject</Text>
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

      {/* Camera Modal */}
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
            <Text style={styles.cameraHint}>Align barcode inside the frame</Text>
            <View style={styles.reticle} />
            <TouchableOpacity style={styles.cameraCloseBtn} onPress={() => setCameraOpen(false)}>
              <Text style={styles.brandBtnText}>Close Camera</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Customer-Style Bottom Nav with active top indicator line */}
      <View style={styles.bottomNav}>
        {[
          ['dashboard', '🏠', 'Home'],
          ['barcode', '📷', 'Scan'],
          ['inventory', '📦', 'Stock'],
          ['orders', '🧾', pendingOrders > 0 ? `Orders (${pendingOrders})` : 'Orders'],
          ['bargains', '🤝', pendingOffers > 0 ? `Offers (${pendingOffers})` : 'Offers'],
        ].map(([key, icon, label]) => {
          const active = tab === key;
          return (
            <TouchableOpacity key={key} style={styles.navItem} onPress={() => setTab(key)}>
              <View style={[styles.navTopLine, active && styles.navTopLineActive]} />
              <Text style={styles.navIcon}>{icon}</Text>
              <Text style={[styles.navLabel, active && styles.navLabelActive]}>{label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const TOP_PAD = Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 10 : 14;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  topHeader: { backgroundColor: COLORS.brand, paddingTop: TOP_PAD, paddingHorizontal: 14, paddingBottom: 14, gap: 10 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  headerEyebrow: { color: '#CCF0DF', fontSize: 11, fontWeight: '700' },
  headerTitle: { color: '#FFFFFF', fontSize: 21, fontWeight: '900', letterSpacing: -0.3 },
  headerSub: { color: '#E6F4EE', fontSize: 11.5, marginTop: 1 },
  avatarCircle: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#FFFFFF', justifyContent: 'center', alignItems: 'center', elevation: 2 },
  avatarText: { fontSize: 17, color: COLORS.brand, fontWeight: '900' },
  searchPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 4, elevation: 2 },
  searchIcon: { fontSize: 14, marginRight: 6 },
  searchInput: { flex: 1, paddingVertical: 8, fontSize: 13.5, color: COLORS.ink },
  scanPillBtn: { backgroundColor: COLORS.accent, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10 },
  scanPillText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },
  body: { padding: 14, gap: 12, paddingBottom: 26 },
  alertErr: { backgroundColor: COLORS.dangerBg, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#FECACA' },
  errText: { color: COLORS.danger, fontSize: 12.5, fontWeight: '600' },
  alertOk: { backgroundColor: COLORS.mint, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: COLORS.mintBorder },
  okText: { color: COLORS.brand, fontSize: 12.5, fontWeight: '700' },
  warnBanner: { backgroundColor: COLORS.warnBg, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: COLORS.warnBorder, gap: 8 },
  warnTitle: { color: COLORS.warn, fontWeight: '800', fontSize: 14 },
  warnSub: { color: '#92400E', fontSize: 12, lineHeight: 17 },
  heroStrip: { backgroundColor: COLORS.brandDark, borderRadius: 18, padding: 18, gap: 12 },
  stripLabel: { color: '#A7F3D0', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  stripValue: { color: '#FFFFFF', fontSize: 30, fontWeight: '900', marginTop: 2 },
  liveToggle: { paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  sectionWrap: { gap: 8 },
  sectionTitle: { fontSize: 16.5, fontWeight: '900', color: COLORS.ink },
  quickGrid: { flexDirection: 'row', gap: 8 },
  quickItem: { flex: 1, alignItems: 'center', gap: 5 },
  quickTile: { width: '100%', aspectRatio: 1, backgroundColor: COLORS.mint, borderRadius: 16, borderWidth: 1, borderColor: COLORS.mintBorder, justifyContent: 'center', alignItems: 'center' },
  quickEmoji: { fontSize: 26 },
  quickLabel: { fontSize: 10.5, fontWeight: '700', color: COLORS.ink, textAlign: 'center', lineHeight: 13 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: { width: '48%', backgroundColor: COLORS.card, borderRadius: 16, padding: 15, borderWidth: 1, borderColor: COLORS.border, elevation: 1 },
  kpiNum: { fontSize: 24, fontWeight: '900', color: COLORS.ink, marginTop: 4 },
  scanHero: { backgroundColor: COLORS.brandDark, borderRadius: 18, padding: 20, alignItems: 'center', gap: 8 },
  scanHeroEmoji: { fontSize: 40 },
  scanHeroTitle: { color: '#FFFFFF', fontSize: 19, fontWeight: '900' },
  scanHeroSub: { color: '#D1FAE5', fontSize: 12, textAlign: 'center', lineHeight: 17, marginBottom: 4 },
  card: { backgroundColor: COLORS.card, borderRadius: 16, padding: 15, borderWidth: 1, borderColor: COLORS.border, gap: 10, elevation: 1 },
  cardTitle: { fontSize: 14.5, fontWeight: '800', color: COLORS.ink },
  muted: { color: COLORS.muted, fontSize: 12 },
  prodThumb: { width: 42, height: 42, borderRadius: 12, backgroundColor: COLORS.mint, justifyContent: 'center', alignItems: 'center' },
  priceBig: { fontSize: 18, fontWeight: '900', color: COLORS.ink },
  foundBox: { backgroundColor: COLORS.mint, borderRadius: 10, padding: 10 },
  foundTitle: { color: COLORS.brandDark, fontWeight: '800', fontSize: 14.5 },
  underlineInput: { borderBottomWidth: 1.2, borderBottomColor: '#CBD5E1', paddingVertical: 10, fontSize: 14, color: COLORS.ink, marginBottom: 4 },
  brandBtn: { backgroundColor: COLORS.brand, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center' },
  brandBtnSmall: { backgroundColor: COLORS.brand, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 14, alignItems: 'center' },
  coralBtn: { backgroundColor: COLORS.accent, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center', width: '100%' },
  dangerBtn: { backgroundColor: COLORS.danger, borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  brandBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  outlineSmallBtn: { borderWidth: 1.5, borderColor: COLORS.brand, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 5 },
  outlineSmallText: { color: COLORS.brand, fontWeight: '900', fontSize: 12 },
  brandSmallBtn: { backgroundColor: COLORS.brand, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  qtyText: { fontWeight: '800', color: COLORS.ink, fontSize: 12.5 },
  offerBox: { flex: 1, backgroundColor: COLORS.bg, borderRadius: 10, padding: 10 },
  offerVal: { fontSize: 16, fontWeight: '900', color: COLORS.ink, marginTop: 2 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: COLORS.border },
  chipActive: { backgroundColor: COLORS.brand, borderColor: COLORS.brand },
  chipText: { fontSize: 12, fontWeight: '700', color: '#475569' },
  chipTextActive: { color: '#FFFFFF' },
  pill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 20 },
  pillText: { fontSize: 10, fontWeight: '800' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  rowGap: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  emptyHero: { alignItems: 'center', paddingVertical: 40, paddingHorizontal: 24, gap: 8, backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 1, borderColor: COLORS.border },
  emptyEmoji: { fontSize: 52 },
  emptyTitle: { fontSize: 18, fontWeight: '900', color: COLORS.ink },
  emptySub: { fontSize: 12.5, color: COLORS.muted, textAlign: 'center', lineHeight: 18, marginBottom: 6 },
  cameraContainer: { flex: 1, backgroundColor: '#000000' },
  camera: { flex: 1 },
  cameraOverlay: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, justifyContent: 'space-between', alignItems: 'center', paddingVertical: 60 },
  cameraHint: { color: '#FFFFFF', fontWeight: '700', fontSize: 15, backgroundColor: 'rgba(11,110,79,0.85)', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  reticle: { width: 260, height: 150, borderWidth: 3, borderColor: COLORS.accent, borderRadius: 16 },
  cameraCloseBtn: { backgroundColor: COLORS.danger, paddingHorizontal: 28, paddingVertical: 14, borderRadius: 28 },
  bottomNav: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: COLORS.border, backgroundColor: '#FFFFFF', paddingBottom: 8 },
  navItem: { flex: 1, alignItems: 'center', gap: 2 },
  navTopLine: { width: 28, height: 3, backgroundColor: 'transparent', borderBottomLeftRadius: 3, borderBottomRightRadius: 3, marginBottom: 4 },
  navTopLineActive: { backgroundColor: COLORS.brand },
  navIcon: { fontSize: 17 },
  navLabel: { fontSize: 10.5, fontWeight: '700', color: COLORS.muted },
  navLabelActive: { color: COLORS.brand, fontWeight: '900' },
});
