import React, { useEffect, useState } from 'react';
import { Platform, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

function formatRupees(paise) {
  return `₹${(Number(paise || 0) / 100).toFixed(2).replace(/\.00$/, '')}`;
}

export default function AdminDashboard({ api, user, onLogout }) {
  const [tab, setTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [shops, setShops] = useState([]);
  const [conflicts, setConflicts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    loadAdmin();
  }, []);

  async function loadAdmin() {
    setError('');
    try {
      const [ov, sh, cf, ord] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/admin/shops'),
        api.get('/barcodes/conflicts'),
        api.get('/orders'),
      ]);
      setOverview(ov);
      const sortedShops = [...(sh.shops || [])].sort((a, b) => {
        if (a.verificationStatus === 'PENDING' && b.verificationStatus !== 'PENDING') return -1;
        if (b.verificationStatus === 'PENDING' && a.verificationStatus !== 'PENDING') return 1;
        return 0;
      });
      setShops(sortedShops);
      setConflicts(cf.conflicts || []);
      setOrders(ord.orders || []);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleShopApproval(shopId, status) {
    setError('');
    try {
      await api.patch(`/shops/${shopId}/approval`, { status });
      setNotice(`Shop ${status}`);
      await loadAdmin();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleResolveBarcode(barcodeId) {
    setError('');
    try {
      await api.post('/barcodes/verify', { barcodeId, verificationStatus: 'VERIFIED' });
      setNotice('Barcode verified & resolved');
      await loadAdmin();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoText}>DG</Text>
          </View>
          <View>
            <Text style={styles.title}>
              {user.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Admin Console'}
            </Text>
            <Text style={styles.subtitle}>{user.name}</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.logoutChip} onPress={onLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {error ? (
          <View style={styles.alertErr}><Text style={styles.errText}>{error}</Text></View>
        ) : null}
        {notice ? (
          <View style={styles.alertOk}><Text style={styles.okText}>{notice}</Text></View>
        ) : null}

        {tab === 'overview' && overview && (
          <View style={{ gap: 12 }}>
            <View style={styles.heroBanner}>
              <Text style={styles.bannerLabel}>PLATFORM GMV</Text>
              <Text style={styles.bannerValue}>{formatRupees(overview.totalRevenuePaise)}</Text>
              <Text style={styles.bannerSub}>{overview.totalOrders} total orders across {overview.totalShops} shops</Text>
            </View>
            <View style={styles.kpiGrid}>
              <View style={styles.kpiCard}>
                <Text style={styles.muted}>Total Users</Text>
                <Text style={styles.kpiNum}>{overview.totalUsers}</Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={styles.muted}>Pending Shops</Text>
                <Text style={[styles.kpiNum, { color: '#FF8A00' }]}>{overview.pendingShops}</Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={styles.muted}>Central Products</Text>
                <Text style={styles.kpiNum}>{overview.totalProducts}</Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={styles.muted}>Barcode Conflicts</Text>
                <Text style={[styles.kpiNum, { color: '#D64545' }]}>{overview.barcodeConflicts}</Text>
              </View>
            </View>
          </View>
        )}

        {tab === 'shops' && (
          <View style={{ gap: 12 }}>
            {shops.map((s) => (
              <View key={s._id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>{s.name}</Text>
                  <View
                    style={[
                      styles.pill,
                      {
                        backgroundColor:
                          s.verificationStatus === 'APPROVED'
                            ? '#E6F4EE'
                            : s.verificationStatus === 'REJECTED'
                              ? '#FDECEC'
                              : '#FFF4E5',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.pillText,
                        {
                          color:
                            s.verificationStatus === 'APPROVED'
                              ? '#16865C'
                              : s.verificationStatus === 'REJECTED'
                                ? '#D64545'
                                : '#B86200',
                        },
                      ]}
                    >
                      {s.verificationStatus}
                    </Text>
                  </View>
                </View>
                <Text style={styles.muted}>
                  {s.address?.city} · Owner: {s.ownerId?.name}
                </Text>
                <View style={styles.rowGap}>
                  <TouchableOpacity style={[styles.successBtn, { flex: 1 }]} onPress={() => handleShopApproval(s._id, 'APPROVED')}>
                    <Text style={styles.btnText}>Approve</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.dangerBtn, { flex: 1 }]} onPress={() => handleShopApproval(s._id, 'REJECTED')}>
                    <Text style={styles.btnText}>Reject</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}

        {tab === 'conflicts' && (
          <View style={{ gap: 12 }}>
            {conflicts.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.cardTitle}>All Clear</Text>
                <Text style={styles.muted}>No open barcode conflicts to review.</Text>
              </View>
            ) : (
              conflicts.map((c) => (
                <View key={c._id} style={styles.card}>
                  <Text style={styles.cardTitle}>{c.barcode} — {c.productId?.name}</Text>
                  <TouchableOpacity style={styles.successBtn} onPress={() => handleResolveBarcode(c._id)}>
                    <Text style={styles.btnText}>Verify & Resolve</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        )}

        {tab === 'orders' && (
          <View style={{ gap: 12 }}>
            {orders.map((o) => (
              <View key={o._id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>{o.orderNumber}</Text>
                  <Text style={styles.price}>{formatRupees(o.totalPaise)}</Text>
                </View>
                <Text style={styles.muted}>
                  {o.shopId?.name} → {o.customerId?.name} · {o.status}
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <View style={styles.tabBar}>
        {[
          ['overview', 'Overview'],
          ['shops', 'Shops'],
          ['conflicts', 'Barcodes'],
          ['orders', 'Orders'],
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
  body: { padding: 14, gap: 12 },
  alertErr: { backgroundColor: '#FDECEC', borderRadius: 10, padding: 10 },
  errText: { color: '#D64545', fontWeight: '600' },
  alertOk: { backgroundColor: '#E6F4EE', borderRadius: 10, padding: 10 },
  okText: { color: '#16865C', fontWeight: '600' },
  heroBanner: { backgroundColor: '#14213D', borderRadius: 18, padding: 20, gap: 4 },
  bannerLabel: { color: '#FF8A00', fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  bannerValue: { color: '#FFFFFF', fontSize: 32, fontWeight: '800' },
  bannerSub: { color: '#CBD5E1', fontSize: 12 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: { width: '48%', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#E5EAF2' },
  kpiNum: { fontSize: 24, fontWeight: '800', color: '#14213D', marginTop: 4 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 15, borderWidth: 1, borderColor: '#E5EAF2', gap: 8 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#14213D' },
  price: { fontSize: 15, fontWeight: '800', color: '#16865C' },
  muted: { color: '#697586', fontSize: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowGap: { flexDirection: 'row', gap: 8 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  pillText: { fontSize: 10, fontWeight: '800' },
  successBtn: { backgroundColor: '#16865C', padding: 10, borderRadius: 10, alignItems: 'center' },
  dangerBtn: { backgroundColor: '#D64545', padding: 10, borderRadius: 10, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  emptyCard: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 28, alignItems: 'center', borderWidth: 1, borderColor: '#E5EAF2', gap: 4 },
  tabBar: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#E5EAF2', backgroundColor: '#FFFFFF', paddingBottom: 6, paddingTop: 6 },
  tabBtn: { flex: 1, alignItems: 'center', gap: 3 },
  tabDot: { width: 18, height: 3, borderRadius: 2, backgroundColor: 'transparent' },
  tabDotActive: { backgroundColor: '#FF8A00' },
  tabText: { fontSize: 11, fontWeight: '600', color: '#697586' },
  tabActive: { color: '#14213D', fontWeight: '800' },
});
