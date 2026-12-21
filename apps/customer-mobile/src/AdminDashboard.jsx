import React, { useEffect, useMemo, useState } from 'react';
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

const C = {
  headerBg: '#0F1B2D',
  orange: '#FF8A00',
  orangeSoft: '#FFF3E0',
  bg: '#F3F6FA',
  card: '#FFFFFF',
  ink: '#0F172A',
  muted: '#64748B',
  border: '#E2E8F0',
  green: '#10B981',
  greenSoft: '#E6F9F0',
  amber: '#B45309',
  amberSoft: '#FEF3C7',
  blue: '#2563EB',
  blueSoft: '#EFF6FF',
  red: '#DC2626',
  redSoft: '#FEE2E2',
};

function formatRupees(paise) {
  return `₹${Math.round(Number(paise || 0) / 100).toLocaleString('en-IN')}`;
}

function StatusPill({ status }) {
  const s = String(status || '').toUpperCase();
  const map = {
    APPROVED: { bg: C.greenSoft, fg: '#047857', label: 'APPROVED' },
    VERIFIED: { bg: C.greenSoft, fg: '#047857', label: 'Verified' },
    DELIVERED: { bg: C.greenSoft, fg: '#047857', label: 'DELIVERED' },
    PENDING: { bg: C.amberSoft, fg: C.amber, label: 'PENDING' },
    PLACED: { bg: C.amberSoft, fg: C.amber, label: 'PENDING' },
    PROCESSING: { bg: C.blueSoft, fg: C.blue, label: 'PROCESSING' },
    ACCEPTED: { bg: C.blueSoft, fg: C.blue, label: 'PROCESSING' },
    PREPARING: { bg: C.blueSoft, fg: C.blue, label: 'PROCESSING' },
    READY: { bg: C.blueSoft, fg: C.blue, label: 'READY' },
    REJECTED: { bg: C.redSoft, fg: C.red, label: 'REJECTED' },
    CANCELLED: { bg: C.redSoft, fg: C.red, label: 'CANCELLED' },
  };
  const cfg = map[s] || { bg: '#F1F5F9', fg: '#475569', label: s };
  return (
    <View style={[styles.pill, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.pillText, { color: cfg.fg }]}>{cfg.label}</Text>
    </View>
  );
}

