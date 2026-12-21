import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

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
      setShops(sh.shops || []);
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
        <View>
          <Text style={styles.title}>DukaanGo {user.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Admin'}</Text>
          <Text style={styles.subtitle}>{user.name}</Text>
        </View>
        <TouchableOpacity onPress={onLogout}>
          <Text style={styles.logout}>Logout</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        {error ? <Text style={styles.err}>{error}</Text> : null}
        {notice ? <Text style={styles.ok}>{notice}</Text> : null}

        {tab === 'overview' && overview && (
          <View style={{ gap: 10 }}>
            <View style={styles.statsRow}>
              <View style={styles.card}><Text style={styles.statNum}>{overview.totalUsers}</Text><Text style={styles.muted}>Users</Text></View>
              <View style={styles.card}><Text style={styles.statNum}>{overview.totalShops}</Text><Text style={styles.muted}>Shops</Text></View>
            </View>
            <View style={styles.statsRow}>
              <View style={styles.card}><Text style={styles.statNum}>{overview.pendingShops}</Text><Text style={styles.muted}>Pending Shops</Text></View>
              <View style={styles.card}><Text style={styles.statNum}>{formatRupees(overview.totalRevenuePaise)}</Text><Text style={styles.muted}>GMV</Text></View>
            </View>
          </View>
        )}

        {tab === 'shops' && (
          <View style={{ gap: 10 }}>
            {shops.map((s) => (
              <View key={s._id} style={styles.card}>
                <Text style={styles.cardTitle}>{s.name} · {s.verificationStatus}</Text>
                <Text style={styles.muted}>{s.address?.city} · Owner: {s.ownerId?.name}</Text>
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
          <View style={{ gap: 10 }}>
            {conflicts.length === 0 ? (
              <Text style={styles.muted}>No open barcode conflicts.</Text>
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
          <View style={{ gap: 10 }}>
            {orders.map((o) => (
              <View key={o._id} style={styles.card}>
                <Text style={styles.cardTitle}>{o.orderNumber} · {o.status}</Text>
                <Text style={styles.muted}>{o.shopId?.name} → {o.customerId?.name} · {formatRupees(o.totalPaise)}</Text>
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
            <Text style={[styles.tabText, tab === k && styles.tabActive]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F7F8FA' },
  header: { backgroundColor: '#14213D', padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  subtitle: { color: '#CBD5E1', fontSize: 12 },
  logout: { color: '#FF8A00', fontWeight: '700', fontSize: 13 },
  body: { padding: 14, gap: 12 },
  err: { color: '#D64545', fontWeight: '600' },
  ok: { color: '#16865C', fontWeight: '600' },
  muted: { color: '#697586', fontSize: 12 },
  statsRow: { flexDirection: 'row', gap: 10 },
  card: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#E2E8F0', gap: 8 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#14213D' },
  statNum: { fontSize: 22, fontWeight: '800', color: '#14213D' },
  successBtn: { backgroundColor: '#16865C', padding: 10, borderRadius: 8, alignItems: 'center' },
  dangerBtn: { backgroundColor: '#D64545', padding: 10, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  rowGap: { flexDirection: 'row', gap: 8 },
  tabBar: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#E2E8F0', backgroundColor: '#FFFFFF' },
  tabBtn: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabText: { fontSize: 12, fontWeight: '600', color: '#697586' },
  tabActive: { color: '#FF8A00', fontWeight: '700' },
});
