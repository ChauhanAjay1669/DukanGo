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

const CATEGORY_GROUPS = [
  {
    title: 'Grocery & Kitchen',
    items: [
      { label: 'Vegetables\n& Fruits', q: 'Vegetables', emoji: '🥦' },
      { label: 'Atta, Dal\n& Rice', q: 'Atta', emoji: '🌾' },
      { label: 'Oil, Ghee\n& Masala', q: 'Oil', emoji: '🫙' },
      { label: 'Dairy, Bread\n& Milk', q: 'Milk', emoji: '🥛' },
    ],
  },
  {
    title: 'Snacks & Drinks',
    items: [
      { label: 'Chips &\nNamkeens', q: 'Chips', emoji: '🍟' },
      { label: 'Sweets &\nChocolates', q: 'Sweet', emoji: '🍫' },
      { label: 'Drinks &\nJuices', q: 'Juice', emoji: '🧃' },
      { label: 'Bakery &\nCakes', q: 'Bread', emoji: '🍞' },
    ],
  },
  {
    title: 'Household Essentials',
    items: [
      { label: 'Sugar &\nTea', q: 'Sugar', emoji: '☕' },
      { label: 'Soap &\nWash', q: 'Soap', emoji: '🧼' },
      { label: 'Cheese &\nPaneer', q: 'Paneer', emoji: '🧀' },
      { label: 'Daily\nBasics', q: 'Rice', emoji: '🧺' },
    ],
  },
];

function formatRupees(paise) {
  return `₹${(Number(paise || 0) / 100).toFixed(2).replace(/\.00$/, '')}`;
}