function FilterChip({ label, count, active, activeBg, activeFg, onPress }) {
  return (
    <TouchableOpacity
      style={[
        styles.filterChip,
        active && { backgroundColor: activeBg || C.orangeSoft, borderColor: activeFg || C.orange },
      ]}
      onPress={onPress}
    >
      <Text style={[styles.filterText, active && { color: activeFg || C.ink }]}>{label}</Text>
      {count !== undefined && (
        <View style={[styles.countBadge, active && { backgroundColor: 'rgba(255,255,255,0.85)' }]}>
          <Text style={[styles.countText, active && { color: activeFg || C.ink }]}>{count}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

export default function AdminDashboard({ api, user, onLogout }) {
  const [tab, setTab] = useState('overview'); // overview | shops | barcodes | orders
  const [overview, setOverview] = useState(null);
  const [shops, setShops] = useState([]);
  const [conflicts, setConflicts] = useState([]);
  const [pendingBarcodes, setPendingBarcodes] = useState([]);
  const [allListings, setAllListings] = useState([]);
  const [priceEditMap, setPriceEditMap] = useState({});
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraOpen, setCameraOpen] = useState(false);
  const [scanLock, setScanLock] = useState(false);
  const [adminBarcode, setAdminBarcode] = useState('');
  const [adminProdForm, setAdminProdForm] = useState({
    name: '',
    brand: '',
    categoryName: '',
    packageSize: '500',
    unit: 'gram',
  });
  const [search, setSearch] = useState('');
  const [shopFilter, setShopFilter] = useState('ALL');
  const [orderFilter, setOrderFilter] = useState('ALL');
  const [barcodeFilter, setBarcodeFilter] = useState('ALL');
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    loadAdmin();
  }, []);

  async function loadAdmin() {
    setError('');
    try {
      const [ov, sh, cf, pb, ord, pr, ls] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/admin/shops'),
        api.get('/barcodes/conflicts'),
        api.get('/barcodes/pending').catch(() => ({ pending: [] })),
        api.get('/orders'),
        api.get('/products?limit=25'),
        api.get('/vendor-listings/admin/all').catch(() => ({ listings: [] })),
      ]);
      setOverview(ov);
      const sorted = [...(sh.shops || [])].sort((a, b) => {
        if (a.verificationStatus === 'PENDING' && b.verificationStatus !== 'PENDING') return -1;
        if (b.verificationStatus === 'PENDING' && a.verificationStatus !== 'PENDING') return 1;
        return 0;
      });
      setShops(sorted);
      setConflicts(cf.conflicts || []);
      setPendingBarcodes(pb.pending || []);
      setOrders(ord.orders || []);
      setProducts(pr.products || []);
      setAllListings(ls.listings || []);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleShopApproval(shopId, status) {
    setError('');
    try {
      await api.patch(`/shops/${shopId}/approval`, { status });
      setToast(`Shop ${status}`);
      await loadAdmin();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleResolveBarcode(barcodeId, verificationStatus = 'VERIFIED') {
    setError('');
    try {
      await api.post('/barcodes/verify', { barcodeId, verificationStatus });
      setToast(`Barcode ${verificationStatus}`);
      await loadAdmin();
    } catch (err) {
      setError(err.message);
    }
  }

  async function openAdminScanner() {
    if (!permission?.granted) {
      const res = await requestPermission();
      if (!res.granted) {
        setError('Camera permission denied.');
        return;
      }
    }
    setScanLock(false);
    setCameraOpen(true);
  }

  async function handleAdminScan({ data }) {
    if (scanLock || !data) return;
    setScanLock(true);
    setCameraOpen(false);
    setAdminBarcode(String(data));
    setToast(`Scanned: ${data}`);
  }

  async function handleAdminAddProduct() {
    if (!adminBarcode.trim() || !adminProdForm.name.trim() || !adminProdForm.categoryName.trim()) {
      setError('Enter barcode, product name, and category name.');
      return;
    }
    setError('');
    try {
      await api.post('/barcodes/register', {
        barcode: adminBarcode.trim(),
        ...adminProdForm,
      });
      setToast('Product & Category saved as VERIFIED!');
      setAdminBarcode('');
      setAdminProdForm({ name: '', brand: '', categoryName: '', packageSize: '500', unit: 'gram' });
      await loadAdmin();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAdminUpdatePrice(listingId) {
    const rupees = Number(priceEditMap[listingId]);
    if (!rupees || rupees <= 0) {
      setError('Enter a valid price in ₹.');
      return;
    }
    setError('');
    try {
      await api.patch(`/vendor-listings/${listingId}/price`, {
        sellingPricePaise: Math.round(rupees * 100),
      });
      setToast(`Listing price updated to ₹${rupees}!`);
      await loadAdmin();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleOrderAction(orderId, status) {
    setError('');
    try {
      await api.patch(`/orders/${orderId}/status`, { status });
      setToast(`Order marked ${status}`);
      await loadAdmin();
    } catch (err) {
      setError(err.message);
    }
  }

  const q = search.trim().toLowerCase();

  const shopCounts = useMemo(() => ({
    all: shops.length,
    pending: shops.filter((s) => s.verificationStatus === 'PENDING').length,
    approved: shops.filter((s) => s.verificationStatus === 'APPROVED').length,
    rejected: shops.filter((s) => s.verificationStatus === 'REJECTED').length,
  }), [shops]);

  const filteredShops = shops.filter((s) => {
    const matchStatus = shopFilter === 'ALL' || s.verificationStatus === shopFilter;
    const matchQ =
      !q ||
      `${s.name} ${s.ownerId?.name || ''} ${s.address?.city || ''}`.toLowerCase().includes(q);
    return matchStatus && matchQ;
  });

  const orderCounts = useMemo(() => ({
    all: orders.length,
    pending: orders.filter((o) => o.status === 'PLACED').length,
    processing: orders.filter((o) => ['ACCEPTED', 'PREPARING', 'READY'].includes(o.status)).length,
    delivered: orders.filter((o) => o.status === 'DELIVERED').length,
  }), [orders]);

  const filteredOrders = orders.filter((o) => {
    let matchStatus = true;
    if (orderFilter === 'PENDING') matchStatus = o.status === 'PLACED';
    else if (orderFilter === 'PROCESSING')
      matchStatus = ['ACCEPTED', 'PREPARING', 'READY'].includes(o.status);
    else if (orderFilter === 'DELIVERED') matchStatus = o.status === 'DELIVERED';
    const matchQ =
      !q ||
      `${o.orderNumber} ${o.shopId?.name || ''} ${o.customerId?.name || ''}`
        .toLowerCase()
        .includes(q);
    return matchStatus && matchQ;
  });

  const weeklyBars = useMemo(() => {
    const labels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    const counts = [0, 0, 0, 0, 0, 0, 0];
    orders.forEach((o) => {
      const d = new Date(o.createdAt);
      if (!isNaN(d.getTime())) {
        const idx = (d.getDay() + 6) % 7; // Monday = 0
        counts[idx] += 1;
      }
    });
    const max = Math.max(...counts, 1);
    return labels.map((l, i) => ({
      label: l,
      count: counts[i],
      pct: Math.max(12, Math.round((counts[i] / max) * 100)),
      isPeak: counts[i] === max && max > 0,
    }));
  }, [orders]);

  const verifiedProducts = products.filter(
    (p) => !q || `${p.name} ${p.barcode || ''} ${p.brand || ''}`.toLowerCase().includes(q)
  );

  return (
    <View style={styles.root}>
      {/* Dark Navy Executive Header */}
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoText}>DG</Text>
          </View>
          <View>
            <Text style={styles.headerTitle}>Admin Console</Text>
            <Text style={styles.headerSub}>
              {user.role === 'SUPER_ADMIN' ? 'SUPER ADMIN' : 'ADMIN'}
            </Text>
          </View>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.bellBtn} onPress={() => setTab('shops')}>
            <Text style={styles.bellIcon}>🔔</Text>
            {shopCounts.pending > 0 && <View style={styles.bellDot} />}
          </TouchableOpacity>
          <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
            <Text style={styles.logoutText}>↳ Logout</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {tab === 'overview' && (
          <View style={{ gap: 14 }}>
            <View>
              <Text style={styles.pageTitle}>Overview</Text>
              <Text style={styles.pageSub}>Real-time performance</Text>
            </View>

            <View style={styles.kpiGrid}>
              <View style={styles.kpiCard}>
                <View style={styles.kpiTop}>
                  <View style={[styles.kpiIconBox, { backgroundColor: C.orangeSoft }]}>
                    <Text style={styles.kpiEmoji}>🏪</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.kpiLabel}>Total Shops</Text>
                    <Text style={styles.kpiNum}>{overview?.totalShops ?? shops.length}</Text>
                  </View>
                </View>
                <View style={[styles.microPill, { backgroundColor: C.greenSoft }]}>
                  <Text style={[styles.microText, { color: '#047857' }]}>
                    {shopCounts.approved} approved
                  </Text>
                </View>
              </View>

              <View style={styles.kpiCard}>
                <View style={styles.kpiTop}>
                  <View style={[styles.kpiIconBox, { backgroundColor: C.amberSoft }]}>
                    <Text style={styles.kpiEmoji}>🕒</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.kpiLabel}>Pending</Text>
                    <Text style={styles.kpiNum}>{overview?.pendingShops ?? shopCounts.pending}</Text>
                  </View>
                </View>
                <View style={[styles.microPill, { backgroundColor: C.amberSoft }]}>
                  <Text style={[styles.microText, { color: C.amber }]}>
                    {shopCounts.pending > 0 ? 'Action required' : 'Up to date'}
                  </Text>
                </View>
              </View>

              <View style={styles.kpiCard}>
                <View style={styles.kpiTop}>
                  <View style={[styles.kpiIconBox, { backgroundColor: C.greenSoft }]}>
                    <Text style={styles.kpiEmoji}>▦</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.kpiLabel}>Conflicts</Text>
                    <Text style={styles.kpiNum}>{overview?.barcodeConflicts ?? conflicts.length}</Text>
                  </View>
                </View>
                <View style={[styles.microPill, { backgroundColor: C.greenSoft }]}>
                  <Text style={[styles.microText, { color: '#047857' }]}>
                    {conflicts.length === 0 ? '✓ All Clear' : 'Needs Review'}
                  </Text>
                </View>
              </View>

              <View style={styles.kpiCard}>
                <View style={styles.kpiTop}>
                  <View style={[styles.kpiIconBox, { backgroundColor: C.blueSoft }]}>
                    <Text style={styles.kpiEmoji}>🛒</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.kpiLabel}>Orders</Text>
                    <Text style={styles.kpiNum}>{overview?.totalOrders ?? orders.length}</Text>
                  </View>
                </View>
                <View style={[styles.microPill, { backgroundColor: C.blueSoft }]}>
                  <Text style={[styles.microText, { color: C.blue }]}>
                    GMV {formatRupees(overview?.totalRevenuePaise)}
                  </Text>
                </View>
              </View>
            </View>

            {/* Weekly Orders Bar Chart */}
            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <View>
                  <Text style={styles.cardTitle}>Weekly Orders</Text>
                  <Text style={styles.muted}>Mon – Sun, total {orders.length} orders</Text>
                </View>
                <View style={styles.weekPill}>
                  <Text style={styles.weekPillText}>This Week</Text>
                </View>
              </View>
              <View style={styles.chartRow}>
                {weeklyBars.map((b, i) => (
                  <View key={i} style={styles.barCol}>
                    <View style={styles.barTrack}>
                      <View
                        style={[
                          styles.barFill,
                          {
                            height: `${b.pct}%`,
                            backgroundColor: b.isPeak ? C.orange : C.headerBg,
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.barLabel}>{b.label}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Recent Activity */}
            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.cardTitle}>Recent Activity</Text>
                <TouchableOpacity onPress={() => setTab('shops')}>
                  <Text style={styles.linkText}>View All</Text>
                </TouchableOpacity>
              </View>
              {shops.slice(0, 3).map((s) => (
                <View key={s._id} style={styles.activityRow}>
                  <View
                    style={[
                      styles.activityDot,
                      {
                        backgroundColor:
                          s.verificationStatus === 'APPROVED'
                            ? C.green
                            : s.verificationStatus === 'REJECTED'
                              ? C.red
                              : C.orange,
                      },
                    ]}
                  />
                  <Text style={styles.activityText} numberOfLines={1}>
                    {s.name} — {s.verificationStatus.toLowerCase()}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {tab === 'shops' && (
          <View style={{ gap: 12 }}>
            <View style={styles.searchBox}>
              <Text style={styles.searchIcon}>🔍</Text>
              <TextInput
                style={styles.searchInput}
                placeholder="Search shops, owners, or locations..."
                placeholderTextColor="#94A3B8"
                value={search}
                onChangeText={setSearch}
              />
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              <FilterChip label="All" count={shopCounts.all} active={shopFilter === 'ALL'} activeBg="#EEF2FF" activeFg={C.ink} onPress={() => setShopFilter('ALL')} />
              <FilterChip label="Pending" count={shopCounts.pending} active={shopFilter === 'PENDING'} activeBg={C.amberSoft} activeFg={C.amber} onPress={() => setShopFilter('PENDING')} />
              <FilterChip label="Approved" count={shopCounts.approved} active={shopFilter === 'APPROVED'} activeBg={C.greenSoft} activeFg="#047857" onPress={() => setShopFilter('APPROVED')} />
              <FilterChip label="Rejected" count={shopCounts.rejected} active={shopFilter === 'REJECTED'} activeBg={C.redSoft} activeFg={C.red} onPress={() => setShopFilter('REJECTED')} />
            </ScrollView>

            {filteredShops.map((s) => (
              <View key={s._id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={styles.shopIconCircle}>
                    <Text style={{ fontSize: 20 }}>🏪</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.shopTitle}>{s.name}</Text>
                    <Text style={styles.muted}>
                      📍 {s.address?.city} • Owner: {s.ownerId?.name || 'Vendor'}
                    </Text>
                  </View>
                  <StatusPill status={s.verificationStatus} />
                </View>

                <View style={styles.rowGap}>
                  <TouchableOpacity
                    style={[styles.approveBtn, { flex: 1 }]}
                    onPress={() => handleShopApproval(s._id, 'APPROVED')}
                  >
                    <Text style={styles.btnWhite}>✓ Approve</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      s.verificationStatus === 'REJECTED' ? styles.rejectSolidBtn : styles.rejectOutlineBtn,
                      { flex: 1 },
                    ]}
                    onPress={() => handleShopApproval(s._id, 'REJECTED')}
                  >
                    <Text
                      style={
                        s.verificationStatus === 'REJECTED' ? styles.btnWhite : styles.rejectOutlineText
                      }
                    >
                      ✕ Reject
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}

        {tab === 'barcodes' && (
          <View style={{ gap: 12 }}>
            <View>
              <Text style={styles.pageTitle}>Barcodes</Text>
              <Text style={styles.pageSub}>Conflict & catalog monitoring</Text>
            </View>

            <View style={styles.searchBox}>
              <Text style={styles.searchIcon}>🔍</Text>
              <TextInput
                style={styles.searchInput}
                placeholder="Search barcode, SKU, or product..."
                placeholderTextColor="#94A3B8"
                value={search}
                onChangeText={setSearch}
              />
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              <FilterChip label="All" count={products.length} active={barcodeFilter === 'ALL'} activeBg="#EEF2FF" activeFg={C.ink} onPress={() => setBarcodeFilter('ALL')} />
              <FilterChip label="Pending Review" count={pendingBarcodes.length} active={barcodeFilter === 'PENDING'} activeBg={C.amberSoft} activeFg={C.amber} onPress={() => setBarcodeFilter('PENDING')} />
              <FilterChip label="Conflicts" count={conflicts.length} active={barcodeFilter === 'CONFLICTS'} activeBg={C.greenSoft} activeFg="#047857" onPress={() => setBarcodeFilter('CONFLICTS')} />
              <FilterChip label="Verified" count={products.length} active={barcodeFilter === 'VERIFIED'} activeBg={C.greenSoft} activeFg="#047857" onPress={() => setBarcodeFilter('VERIFIED')} />
            </ScrollView>

            {/* Admin Scanner + Auto-Create Category Card */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Admin Scanner & Auto-Create Category</Text>
              <View style={styles.rowGap}>
                <TextInput
                  style={[styles.searchInput, { borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingHorizontal: 10 }]}
                  placeholder="Barcode (scan or type)"
                  placeholderTextColor="#94A3B8"
                  value={adminBarcode}
                  onChangeText={setAdminBarcode}
                />
                <TouchableOpacity style={styles.smallBlueBtn} onPress={openAdminScanner}>
                  <Text style={styles.btnWhite}>📷 Scan</Text>
                </TouchableOpacity>
              </View>
              <TextInput
                style={[styles.searchInput, { borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingHorizontal: 10 }]}
                placeholder="Product Name (e.g. Aashirvaad Atta)"
                placeholderTextColor="#94A3B8"
                value={adminProdForm.name}
                onChangeText={(v) => setAdminProdForm({ ...adminProdForm, name: v })}
              />
              <View style={styles.rowGap}>
                <TextInput
                  style={[styles.searchInput, { borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingHorizontal: 10 }]}
                  placeholder="Brand"
                  placeholderTextColor="#94A3B8"
                  value={adminProdForm.brand}
                  onChangeText={(v) => setAdminProdForm({ ...adminProdForm, brand: v })}
                />
                <TextInput
                  style={[styles.searchInput, { borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingHorizontal: 10 }]}
                  placeholder="Category (auto-created!)"
                  placeholderTextColor="#94A3B8"
                  value={adminProdForm.categoryName}
                  onChangeText={(v) => setAdminProdForm({ ...adminProdForm, categoryName: v })}
                />
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                {[
                  ['250', 'gram'],
                  ['500', 'gram'],
                  ['1', 'kg'],
                  ['5', 'kg'],
                  ['500', 'ml'],
                  ['1', 'litre'],
                  ['1', 'piece'],
                ].map(([sz, un]) => {
                  const active = adminProdForm.packageSize === sz && adminProdForm.unit === un;
                  return (
                    <TouchableOpacity
                      key={`${sz}-${un}`}
                      style={[
                        styles.filterChip,
                        active && { backgroundColor: C.orangeSoft, borderColor: C.orange },
                      ]}
                      onPress={() => setAdminProdForm({ ...adminProdForm, packageSize: sz, unit: un })}
                    >
                      <Text style={styles.filterText}>{sz} {un}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
              <TouchableOpacity style={styles.approveBtn} onPress={handleAdminAddProduct}>
                <Text style={styles.btnWhite}>✓ Save Product & Category (Verified)</Text>
              </TouchableOpacity>
            </View>

            {/* Pending Vendor Barcode Submissions */}
            {pendingBarcodes.length > 0 && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Pending Vendor Approvals ({pendingBarcodes.length})</Text>
                {pendingBarcodes.map((b) => (
                  <View key={b._id} style={[styles.verifiedRow, { flexDirection: 'column', alignItems: 'stretch', gap: 6 }]}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.verifiedTitle}>
                        {b.productId?.name} ({b.productId?.packageSize} {b.productId?.unit})
                      </Text>
                      <StatusPill status="PENDING" />
                    </View>
                    <Text style={styles.muted}>#{b.barcode} • {b.productId?.categoryId?.name || 'Category'}</Text>
                    <View style={styles.rowGap}>
                      <TouchableOpacity style={[styles.smallApproveBtn, { flex: 1, alignItems: 'center' }]} onPress={() => handleResolveBarcode(b._id, 'VERIFIED')}>
                        <Text style={styles.btnWhite}>✓ Approve</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={[styles.rejectSolidBtn, { flex: 1 }]} onPress={() => handleResolveBarcode(b._id, 'REJECTED')}>
                        <Text style={styles.btnWhite}>✕ Reject</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}

            {/* Admin Price Editor across Vendor Listings */}
            {allListings.length > 0 && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Edit Shop Product Prices</Text>
                {allListings.slice(0, 10).map((l) => (
                  <View key={l._id} style={[styles.verifiedRow, { flexDirection: 'column', alignItems: 'stretch', gap: 6 }]}>
                    <Text style={styles.verifiedTitle}>
                      {l.productId?.name} ({l.productId?.packageSize} {l.productId?.unit}) — {l.shopId?.name}
                    </Text>
                    <View style={styles.rowGap}>
                      <TextInput
                        style={[styles.searchInput, { borderWidth: 1, borderColor: C.border, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 }]}
                        placeholder={`Current ₹${l.sellingPricePaise / 100}`}
                        placeholderTextColor="#94A3B8"
                        keyboardType="numeric"
                        value={priceEditMap[l._id] ?? ''}
                        onChangeText={(v) => setPriceEditMap({ ...priceEditMap, [l._id]: v })}
                      />
                      <TouchableOpacity style={styles.smallBlueBtn} onPress={() => handleAdminUpdatePrice(l._id)}>
                        <Text style={styles.btnWhite}>Save ₹</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}

            {conflicts.length === 0 ? (
              <View style={styles.allClearCard}>
                <View style={styles.allClearIcon}>
                  <Text style={{ fontSize: 26 }}>✓</Text>
                </View>
                <Text style={styles.allClearTitle}>All Clear</Text>
                <Text style={styles.muted}>No open barcode conflicts to review.</Text>
                <TouchableOpacity style={styles.outlineAmberBtn} onPress={loadAdmin}>
                  <Text style={styles.outlineAmberText}>Refresh Catalog</Text>
                </TouchableOpacity>
              </View>
            ) : (
              conflicts.map((c) => (
                <View key={c._id} style={styles.card}>
                  <Text style={styles.cardTitle}>
                    {c.barcode} — {c.productId?.name}
                  </Text>
                  <TouchableOpacity
                    style={styles.approveBtn}
                    onPress={() => handleResolveBarcode(c._id)}
                  >
                    <Text style={styles.btnWhite}>✓ Verify & Resolve</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Recently Verified</Text>
              {verifiedProducts.slice(0, 6).map((p) => (
                <View key={p._id} style={styles.verifiedRow}>
                  <View style={styles.barcodeIconBox}>
                    <Text style={{ fontSize: 16 }}>▦</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.verifiedTitle}>
                      {p.name} {p.packageSize} {p.unit}
                    </Text>
                    <Text style={styles.muted}>#{p.barcode || 'SKU'}</Text>
                  </View>
                  <StatusPill status="VERIFIED" />
                </View>
              ))}
            </View>
          </View>
        )}

        {tab === 'orders' && (
          <View style={{ gap: 12 }}>
            <View>
              <Text style={styles.pageTitle}>Orders</Text>
              <Text style={styles.pageSub}>Real-time order tracking</Text>
            </View>

            <View style={styles.searchBox}>
              <Text style={styles.searchIcon}>🔍</Text>
              <TextInput
                style={styles.searchInput}
                placeholder="Search order ID, shop, or customer..."
                placeholderTextColor="#94A3B8"
                value={search}
                onChangeText={setSearch}
              />
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              <FilterChip label="All" count={orderCounts.all} active={orderFilter === 'ALL'} activeBg="#EEF2FF" activeFg={C.ink} onPress={() => setOrderFilter('ALL')} />
              <FilterChip label="Pending" count={orderCounts.pending} active={orderFilter === 'PENDING'} activeBg={C.amberSoft} activeFg={C.amber} onPress={() => setOrderFilter('PENDING')} />
              <FilterChip label="Processing" count={orderCounts.processing} active={orderFilter === 'PROCESSING'} activeBg={C.blueSoft} activeFg={C.blue} onPress={() => setOrderFilter('PROCESSING')} />
              <FilterChip label="Delivered" count={orderCounts.delivered} active={orderFilter === 'DELIVERED'} activeBg={C.greenSoft} activeFg="#047857" onPress={() => setOrderFilter('DELIVERED')} />
            </ScrollView>

            {filteredOrders.map((o) => (
              <View key={o._id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.shopTitle}>#{o.orderNumber}</Text>
                  <StatusPill status={o.status} />
                </View>
                <Text style={styles.muted}>🏪 {o.shopId?.name || 'Shop'}</Text>
                <View style={styles.rowBetween}>
                  <Text style={styles.muted}>
                    {formatRupees(o.totalPaise)} • {o.items?.length || 0} items
                  </Text>
                  <View style={styles.rowGap}>
                    {o.status === 'PLACED' && (
                      <TouchableOpacity
                        style={styles.smallApproveBtn}
                        onPress={() => handleOrderAction(o._id, 'ACCEPTED')}
                      >
                        <Text style={styles.btnWhite}>✓ Accept</Text>
                      </TouchableOpacity>
                    )}
                    {['ACCEPTED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY'].includes(o.status) && (
                      <TouchableOpacity
                        style={styles.smallBlueBtn}
                        onPress={() => handleOrderAction(o._id, 'DELIVERED')}
                      >
                        <Text style={styles.btnWhite}>✓ Mark Delivered</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {toast ? (
        <View style={styles.toast}>
          <Text style={styles.toastText}>✓ {toast}</Text>
          <TouchableOpacity onPress={() => setToast('')}>
            <Text style={styles.toastClose}>✕</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Admin Camera Scanner Modal */}
      <Modal visible={cameraOpen} animationType="slide">
        <View style={{ flex: 1, backgroundColor: '#000' }}>
          <CameraView
            style={{ flex: 1 }}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128'] }}
            onBarcodeScanned={handleAdminScan}
          />
          <View style={{ position: 'absolute', bottom: 48, left: 0, right: 0, alignItems: 'center' }}>
            <TouchableOpacity style={styles.rejectSolidBtn} onPress={() => setCameraOpen(false)}>
              <Text style={styles.btnWhite}>  Close Camera  </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Bottom Tab Bar matching Screenshots */}
      <View style={styles.bottomNav}>
        {[
          ['overview', '🏠', 'Overview'],
          ['shops', '🏪', 'Shops'],
          ['barcodes', '▦', 'Barcodes'],
          ['orders', '🧾', 'Orders'],
        ].map(([k, icon, label]) => {
          const active = tab === k;
          return (
            <TouchableOpacity key={k} style={styles.navItem} onPress={() => setTab(k)}>
              <View style={[styles.navTopBar, active && styles.navTopBarActive]} />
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
  root: { flex: 1, backgroundColor: C.bg },
  header: {
    backgroundColor: C.headerBg,
    paddingTop: TOP_PAD,
    paddingHorizontal: 16,
    paddingBottom: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: C.orange,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: { color: '#FFFFFF', fontSize: 16, fontWeight: '900' },
  headerTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
  headerSub: { color: '#94A3B8', fontSize: 11, fontWeight: '700', letterSpacing: 0.6 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bellBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bellIcon: { fontSize: 15 },
  bellDot: {
    position: 'absolute',
    top: 6,
    right: 7,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: C.red,
  },
  logoutBtn: {
    borderWidth: 1,
    borderColor: 'rgba(255,138,0,0.6)',
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  logoutText: { color: C.orange, fontSize: 12, fontWeight: '800' },
  body: { padding: 14, gap: 12, paddingBottom: 24 },
  pageTitle: { fontSize: 22, fontWeight: '900', color: C.ink },
  pageSub: { fontSize: 12.5, color: C.muted, marginTop: 1 },
  errorBanner: { backgroundColor: C.redSoft, borderRadius: 12, padding: 10 },
  errorText: { color: C.red, fontWeight: '700', fontSize: 12.5 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: {
    width: '48%',
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    borderColor: C.border,
    elevation: 1,
    gap: 10,
  },
  kpiTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  kpiIconBox: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  kpiEmoji: { fontSize: 18 },
  kpiLabel: { fontSize: 11.5, color: C.muted, fontWeight: '600' },
  kpiNum: { fontSize: 22, fontWeight: '900', color: C.ink },
  microPill: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  microText: { fontSize: 10.5, fontWeight: '800' },
  card: {
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: C.border,
    elevation: 1,
    gap: 10,
  },
  cardTitle: { fontSize: 15.5, fontWeight: '800', color: C.ink },
  weekPill: { borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 },
  weekPillText: { fontSize: 11.5, fontWeight: '700', color: C.ink },
  chartRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 110, paddingTop: 10 },
  barCol: { flex: 1, alignItems: 'center', gap: 6 },
  barTrack: { width: 22, height: 84, justifyContent: 'flex-end' },
  barFill: { width: '100%', borderRadius: 6 },
  barLabel: { fontSize: 11, fontWeight: '700', color: C.muted },
  activityRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  activityDot: { width: 9, height: 9, borderRadius: 5 },
  activityText: { fontSize: 13, color: C.ink, fontWeight: '600', flex: 1 },
  linkText: { fontSize: 12, fontWeight: '800', color: C.blue },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  searchIcon: { fontSize: 14, marginRight: 6 },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 13.5, color: C.ink },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  filterText: { fontSize: 12.5, fontWeight: '700', color: '#475569' },
  countBadge: { backgroundColor: '#F1F5F9', borderRadius: 10, paddingHorizontal: 6, paddingVertical: 1 },
  countText: { fontSize: 11, fontWeight: '800', color: '#334155' },
  shopIconCircle: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.greenSoft, justifyContent: 'center', alignItems: 'center' },
  shopTitle: { fontSize: 15.5, fontWeight: '800', color: C.ink },
  approveBtn: { backgroundColor: C.green, borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  rejectSolidBtn: { backgroundColor: C.red, borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  rejectOutlineBtn: { borderWidth: 1.3, borderColor: '#FCA5A5', backgroundColor: '#FFF5F5', borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  rejectOutlineText: { color: C.red, fontSize: 13, fontWeight: '800' },
  smallApproveBtn: { backgroundColor: C.green, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 7 },
  smallBlueBtn: { backgroundColor: C.blue, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 7 },
  btnWhite: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' },
  allClearCard: {
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    gap: 8,
  },
  allClearIcon: { width: 58, height: 58, borderRadius: 29, backgroundColor: C.greenSoft, justifyContent: 'center', alignItems: 'center' },
  allClearTitle: { fontSize: 19, fontWeight: '900', color: C.ink },
  outlineAmberBtn: { width: '100%', marginTop: 8, borderWidth: 1.3, borderColor: C.orange, borderRadius: 10, paddingVertical: 11, alignItems: 'center' },
  outlineAmberText: { color: C.ink, fontSize: 13, fontWeight: '800' },
  verifiedRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  barcodeIconBox: { width: 34, height: 34, borderRadius: 9, backgroundColor: C.greenSoft, justifyContent: 'center', alignItems: 'center' },
  verifiedTitle: { fontSize: 13.5, fontWeight: '700', color: C.ink },
  muted: { color: C.muted, fontSize: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  rowGap: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  pillText: { fontSize: 10.5, fontWeight: '800' },
  toast: {
    marginHorizontal: 14,
    marginBottom: 8,
    backgroundColor: C.greenSoft,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  toastText: { color: '#047857', fontWeight: '800', fontSize: 12.5 },
  toastClose: { color: '#475569', fontSize: 14, fontWeight: '700' },
  bottomNav: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: C.border,
    backgroundColor: C.card,
    paddingBottom: 8,
  },
  navItem: { flex: 1, alignItems: 'center', gap: 2 },
  navTopBar: { width: 28, height: 3, backgroundColor: 'transparent', marginBottom: 4, borderBottomLeftRadius: 3, borderBottomRightRadius: 3 },
  navTopBarActive: { backgroundColor: C.orange },
  navIcon: { fontSize: 17 },
  navLabel: { fontSize: 10.5, fontWeight: '700', color: C.muted },
  navLabelActive: { color: C.orange, fontWeight: '900' },
});

