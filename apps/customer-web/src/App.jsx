import React, { useEffect, useState } from 'react';
import {
  Apple,
  Baby,
  BadgePercent,
  Banknote,
  Bell,
  Carrot,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Coffee,
  CreditCard,
  Croissant,
  Egg,

  Home,
  IndianRupee,
  Leaf,
  LocateFixed,
  LogOut,
  MapPin,
  Milk,
  Minus,
  Package,
  Pill,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBasket,
  ShoppingCart,
  Sparkles,
  Star,
  Store,
  Timer,
  Truck,
  User,
  Wheat,
  X,
  AlertCircle,
} from 'lucide-react';
import { api, formatRupees, resolveImageUrl } from './lib/api';
import { useAuthStore } from './store/useAuthStore';

/* ------------------------------------------------------------------ */
/* Small building blocks                                               */
/* ------------------------------------------------------------------ */

const FALLBACK_GRADIENTS = [
  'linear-gradient(140deg,#0B3D2E,#12A06B)',
  'linear-gradient(140deg,#7A3B06,#FF7A1A)',
  'linear-gradient(140deg,#134E4A,#2DD4BF)',
  'linear-gradient(140deg,#713F12,#F5B301)',
  'linear-gradient(140deg,#3B0764,#9333EA)',
  'linear-gradient(140deg,#7F1D1D,#F97316)',
  'linear-gradient(140deg,#0C4A6E,#38BDF8)',
  'linear-gradient(140deg,#500724,#EC4899)',
];

function hashText(text) {
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  return hash;
}

/**
 * Product image with a designed fallback tile. The image area is ALWAYS
 * rendered — a real photo when available, otherwise a gradient tile with
 * the product initial — so cards never show a broken or empty box.
 */
function ProductImage({ product, name, category, className = 'h-28 w-28' }) {
  const [failed, setFailed] = useState(false);
  const rawSrc = product?.images?.[0] || product?.image || product?.imageUrl || null;
  const src = resolveImageUrl(rawSrc);
  const label = name || product?.name || 'Product';
  const categoryLabel =
    category || product?.categoryId?.name || product?.category?.name || product?.brand || '';

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (src && !failed) {
    return (
      <div className={`relative shrink-0 overflow-hidden rounded-2xl bg-white ${className}`}>
        <img
          src={src}
          alt={label}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition duration-300 hover:scale-105"
        />
      </div>
    );
  }

  const gradient = FALLBACK_GRADIENTS[hashText(label) % FALLBACK_GRADIENTS.length];
  return (
    <div
      aria-label={label}
      className={`relative flex shrink-0 flex-col items-center justify-center overflow-hidden rounded-2xl text-white ${className}`}
      style={{ background: gradient }}
    >
      <span className="pointer-events-none absolute -right-4 -top-4 h-16 w-16 rounded-full bg-white/15" />
      <span className="pointer-events-none absolute -bottom-6 -left-3 h-16 w-16 rounded-full bg-black/10" />
      <span className="font-display text-4xl font-extrabold drop-shadow-sm">
        {label.trim().charAt(0).toUpperCase() || 'D'}
      </span>
      {categoryLabel ? (
        <span className="mt-1 max-w-[90%] truncate px-2 text-[10px] font-bold uppercase tracking-widest text-white/85">
          {categoryLabel}
        </span>
      ) : null}
    </div>
  );
}

function CategoryIcon({ name = '' }) {
  const key = name.toLowerCase();
  const cls = 'h-6 w-6';
  if (/milk|dairy|paneer|curd|cheese|butter/.test(key)) return <Milk className={cls} />;
  if (/atta|flour|rice|grain|dal|pulse|wheat/.test(key)) return <Wheat className={cls} />;
  if (/fruit|apple|banana|mango/.test(key)) return <Apple className={cls} />;
  if (/veg|vegetable|sabzi|onion|potato/.test(key)) return <Carrot className={cls} />;
  if (/tea|coffee|beverage|drink|juice/.test(key)) return <Coffee className={cls} />;
  if (/bread|bakery|cake|biscuit|snack/.test(key)) return <Croissant className={cls} />;
  if (/egg|meat|chicken|fish|non.?veg/.test(key)) return <Egg className={cls} />;
  if (/medicine|pharma|health|wellness/.test(key)) return <Pill className={cls} />;
  if (/baby|kids|child/.test(key)) return <Baby className={cls} />;
  if (/organic|fresh|green/.test(key)) return <Leaf className={cls} />;
  if (/personal|beauty|care|soap|shampoo/.test(key)) return <Sparkles className={cls} />;
  return <ShoppingBasket className={cls} />;
}

function Stars({ rating }) {
  const value = Number(rating) || 0;
  if (!value) return <span className="badge badge-gold">New shop</span>;
  return (
    <span className="badge badge-gold">
      <Star className="h-3 w-3 fill-[#F5B301] text-[#F5B301]" />
      {value.toFixed(1)}
    </span>
  );
}

function SectionTitle({ title, subtitle, right }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
      <div>
        <h3 className="text-xl font-extrabold text-brand sm:text-2xl">{title}</h3>
        {subtitle ? <p className="mt-0.5 text-sm text-muted">{subtitle}</p> : null}
      </div>
      {right}
    </div>
  );
}

function EmptyState({ icon: Icon, title, body, children }) {
  return (
    <div className="card rise-in flex flex-col items-center px-6 py-12 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-accent-soft text-accent">
        <Icon className="h-8 w-8" />
      </div>
      <h4 className="mt-4 text-lg font-extrabold text-brand">{title}</h4>
      <p className="mt-1 max-w-sm text-sm text-muted">{body}</p>
      {children ? <div className="mt-5">{children}</div> : null}
    </div>
  );
}

function SkeletonGrid({ count = 6 }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card space-y-3 p-5">
          <div className="skeleton h-24 w-full" />
          <div className="skeleton h-4 w-3/4" />
          <div className="skeleton h-4 w-1/2" />
          <div className="skeleton h-10 w-full" />
        </div>
      ))}
    </div>
  );
}

const STATUS_STYLES = {
  PLACED: 'bg-amber-100 text-amber-800',
  ACCEPTED: 'bg-sky-100 text-sky-800',
  PREPARING: 'bg-violet-100 text-violet-800',
  READY: 'bg-teal-100 text-teal-800',
  PICKED_UP: 'bg-indigo-100 text-indigo-800',
  OUT_FOR_DELIVERY: 'bg-indigo-100 text-indigo-800',
  DELIVERED: 'bg-emerald-100 text-emerald-800',
  CANCELLED: 'bg-red-100 text-red-700',
  REJECTED: 'bg-red-100 text-red-700',
  PENDING: 'bg-amber-100 text-amber-800',
  COUNTERED: 'bg-orange-100 text-orange-800',
  ACCEPTED_OFFER: 'bg-emerald-100 text-emerald-800',
};

function StatusPill({ status }) {
  const label = String(status || '').replaceAll('_', ' ');
  return (
    <span className={`badge ${STATUS_STYLES[status] || 'bg-[#EEF3F0] text-muted'}`}>{label}</span>
  );
}

const POPULAR_SEARCHES = ['Milk', 'Atta', 'Rice', 'Sugar', 'Cooking Oil', 'Bread', 'Eggs', 'Tea'];

