import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

function formatRupees(paise) {
  return `₹${(Number(paise || 0) / 100).toFixed(2).replace(/\.00$/, '')}`;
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

  const [shopForm, setShopForm] = useState({ name: '', line1: '', city: 'Indore', pincode: '452001' });
  const [barcode, setBarcode] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [prodForm, setProdForm] = useState({ name: '', brand: '', variant: '', packageSize: '500', unit: 'ml' });
  const [priceForm, setPriceForm] = useState({ sellingRupees: '', stock: '20' });
  const [counterMap, setCounterMap] = useState({});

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

  async function handleCreateShop() {
    setError('');
    try {
      const res = await api.post('/shops', {
        name: shopForm.name.trim(),
        phone: user.phone,
        categories: ['grocery', 'dairy'],
        address: { line1: shopForm.line1.trim(), city: shopForm.city.trim(), state: 'MP', pincode: shopForm.pincode.trim() },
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

  async function handleLookupBarcode() {
    if (!barcode.trim() || !activeShopId) return;
    setError('');
    setNotice('');
    try {
      const data = await api.get(`/barcodes/${encodeURIComponent(barcode.trim())}/lookup?shopId=${activeShopId}`);
      setScanResult(data);
      if (data.existingListing) {
        setPriceForm({
          sellingRupees: String(data.existingListing.sellingPricePaise / 100),
          stock: String(data.existingListing.stockQuantity),
        });
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSaveProduct() {
    setError('');
    try {
      let productId = scanResult?.product?._id;
      if (!productId) {
        const categoryId = categories[0]?._id;
        if (!categoryId) {
          setError('No category found. Ask Admin to seed/create a category first.');
          return;
        }
        const reg = await api.post('/barcodes/register', {
          barcode: scanResult.barcode,
          shopId: activeShopId,
          categoryId,
          ...prodForm,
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
        setNotice('Product added to your shop!');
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
        ...(action === 'COUNTER' ? { counterUnitPricePaise: Math.round(Number(counterMap[offerId]) * 100) } : {}),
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

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Shopkeeper Dashboard</Text>
          <Text style={styles.subtitle}>{activeShop?.name || user.name}</Text>
        </View>
        <TouchableOpacity onPress={onLogout}>
          <Text style={styles.logout}>Logout</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        {error ? <Text style={styles.err}>{error}</Text> : null}
        {notice ? <Text style={styles.ok}>{notice}</Text> : null}

        {shops.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Register Your Shop</Text>
            <TextInput style={styles.input} placeholder="Shop Name (e.g. Gupta Kirana)" value={shopForm.name} onChangeText={(v) => setShopForm({ ...shopForm, name: v })} />
            <TextInput style={styles.input} placeholder="Shop Address" value={shopForm.line1} onChangeText={(v) => setShopForm({ ...shopForm, line1: v })} />
            <TextInput style={styles.input} placeholder="City" value={shopForm.city} onChangeText={(v) => setShopForm({ ...shopForm, city: v })} />
            <TextInput style={styles.input} placeholder="6-digit Pincode" value={shopForm.pincode} onChangeText={(v) => setShopForm({ ...shopForm, pincode: v })} />
            <TouchableOpacity style={styles.accentBtn} onPress={handleCreateShop}>
              <Text style={styles.btnText}>Submit Shop for Approval</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {tab === 'dashboard' && (
              <View style={{ gap: 10 }}>
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>{activeShop?.name}</Text>
                  <Text style={styles.muted}>Status: {activeShop?.verificationStatus}</Text>
                  <TouchableOpacity
                    style={activeShop?.isOpenNow ? styles.successBtn : styles.dangerBtn}
                    onPress={() => handleToggleOpen(activeShop)}
                  >
                    <Text style={styles.btnText}>
                      {activeShop?.isOpenNow ? 'Shop OPEN (Tap to Close)' : 'Shop CLOSED (Tap to Open)'}
                    </Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.statsRow}>
                  <View style={styles.statCard}><Text style={styles.statNum}>{listings.length}</Text><Text style={styles.muted}>Products</Text></View>
                  <View style={styles.statCard}><Text style={styles.statNum}>{orders.length}</Text><Text style={styles.muted}>Orders</Text></View>
                  <View style={styles.statCard}><Text style={styles.statNum}>{offers.filter((o) => o.status === 'PENDING').length}</Text><Text style={styles.muted}>Bargains</Text></View>
                </View>
              </View>
            )}

            {tab === 'barcode' && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Barcode Scan / Lookup</Text>
                <TextInput style={styles.input} placeholder="Enter Barcode (e.g. 8901262010016)" value={barcode} onChangeText={setBarcode} />
                <TouchableOpacity style={styles.primaryBtn} onPress={handleLookupBarcode}>
                  <Text style={styles.btnText}>Lookup Barcode</Text>
                </TouchableOpacity>

                {scanResult && (
                  <View style={{ gap: 8, marginTop: 8 }}>
                    <Text style={styles.ok}>Status: {scanResult.status}</Text>
                    {scanResult.product ? (
                      <Text style={styles.muted}>
                        {scanResult.product.name} ({scanResult.product.packageSize} {scanResult.product.unit})
                      </Text>
                    ) : (
                      <>
                        <TextInput style={styles.input} placeholder="Product Name" value={prodForm.name} onChangeText={(v) => setProdForm({ ...prodForm, name: v })} />
                        <TextInput style={styles.input} placeholder="Brand" value={prodForm.brand} onChangeText={(v) => setProdForm({ ...prodForm, brand: v })} />
                        <TextInput style={styles.input} placeholder="Size (e.g. 500)" value={prodForm.packageSize} onChangeText={(v) => setProdForm({ ...prodForm, packageSize: v })} />
                      </>
                    )}
                    <TextInput style={styles.input} placeholder="Selling Price (₹)" keyboardType="numeric" value={priceForm.sellingRupees} onChangeText={(v) => setPriceForm({ ...priceForm, sellingRupees: v })} />
                    <TextInput style={styles.input} placeholder="Stock Quantity" keyboardType="numeric" value={priceForm.stock} onChangeText={(v) => setPriceForm({ ...priceForm, stock: v })} />
                    <TouchableOpacity style={styles.accentBtn} onPress={handleSaveProduct}>
                      <Text style={styles.btnText}>{scanResult.existingListing ? 'Update Listing' : 'Save to My Shop'}</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}

            {tab === 'inventory' && (
              <View style={{ gap: 10 }}>
                <Text style={styles.cardTitle}>My Inventory ({listings.length})</Text>
                {listings.length === 0 ? (
                  <Text style={styles.muted}>No products yet. Use Barcode tab to add products.</Text>
                ) : (
                  listings.map((l) => (
                    <View key={l._id} style={styles.card}>
                      <Text style={styles.cardTitle}>
                        {l.productId?.name} ({l.productId?.packageSize} {l.productId?.unit})
                      </Text>
                      <Text style={styles.muted}>
                        {formatRupees(l.sellingPricePaise)} · Stock: {l.stockQuantity} ({l.availability})
                      </Text>
                      <View style={styles.rowGap}>
                        <TouchableOpacity style={[styles.outlineBtn, { flex: 1 }]} onPress={() => handleAdjustStock(l, -1)}>
                          <Text style={styles.outlineText}>-1 Stock</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.primaryBtn, { flex: 1 }]} onPress={() => handleAdjustStock(l, 5)}>
                          <Text style={styles.btnText}>+5 Stock</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))
                )}
              </View>
            )}

            {tab === 'orders' && (
              <View style={{ gap: 10 }}>
                <Text style={styles.cardTitle}>Incoming Orders ({orders.length})</Text>
                {orders.map((o) => (
                  <View key={o._id} style={styles.card}>
                    <Text style={styles.cardTitle}>{o.orderNumber} · {o.status}</Text>
                    <Text style={styles.muted}>{o.customerId?.name} · {formatRupees(o.totalPaise)}</Text>
                    <View style={styles.rowGap}>
                      {o.status === 'PLACED' && (
                        <>
                          <TouchableOpacity style={[styles.successBtn, { flex: 1 }]} onPress={() => handleOrderStatus(o._id, 'ACCEPTED')}>
                            <Text style={styles.btnText}>Accept</Text>
                          </TouchableOpacity>
                          <TouchableOpacity style={[styles.dangerBtn, { flex: 1 }]} onPress={() => handleOrderStatus(o._id, 'REJECTED')}>
                            <Text style={styles.btnText}>Reject</Text>
                          </TouchableOpacity>
                        </>
                      )}
                      {o.status === 'ACCEPTED' && (
                        <TouchableOpacity style={[styles.primaryBtn, { flex: 1 }]} onPress={() => handleOrderStatus(o._id, 'PREPARING')}>
                          <Text style={styles.btnText}>Preparing</Text>
                        </TouchableOpacity>
                      )}
                      {o.status === 'PREPARING' && (
                        <TouchableOpacity style={[styles.accentBtn, { flex: 1 }]} onPress={() => handleOrderStatus(o._id, 'READY')}>
                          <Text style={styles.btnText}>Ready</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                ))}
              </View>
            )}

            {tab === 'bargains' && (
              <View style={{ gap: 10 }}>
                <Text style={styles.cardTitle}>Customer Bargains ({offers.length})</Text>
                {offers.map((of) => (
                  <View key={of._id} style={styles.card}>
                    <Text style={styles.cardTitle}>{of.productId?.name} ({of.quantity}x) · {of.status}</Text>
                    <Text style={styles.muted}>
                      Original: {formatRupees(of.originalUnitPricePaise)} · Offered: {formatRupees(of.proposedUnitPricePaise)}
                    </Text>
                    {of.status === 'PENDING' && (
                      <>
                        <TextInput
                          style={styles.input}
                          placeholder="Counter price ₹/unit"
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
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>

      <View style={styles.tabBar}>
        {[
          ['dashboard', 'Home'],
          ['barcode', 'Barcode'],
          ['inventory', 'Stock'],
          ['orders', 'Orders'],
          ['bargains', 'Bargains'],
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
  card: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#E2E8F0', gap: 8 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#14213D' },
  statsRow: { flexDirection: 'row', gap: 8 },
  statCard: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 12, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0' },
  statNum: { fontSize: 20, fontWeight: '800', color: '#14213D' },
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 10, fontSize: 14 },
  primaryBtn: { backgroundColor: '#14213D', padding: 10, borderRadius: 8, alignItems: 'center' },
  accentBtn: { backgroundColor: '#FF8A00', padding: 10, borderRadius: 8, alignItems: 'center' },
  successBtn: { backgroundColor: '#16865C', padding: 10, borderRadius: 8, alignItems: 'center' },
  dangerBtn: { backgroundColor: '#D64545', padding: 10, borderRadius: 8, alignItems: 'center' },
  outlineBtn: { borderWidth: 1, borderColor: '#14213D', padding: 10, borderRadius: 8, alignItems: 'center' },
  outlineText: { color: '#14213D', fontWeight: '700', fontSize: 12 },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  rowGap: { flexDirection: 'row', gap: 8 },
  tabBar: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#E2E8F0', backgroundColor: '#FFFFFF' },
  tabBtn: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabText: { fontSize: 11, fontWeight: '600', color: '#697586' },
  tabActive: { color: '#FF8A00', fontWeight: '700' },
});