export default function App() {
  const [auth, setAuthState] = useState({ user: null, accessToken: null, refreshToken: null });
  const authRef = useRef(auth);
  authRef.current = auth;

  const [tab, setTab] = useState('home'); // home | orders | categories | cart | auth
  const [coords, setCoords] = useState({ lat: 22.7196, lng: 75.8577, label: 'Indore, MP' });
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

  // Splash animation
  const [showSplash, setShowSplash] = useState(true);
  const splashScale = useRef(new Animated.Value(0.65)).current;
  const splashOpacity = useRef(new Animated.Value(1)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const taglineY = useRef(new Animated.Value(14)).current;

  // Modals
  const [bargainItem, setBargainItem] = useState(null);
  const [bargainQty, setBargainQty] = useState('1');
  const [bargainPrice, setBargainPrice] = useState('');
  const [shopView, setShopView] = useState(null);
  const [shopListings, setShopListings] = useState([]);

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(splashScale, { toValue: 1, friction: 6, tension: 80, useNativeDriver: true }),
        Animated.timing(logoOpacity, { toValue: 1, duration: 400, useNativeDriver: true }),
        Animated.timing(taglineY, { toValue: 0, duration: 450, useNativeDriver: true }),
      ]),
      Animated.delay(650),
      Animated.timing(splashOpacity, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start(() => setShowSplash(false));
  }, []);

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
    setTab('home');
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
        // ignore storage errors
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

  async function handleCompare(term) {
    const q = (term !== undefined ? term : query).trim();
    if (!q) return;
    setQuery(q);
    setTab('home');
    setErrorMsg('');
    try {
      const data = await api.get(
        `/comparison/search?q=${encodeURIComponent(q)}&lat=${coords.lat}&lng=${coords.lng}&includeOutOfStock=true`
      );
      setResults(data.results || []);
      if ((data.results || []).length === 0) {
        setStatusMsg(`No nearby shop listings found for "${q}".`);
      } else {
        setStatusMsg('');
      }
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
        setStatusMsg('Cart updated with this shop!');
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
        <StatusBar style="dark" />
        <AuthScreen
          api={api}
          onAuthSuccess={async (data) => {
            await saveAuth(data);
            setStatusMsg(`Welcome, ${data.user.name}`);
            setTab('home');
            await loadData();
          }}
          onContinueGuest={() => setTab('home')}
        />
      </View>
    );
  }

  const cartCount = cart.items?.reduce((s, i) => s + i.quantity, 0) || 0;

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Bright Signature Teal Header (Blinkit-style layout, unique DukaanGo palette) */}
      <View style={styles.topHeader}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={handleUseGps} style={{ flex: 1 }}>
            <Text style={styles.headerEyebrow}>DukaanGo nearby</Text>
            <Text style={styles.headerEta}>Compare Live</Text>
            <Text style={styles.headerAddr} numberOfLines={1}>
              <Text style={{ fontWeight: '900' }}>HOME</Text> — {coords.label} ▾
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.profileCircle}
            onPress={() => (auth.user ? clearAuth() : setTab('auth'))}
          >
            <Text style={styles.profileIcon}>{auth.user ? auth.user.name.slice(0, 1).toUpperCase() : '👤'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.searchPill}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder='Search "milk", "atta", "rice"...'
            placeholderTextColor="#94A3B8"
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => handleCompare()}
            returnKeyType="search"
          />
          <TouchableOpacity style={styles.searchGoBtn} onPress={() => handleCompare()}>
            <Text style={styles.searchGoText}>Go</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {errorMsg ? (
          <View style={styles.alertErr}><Text style={styles.errText}>{errorMsg}</Text></View>
        ) : null}
        {statusMsg ? (
          <View style={styles.alertOk}><Text style={styles.okText}>{statusMsg}</Text></View>
        ) : null}

        {tab === 'home' && (
          <>
            {/* Deep Emerald Promo Feature Strip (matching Screenshot #4 layout) */}
            <View style={styles.promoStrip}>
              <Text style={styles.promoTitle}>Local Price Savings</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                {[
                  { title: 'Lowest\nPrice', emoji: '🏷️', bg: '#CCFBF1' },
                  { title: 'Live Shelf\nStock', emoji: '📦', bg: '#FFEDD5' },
                  { title: '₹0 Store\nPickup', emoji: '🏃', bg: '#E0F2FE' },
                  { title: 'Direct\nBargain', emoji: '🤝', bg: '#FCE7F3' },
                ].map((c) => (
                  <View key={c.title} style={[styles.promoCard, { backgroundColor: c.bg }]}>
                    <Text style={styles.promoCardTitle}>{c.title}</Text>
                    <Text style={styles.promoCardEmoji}>{c.emoji}</Text>
                  </View>
                ))}
              </ScrollView>
            </View>

            {/* Price Comparison Results */}
            {results.length > 0 && (
              <View style={styles.sectionPad}>
                <Text style={styles.sectionTitle}>Price Comparison Results</Text>
                {results.map((item) => (
                  <View key={item.product._id} style={styles.productGroup}>
                    <Text style={styles.productHeading}>
                      {item.product.name} ({item.product.packageSize} {item.product.unit})
                    </Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                      {item.offers.map((o, idx) => (
                        <View key={o.listingId} style={styles.productCard}>
                          <View style={styles.productImgBox}>
                            <Text style={{ fontSize: 34 }}>🛍️</Text>
                            {idx === 0 && o.stockQuantity > 0 && (
                              <View style={styles.bestBadge}>
                                <Text style={styles.bestBadgeText}>LOWEST</Text>
                              </View>
                            )}
                            {o.stockQuantity > 0 ? (
                              <TouchableOpacity
                                style={styles.addOutlineBtn}
                                onPress={() => handleAddToCart(o.listingId)}
                              >
                                <Text style={styles.addOutlineText}>ADD</Text>
                              </TouchableOpacity>
                            ) : (
                              <TouchableOpacity
                                style={styles.notifyBtn}
                                onPress={() => handleNotifyRestock(o.listingId)}
                              >
                                <Text style={styles.notifyText}>NOTIFY</Text>
                              </TouchableOpacity>
                            )}
                          </View>
                          <Text style={styles.prodName} numberOfLines={2}>{o.shopName}</Text>
                          <Text style={styles.prodMeta}>⏱ {o.distanceKm} km · {o.stockQuantity} left</Text>
                          <View style={styles.prodPriceRow}>
                            <Text style={styles.prodPrice}>{formatRupees(o.finalPayablePaise)}</Text>
                            {o.stockQuantity > 0 && (
                              <TouchableOpacity
                                onPress={() => {
                                  setBargainItem(o);
                                  setBargainPrice(String(Math.max(1, Math.floor(o.effectivePricePaise / 100) - 2)));
                                }}
                              >
                                <Text style={styles.bargainLink}>Bargain</Text>
                              </TouchableOpacity>
                            )}
                          </View>
                        </View>
                      ))}
                    </ScrollView>
                  </View>
                ))}
              </View>
            )}

            {/* Grocery & Kitchen 4-column Grid */}
            <View style={styles.sectionPad}>
              <Text style={styles.sectionTitle}>Grocery & Kitchen</Text>
              <View style={styles.catGrid}>
                {CATEGORY_GROUPS[0].items.map((item) => (
                  <TouchableOpacity key={item.q} style={styles.catItem} onPress={() => handleCompare(item.q)}>
                    <View style={styles.catTile}>
                      <Text style={styles.catEmoji}>{item.emoji}</Text>
                    </View>
                    <Text style={styles.catLabel}>{item.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Nearby Shops */}
            <View style={styles.sectionPad}>
              <Text style={styles.sectionTitle}>Nearby Approved Shops ({nearbyShops.length})</Text>
              {nearbyShops.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Text style={styles.muted}>No approved shops delivering to {coords.label} yet.</Text>
                </View>
              ) : (
                nearbyShops.map((shop) => (
                  <TouchableOpacity key={shop._id} style={styles.shopCard} onPress={() => handleOpenShop(shop)}>
                    <View style={styles.shopAvatar}><Text style={{ fontSize: 22 }}>🏪</Text></View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.shopName}>{shop.name}</Text>
                      <Text style={styles.muted}>{shop.address?.line1} · {shop.distanceKm} km</Text>
                    </View>
                    <View style={[styles.statusPill, { backgroundColor: shop.isOpenNow ? '#E6F4EE' : '#FDECEC' }]}>
                      <Text style={{ fontSize: 10, fontWeight: '800', color: shop.isOpenNow ? '#16865C' : '#D64545' }}>
                        {shop.isOpenNow ? 'OPEN' : 'CLOSED'}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </View>
          </>
        )}

        {tab === 'categories' && (
          <View style={styles.sectionPad}>
            {CATEGORY_GROUPS.map((group) => (
              <View key={group.title} style={{ marginBottom: 16 }}>
                <Text style={styles.sectionTitle}>{group.title}</Text>
                <View style={styles.catGrid}>
                  {group.items.map((item) => (
                    <TouchableOpacity key={item.label} style={styles.catItem} onPress={() => handleCompare(item.q)}>
                      <View style={styles.catTile}>
                        <Text style={styles.catEmoji}>{item.emoji}</Text>
                      </View>
                      <Text style={styles.catLabel}>{item.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ))}
          </View>
        )}

        {tab === 'orders' && (
          <View style={styles.sectionPad}>
            {orders.length === 0 ? (
              <View style={styles.emptyHero}>
                <Text style={{ fontSize: 64 }}>🛒</Text>
                <Text style={styles.emptyHeroTitle}>Reordering will be easy</Text>
                <Text style={styles.emptyHeroSub}>
                  Items you order will show up here so you can buy them again easily.
                </Text>
                <TouchableOpacity style={styles.primaryTealBtn} onPress={() => setTab('home')}>
                  <Text style={styles.btnText}>Explore Nearby Shops</Text>
                </TouchableOpacity>
              </View>
            ) : (
              orders.map((o) => (
                <View key={o._id} style={styles.shopCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.shopName}>{o.orderNumber} · {o.status}</Text>
                    <Text style={styles.muted}>{o.shopId?.name} · {o.deliveryMode?.replace('_', ' ')}</Text>
                  </View>
                  <Text style={styles.prodPrice}>{formatRupees(o.totalPaise)}</Text>
                </View>
              ))
            )}
            {offers.length > 0 && <Text style={[styles.sectionTitle, { marginTop: 14 }]}>My Bargain Offers</Text>}
            {offers.map((of) => (
              <View key={of._id} style={styles.shopCard}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.shopName}>{of.productId?.name} ({of.quantity}x)</Text>
                  <Text style={styles.muted}>Offered {formatRupees(of.proposedUnitPricePaise)} · {of.status}</Text>
                </View>
              </View>
            ))}
            {alerts.length > 0 && <Text style={[styles.sectionTitle, { marginTop: 14 }]}>Restock Alerts</Text>}
            {alerts.map((al) => (
              <View key={al._id} style={styles.shopCard}>
                <Text style={styles.shopName}>{al.productId?.name}</Text>
                <Text style={styles.okText}>{al.status === 'NOTIFIED' ? 'Back in Stock!' : 'Waiting'}</Text>
              </View>
            ))}
          </View>
        )}

        {tab === 'cart' && (
          <View style={styles.sectionPad}>
            <View style={styles.pickupHeroCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.pickupHeroTitle}>Store Pickup or Delivery</Text>
                <Text style={styles.muted}>• Reserve live shelf stock online</Text>
                <Text style={styles.muted}>• ₹0 delivery fee on Store Pickup</Text>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                  <TouchableOpacity
                    style={[deliveryMode === 'STORE_PICKUP' ? styles.primaryTealBtn : styles.outlineTealBtn, { flex: 1 }]}
                    onPress={() => setDeliveryMode('STORE_PICKUP')}
                  >
                    <Text style={deliveryMode === 'STORE_PICKUP' ? styles.btnText : styles.outlineTealText}>
                      Pickup (₹0)
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[deliveryMode === 'PLATFORM_DELIVERY' ? styles.primaryTealBtn : styles.outlineTealBtn, { flex: 1 }]}
                    onPress={() => setDeliveryMode('PLATFORM_DELIVERY')}
                  >
                    <Text style={deliveryMode === 'PLATFORM_DELIVERY' ? styles.btnText : styles.outlineTealText}>
                      Delivery
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <View style={styles.cartCard}>
              <Text style={styles.sectionTitle}>Your Cart ({cartCount})</Text>
              {cart.items?.length === 0 ? (
                <Text style={styles.muted}>Add items from any nearby shop to place an order.</Text>
              ) : (
                <>
                  {cart.items.map((item) => (
                    <View key={item.itemId} style={styles.billRow}>
                      <Text style={{ flex: 1, color: '#0F172A', fontWeight: '600' }}>
                        {item.product?.name} × {item.quantity}
                      </Text>
                      <Text style={styles.prodPrice}>{formatRupees(item.lineTotalPaise)}</Text>
                    </View>
                  ))}
                  <View style={styles.divider} />
                  <View style={styles.billRow}>
                    <Text style={styles.sectionTitle}>Total Payable</Text>
                    <Text style={[styles.prodPrice, { fontSize: 18 }]}>{formatRupees(cart.totalPaise)}</Text>
                  </View>
                  <TouchableOpacity style={styles.primaryTealBtn} onPress={handleCheckout}>
                    <Text style={styles.btnText}>Place Order ({paymentMethod})</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Clean Bottom Navigation Bar with active top indicator line */}
      <View style={styles.bottomNav}>
        {[
          ['home', '🏠', 'Home'],
          ['orders', '🛍️', 'Orders'],
          ['categories', '▦', 'Categories'],
          ['cart', '🛒', cartCount > 0 ? `Cart (${cartCount})` : 'Cart'],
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

      {/* Bargain Modal */}
      <Modal visible={Boolean(bargainItem)} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.sectionTitle}>Make an Offer — {bargainItem?.shopName}</Text>
            <TextInput style={styles.modalInput} value={bargainQty} onChangeText={setBargainQty} placeholder="Quantity" keyboardType="number-pad" />
            <TextInput style={styles.modalInput} value={bargainPrice} onChangeText={setBargainPrice} placeholder="Offer ₹ / unit" keyboardType="numeric" />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity style={[styles.primaryTealBtn, { flex: 1 }]} onPress={handleSubmitBargain}>
                <Text style={styles.btnText}>Send Offer</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.outlineTealBtn} onPress={() => setBargainItem(null)}>
                <Text style={styles.outlineTealText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Shop Shelf Modal */}
      <Modal visible={Boolean(shopView)} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.sectionTitle}>{shopView?.name} — Shelf Stock</Text>
            <ScrollView style={{ maxHeight: 300 }}>
              {shopListings.map((l) => (
                <View key={l._id} style={styles.billRow}>
                  <Text style={{ flex: 1, fontWeight: '600', color: '#0F172A' }}>
                    {l.productId?.name} ({l.stockQuantity} left)
                  </Text>
                  <TouchableOpacity style={styles.addOutlineBtnStatic} onPress={() => handleAddToCart(l._id)}>
                    <Text style={styles.addOutlineText}>ADD</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
            <TouchableOpacity style={styles.outlineTealBtn} onPress={() => setShopView(null)}>
              <Text style={styles.outlineTealText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Animated Launch Splash */}
      {showSplash && (
        <Animated.View style={[styles.splashOverlay, { opacity: splashOpacity }]}>
          <Animated.View style={[styles.splashBadge, { opacity: logoOpacity, transform: [{ scale: splashScale }] }]}>
            <Text style={styles.splashBadgeText}>DG</Text>
          </Animated.View>
          <Animated.Text style={[styles.splashTitle, { opacity: logoOpacity, transform: [{ translateY: taglineY }] }]}>
            DukaanGo
          </Animated.Text>
          <Animated.Text style={[styles.splashTagline, { opacity: logoOpacity, transform: [{ translateY: taglineY }] }]}>
            Har Dukaan, Ab Online!
          </Animated.Text>
        </Animated.View>
      )}
    </View>
  );
}

const TOP_PAD = Platform.OS === 'android' ? (RNStatusBar.currentHeight || 24) + 10 : 14;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  topHeader: { backgroundColor: '#0F766E', paddingTop: TOP_PAD, paddingHorizontal: 14, paddingBottom: 14, gap: 10 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerEyebrow: { color: '#CCFBF1', fontSize: 11, fontWeight: '700' },
  headerEta: { color: '#FFFFFF', fontSize: 22, fontWeight: '900', letterSpacing: -0.3 },
  headerAddr: { color: '#E6FFFA', fontSize: 12.5, marginTop: 1 },
  profileCircle: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#FFFFFF', justifyContent: 'center', alignItems: 'center', elevation: 2 },
  profileIcon: { fontSize: 16, fontWeight: '800', color: '#0F766E' },
  searchPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 4, elevation: 2 },
  searchIcon: { fontSize: 15, marginRight: 6 },
  searchInput: { flex: 1, paddingVertical: 8, fontSize: 14, color: '#0F172A' },
  searchGoBtn: { backgroundColor: '#F97316', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10 },
  searchGoText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },
  body: { paddingBottom: 24 },
  alertErr: { margin: 14, backgroundColor: '#FEF2F2', borderRadius: 10, padding: 10 },
  errText: { color: '#DC2626', fontWeight: '600', fontSize: 12.5 },
  alertOk: { margin: 14, backgroundColor: '#F0FDFA', borderRadius: 10, padding: 10 },
  okText: { color: '#0F766E', fontWeight: '700', fontSize: 12.5 },
  promoStrip: { backgroundColor: '#115E59', paddingVertical: 14, paddingHorizontal: 14, gap: 10 },
  promoTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '900', textAlign: 'center' },
  promoCard: { width: 96, height: 106, borderRadius: 16, padding: 10, justifyContent: 'space-between', alignItems: 'center' },
  promoCardTitle: { fontSize: 11.5, fontWeight: '800', color: '#0F172A', textAlign: 'center' },
  promoCardEmoji: { fontSize: 30 },
  sectionPad: { paddingHorizontal: 14, paddingTop: 16, gap: 10 },
  sectionTitle: { fontSize: 17, fontWeight: '900', color: '#0F172A' },
  catGrid: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8, gap: 8 },
  catItem: { flex: 1, alignItems: 'center', gap: 5 },
  catTile: { width: '100%', aspectRatio: 1, backgroundColor: '#F0FDFA', borderRadius: 16, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#CCFBF1' },
  catEmoji: { fontSize: 28 },
  catLabel: { fontSize: 10.5, fontWeight: '700', color: '#0F172A', textAlign: 'center', lineHeight: 13 },
  productGroup: { gap: 8, marginTop: 6 },
  productHeading: { fontSize: 14, fontWeight: '800', color: '#0F766E' },
  productCard: { width: 136, backgroundColor: '#FFFFFF', borderRadius: 14, gap: 3 },
  productImgBox: { height: 118, backgroundColor: '#F8FAFC', borderRadius: 14, borderWidth: 1, borderColor: '#E2E8F0', justifyContent: 'center', alignItems: 'center' },
  bestBadge: { position: 'absolute', top: 6, left: 6, backgroundColor: '#F97316', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  bestBadgeText: { color: '#FFFFFF', fontSize: 8.5, fontWeight: '900' },
  addOutlineBtn: { position: 'absolute', bottom: -8, right: 6, backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: '#0F766E', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 4, elevation: 2 },
  addOutlineBtnStatic: { backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: '#0F766E', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 4 },
  addOutlineText: { color: '#0F766E', fontSize: 11, fontWeight: '900' },
  notifyBtn: { position: 'absolute', bottom: -8, right: 6, backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: '#F97316', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  notifyText: { color: '#F97316', fontSize: 9.5, fontWeight: '900' },
  prodName: { fontSize: 12, fontWeight: '700', color: '#0F172A', marginTop: 10 },
  prodMeta: { fontSize: 10.5, color: '#64748B', fontWeight: '600' },
  prodPriceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  prodPrice: { fontSize: 15, fontWeight: '900', color: '#0F172A' },
  bargainLink: { fontSize: 11, fontWeight: '800', color: '#F97316' },
  shopCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FFFFFF', borderRadius: 16, padding: 12, borderWidth: 1, borderColor: '#E2E8F0', elevation: 1 },
  shopAvatar: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#F0FDFA', justifyContent: 'center', alignItems: 'center' },
  shopName: { fontSize: 14, fontWeight: '800', color: '#0F172A' },
  statusPill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 12 },
  muted: { color: '#64748B', fontSize: 12 },
  emptyCard: { backgroundColor: '#F8FAFC', borderRadius: 14, padding: 20, alignItems: 'center' },
  emptyHero: { alignItems: 'center', paddingVertical: 38, paddingHorizontal: 20, gap: 10 },
  emptyHeroTitle: { fontSize: 20, fontWeight: '900', color: '#0F172A' },
  emptyHeroSub: { fontSize: 13, color: '#64748B', textAlign: 'center', lineHeight: 19 },
  pickupHeroCard: { backgroundColor: '#F0FDFA', borderRadius: 18, padding: 16, borderWidth: 1, borderColor: '#CCFBF1' },
  pickupHeroTitle: { fontSize: 16, fontWeight: '900', color: '#0F172A', marginBottom: 4 },
  cartCard: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 16, borderWidth: 1, borderColor: '#E2E8F0', gap: 10 },
  billRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 5 },
  divider: { height: 1, backgroundColor: '#E2E8F0' },
  primaryTealBtn: { backgroundColor: '#0F766E', borderRadius: 12, paddingVertical: 12, paddingHorizontal: 18, alignItems: 'center' },
  outlineTealBtn: { borderWidth: 1.5, borderColor: '#0F766E', borderRadius: 12, paddingVertical: 11, paddingHorizontal: 16, alignItems: 'center' },
  outlineTealText: { color: '#0F766E', fontWeight: '800', fontSize: 13 },
  btnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13.5 },
  bottomNav: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#E2E8F0', backgroundColor: '#FFFFFF', paddingBottom: 8 },
  navItem: { flex: 1, alignItems: 'center', gap: 2 },
  navTopLine: { width: 32, height: 3, backgroundColor: 'transparent', borderBottomLeftRadius: 3, borderBottomRightRadius: 3, marginBottom: 4 },
  navTopLineActive: { backgroundColor: '#0F766E' },
  navIcon: { fontSize: 18 },
  navLabel: { fontSize: 10.5, fontWeight: '700', color: '#64748B' },
  navLabelActive: { color: '#0F766E', fontWeight: '900' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.45)', justifyContent: 'center', padding: 16 },
  modalCard: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 18, gap: 10 },
  modalInput: { borderWidth: 1.5, borderColor: '#E2E8F0', borderRadius: 10, padding: 11, fontSize: 14 },
  splashOverlay: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: '#0F766E', justifyContent: 'center', alignItems: 'center', zIndex: 99 },
  splashBadge: { width: 88, height: 88, borderRadius: 24, backgroundColor: '#F97316', justifyContent: 'center', alignItems: 'center', marginBottom: 14, elevation: 8 },
  splashBadgeText: { color: '#FFFFFF', fontSize: 34, fontWeight: '900' },
  splashTitle: { color: '#FFFFFF', fontSize: 28, fontWeight: '900' },
  splashTagline: { color: '#CCFBF1', fontSize: 13, marginTop: 4, fontWeight: '600' },
});