export default function App() {
  const { user, setAuth, clearAuth } = useAuthStore();
  const [tab, setTab] = useState('home'); // home | cart | orders | auth
  const [coords, setCoords] = useState({ lat: 22.7196, lng: 75.8577, label: 'Indore (MG Road)' });
  const [searchQuery, setSearchQuery] = useState('');
  const [searchedTerm, setSearchedTerm] = useState('');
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
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [newAddr, setNewAddr] = useState({
    label: 'Home',
    line1: '',
    city: '',
    state: '',
    pincode: '',
  });

  const cartCount = cart.items?.reduce((s, i) => s + i.quantity, 0) || 0;

  useEffect(() => {
    loadInitialData();
  }, [coords.lat, coords.lng, user?.id]);

  // Toasts dismiss themselves; user can also close them manually.
  useEffect(() => {
    if (!notice) return undefined;
    const t = setTimeout(() => setNotice(''), 4500);
    return () => clearTimeout(t);
  }, [notice]);

  useEffect(() => {
    if (!error) return undefined;
    const t = setTimeout(() => setError(''), 7000);
    return () => clearTimeout(t);
  }, [error]);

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

  async function handleSearch(e, queryOverride) {
    e?.preventDefault();
    const term = (queryOverride ?? searchQuery).trim();
    if (!term) return;
    if (queryOverride) setSearchQuery(queryOverride);
    setLoading(true);
    setError('');
    try {
      const data = await api.get(
        `/comparison/search?q=${encodeURIComponent(term)}&lat=${coords.lat}&lng=${coords.lng}&includeOutOfStock=true`
      );
      setComparisonResults(data.results || []);
      setSearchedTerm(term);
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
      setShowAddrForm(false);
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

  function openBargain(offer) {
    setBargainListing(offer);
    setBargainForm({
      quantity: '1',
      proposedRupees: String(Math.max(1, Math.floor(offer.effectivePricePaise / 100) - 2)),
      reason: offer.expiryDate ? 'NEAR_EXPIRY' : 'BARGAIN',
      customerNote: '',
    });
  }

  const navItems = [
    { key: 'home', label: 'Compare & Shop', icon: Home },
    { key: 'cart', label: 'Cart', icon: ShoppingCart, count: cartCount },
    ...(user ? [{ key: 'orders', label: 'Orders', icon: ClipboardList, count: orders.length }] : []),
    { key: 'auth', label: user ? user.name?.split(' ')[0] || 'Account' : 'Login', icon: User },
  ];

  return (
    <div className="min-h-screen bg-cream pb-24 text-ink md:pb-10">
      {/* ---------------- Header ---------------- */}
      <header className="glass sticky top-0 z-40 text-white shadow-[0_10px_30px_-18px_rgba(7,35,27,0.8)]">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => setTab('home')}
            className="flex items-center gap-3 text-left"
            aria-label="DukaanGo home"
          >
            <span className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF8A2A] to-accent font-display text-base font-extrabold shadow-[0_10px_20px_-8px_rgba(255,122,26,0.9)]">
              DG
              <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-brand-deep bg-emerald-brand" />
            </span>
            <span className="hidden min-[420px]:block">
              <span className="block font-display text-xl font-extrabold leading-none tracking-tight">
                Dukaan<span className="text-accent">Go</span>
              </span>
              <span className="mt-1 block text-[11px] font-medium text-white/70">
                Har Dukaan, Ab Online!
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={handleUseGps}
            title="Update location via GPS"
            className="ml-1 flex min-w-0 items-center gap-2 rounded-full bg-white/10 px-3 py-2 text-sm font-semibold ring-1 ring-white/15 transition hover:bg-white/20"
          >
            <MapPin className="h-4 w-4 shrink-0 text-accent" />
            <span className="max-w-[9rem] truncate sm:max-w-[14rem]">{coords.label}</span>
            <LocateFixed className="hidden h-3.5 w-3.5 shrink-0 text-white/60 sm:block" />
          </button>

          <nav className="ml-auto hidden items-center gap-1 md:flex" aria-label="Primary">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`relative flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold transition ${
                  tab === item.key ? 'bg-accent text-white shadow-[0_10px_20px_-10px_rgba(255,122,26,0.9)]' : 'text-white/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
                {item.count > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[11px] font-extrabold text-brand">
                    {item.count}
                  </span>
                )}
              </button>
            ))}
            {user && (
              <button
                type="button"
                onClick={clearAuth}
                title="Logout"
                className="ml-1 flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-white/75 transition hover:bg-white/10 hover:text-white"
              >
                <LogOut className="h-4 w-4" /> Logout
              </button>
            )}
          </nav>

          {user && (
            <button
              type="button"
              onClick={clearAuth}
              title="Logout"
              className="ml-auto rounded-full bg-white/10 p-2.5 text-white/85 ring-1 ring-white/15 md:hidden"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </header>

      {/* ---------------- Toasts ---------------- */}
      <div className="pointer-events-none fixed inset-x-0 top-[4.5rem] z-50 flex flex-col items-center gap-2 px-4">
        {error && (
          <div className="toast-in pointer-events-auto flex w-full max-w-lg items-start gap-2.5 rounded-2xl border border-red-200 bg-white px-4 py-3 text-sm font-semibold text-danger shadow-[var(--shadow-pop)]" role="alert">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <span className="flex-1">{error}</span>
            <button type="button" onClick={() => setError('')} aria-label="Dismiss" className="rounded-full p-0.5 hover:bg-red-50">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
        {notice && (
          <div className="toast-in pointer-events-auto flex w-full max-w-lg items-start gap-2.5 rounded-2xl border border-emerald-200 bg-white px-4 py-3 text-sm font-semibold text-brand shadow-[var(--shadow-pop)]" role="status">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-brand" />
            <span className="flex-1">{notice}</span>
            <button type="button" onClick={() => setNotice('')} aria-label="Dismiss" className="rounded-full p-0.5 hover:bg-emerald-50">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      <main className="mx-auto max-w-7xl px-4 sm:px-6">
        {tab === 'home' && (
          <div className="space-y-10 pb-4">
            {/* ---------------- Hero ---------------- */}
            <section className="hero-bg rise-in relative mt-4 overflow-hidden rounded-[2rem] text-white shadow-[var(--shadow-pop)] sm:mt-6">
              <div className="hero-dots pointer-events-none absolute inset-0" />
              <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[26px] border-white/10" />
              <div className="pointer-events-none absolute -bottom-28 right-40 hidden h-56 w-56 rounded-full bg-accent/20 blur-2xl lg:block" />
              <div className="relative grid gap-8 px-5 py-8 sm:px-10 sm:py-12 lg:grid-cols-[1.5fr_1fr] lg:items-center">
                <div>
                  <span className="badge bg-white/12 text-white ring-1 ring-white/25">
                    <Sparkles className="h-3.5 w-3.5 text-gold" />
                    Price compare · Local shops · Real bachat
                  </span>
                  <h2 className="mt-4 font-display text-3xl font-extrabold leading-[1.08] sm:text-5xl">
                    Wahi saaman,
                    <br />
                    <span className="text-accent">sabse kam daam</span> —<br className="hidden sm:block" /> aapki gali ki dukaan se.
                  </h2>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/80 sm:text-base">
                    Search karo, aas-paas ki dukaanon ke daam side-by-side compare karo, aur apni
                    bharosemand local dukaan se order karo. Delivery fee ke saath final payable — koi
                    chhupa charge nahi.
                  </p>

                  <form
                    onSubmit={handleSearch}
                    className="mt-6 flex flex-col gap-2 rounded-[1.4rem] bg-white p-2 shadow-[0_20px_40px_-18px_rgba(0,0,0,0.55)] sm:flex-row sm:items-center sm:rounded-full"
                  >
                    <div className="relative flex-1">
                      <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search karo — Amul Milk, Atta, Rice…"
                        aria-label="Search products"
                        className="w-full rounded-full bg-transparent py-3 pl-12 pr-9 text-[15px] font-medium text-ink outline-none placeholder:text-[#9AA79E]"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          aria-label="Clear search"
                          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-cream p-1 text-muted hover:text-ink"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <button type="submit" disabled={loading} className="btn btn-accent px-7 py-3 text-[15px]">
                      {loading ? 'Dhoondh rahe hain…' : 'Compare Prices'}
                    </button>
                  </form>

                  <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1">
                    <span className="shrink-0 py-1.5 text-xs font-bold uppercase tracking-wider text-white/60">
                      Popular:
                    </span>
                    {POPULAR_SEARCHES.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => handleSearch(null, term)}
                        className="shrink-0 rounded-full bg-white/12 px-3.5 py-1.5 text-xs font-bold text-white ring-1 ring-white/25 transition hover:bg-accent hover:ring-accent"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="hidden gap-3 lg:grid">
                  {[
                    { icon: IndianRupee, title: 'Har dukaan ka daam', body: 'Item + delivery = final payable, saaf-saaf.' },
                    { icon: BadgePercent, title: 'Bargain bhi chalega', body: 'Dukaan-daar ko apna offer bhejo, counter bhi milega.' },
                    { icon: Truck, title: 'Ghar tak ya pickup', body: 'Home delivery, ya shelf stock reserve karke pickup.' },
                  ].map((f) => (
                    <div key={f.title} className="flex gap-3.5 rounded-3xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur-sm transition hover:bg-white/15">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent text-white shadow-[0_10px_20px_-8px_rgba(255,122,26,0.9)]">
                        <f.icon className="h-5 w-5" />
                      </span>
                      <span>
                        <span className="block font-display font-extrabold">{f.title}</span>
                        <span className="mt-0.5 block text-sm text-white/75">{f.body}</span>
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center gap-4 rounded-3xl bg-brand-deep/50 px-5 py-4 ring-1 ring-white/10">
                    <div>
                      <p className="font-display text-2xl font-extrabold">{nearbyShops.length}</p>
                      <p className="text-xs font-semibold text-white/65">shops near you</p>
                    </div>
                    <div className="h-10 w-px bg-white/15" />
                    <div>
                      <p className="font-display text-2xl font-extrabold">{categories.length}</p>
                      <p className="text-xs font-semibold text-white/65">categories</p>
                    </div>
                    <div className="h-10 w-px bg-white/15" />
                    <div className="flex items-center gap-1.5 text-sm font-bold text-emerald-300">
                      <ShieldCheck className="h-5 w-5" /> Trusted local
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* ---------------- Comparison results ---------------- */}
            {loading && comparisonResults.length === 0 && searchedTerm ? (
              <section>
                <SectionTitle title={`"${searchedTerm}" ke daam`} subtitle="Aas-paas ki dukaanon se live prices la rahe hain…" />
                <SkeletonGrid count={3} />
              </section>
            ) : comparisonResults.length > 0 ? (
              <section className="space-y-5">
                <SectionTitle
                  title={searchedTerm ? `"${searchedTerm}" — price comparison` : 'Price comparison'}
                  subtitle={`${comparisonResults.length} product${comparisonResults.length > 1 ? 's' : ''} mile · sabse kam final payable pehle`}
                  right={<span className="badge badge-save"><BadgePercent className="h-3.5 w-3.5" /> Bachat highlighted hai</span>}
                />
                {comparisonResults.map(({ product, offers: productOffers }) => {
                  const inStock = productOffers.filter((o) => o.stockQuantity > 0);
                  const bestPayable = inStock.length ? Math.min(...inStock.map((o) => o.finalPayablePaise)) : null;
                  const maxPayable = inStock.length ? Math.max(...inStock.map((o) => o.finalPayablePaise)) : null;
                  return (
                    <article key={product._id} className="card rise-in overflow-hidden">
                      <div className="flex flex-wrap items-center gap-4 border-b border-line bg-gradient-to-r from-accent-soft/70 via-white to-white p-4 sm:p-5">
                        <ProductImage product={product} className="h-20 w-20 sm:h-24 sm:w-24" />
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-accent">
                            {product.brand || 'Local'}
                            {product.categoryId?.name ? ` · ${product.categoryId.name}` : ''}
                          </p>
                          <h4 className="mt-0.5 font-display text-lg font-extrabold text-brand sm:text-xl">
                            {product.name}
                            <span className="ml-2 align-middle text-sm font-bold text-muted">
                              {product.packageSize} {product.unit}
                            </span>
                          </h4>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            <span className="badge badge-soft">
                              <Store className="h-3 w-3" /> {productOffers.length} shop{productOffers.length > 1 ? 's' : ''} mein available
                            </span>
                            {bestPayable !== null && maxPayable > bestPayable && (
                              <span className="badge badge-save">
                                Sabse mehngi dukaan se {formatRupees(maxPayable - bestPayable)} tak bachat
                              </span>
                            )}
                          </div>
                        </div>
                        {bestPayable !== null && (
                          <div className="rounded-2xl bg-brand px-4 py-3 text-center text-white">
                            <p className="text-[10px] font-extrabold uppercase tracking-widest text-white/65">Best payable</p>
                            <p className="font-display text-xl font-extrabold">{formatRupees(bestPayable)}</p>
                          </div>
                        )}
                      </div>

                      <div className="grid gap-3 p-4 sm:p-5 md:grid-cols-2 xl:grid-cols-3">
                        {productOffers.map((offer) => {
                          const isBest = bestPayable !== null && offer.stockQuantity > 0 && offer.finalPayablePaise === bestPayable;
                          const savings = isBest && maxPayable > bestPayable ? maxPayable - bestPayable : 0;
                          const mrp = offer.mrpPaise;
                          const offPct = mrp && mrp > offer.effectivePricePaise
                            ? Math.round(((mrp - offer.effectivePricePaise) / mrp) * 100)
                            : 0;
                          return (
                            <div
                              key={offer.listingId}
                              className={`card-hover relative flex flex-col rounded-3xl border p-4 ${
                                isBest
                                  ? 'border-emerald-brand/60 bg-gradient-to-b from-emerald-50/90 to-white shadow-[0_16px_32px_-18px_rgba(18,160,107,0.55)]'
                                  : 'border-line bg-white'
                              } ${offer.stockQuantity === 0 ? 'opacity-75' : ''}`}
                            >
                              {isBest && (
                                <span className="badge badge-best absolute -top-2.5 left-4">
                                  <BadgePercent className="h-3 w-3" /> Lowest Payable
                                </span>
                              )}
                              <div className="flex items-start justify-between gap-2 pt-1">
                                <div className="min-w-0">
                                  <p className="truncate font-display font-extrabold text-brand">{offer.shopName}</p>
                                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs font-medium text-muted">
                                    <span className="inline-flex items-center gap-0.5">
                                      <MapPin className="h-3 w-3" /> {offer.distanceKm} km
                                    </span>
                                    <span className={offer.stockQuantity > 0 ? (offer.stockQuantity <= 5 ? 'font-bold text-accent' : '') : 'font-bold text-danger'}>
                                      {offer.stockQuantity > 0
                                        ? offer.stockQuantity <= 5
                                          ? `Sirf ${offer.stockQuantity} bache!`
                                          : `Stock: ${offer.stockQuantity}`
                                        : 'Out of stock'}
                                    </span>
                                  </p>
                                </div>
                                {offer.ratingAverage ? <Stars rating={offer.ratingAverage} /> : null}
                              </div>

                              <div className="mt-3 space-y-1.5 rounded-2xl bg-cream/80 px-3.5 py-3 text-sm">
                                <div className="flex items-baseline justify-between gap-2">
                                  <span className="text-muted">Item price</span>
                                  <span className="font-bold">
                                    {formatRupees(offer.effectivePricePaise)}
                                    {offPct > 0 && (
                                      <>
                                        <span className="ml-1.5 text-xs font-medium text-muted line-through">{formatRupees(mrp)}</span>
                                        <span className="ml-1 text-xs font-extrabold text-emerald-brand">{offPct}% off</span>
                                      </>
                                    )}
                                  </span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-muted">Delivery fee</span>
                                  <span className={offer.deliveryFeePaise === 0 ? 'font-extrabold text-emerald-brand' : 'font-semibold'}>
                                    {offer.deliveryFeePaise === 0 ? 'FREE' : formatRupees(offer.deliveryFeePaise)}
                                  </span>
                                </div>
                                <div className="flex items-baseline justify-between border-t border-dashed border-line pt-2">
                                  <span className="font-bold text-brand">Final payable</span>
                                  <span className="font-display text-lg font-extrabold text-brand">
                                    {formatRupees(offer.finalPayablePaise)}
                                  </span>
                                </div>
                                {savings > 0 && (
                                  <p className="text-right text-xs font-extrabold text-emerald-brand">
                                    Yahan {formatRupees(savings)} bachat!
                                  </p>
                                )}
                              </div>

                              <div className="mt-auto pt-4">
                                {offer.stockQuantity > 0 ? (
                                  <div className="flex gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleAddToCart(offer.listingId)}
                                      className={`btn flex-1 px-3 py-2.5 text-[13px] ${isBest ? 'btn-emerald' : 'btn-brand'}`}
                                    >
                                      <Plus className="h-4 w-4" /> Add karein
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openBargain(offer)}
                                      className="btn btn-accent-outline px-3 py-2.5 text-[13px]"
                                      title="Shopkeeper ko apna daam offer karo"
                                    >
                                      Bargain
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleNotifyRestock(offer.listingId)}
                                    className="btn btn-outline w-full py-2.5 text-[13px]"
                                  >
                                    <Bell className="h-4 w-4" /> Stock aaye to batao
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </article>
                  );
                })}
              </section>
            ) : searchedTerm && !loading ? (
              <EmptyState
                icon={Search}
                title={`"${searchedTerm}" aas-paas nahi mila`}
                body="Naam thoda alag likh kar try karo, ya neeche categories se browse karo. Dukaanon mein stock roz badalta hai."
              >
                <div className="flex flex-wrap justify-center gap-2">
                  {POPULAR_SEARCHES.slice(0, 4).map((term) => (
                    <button key={term} type="button" className="chip" onClick={() => handleSearch(null, term)}>
                      {term} try karo
                    </button>
                  ))}
                </div>
              </EmptyState>
            ) : null}

            {/* ---------------- Categories ---------------- */}
            {categories.length > 0 && (
              <section>
                <SectionTitle title="Categories" subtitle="Tap karo, us category ke saare daam compare ho jayenge" />
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                  {categories.map((cat, i) => (
                    <button
                      key={cat._id}
                      type="button"
                      onClick={() => handleSearch(null, cat.name)}
                      className="card card-hover group flex flex-col items-center gap-2.5 px-3 py-5 text-center"
                    >
                      <span
                        className="flex h-14 w-14 items-center justify-center rounded-[1.15rem] text-white shadow-[0_12px_22px_-12px_rgba(11,61,46,0.7)] transition group-hover:scale-110"
                        style={{ background: FALLBACK_GRADIENTS[i % FALLBACK_GRADIENTS.length] }}
                      >
                        <CategoryIcon name={cat.name} />
                      </span>
                      <span className="line-clamp-2 text-[13px] font-bold leading-tight text-brand">
                        {cat.name}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* ---------------- How it works ---------------- */}
            <section className="card overflow-hidden">
              <div className="grid divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                {[
                  { icon: Search, step: '1', title: 'Search karo', body: 'Jo chahiye likho — milk, atta, kuch bhi.' },
                  { icon: IndianRupee, step: '2', title: 'Daam compare karo', body: 'Har dukaan ka final payable, bachat ke saath.' },
                  { icon: Truck, step: '3', title: 'Order ghar par', body: 'COD ya online, ya dukaan se pickup.' },
                ].map((s) => (
                  <div key={s.step} className="relative flex gap-4 p-5 sm:p-6">
                    <span className="pointer-events-none absolute right-4 top-3 font-display text-5xl font-extrabold text-cream">
                      {s.step}
                    </span>
                    <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                      <s.icon className="h-6 w-6" />
                    </span>
                    <span className="relative">
                      <span className="block font-display font-extrabold text-brand">{s.title}</span>
                      <span className="mt-0.5 block text-sm text-muted">{s.body}</span>
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* ---------------- Nearby shops ---------------- */}
            <section>
              <SectionTitle
                title="Aas-paas ki dukaanen"
                subtitle={`${coords.label} ke paas ${nearbyShops.length} approved shop${nearbyShops.length === 1 ? '' : 's'} · tap karke shelf dekho`}
                right={
                  <button type="button" onClick={handleUseGps} className="chip">
                    <LocateFixed className="h-3.5 w-3.5 text-accent" /> GPS se update karo
                  </button>
                }
              />
              {loading && nearbyShops.length === 0 ? (
                <SkeletonGrid count={6} />
              ) : nearbyShops.length === 0 ? (
                <EmptyState
                  icon={Store}
                  title="Yahan abhi koi dukaan nahi mili"
                  body={`${coords.label} ke aas-paas abhi koi approved shop deliver nahi kar rahi. GPS location update karke phir try karo.`}
                >
                  <button type="button" onClick={handleUseGps} className="btn btn-accent">
                    <LocateFixed className="h-4 w-4" /> Meri location use karo
                  </button>
                </EmptyState>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {nearbyShops.map((shop) => {
                    const fee = shop.deliveryConfig?.baseDeliveryFeePaise;
                    const freeAbove = shop.deliveryConfig?.freeDeliveryAbovePaise;
                    return (
                      <button
                        key={shop._id}
                        type="button"
                        onClick={() => handleOpenShop(shop)}
                        className="card card-hover group overflow-hidden text-left"
                      >
                        <div className="hero-bg relative px-5 pb-9 pt-5 text-white">
                          <div className="hero-dots pointer-events-none absolute inset-0" />
                          <div className="relative flex items-start justify-between gap-2">
                            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 font-display text-lg font-extrabold ring-1 ring-white/25">
                              {shop.name?.trim().charAt(0).toUpperCase() || 'D'}
                            </span>
                            <span className={`badge ${shop.isOpenNow ? 'badge-open' : 'badge-closed'}`}>
                              <span className={`h-1.5 w-1.5 rounded-full ${shop.isOpenNow ? 'bg-emerald-brand' : 'bg-danger'}`} />
                              {shop.isOpenNow ? 'Open now' : 'Closed'}
                            </span>
                          </div>
                        </div>
                        <div className="relative px-5 pb-5">
                          <div className="-mt-5 flex items-end justify-between gap-2">
                            <h4 className="rounded-xl bg-white px-1 font-display text-lg font-extrabold leading-tight text-brand">
                              {shop.name}
                            </h4>
                            <Stars rating={shop.ratingAverage} />
                          </div>
                          <p className="mt-1.5 flex items-start gap-1 text-[13px] font-medium text-muted">
                            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                            <span>
                              {shop.address?.line1}
                              {shop.address?.city ? `, ${shop.address.city}` : ''} · {shop.distanceKm} km door
                            </span>
                          </p>
                          {shop.categories?.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {shop.categories.slice(0, 3).map((c) => (
                                <span key={c} className="badge badge-soft capitalize">{c}</span>
                              ))}
                            </div>
                          )}
                          <div className="mt-4 flex items-center justify-between border-t border-dashed border-line pt-3.5 text-[13px] font-semibold text-muted">
                            <span className="inline-flex items-center gap-1.5">
                              <Truck className="h-4 w-4 text-emerald-brand" />
                              {fee === 0 || fee === undefined
                                ? 'Delivery FREE'
                                : `Delivery ${formatRupees(fee)}`}
                              {freeAbove > 0 ? ` · ${formatRupees(freeAbove)}+ par FREE` : ''}
                            </span>
                            <span className="inline-flex items-center gap-0.5 font-extrabold text-accent transition group-hover:gap-1.5">
                              Shelf dekho <ChevronRight className="h-4 w-4" />
                            </span>
                          </div>
                          <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-muted">
                            <Timer className="h-3.5 w-3.5" /> {shop.deliveryRadiusKm} km ke andar deliver karti hai
                            {shop.ratingCount ? ` · ${shop.ratingCount} reviews` : ''}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* ---------------- Bargain modal ---------------- */}
        {bargainListing && (
          <div className="fixed inset-0 z-[60] flex items-end justify-center bg-brand-deep/60 p-0 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true">
            <form
              onSubmit={handleSubmitBargain}
              className="modal-in max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-[1.75rem] bg-white p-6 shadow-[var(--shadow-pop)] sm:rounded-[1.75rem]"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-accent">Bargain karo</p>
                  <h3 className="mt-1 font-display text-xl font-extrabold text-brand">
                    {bargainListing.shopName} ko offer bhejo
                  </h3>
                </div>
                <button type="button" onClick={() => setBargainListing(null)} aria-label="Close" className="rounded-full bg-cream p-2 text-muted hover:text-ink">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-4 flex items-center justify-between rounded-2xl bg-cream px-4 py-3 text-sm">
                <span className="font-semibold text-muted">Current price</span>
                <span className="font-display text-lg font-extrabold text-brand">
                  {formatRupees(bargainListing.effectivePricePaise)}
                  <span className="ml-2 text-xs font-bold text-muted">Stock: {bargainListing.stockQuantity}</span>
                </span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-muted">Quantity</span>
                  <input
                    type="number"
                    min="1"
                    max={bargainListing.stockQuantity}
                    value={bargainForm.quantity}
                    onChange={(e) => setBargainForm({ ...bargainForm, quantity: e.target.value })}
                    placeholder="Qty"
                    className="input"
                    required
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-muted">Aapka daam (₹/unit)</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={bargainForm.proposedRupees}
                    onChange={(e) => setBargainForm({ ...bargainForm, proposedRupees: e.target.value })}
                    placeholder="Offer ₹ / unit"
                    className="input"
                    required
                  />
                </label>
              </div>
              {Number(bargainForm.proposedRupees) > 0 &&
                Math.round(Number(bargainForm.proposedRupees) * 100) < bargainListing.effectivePricePaise && (
                  <p className="mt-3 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm font-bold text-emerald-brand">
                    Accept hua to per unit{' '}
                    {formatRupees(bargainListing.effectivePricePaise - Math.round(Number(bargainForm.proposedRupees) * 100))}{' '}
                    ki bachat!
                  </p>
                )}
              <label className="mt-3 block">
                <span className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-muted">Wajah</span>
                <select
                  value={bargainForm.reason}
                  onChange={(e) => setBargainForm({ ...bargainForm, reason: e.target.value })}
                  className="input"
                >
                  <option value="BARGAIN">Regular Bargain</option>
                  <option value="BULK_PURCHASE">Bulk Purchase Discount</option>
                  <option value="NEAR_EXPIRY">Older / Near-Expiry Stock</option>
                </select>
              </label>
              <input
                value={bargainForm.customerNote}
                onChange={(e) => setBargainForm({ ...bargainForm, customerNote: e.target.value })}
                placeholder="Dukaan-daar ke liye note (optional)"
                className="input mt-3"
              />
              <div className="mt-5 flex gap-2">
                <button type="submit" className="btn btn-accent flex-1 py-3">
                  Offer bhejo
                </button>
                <button type="button" onClick={() => setBargainListing(null)} className="btn btn-outline px-5 py-3">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ---------------- Cart ---------------- */}
        {tab === 'cart' && (
          <div className="rise-in py-6">
            <SectionTitle
              title="Aapka cart"
              subtitle={cart.shop?.name ? `${cart.shop.name} se order ho raha hai` : 'Ek order, ek dukaan — daam pehle se compare kiye hue'}
            />
            {cart.items?.length === 0 ? (
              <EmptyState
                icon={ShoppingCart}
                title="Cart khaali hai"
                body="Kuch search karo, dukaanon ke daam compare karo, aur sabse sasti dukaan se cart mein daalo."
              >
                <button type="button" onClick={() => setTab('home')} className="btn btn-accent px-6 py-3">
                  <Search className="h-4 w-4" /> Saaman dhoondho
                </button>
              </EmptyState>
            ) : (
              <div className="grid items-start gap-5 lg:grid-cols-3">
                <div className="card overflow-hidden lg:col-span-2">
                  <div className="flex items-center justify-between gap-3 border-b border-line bg-gradient-to-r from-accent-soft/70 to-white px-5 py-4">
                    <p className="flex items-center gap-2 font-display font-extrabold text-brand">
                      <Store className="h-5 w-5 text-accent" /> {cart.shop?.name}
                    </p>
                    <span className="badge badge-soft">{cartCount} item{cartCount === 1 ? '' : 's'}</span>
                  </div>
                  <ul className="divide-y divide-line/70">
                    {cart.items.map((item) => (
                      <li key={item.itemId} className="flex items-center gap-4 px-5 py-4">
                        <ProductImage product={item.product} className="h-16 w-16 sm:h-20 sm:w-20" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-display font-extrabold text-brand">{item.product?.name}</p>
                          <p className="mt-0.5 text-[13px] font-medium text-muted">
                            {item.product?.brand ? `${item.product.brand} · ` : ''}
                            {item.product?.packageSize} {item.product?.unit} · {formatRupees(item.unitPricePaise)} each
                          </p>
                          {item.availableStock !== undefined && item.quantity >= item.availableStock && (
                            <p className="mt-1 text-xs font-bold text-accent">
                              Stock mein sirf {item.availableStock} hain
                            </p>
                          )}
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <span className="font-display text-base font-extrabold text-brand">
                            {formatRupees(item.lineTotalPaise)}
                          </span>
                          <div className="flex items-center gap-1 rounded-full bg-brand p-1 text-white shadow-[0_10px_20px_-12px_rgba(11,61,46,0.9)]">
                            <button
                              type="button"
                              aria-label="Quantity kam karo"
                              onClick={() => handleUpdateQty(item.itemId, item.quantity - 1)}
                              className="flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-white/20"
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <span className="min-w-6 text-center text-sm font-extrabold">{item.quantity}</span>
                            <button
                              type="button"
                              aria-label="Quantity badhao"
                              onClick={() => handleUpdateQty(item.itemId, item.quantity + 1)}
                              className="flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-white/20"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                  {(() => {
                    const freeAbove = cart.shop?.deliveryConfig?.freeDeliveryAbovePaise;
                    if (!freeAbove || deliveryMode === 'STORE_PICKUP') return null;
                    const remaining = freeAbove - (cart.subtotalPaise || 0);
                    const pct = Math.min(100, Math.round(((cart.subtotalPaise || 0) / freeAbove) * 100));
                    return (
                      <div className="border-t border-line bg-cream/70 px-5 py-4">
                        <p className="text-sm font-bold text-brand">
                          {remaining > 0 ? (
                            <>Aur {formatRupees(remaining)} ka saaman lo, delivery <span className="text-emerald-brand">FREE</span> ho jayegi!</>
                          ) : (
                            <span className="text-emerald-brand">Badhaai ho — aapki delivery FREE hai!</span>
                          )}
                        </p>
                        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-line">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-emerald-brand to-accent transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })()}
                </div>

                <div className="card overflow-hidden lg:sticky lg:top-24">
                  <div className="hero-bg px-5 py-4 text-white">
                    <h3 className="font-display text-lg font-extrabold">Checkout</h3>
                    <p className="text-xs font-medium text-white/75">Address, delivery aur payment — bas 1 minute</p>
                  </div>
                  <div className="space-y-5 p-5">
                    <div>
                      <p className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-muted">
                        <MapPin className="h-3.5 w-3.5 text-accent" /> Delivery address
                      </p>
                      {addresses.length > 0 && (
                        <div className="space-y-2">
                          {addresses.map((a) => (
                            <label
                              key={a._id}
                              className={`flex cursor-pointer items-start gap-2.5 rounded-2xl border p-3 text-sm transition ${
                                selectedAddressId === a._id
                                  ? 'border-emerald-brand bg-emerald-50/70 ring-2 ring-emerald-brand/20'
                                  : 'border-line hover:border-emerald-brand/50'
                              }`}
                            >
                              <input
                                type="radio"
                                name="address"
                                checked={selectedAddressId === a._id}
                                onChange={() => setSelectedAddressId(a._id)}
                                className="mt-1 accent-[#12A06B]"
                              />
                              <span>
                                <span className="font-extrabold text-brand">{a.label}</span>
                                <span className="block text-[13px] font-medium text-muted">
                                  {a.line1}, {a.city}{a.pincode ? ` — ${a.pincode}` : ''}
                                </span>
                              </span>
                            </label>
                          ))}
                        </div>
                      )}
                      {addresses.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setShowAddrForm((v) => !v)}
                          className="mt-2 text-sm font-extrabold text-accent hover:underline"
                        >
                          {showAddrForm ? '− Address form band karo' : '+ Naya address add karo'}
                        </button>
                      )}
                      {(addresses.length === 0 || showAddrForm) && (
                        <form onSubmit={handleSaveAddress} className="mt-3 space-y-2">
                          <input
                            value={newAddr.label}
                            onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
                            placeholder="Label — Home / Office"
                            className="input"
                          />
                          <input
                            value={newAddr.line1}
                            onChange={(e) => setNewAddr({ ...newAddr, line1: e.target.value })}
                            placeholder="Address line 1 — house no, gali, area"
                            className="input"
                            required
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              value={newAddr.city}
                              onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                              placeholder="City"
                              className="input"
                              required
                            />
                            <input
                              value={newAddr.state}
                              onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })}
                              placeholder="State"
                              className="input"
                              required
                            />
                          </div>
                          <input
                            value={newAddr.pincode}
                            onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                            placeholder="6-digit Pincode"
                            inputMode="numeric"
                            pattern="[0-9]{6}"
                            className="input"
                            required
                          />
                          <button type="submit" className="btn btn-brand w-full py-2.5 text-[13px]">
                            Address save karo
                          </button>
                        </form>
                      )}
                    </div>

                    <div>
                      <p className="mb-2 text-xs font-extrabold uppercase tracking-wide text-muted">Kaise chahiye?</p>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { value: 'PLATFORM_DELIVERY', icon: Truck, title: 'Home Delivery', body: 'Ghar tak pahuncha denge' },
                          { value: 'STORE_PICKUP', icon: Store, title: 'Store Pickup', body: 'Shelf stock reserve, ₹0 fee' },
                        ].map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setDeliveryMode(opt.value)}
                            aria-pressed={deliveryMode === opt.value}
                            className={`rounded-2xl border p-3 text-left transition ${
                              deliveryMode === opt.value
                                ? 'border-accent bg-accent-soft ring-2 ring-accent/25'
                                : 'border-line hover:border-accent/60'
                            }`}
                          >
                            <opt.icon className="h-5 w-5 text-accent" />
                            <span className="mt-1.5 block text-sm font-extrabold text-brand">{opt.title}</span>
                            <span className="block text-xs font-medium text-muted">{opt.body}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="mb-2 text-xs font-extrabold uppercase tracking-wide text-muted">Payment</p>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { value: 'COD', icon: Banknote, title: 'Cash on Delivery', body: 'Paise haath mein do' },
                          { value: 'RAZORPAY', icon: CreditCard, title: 'Online / UPI', body: 'Razorpay se secure' },
                        ].map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setPaymentMethod(opt.value)}
                            aria-pressed={paymentMethod === opt.value}
                            className={`rounded-2xl border p-3 text-left transition ${
                              paymentMethod === opt.value
                                ? 'border-emerald-brand bg-emerald-50/70 ring-2 ring-emerald-brand/20'
                                : 'border-line hover:border-emerald-brand/50'
                            }`}
                          >
                            <opt.icon className="h-5 w-5 text-emerald-brand" />
                            <span className="mt-1.5 block text-sm font-extrabold text-brand">{opt.title}</span>
                            <span className="block text-xs font-medium text-muted">{opt.body}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5 rounded-2xl bg-cream px-4 py-3.5 text-sm">
                      <div className="flex justify-between">
                        <span className="font-medium text-muted">Subtotal</span>
                        <span className="font-bold">{formatRupees(cart.subtotalPaise)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium text-muted">Delivery fee</span>
                        <span className={deliveryMode === 'STORE_PICKUP' || cart.deliveryFeePaise === 0 ? 'font-extrabold text-emerald-brand' : 'font-bold'}>
                          {deliveryMode === 'STORE_PICKUP' || cart.deliveryFeePaise === 0
                            ? 'FREE'
                            : formatRupees(cart.deliveryFeePaise)}
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between border-t border-dashed border-line pt-2">
                        <span className="font-extrabold text-brand">Total payable</span>
                        <span className="font-display text-xl font-extrabold text-brand">
                          {formatRupees(deliveryMode === 'STORE_PICKUP' ? cart.subtotalPaise : cart.totalPaise)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleCheckout}
                      disabled={loading || cart.items?.length === 0}
                      className="btn btn-accent w-full py-3.5 text-[15px]"
                    >
                      {loading ? 'Order ho raha hai…' : `Order karo · ${formatRupees(deliveryMode === 'STORE_PICKUP' ? cart.subtotalPaise : cart.totalPaise)}`}
                    </button>
                    <p className="flex items-center justify-center gap-1.5 text-center text-xs font-semibold text-muted">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-brand" />
                      Daam wahi jo compare mein dikha tha — pakka.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ---------------- Orders ---------------- */}
        {tab === 'orders' && (
          <div className="rise-in space-y-8 py-6">
            {offers.length > 0 && (
              <section>
                <SectionTitle title="Mere bargain offers" subtitle="Dukaan-daar ka jawab yahan dikhega" />
                <div className="grid gap-3 md:grid-cols-2">
                  {offers.map((o) => (
                    <div key={o._id} className="card card-hover flex flex-wrap items-center justify-between gap-3 p-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <ProductImage
                          product={o.productId}
                          name={o.productId?.name}
                          className="h-14 w-14"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-display font-extrabold text-brand">
                            {o.productId?.name} <span className="text-sm font-bold text-muted">× {o.quantity}</span>
                          </p>
                          <p className="text-[13px] font-medium text-muted">
                            {o.shopId?.name} · Aapka daam: <strong className="text-brand">{formatRupees(o.proposedUnitPricePaise)}</strong>
                            {o.counterUnitPricePaise ? (
                              <> · Counter: <strong className="text-accent">{formatRupees(o.counterUnitPricePaise)}</strong></>
                            ) : null}
                          </p>
                          <div className="mt-1.5"><StatusPill status={o.status} /></div>
                        </div>
                      </div>
                      {o.status === 'COUNTERED' && (
                        <button
                          type="button"
                          onClick={() => handleAcceptCounter(o._id)}
                          className="btn btn-emerald px-4 py-2.5 text-[13px]"
                        >
                          Counter accept karo ({formatRupees(o.counterUnitPricePaise)})
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section>
              <SectionTitle title="Mere orders" subtitle="Har order ki live haalat yahan hai" />
              {orders.length === 0 ? (
                <EmptyState
                  icon={Package}
                  title="Abhi tak koi order nahi"
                  body="Pehla order karo — daam compare karke, apni dukaan se. Phir yahan tracking dikhegi."
                >
                  <button type="button" onClick={() => setTab('home')} className="btn btn-accent px-6 py-3">
                    Shopping shuru karo
                  </button>
                </EmptyState>
              ) : (
                <div className="space-y-4">
                  {orders.map((order) => {
                    const steps = ['PLACED', 'ACCEPTED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY', 'DELIVERED'];
                    const stepIndex = steps.indexOf(order.status === 'PICKED_UP' ? 'OUT_FOR_DELIVERY' : order.status);
                    const isDead = ['CANCELLED', 'REJECTED', 'DELIVERY_FAILED', 'PAYMENT_FAILED'].includes(order.status);
                    return (
                      <article key={order._id} className="card card-hover overflow-hidden">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-gradient-to-r from-accent-soft/60 to-white px-5 py-4">
                          <div>
                            <p className="font-display font-extrabold text-brand">{order.orderNumber}</p>
                            <p className="mt-0.5 text-[13px] font-medium text-muted">
                              {order.shopId?.name} · {order.paymentMethod} ({order.paymentStatus})
                              {order.deliveryMode ? ` · ${order.deliveryMode === 'STORE_PICKUP' ? 'Store pickup' : 'Home delivery'}` : ''}
                              {order.createdAt
                                ? ` · ${new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`
                                : ''}
                            </p>
                          </div>
                          <StatusPill status={order.status} />
                        </div>

                        {!isDead && stepIndex >= 0 && (
                          <div className="px-5 pt-4">
                            <div className="flex items-center gap-1">
                              {steps.map((s, i) => (
                                <div key={s} className="flex flex-1 items-center gap-1 last:flex-none">
                                  <span
                                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold transition ${
                                      i <= stepIndex ? 'bg-emerald-brand text-white' : 'bg-cream text-muted ring-1 ring-line'
                                    }`}
                                  >
                                    {i < stepIndex ? <CheckCircle2 className="h-3.5 w-3.5" /> : i + 1}
                                  </span>
                                  {i < steps.length - 1 && (
                                    <span className={`h-1 flex-1 rounded-full ${i < stepIndex ? 'bg-emerald-brand' : 'bg-line'}`} />
                                  )}
                                </div>
                              ))}
                            </div>
                            <p className="mt-2 text-xs font-bold text-muted">
                              {order.status === 'DELIVERED'
                                ? 'Order mil gaya — dhanyavaad!'
                                : `Abhi: ${String(order.status).replaceAll('_', ' ')}`}
                            </p>
                          </div>
                        )}

                        {order.items?.length > 0 && (
                          <ul className="space-y-2 px-5 py-4">
                            {order.items.map((item, i) => (
                              <li key={item.listingId || i} className="flex items-center gap-3 text-sm">
                                <ProductImage name={item.productName} className="h-10 w-10" />
                                <span className="min-w-0 flex-1 truncate font-semibold">
                                  {item.productName}
                                  <span className="font-medium text-muted">
                                    {' '}· {item.packageSize} {item.unit} × {item.quantity}
                                  </span>
                                </span>
                                <span className="font-bold">{formatRupees(item.lineTotalPaise)}</span>
                              </li>
                            ))}
                          </ul>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-line px-5 py-4">
                          <span className="text-sm font-semibold text-muted">
                            {order.items.length} item{order.items.length === 1 ? '' : 's'}
                            {order.deliveryFeePaise === 0 ? ' · Delivery FREE' : ` · Delivery ${formatRupees(order.deliveryFeePaise)}`}
                          </span>
                          <div className="flex items-center gap-2.5">
                            {(order.status === 'PLACED' || order.status === 'ACCEPTED') && (
                              <button
                                type="button"
                                onClick={() => handleCancelOrder(order._id)}
                                className="btn border border-red-200 bg-white px-3.5 py-2 text-[13px] text-danger hover:bg-red-50"
                              >
                                Cancel karo
                              </button>
                            )}
                            {order.status === 'DELIVERED' && (
                              <button
                                type="button"
                                onClick={() => setReviewOrder(order)}
                                className="btn btn-accent px-3.5 py-2 text-[13px]"
                              >
                                <Star className="h-4 w-4" /> Dukaan ko rate karo
                              </button>
                            )}
                            <span className="font-display text-lg font-extrabold text-brand">
                              {formatRupees(order.totalPaise)}
                            </span>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {stockAlerts.length > 0 && (
              <section>
                <SectionTitle title="Restock alerts" subtitle="Stock aate hi hum bata denge" />
                <div className="grid gap-3 md:grid-cols-2">
                  {stockAlerts.map((a) => (
                    <div key={a._id} className="card flex items-center justify-between gap-3 p-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <ProductImage product={a.productId} name={a.productId?.name} className="h-12 w-12" />
                        <div className="min-w-0">
                          <p className="truncate font-display font-extrabold text-brand">{a.productId?.name}</p>
                          <p className="text-[13px] font-medium text-muted">{a.shopId?.name}</p>
                        </div>
                      </div>
                      <span className={`badge ${a.status === 'NOTIFIED' ? 'badge-open' : 'badge-soft'}`}>
                        <Bell className="h-3 w-3" />
                        {a.status === 'NOTIFIED' ? 'Back in stock!' : 'Intezaar hai'}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {reviewOrder && (
              <div className="fixed inset-0 z-[60] flex items-end justify-center bg-brand-deep/60 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true">
                <form
                  onSubmit={handleSubmitReview}
                  className="modal-in w-full max-w-md rounded-t-[1.75rem] bg-white p-6 shadow-[var(--shadow-pop)] sm:rounded-[1.75rem]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-accent">Review</p>
                      <h3 className="mt-1 font-display text-xl font-extrabold text-brand">
                        {reviewOrder.shopId?.name} kaisi lagi?
                      </h3>
                    </div>
                    <button type="button" onClick={() => setReviewOrder(null)} aria-label="Close" className="rounded-full bg-cream p-2 text-muted hover:text-ink">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="mt-4 flex items-center justify-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((r) => (
                      <button
                        key={r}
                        type="button"
                        aria-label={`${r} star`}
                        onClick={() => setReviewForm({ ...reviewForm, rating: r })}
                        className="rounded-full p-1 transition hover:scale-125"
                      >
                        <Star
                          className={`h-9 w-9 ${
                            r <= reviewForm.rating ? 'fill-[#F5B301] text-[#F5B301]' : 'text-line'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <p className="mt-1 text-center text-sm font-bold text-muted">
                    {['', 'Bahut kharab', 'Thik-thak nahi', 'Chalega', 'Achha tha', 'Badhiya!'][reviewForm.rating]}
                  </p>
                  <textarea
                    value={reviewForm.comment}
                    onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                    placeholder="Apna experience likho… (optional)"
                    className="input mt-4"
                    rows={3}
                  />
                  <div className="mt-5 flex gap-2">
                    <button type="submit" className="btn btn-accent flex-1 py-3">
                      Review bhejo
                    </button>
                    <button type="button" onClick={() => setReviewOrder(null)} className="btn btn-outline px-5 py-3">
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}

        {/* ---------------- Auth ---------------- */}
        {tab === 'auth' && (
          <div className="rise-in mx-auto max-w-4xl py-6 sm:py-10">
            <div className="card grid overflow-hidden md:grid-cols-2">
              <div className="hero-bg relative hidden flex-col justify-between p-8 text-white md:flex">
                <div className="hero-dots pointer-events-none absolute inset-0" />
                <div className="relative">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent font-display font-extrabold shadow-[0_12px_24px_-10px_rgba(255,122,26,0.9)]">
                    DG
                  </span>
                  <h2 className="mt-6 font-display text-3xl font-extrabold leading-tight">
                    Apni dukaan,
                    <br />
                    <span className="text-accent">ab phone par.</span>
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-white/80">
                    Login karke cart, orders, bargain offers aur restock alerts — sab ek jagah sambhalo.
                  </p>
                </div>
                <ul className="relative space-y-2.5 text-sm font-semibold text-white/90">
                  {['Har dukaan ka daam compare', 'Bargain karke aur bachat', 'COD aur store pickup'].map((t) => (
                    <li key={t} className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-300" /> {t}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-6 sm:p-8">
                <h2 className="font-display text-2xl font-extrabold text-brand">
                  {authMode === 'login' ? 'Welcome back!' : 'Account banao'}
                </h2>
                <p className="mt-1 text-sm font-medium text-muted">
                  {authMode === 'login'
                    ? 'Mobile number se login karo aur shopping shuru karo.'
                    : 'Ek minute lagega — phir har dukaan aapki hai.'}
                </p>

                <div className="mt-5 grid grid-cols-2 gap-1 rounded-full bg-cream p-1 ring-1 ring-line">
                  {[
                    { key: 'login', label: 'Login' },
                    { key: 'register', label: 'Register' },
                  ].map((m) => (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => setAuthMode(m.key)}
                      className={`rounded-full py-2 text-sm font-extrabold transition ${
                        authMode === m.key ? 'bg-brand text-white shadow' : 'text-muted hover:text-brand'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleAuthSubmit} className="mt-5 space-y-3">
                  {authMode === 'register' && (
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-muted">Poora naam</span>
                      <input
                        value={authForm.name}
                        onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                        placeholder="Full Name"
                        autoComplete="name"
                        className="input py-3"
                        required
                      />
                    </label>
                  )}
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-muted">Mobile number</span>
                    <input
                      value={authForm.phone}
                      onChange={(e) => setAuthForm({ ...authForm, phone: e.target.value })}
                      placeholder="10-digit Mobile Number"
                      inputMode="tel"
                      autoComplete="tel"
                      className="input py-3"
                      required
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-muted">Password</span>
                    <input
                      type="password"
                      value={authForm.password}
                      onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                      placeholder="Password (min 8 chars)"
                      autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                      className="input py-3"
                      required
                    />
                  </label>
                  <button type="submit" disabled={loading} className="btn btn-accent w-full py-3.5 text-[15px]">
                    {authMode === 'login' ? 'Login karo' : 'Account banao'}
                  </button>
                </form>
                <p className="mt-4 text-center text-xs font-medium text-muted">
                  {authMode === 'login' ? 'Naye ho DukaanGo par? Upar Register dabao.' : 'Pehle se account hai? Upar Login dabao.'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ---------------- Shop shelf modal ---------------- */}
        {selectedShopView && (
          <div className="fixed inset-0 z-[60] flex items-end justify-center bg-brand-deep/60 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true">
            <div className="modal-in flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[1.75rem] bg-white shadow-[var(--shadow-pop)] sm:rounded-[1.75rem]">
              <div className="hero-bg relative shrink-0 px-5 py-5 text-white sm:px-6">
                <div className="hero-dots pointer-events-none absolute inset-0" />
                <div className="relative flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-white/15 px-3.5 py-3 font-display text-xl font-extrabold ring-1 ring-white/25">
                      {selectedShopView.name?.trim().charAt(0).toUpperCase() || 'D'}
                    </span>
                    <div>
                      <h3 className="font-display text-xl font-extrabold leading-tight">{selectedShopView.name}</h3>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[13px] font-medium text-white/80">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-accent" />
                          {selectedShopView.address?.line1}
                          {selectedShopView.address?.city ? `, ${selectedShopView.address.city}` : ''}
                        </span>
                        <span>· Live shelf inventory</span>
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <span className={`badge ${selectedShopView.isOpenNow ? 'badge-open' : 'badge-closed'}`}>
                          {selectedShopView.isOpenNow ? 'Open now' : 'Closed'}
                        </span>
                        <Stars rating={selectedShopView.ratingAverage} />
                        <span className="badge bg-white/15 text-white ring-1 ring-white/25">
                          {selectedShopListings.length} products
                        </span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedShopView(null)}
                    aria-label="Close"
                    className="shrink-0 rounded-full bg-white/15 p-2 text-white ring-1 ring-white/25 transition hover:bg-white/25"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="overflow-y-auto p-4 sm:p-5">
                {selectedShopListings.length === 0 ? (
                  <EmptyState
                    icon={Package}
                    title="Shelf abhi khaali hai"
                    body="Is dukaan ne abhi koi product list nahi kiya. Thodi der baad phir dekho, ya doosri dukaan try karo."
                  />
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {selectedShopListings.map((l) => {
                      const price = l.clearancePricePaise ?? l.offerPricePaise ?? l.sellingPricePaise;
                      const offPct = l.mrpPaise && l.mrpPaise > price
                        ? Math.round(((l.mrpPaise - price) / l.mrpPaise) * 100)
                        : 0;
                      return (
                        <div key={l._id} className="card-hover flex gap-3.5 rounded-3xl border border-line bg-white p-3.5">
                          <ProductImage product={l.productId} className="h-24 w-24" />
                          <div className="flex min-w-0 flex-1 flex-col">
                            <p className="text-[10px] font-extrabold uppercase tracking-[0.13em] text-accent">
                              {l.productId?.brand || 'Local'}
                            </p>
                            <p className="line-clamp-2 font-display text-[15px] font-extrabold leading-snug text-brand">
                              {l.productId?.name}
                            </p>
                            <p className="text-xs font-medium text-muted">
                              {l.productId?.packageSize} {l.productId?.unit}
                              {' · '}
                              <span className={l.stockQuantity > 0 ? (l.stockQuantity <= 5 ? 'font-bold text-accent' : '') : 'font-bold text-danger'}>
                                {l.stockQuantity > 0
                                  ? l.stockQuantity <= 5
                                    ? `Sirf ${l.stockQuantity} bache`
                                    : `Stock: ${l.stockQuantity}`
                                  : 'Out of stock'}
                              </span>
                            </p>
                            <div className="mt-auto flex items-end justify-between gap-2 pt-2">
                              <div>
                                <p className="font-display text-lg font-extrabold leading-none text-brand">
                                  {formatRupees(price)}
                                </p>
                                {offPct > 0 && (
                                  <p className="mt-1 text-xs font-semibold text-muted">
                                    <span className="line-through">{formatRupees(l.mrpPaise)}</span>{' '}
                                    <span className="font-extrabold text-emerald-brand">{offPct}% off</span>
                                  </p>
                                )}
                              </div>
                              {l.stockQuantity > 0 ? (
                                <button
                                  type="button"
                                  onClick={() => handleAddToCart(l._id)}
                                  className="btn btn-emerald px-4 py-2 text-[13px]"
                                >
                                  <Plus className="h-4 w-4" /> Add
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleNotifyRestock(l._id)}
                                  className="btn btn-outline px-3.5 py-2 text-[13px]"
                                >
                                  <Bell className="h-4 w-4" /> Batao
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ---------------- Footer ---------------- */}
      <footer className="mx-auto hidden max-w-7xl px-6 pb-8 pt-4 md:block">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-brand px-6 py-5 text-white">
          <p className="font-display font-extrabold">
            Dukaan<span className="text-accent">Go</span>
            <span className="ml-2 text-sm font-semibold text-white/70">Har Dukaan, Ab Online!</span>
          </p>
          <p className="flex items-center gap-1.5 text-sm font-semibold text-white/75">
            <ShieldCheck className="h-4 w-4 text-emerald-300" />
            Local dukaanon ko support karo, daam compare karke bachat karo.
          </p>
        </div>
      </footer>

      {/* ---------------- Sticky cart bar (mobile + desktop) ---------------- */}
      {cartCount > 0 && tab !== 'cart' && (
        <div className="fixed inset-x-0 bottom-[4.6rem] z-40 px-4 md:bottom-6">
          <button
            type="button"
            onClick={() => setTab('cart')}
            className="toast-in mx-auto flex w-full max-w-lg items-center justify-between gap-3 rounded-full bg-brand py-3 pl-5 pr-2 text-white shadow-[var(--shadow-pop)] ring-1 ring-white/20 transition hover:bg-[#0E4D39]"
          >
            <span className="flex items-center gap-2.5 text-sm font-bold">
              <ShoppingCart className="h-5 w-5 text-accent" />
              {cartCount} item{cartCount === 1 ? '' : 's'} · {formatRupees(cart.totalPaise)}
              {cart.shop?.name ? <span className="hidden font-semibold text-white/65 sm:inline">· {cart.shop.name}</span> : null}
            </span>
            <span className="flex items-center gap-1 rounded-full bg-accent px-4 py-2 text-sm font-extrabold">
              Cart dekho <ChevronRight className="h-4 w-4" />
            </span>
          </button>
        </div>
      )}

      {/* ---------------- Mobile bottom nav ---------------- */}
      <nav
        className="glass fixed inset-x-0 bottom-0 z-40 text-white md:hidden"
        aria-label="Mobile"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className={`grid ${navItems.length === 4 ? 'grid-cols-4' : 'grid-cols-3'}`}>
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              aria-current={tab === item.key ? 'page' : undefined}
              className={`relative flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-extrabold transition ${
                tab === item.key ? 'text-accent' : 'text-white/70'
              }`}
            >
              {tab === item.key && (
                <span className="absolute top-0 h-1 w-10 rounded-b-full bg-accent" />
              )}
              <span className="relative">
                <item.icon className="h-5 w-5" />
                {item.count > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-0.5 text-[10px] font-extrabold text-white">
                    {item.count}
                  </span>
                )}
              </span>
              {item.key === 'home' ? 'Shop' : item.label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
