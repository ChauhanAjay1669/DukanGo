import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Location from 'expo-location';
import * as SecureStore from 'expo-secure-store';
import { createApiClient } from '@dukaango/api-client';
import VendorDashboard from './src/VendorDashboard';
import AdminDashboard from './src/AdminDashboard';
import AuthScreen from './src/AuthScreen';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'https://dukango.onrender.com';
const AUTH_KEY = 'dukaango_customer_auth';

function formatRupees(paise) {
  return `₹${(Number(paise || 0) / 100).toFixed(2).replace(/\.00$/, '')}`;
}

export default function App() {
  const [auth, setAuthState] = useState({ user: null, accessToken: null, refreshToken: null });
  const authRef = useRef(auth);
  authRef.current = auth;

  const [tab, setTab] = useState('home'); // home | cart | orders | auth
  const [coords, setCoords] = useState({ lat: 22.7196, lng: 75.8577, label: 'Indore (Default)' });
  const [query, setQuery] = useState('');
  const [nearbyShops, setNearbyShops] = useState([]);
  const [results, setResults] = useState([]);
  const [cart, setCart] = useState({ items: [], subtotalPaise: 0, deliveryFeePaise: 0, totalPaise: 0 });
  const [orders, setOrders] = useState([]);
  const [offers, setOffers] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [deliveryMode, setDeliveryMode] = useState('PLATFORM_DELIVERY');
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Auth form
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ name: '', phone: '', password: '', role: 'CUSTOMER' });

  // Animated Splash Screen (1.6s smooth launch)
  const [showSplash, setShowSplash] = useState(true);
  const splashScale = useRef(new Animated.Value(0.6)).current;
  const splashOpacity = useRef(new Animated.Value(1)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const taglineY = useRef(new Animated.Value(16)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(splashScale, { toValue: 1, friction: 6, tension: 80, useNativeDriver: true }),
        Animated.timing(logoOpacity, { toValue: 1, duration: 450, useNativeDriver: true }),
        Animated.timing(taglineY, { toValue: 0, duration: 500, useNativeDriver: true }),
      ]),
      Animated.delay(750),
      Animated.timing(splashOpacity, { toValue: 0, duration: 350, useNativeDriver: true }),
    ]).start(() => setShowSplash(false));
  }, []);

  // Bargain modal
  const [bargainItem, setBargainItem] = useState(null);
  const [bargainQty, setBargainQty] = useState('1');
  const [bargainPrice, setBargainPrice] = useState('');

  // Shop shelf modal
  const [shopView, setShopView] = useState(null);
  const [shopListings, setShopListings] = useState([]);

  async function saveAuth(next) {
    setAuthState(next);
    authRef.current = next;
    await SecureStore.setItemAsync(AUTH_KEY, JSON.stringify(next));
  }

  async function clearAuth() {
    const empty = { user: null, accessToken: null, refreshToken: null };
    setAuthState(empty);
    authRef.current = empty;
    await SecureStore.deleteItemAsync(AUTH_KEY);
  }

  const api = useRef(
    createApiClient({
      baseUrl: API_URL,
      getToken: () => authRef.current?.accessToken,
      getRefreshToken: () => authRef.current?.refreshToken,
      onTokensRefreshed: (data) => saveAuth(data),
      onAuthFailure: () => clearAuth(),
    })
  ).current;

  useEffect(() => {
    (async () => {
      try {
        const stored = await SecureStore.getItemAsync(AUTH_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          setAuthState(parsed);
          authRef.current = parsed;
        }
      } catch {
        // Ignore storage read errors
      }
      await loadData();
    })();
  }, []);

  async function loadData() {
    setErrorMsg('');
    try {
      const shopData = await api.get(`/shops/nearby?lat=${coords.lat}&lng=${coords.lng}&radiusKm=10`);
      setNearbyShops(shopData.shops || []);
      if (authRef.current?.accessToken) {
        const [cData, oData, ofData, alData, adData] = await Promise.all([
          api.get('/cart'),
          api.get('/orders'),
          api.get('/offers/my'),
          api.get('/stock-alerts/my'),
          api.get('/addresses'),
        ]);
        setCart(cData.cart);
        setOrders(oData.orders || []);
        setOffers(ofData.offers || []);
        setAlerts(alData.alerts || []);
        setAddresses(adData.addresses || []);
      }
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function handleUseGps() {
    setErrorMsg('');
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      setErrorMsg('Location permission denied');
      return;
    }
    const loc = await Location.getCurrentPositionAsync({});
    setCoords({
      lat: Number(loc.coords.latitude.toFixed(5)),
      lng: Number(loc.coords.longitude.toFixed(5)),
      label: 'Current GPS',
    });
    setStatusMsg('Location updated via GPS!');
  }

  async function handleCompare() {
    if (!query.trim()) return;
    setErrorMsg('');
    try {
      const data = await api.get(
        `/comparison/search?q=${encodeURIComponent(query)}&lat=${coords.lat}&lng=${coords.lng}&includeOutOfStock=true`
      );
      setResults(data.results || []);
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function handleOpenShop(shop) {
    setErrorMsg('');
    try {
      const data = await api.get(`/shops/${shop._id}/products`);
      setShopView(shop);
      setShopListings(data.listings || []);
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function handleAddToCart(listingId) {
    if (!auth.user) {
      setTab('auth');
      return;
    }
    setErrorMsg('');
    try {
      const data = await api.post('/cart/items', { listingId, quantity: 1 });
      setCart(data.cart);
      setStatusMsg('Added to cart!');
    } catch (err) {
      if (err.code === 'DIFFERENT_SHOP_IN_CART') {
        const data = await api.post('/cart/items', { listingId, quantity: 1, replaceCart: true });
        setCart(data.cart);
        setStatusMsg('Cart switched to this shop!');
      } else {
        setErrorMsg(err.message);
      }
    }
  }

  async function handleNotifyRestock(listingId) {
    if (!auth.user) {
      setTab('auth');
      return;
    }
    setErrorMsg('');
    try {
      await api.post('/stock-alerts', { listingId });
      setStatusMsg('Restock alert set!');
      await loadData();
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function handleSubmitBargain() {
    if (!auth.user) {
      setBargainItem(null);
      setTab('auth');
      return;
    }
    setErrorMsg('');
    try {
      await api.post('/offers', {
        listingId: bargainItem.listingId,
        quantity: Number(bargainQty),
        proposedUnitPricePaise: Math.round(Number(bargainPrice) * 100),
        reason: 'BARGAIN',
      });
      setBargainItem(null);
      setStatusMsg('Bargain offer sent to shopkeeper!');
      await loadData();
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function handleCheckout() {
    setErrorMsg('');
    try {
      let addressId = addresses[0]?._id;
      if (deliveryMode !== 'STORE_PICKUP' && !addressId) {
        const addrRes = await api.post('/addresses', {
          label: 'Home',
          line1: '101 Main Road',
          city: 'Indore',
          state: 'MP',
          pincode: '452001',
          latitude: coords.lat,
          longitude: coords.lng,
          isDefault: true,
        });
        addressId = addrRes.address._id;
      }
      await api.post('/checkout', {
        ...(deliveryMode !== 'STORE_PICKUP' ? { addressId } : {}),
        deliveryMode,
        paymentMethod,
        idempotencyKey: `mob-${Date.now()}`,
      });
      setStatusMsg('Order placed!');
      await loadData();
      setTab('orders');
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function handleAuth() {
    setErrorMsg('');
    const digits = authForm.phone.replace(/\D/g, '');
    if (authMode === 'register') {
      if (authForm.name.trim().length < 2) {
        setErrorMsg('Please enter your full name (at least 2 characters).');
        return;
      }
      if (!/^[6-9]\d{9}$/.test(digits.slice(-10))) {
        setErrorMsg('Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.');
        return;
      }
      if (authForm.password.length < 8) {
        setErrorMsg('Password must be at least 8 characters long.');
        return;
      }
    }
    try {
      const data =
        authMode === 'login'
          ? await api.post('/auth/login', {
              identifier: authForm.phone.trim(),
              password: authForm.password,
            })
          : await api.post('/auth/register', {
              name: authForm.name.trim(),
              phone: digits.slice(-10),
              password: authForm.password,
              role: authForm.role,
            });
      await saveAuth(data);
      setStatusMsg(`Welcome, ${data.user.name} (${data.user.role})`);
      setTab('home');
      await loadData();
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  if (!showSplash && auth.user?.role === 'VENDOR') {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <VendorDashboard api={api} user={auth.user} onLogout={clearAuth} />
      </SafeAreaView>
    );
  }

  if (!showSplash && (auth.user?.role === 'ADMIN' || auth.user?.role === 'SUPER_ADMIN')) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <AdminDashboard api={api} user={auth.user} onLogout={clearAuth} />
      </SafeAreaView>
    );
  }

  if (!showSplash && tab === 'auth' && !auth.user) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <AuthScreen
          api={api}
          onAuthSuccess={async (data) => {
            await saveAuth(data);
            setStatusMsg(`Welcome, ${data.user.name} (${data.user.role})`);
            setTab('home');
            await loadData();
          }}
          onContinueGuest={() => setTab('home')}
        />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={styles.brandBadge}>
            <Text style={styles.brandBadgeText}>DG</Text>
          </View>
          <View>
            <Text style={styles.title}>DukaanGo</Text>
            <Text style={styles.subtitle}>Har Dukaan, Ab Online!</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.gpsBtn} onPress={handleUseGps}>
          <Text style={styles.gpsText}>{coords.label}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
        {statusMsg ? <Text style={styles.notice}>{statusMsg}</Text> : null}

        {tab === 'home' && (
          <>
            <View style={styles.heroCard}>
              <Text style={styles.heroEyebrow}>HYPERLOCAL PRICE COMPARISON</Text>
              <Text style={styles.heroHeading}>Compare Nearby Shop Prices</Text>
              <Text style={styles.heroSub}>Check real-time shelf stock, bargain prices & pickup free.</Text>
              <TextInput
                style={styles.heroInput}
                placeholder="Search Amul Taaza Milk, Atta, Rice..."
                placeholderTextColor="#94A3B8"
                value={query}
                onChangeText={setQuery}
              />
              <TouchableOpacity style={styles.accentBtn} onPress={handleCompare}>
                <Text style={styles.btnText}>Compare Nearby Prices</Text>
              </TouchableOpacity>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 2 }}>
              {['Milk', 'Atta', 'Rice', 'Oil', 'Bread', 'Sugar', 'Paneer'].map((chip) => (
                <TouchableOpacity
                  key={chip}
                  style={styles.quickChip}
                  onPress={() => {
                    setQuery(chip);
                  }}
                >
                  <Text style={styles.quickChipText}>{chip}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {results.map((item) => (
              <View key={item.product._id} style={styles.card}>
                <Text style={styles.cardTitle}>
                  {item.product.name} ({item.product.packageSize} {item.product.unit})
                </Text>
                {item.offers.map((o) => (
                  <View key={o.listingId} style={styles.offerBox}>
                    <View style={styles.offerRow}>
                      <Text style={styles.offerShop}>
                        {o.shopName} ({o.distanceKm} km) · Stock: {o.stockQuantity}
                      </Text>
                      <Text style={styles.offerPrice}>{formatRupees(o.finalPayablePaise)}</Text>
                    </View>
                    {o.stockQuantity > 0 ? (
                      <View style={styles.rowGap}>
                        <TouchableOpacity
                          style={[styles.primaryBtn, { flex: 1 }]}
                          onPress={() => handleAddToCart(o.listingId)}
                        >
                          <Text style={styles.btnText}>Add</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.outlineBtn, { flex: 1 }]}
                          onPress={() => {
                            setBargainItem(o);
                            setBargainPrice(String(Math.max(1, Math.floor(o.effectivePricePaise / 100) - 2)));
                          }}
                        >
                          <Text style={styles.outlineText}>Bargain</Text>
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <TouchableOpacity
                        style={styles.outlineBtn}
                        onPress={() => handleNotifyRestock(o.listingId)}
                      >
                        <Text style={styles.outlineText}>Out of Stock — Notify Me</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ))}
              </View>
            ))}

            <Text style={styles.sectionTitle}>Nearby Approved Shops ({nearbyShops.length})</Text>
            {nearbyShops.map((shop) => (
              <TouchableOpacity key={shop._id} style={styles.card} onPress={() => handleOpenShop(shop)}>
                <Text style={styles.cardTitle}>{shop.name}</Text>
                <Text style={styles.muted}>
                  {shop.address?.line1} · {shop.distanceKm} km · Tap to view shelf stock
                </Text>
              </TouchableOpacity>
            ))}
          </>
        )}

        {tab === 'cart' && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Your Cart</Text>
            {cart.items?.length === 0 ? (
              <Text style={styles.muted}>Your cart is empty.</Text>
            ) : (
              <>
                {cart.items.map((item) => (
                  <View key={item.itemId} style={styles.offerRow}>
                    <Text>
                      {item.product?.name} x {item.quantity}
                    </Text>
                    <Text style={styles.offerPrice}>{formatRupees(item.lineTotalPaise)}</Text>
                  </View>
                ))}
                <View style={styles.rowGap}>
                  <TouchableOpacity
                    style={[
                      deliveryMode === 'PLATFORM_DELIVERY' ? styles.primaryBtn : styles.outlineBtn,
                      { flex: 1 },
                    ]}
                    onPress={() => setDeliveryMode('PLATFORM_DELIVERY')}
                  >
                    <Text style={deliveryMode === 'PLATFORM_DELIVERY' ? styles.btnText : styles.outlineText}>
                      Home Delivery
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      deliveryMode === 'STORE_PICKUP' ? styles.primaryBtn : styles.outlineBtn,
                      { flex: 1 },
                    ]}
                    onPress={() => setDeliveryMode('STORE_PICKUP')}
                  >
                    <Text style={deliveryMode === 'STORE_PICKUP' ? styles.btnText : styles.outlineText}>
                      Store Pickup (₹0)
                    </Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.cardTitle}>Total: {formatRupees(cart.totalPaise)}</Text>
                <TouchableOpacity style={styles.accentBtn} onPress={handleCheckout}>
                  <Text style={styles.btnText}>Place Order ({paymentMethod})</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        )}

        {tab === 'orders' && (
          <View style={{ gap: 10 }}>
            <Text style={styles.sectionTitle}>My Orders ({orders.length})</Text>
            {orders.map((o) => (
              <View key={o._id} style={styles.card}>
                <Text style={styles.cardTitle}>
                  {o.orderNumber} · {o.status}
                </Text>
                <Text style={styles.muted}>
                  {o.shopId?.name} · {formatRupees(o.totalPaise)} ({o.deliveryMode})
                </Text>
              </View>
            ))}
            {offers.length > 0 && <Text style={styles.sectionTitle}>My Bargain Offers</Text>}
            {offers.map((of) => (
              <View key={of._id} style={styles.card}>
                <Text style={styles.cardTitle}>
                  {of.productId?.name} ({of.quantity}x) · {of.status}
                </Text>
                <Text style={styles.muted}>Proposed: {formatRupees(of.proposedUnitPricePaise)}</Text>
              </View>
            ))}
            {alerts.length > 0 && <Text style={styles.sectionTitle}>Restock Alerts</Text>}
            {alerts.map((al) => (
              <View key={al._id} style={styles.card}>
                <Text style={styles.cardTitle}>
                  {al.productId?.name} · {al.status}
                </Text>
              </View>
            ))}
          </View>
        )}

        {tab === 'auth' && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              {auth.user ? `Logged in: ${auth.user.name}` : authMode === 'login' ? 'Customer Login' : 'Register'}
            </Text>
            {auth.user ? (
              <TouchableOpacity style={styles.primaryBtn} onPress={clearAuth}>
                <Text style={styles.btnText}>Logout</Text>
              </TouchableOpacity>
            ) : (
              <>
                {authMode === 'register' && (
                  <>
                    <TextInput
                      style={styles.input}
                      placeholder="Full Name (min 2 chars)"
                      value={authForm.name}
                      onChangeText={(v) => setAuthForm({ ...authForm, name: v })}
                    />
                    <Text style={styles.muted}>Select Account Type:</Text>
                    <View style={styles.rowGap}>
                      {[
                        ['CUSTOMER', 'Customer'],
                        ['VENDOR', 'Shopkeeper'],
                        ['DELIVERY_PARTNER', 'Delivery'],
                      ].map(([roleKey, roleLabel]) => (
                        <TouchableOpacity
                          key={roleKey}
                          style={[
                            authForm.role === roleKey ? styles.primaryBtn : styles.outlineBtn,
                            { flex: 1, padding: 8 },
                          ]}
                          onPress={() => setAuthForm({ ...authForm, role: roleKey })}
                        >
                          <Text
                            style={[
                              authForm.role === roleKey ? styles.btnText : styles.outlineText,
                              { fontSize: 11 },
                            ]}
                          >
                            {roleLabel}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </>
                )}
                <TextInput
                  style={styles.input}
                  placeholder="10-digit Mobile (e.g. 9876543210)"
                  keyboardType="phone-pad"
                  value={authForm.phone}
                  onChangeText={(v) => setAuthForm({ ...authForm, phone: v })}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Password (min 8 characters)"
                  secureTextEntry
                  value={authForm.password}
                  onChangeText={(v) => setAuthForm({ ...authForm, password: v })}
                />
                <TouchableOpacity style={styles.accentBtn} onPress={handleAuth}>
                  <Text style={styles.btnText}>{authMode === 'login' ? 'Login' : 'Register'}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}>
                  <Text style={styles.linkText}>
                    {authMode === 'login' ? 'New here? Register' : 'Already have an account? Login'}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        )}
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.tabBar}>
        {[
          ['home', 'Compare'],
          ['cart', `Cart (${cart.items?.length || 0})`],
          ['orders', 'Orders'],
          ['auth', auth.user ? 'Account' : 'Login'],
        ].map(([key, label]) => (
          <TouchableOpacity key={key} style={styles.tabBtn} onPress={() => setTab(key)}>
            <Text style={[styles.tabText, tab === key && styles.tabTextActive]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Bargain Modal */}
      <Modal visible={Boolean(bargainItem)} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.cardTitle}>Make an Offer — {bargainItem?.shopName}</Text>
            <TextInput style={styles.input} value={bargainQty} onChangeText={setBargainQty} placeholder="Qty" />
            <TextInput style={styles.input} value={bargainPrice} onChangeText={setBargainPrice} placeholder="Offer ₹/unit" />
            <View style={styles.rowGap}>
              <TouchableOpacity style={[styles.accentBtn, { flex: 1 }]} onPress={handleSubmitBargain}>
                <Text style={styles.btnText}>Send Offer</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.outlineBtn} onPress={() => setBargainItem(null)}>
                <Text style={styles.outlineText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Shop Shelf Modal */}
      <Modal visible={Boolean(shopView)} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.cardTitle}>{shopView?.name} — Shelf Stock</Text>
            <ScrollView style={{ maxHeight: 300 }}>
              {shopListings.map((l) => (
                <View key={l._id} style={styles.offerRow}>
                  <Text style={{ flex: 1 }}>
                    {l.productId?.name} ({l.stockQuantity} left)
                  </Text>
                  <TouchableOpacity
                    style={styles.primaryBtn}
                    onPress={() => handleAddToCart(l._id)}
                  >
                    <Text style={styles.btnText}>Add</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
            <TouchableOpacity style={styles.outlineBtn} onPress={() => setShopView(null)}>
              <Text style={styles.outlineText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Animated Launch Splash Overlay */}
      {showSplash && (
        <Animated.View style={[styles.splashOverlay, { opacity: splashOpacity }]}>
          <Animated.View
            style={[
              styles.splashLogoBadge,
              { opacity: logoOpacity, transform: [{ scale: splashScale }] },
            ]}
          >
            <Text style={styles.splashLogoText}>DG</Text>
          </Animated.View>
          <Animated.Text
            style={[
              styles.splashTitle,
              { opacity: logoOpacity, transform: [{ translateY: taglineY }] },
            ]}
          >
            DukaanGo
          </Animated.Text>
          <Animated.Text
            style={[
              styles.splashTagline,
              { opacity: logoOpacity, transform: [{ translateY: taglineY }] },
            ]}
          >
            Har Dukaan, Ab Online!
          </Animated.Text>
        </Animated.View>
      )}
    </SafeAreaView>
  );
}

const TOP_PAD = Platform.OS === 'android' ? (RNStatusBar.currentHeight || 24) + 10 : 14;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F6FA' },
  header: { backgroundColor: '#14213D', paddingTop: TOP_PAD, paddingHorizontal: 16, paddingBottom: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  quickChip: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E8F0', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, elevation: 1 },
  quickChipText: { color: '#14213D', fontWeight: '700', fontSize: 12 },
  brandBadge: { width: 38, height: 38, borderRadius: 11, backgroundColor: '#FF8A00', justifyContent: 'center', alignItems: 'center' },
  brandBadgeText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
  heroCard: { backgroundColor: '#14213D', borderRadius: 18, padding: 18, gap: 8 },
  heroEyebrow: { color: '#FF8A00', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  heroHeading: { color: '#FFFFFF', fontSize: 21, fontWeight: '800' },
  heroSub: { color: '#CBD5E1', fontSize: 12, marginBottom: 4 },
  heroInput: { backgroundColor: '#FFFFFF', borderRadius: 10, padding: 11, fontSize: 14, color: '#182230' },
  title: { color: '#FFFFFF', fontSize: 19, fontWeight: '800' },
  subtitle: { color: '#CBD5E1', fontSize: 11 },
  gpsBtn: { backgroundColor: 'rgba(255,255,255,0.14)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  gpsText: { color: '#FF8A00', fontSize: 12, fontWeight: '600' },
  body: { padding: 14, gap: 12, paddingBottom: 24 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#14213D', marginTop: 6 },
  notice: { color: '#16865C', fontWeight: '600' },
  errorText: { color: '#D64545', fontWeight: '600' },
  muted: { color: '#697586', fontSize: 12 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#E2E8F0', gap: 8 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#14213D' },
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 10, fontSize: 14 },
  primaryBtn: { backgroundColor: '#14213D', padding: 10, borderRadius: 8, alignItems: 'center' },
  accentBtn: { backgroundColor: '#FF8A00', padding: 12, borderRadius: 8, alignItems: 'center' },
  outlineBtn: { borderWidth: 1, borderColor: '#FF8A00', padding: 10, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  outlineText: { color: '#FF8A00', fontWeight: '700', fontSize: 13 },
  offerBox: { borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 8, gap: 6 },
  offerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  offerShop: { color: '#182230', fontSize: 13, flex: 1 },
  offerPrice: { color: '#16865C', fontWeight: '700', fontSize: 14 },
  rowGap: { flexDirection: 'row', gap: 8 },
  linkText: { color: '#14213D', textAlign: 'center', fontSize: 12, textDecorationLine: 'underline', marginTop: 4 },
  tabBar: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#E2E8F0', backgroundColor: '#FFFFFF' },
  tabBtn: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabText: { fontSize: 12, fontWeight: '600', color: '#697586' },
  tabTextActive: { color: '#FF8A00', fontWeight: '700' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 16 },
  modalCard: { backgroundColor: '#FFFFFF', borderRadius: 14, padding: 16, gap: 10 },
  splashOverlay: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: '#14213D', justifyContent: 'center', alignItems: 'center', zIndex: 99 },
  splashLogoBadge: { width: 88, height: 88, borderRadius: 24, backgroundColor: '#FF8A00', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  splashLogoText: { color: '#FFFFFF', fontSize: 36, fontWeight: '800', letterSpacing: 1 },
  splashTitle: { color: '#FFFFFF', fontSize: 28, fontWeight: '800' },
  splashTagline: { color: '#CBD5E1', fontSize: 13, marginTop: 4 },
});
