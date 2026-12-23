import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Barcode,
  CheckCircle2,
  ChevronRight,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Package,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store,
  TrendingUp,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { api, formatRupees, resolveImageUrl } from './lib/api';
import { useAdminAuth } from './store/useAdminAuth';

const TABS = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'shops', label: 'Shop Approvals', icon: Store },
  { key: 'orders', label: 'Orders', icon: ShoppingBag },
  { key: 'users', label: 'Users', icon: Users },
  { key: 'products', label: 'Catalog', icon: Package },
  { key: 'conflicts', label: 'Barcode Conflicts', icon: Barcode },
];

const ORDER_STATUSES = [
  'ALL', 'PLACED', 'ACCEPTED', 'PREPARING', 'READY', 'PICKED_UP',
  'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'REJECTED', 'DELIVERY_FAILED',
];

function statusBadgeClass(status) {
  if (['APPROVED', 'DELIVERED', 'VERIFIED', 'ACTIVE'].includes(status)) return 'badge-green';
  if (['PENDING', 'PLACED', 'PREPARING', 'READY'].includes(status)) return 'badge-gold';
  if (['REJECTED', 'CANCELLED', 'CONFLICT', 'DELIVERY_FAILED', 'PAYMENT_FAILED'].includes(status)) return 'badge-red';
  if (['ACCEPTED', 'PICKED_UP', 'OUT_FOR_DELIVERY'].includes(status)) return 'badge-orange';
  return 'badge-grey';
}

function prettyStatus(status) {
  return String(status || '—').replaceAll('_', ' ');
}

function initials(name) {
  return String(name || '?').trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || '?';
}

function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function Badge({ status, children }) {
  return <span className={`badge ${statusBadgeClass(status)}`}>{children || prettyStatus(status)}</span>;
}

function Avatar({ name, tone = 'green' }) {
  const tones = {
    green: 'bg-[#E2F4EC] text-[#0B6B47]',
    orange: 'bg-[#FFF1E3] text-[#B44E00]',
    dark: 'bg-[#0B3D2E] text-white',
    gold: 'bg-[#FFF4D6] text-[#8A6400]',
  };
  return (
    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${tones[tone] || tones.green}`}>
      {initials(name)}
    </span>
  );
}

function ProductImage({ product, size = 'h-14 w-14' }) {
  const [failed, setFailed] = useState(false);
  const src = resolveImageUrl(product?.images?.[0] || product?.image);
  if (!src || failed) {
    return (
      <span className={`${size} flex shrink-0 items-center justify-center rounded-2xl bg-[#FFF1E3] font-display text-lg font-extrabold text-[#FF7A1A]`}>
        {initials(product?.name)}
      </span>
    );
  }
  return (
    <img
      src={src}
      alt={product?.name || 'Product'}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`${size} shrink-0 rounded-2xl border border-[#E4E0D4] bg-white object-cover`}
    />
  );
}

function EmptyState({ icon: Icon, title, hint }) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFF1E3] text-[#FF7A1A]">
        <Icon className="h-7 w-7" />
      </span>
      <p className="font-display text-lg font-bold text-[#14231D]">{title}</p>
      {hint && <p className="mt-1 max-w-sm text-sm text-[#64746B]">{hint}</p>}
    </div>
  );
}

function Skeletons({ rows = 4 }) {
  return (
    <div className="space-y-3" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton h-20 w-full" />
      ))}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, sub, tone, onClick }) {
  const tones = {
    green: 'bg-[#E2F4EC] text-[#0B6B47]',
    orange: 'bg-[#FFF1E3] text-[#FF7A1A]',
    gold: 'bg-[#FFF4D6] text-[#B8860B]',
    red: 'bg-[#FDECEC] text-[#D64545]',
    dark: 'bg-[#0B3D2E] text-white',
  };
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag onClick={onClick} className={`card fade-up p-5 text-left ${onClick ? 'cursor-pointer transition hover:-translate-y-0.5 hover:shadow-lg' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${tones[tone] || tones.green}`}>
          <Icon className="h-5 w-5" />
        </span>
        {onClick && <ChevronRight className="h-4 w-4 text-[#B9C2B4]" />}
      </div>
      <p className="mt-4 font-display text-[1.7rem] font-extrabold leading-none text-[#14231D]">{value}</p>
      <p className="mt-1.5 text-sm font-semibold text-[#14231D]">{label}</p>
      {sub && <p className="mt-0.5 text-xs text-[#64746B]">{sub}</p>}
    </Tag>
  );
}

function SearchBox({ value, onChange, placeholder }) {
  return (
    <div className="relative w-full sm:w-72">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9AA79E]" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="input pl-9" />
      {value && (
        <button onClick={() => onChange('')} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#64746B] hover:bg-[#F6F3EC]">
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export default function App() {
  const { user, setAuth, clearAuth } = useAdminAuth();
  const [tab, setTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [shops, setShops] = useState([]);
  const [conflicts, setConflicts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [productTotal, setProductTotal] = useState(0);
  const [loginForm, setLoginForm] = useState({ identifier: '', password: '' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [busyKey, setBusyKey] = useState('');
  const [confirm, setConfirm] = useState(null); // { title, body, actionLabel, danger, onConfirm }
  const [shopSearch, setShopSearch] = useState('');
  const [shopFilter, setShopFilter] = useState('ALL');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatus, setOrderStatus] = useState('ALL');
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [productSearch, setProductSearch] = useState('');
  const toastTimer = useRef(null);

  function flash(message, isError = false) {
    if (isError) { setError(message); setNotice(''); } else { setNotice(message); setError(''); }
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => { setNotice(''); setError(''); }, 5000);
  }

  useEffect(() => {
    if (user) loadAdminData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  async function loadAdminData() {
    setLoading(true);
    try {
      const settled = await Promise.allSettled([
        api.get('/admin/overview'),
        api.get('/admin/shops'),
        api.get('/barcodes/conflicts'),
        api.get('/orders?limit=50'),
        api.get('/admin/users'),
        api.get('/products?limit=50'),
      ]);
      const [ov, sh, cf, ord, us, pr] = settled;
      if (ov.status === 'fulfilled') setOverview(ov.value);
      if (sh.status === 'fulfilled') setShops(sh.value.shops || []);
      if (cf.status === 'fulfilled') setConflicts(cf.value.conflicts || []);
      if (ord.status === 'fulfilled') setOrders(ord.value.orders || []);
      if (us.status === 'fulfilled') setUsers(us.value.users || []);
      if (pr.status === 'fulfilled') {
        setProducts(pr.value.products || []);
        setProductTotal(pr.value.total ?? (pr.value.products || []).length);
      }
      const firstFailure = settled.find((r) => r.status === 'rejected');
      if (firstFailure && ov.status === 'rejected') flash(firstFailure.reason?.message || 'Data load nahi ho paya', true);
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(e) {
    e.preventDefault();
    setBusyKey('login');
    try {
      const data = await api.post('/auth/login', loginForm);
      if (data.user.role !== 'ADMIN' && data.user.role !== 'SUPER_ADMIN') {
        flash('Ye account Admin / Super Admin nahi hai. Admin account se login karo.', true);
        return;
      }
      setAuth(data);
    } catch (err) {
      flash(err.message, true);
    } finally {
      setBusyKey('');
    }
  }

  async function handleShopApproval(shop, status) {
    setConfirm(null);
    setBusyKey(`shop-${shop._id}`);
    try {
      await api.patch(`/shops/${shop._id}/approval`, { status });
      flash(status === 'APPROVED' ? `“${shop.name}” approve ho gayi — ab customers ko dikhegi.` : `“${shop.name}” reject kar di gayi.`);
      await loadAdminData();
    } catch (err) {
      flash(err.message, true);
    } finally {
      setBusyKey('');
    }
  }

  async function handleVerifyBarcode(conflict, verificationStatus) {
    setConfirm(null);
    setBusyKey(`barcode-${conflict._id}`);
    try {
      await api.post('/barcodes/verify', { barcodeId: conflict._id, verificationStatus });
      flash(`Barcode ${conflict.barcode} verified — conflict resolve ho gaya.`);
      await loadAdminData();
    } catch (err) {
      flash(err.message, true);
    } finally {
      setBusyKey('');
    }
  }

  const pendingShops = useMemo(
    () => shops.filter((s) => s.verificationStatus === 'PENDING'),
    [shops]
  );

  const filteredShops = useMemo(() => {
    const q = shopSearch.trim().toLowerCase();
    return shops.filter((shop) => {
      if (shopFilter !== 'ALL' && shop.verificationStatus !== shopFilter) return false;
      if (!q) return true;
      return [shop.name, shop.ownerId?.name, shop.ownerId?.phone, shop.address?.city, ...(shop.categories || [])]
        .filter(Boolean).join(' ').toLowerCase().includes(q);
    });
  }, [shops, shopSearch, shopFilter]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((order) => {
      if (orderStatus !== 'ALL' && order.status !== orderStatus) return false;
      if (!q) return true;
      return [order.orderNumber, order.shopId?.name, order.customerId?.name, order.customerId?.phone]
        .filter(Boolean).join(' ').toLowerCase().includes(q);
    });
  }, [orders, orderSearch, orderStatus]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (!q) return true;
      return [u.name, u.phone, u.email].filter(Boolean).join(' ').toLowerCase().includes(q);
    });
  }, [users, userSearch, roleFilter]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) =>
      [p.name, p.brand, p.barcode, p.categoryId?.name].filter(Boolean).join(' ').toLowerCase().includes(q)
    );
  }, [products, productSearch]);

  // Last 7 days of orders → CSS bars (no chart library needed).
  const weekBars = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - (6 - i));
      return { date: d, label: d.toLocaleDateString('en-IN', { weekday: 'short' }), orders: 0, revenuePaise: 0 };
    });
    orders.forEach((order) => {
      const created = new Date(order.createdAt);
      if (Number.isNaN(created.getTime())) return;
      created.setHours(0, 0, 0, 0);
      const bucket = days.find((d) => d.date.getTime() === created.getTime());
      if (bucket) {
        bucket.orders += 1;
        if (!['CANCELLED', 'REJECTED', 'PAYMENT_FAILED'].includes(order.status)) bucket.revenuePaise += order.totalPaise || 0;
      }
    });
    const max = Math.max(1, ...days.map((d) => d.revenuePaise));
    return days.map((d) => ({ ...d, heightPct: Math.max(6, Math.round((d.revenuePaise / max) * 100)) }));
  }, [orders]);

  const roleCounts = useMemo(() => {
    const counts = {};
    users.forEach((u) => { counts[u.role] = (counts[u.role] || 0) + 1; });
    return counts;
  }, [users]);

  if (!user) {
    return (
      <div className="flex min-h-screen bg-[#F6F3EC]">
        <div className="relative hidden w-[46%] overflow-hidden bg-[#07231B] lg:flex lg:flex-col lg:justify-between lg:p-12">
          <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[#12A06B]/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-[#FF7A1A]/20 blur-3xl" />
          <div className="relative flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FF7A1A] font-display text-xl font-extrabold text-white">D</span>
            <div>
              <p className="font-display text-xl font-extrabold text-white">DukaanGo</p>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F5B301]">Super Admin</p>
            </div>
          </div>
          <div className="relative">
            <h1 className="font-display text-5xl font-extrabold leading-[1.08] text-white">
              Har dukaan,<br />ab <span className="text-[#FF7A1A]">online</span> —<br />aapke control mein.
            </h1>
            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-white/65">
              Shops approve karo, catalog aur barcode conflicts sambhalo, orders aur revenue par nazar rakho — poora platform ek hi console se.
            </p>
            <div className="mt-8 flex flex-wrap gap-2">
              {['Shop approvals', 'Live orders', 'Catalog governance', 'Barcode review'].map((chip) => (
                <span key={chip} className="rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-white/80">{chip}</span>
              ))}
            </div>
          </div>
          <p className="relative text-xs text-white/40">DukaanGo Platform Console · Sirf authorized admins ke liye</p>
        </div>

        <div className="flex flex-1 items-center justify-center p-4 sm:p-8">
          <div className="card fade-up w-full max-w-md p-7 sm:p-9">
            <div className="mb-7 flex items-center gap-3 lg:hidden">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0B3D2E] font-display text-lg font-extrabold text-white">D</span>
              <div>
                <p className="font-display text-lg font-extrabold">DukaanGo</p>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#FF7A1A]">Super Admin</p>
              </div>
            </div>
            <span className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E2F4EC] text-[#0B3D2E]">
              <ShieldCheck className="h-6 w-6" />
            </span>
            <h2 className="font-display text-2xl font-extrabold">Welcome back, Admin</h2>
            <p className="mt-1 text-sm text-[#64746B]">Platform console mein sign in karo.</p>

            {error && (
              <div className="mt-5 flex items-start gap-2 rounded-xl bg-[#FDECEC] px-4 py-3 text-sm font-medium text-[#B42323]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label className="label" htmlFor="identifier">Phone ya Email</label>
                <input
                  id="identifier"
                  value={loginForm.identifier}
                  onChange={(e) => setLoginForm({ ...loginForm, identifier: e.target.value })}
                  placeholder="9999999999"
                  autoComplete="username"
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="label" htmlFor="password">Password</label>
                <input
                  id="password"
                  type="password"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="input"
                  required
                />
              </div>
              <button type="submit" disabled={busyKey === 'login'} className="btn btn-accent w-full text-[15px]" style={{ paddingTop: 14, paddingBottom: 14 }}>
                {busyKey === 'login' ? 'Sign in ho raha hai…' : 'Sign In to Console'}
              </button>
              {import.meta.env.DEV && (
                <button
                  type="button"
                  onClick={() => setLoginForm({ identifier: '9999999999', password: 'Password@123' })}
                  className="btn btn-ghost w-full"
                >
                  Fill Demo Admin Credentials
                </button>
              )}
            </form>
          </div>
        </div>
      </div>
    );
  }

  const navBadges = { shops: pendingShops.length, conflicts: conflicts.length };
  const activeTab = TABS.find((t) => t.key === tab);
  const tabSubtitles = {
    overview: 'Platform ki sehat ek nazar mein',
    shops: 'Nayi dukaanon ko verify karke live karo',
    orders: 'Saare platform orders, live status ke saath',
    users: 'Customers, vendors, riders aur admins',
    products: 'Central catalog — images ke saath',
    conflicts: 'Barcode mismatches review karke resolve karo',
  };

  return (
    <div className="min-h-screen bg-[#F6F3EC] lg:flex">
      {/* Sidebar (desktop) */}
      <aside className="sticky top-0 hidden h-screen w-[272px] shrink-0 flex-col overflow-hidden bg-[#07231B] lg:flex">
        <div className="pointer-events-none absolute -left-20 top-40 h-64 w-64 rounded-full bg-[#12A06B]/20 blur-3xl" />
        <div className="relative flex items-center gap-3 px-6 pb-6 pt-7">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FF7A1A] font-display text-lg font-extrabold text-white shadow-lg shadow-[#FF7A1A]/30">D</span>
          <div>
            <p className="font-display text-lg font-extrabold leading-tight text-white">DukaanGo</p>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#F5B301]">Super Admin</p>
          </div>
        </div>

        <nav className="relative flex-1 space-y-1 overflow-y-auto px-4" aria-label="Super Admin">
          <p className="px-3 pb-2 pt-1 text-[10px] font-bold uppercase tracking-[0.18em] text-white/35">Platform</p>
          {TABS.map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => setTab(key)} className={`nav-item ${tab === key ? 'nav-item-active' : ''}`} aria-current={tab === key ? 'page' : undefined}>
              <Icon className="h-5 w-5 shrink-0" />
              <span>{label}</span>
              {navBadges[key] > 0 && <span className="nav-badge">{navBadges[key]}</span>}
            </button>
          ))}
        </nav>

        <div className="relative m-4 rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="flex items-center gap-3">
            <Avatar name={user.name} tone="orange" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white">{user.name}</p>
              <p className="truncate text-xs text-white/50">{user.phone || user.email}</p>
            </div>
          </div>
          <button onClick={clearAuth} className="btn mt-4 w-full bg-white/10 text-white hover:bg-white/15">
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 bg-[#07231B] px-4 pb-3 pt-4 lg:hidden">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF7A1A] font-display font-extrabold text-white">D</span>
              <div>
                <p className="font-display font-extrabold leading-tight text-white">DukaanGo</p>
                <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#F5B301]">Super Admin</p>
              </div>
            </div>
            <button onClick={clearAuth} aria-label="Logout" className="rounded-xl bg-white/10 p-2.5 text-white">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
          <nav className="mt-3 flex gap-1.5 overflow-x-auto pb-1" aria-label="Super Admin">
            {TABS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-semibold transition ${tab === key ? 'bg-[#FF7A1A] text-white' : 'bg-white/10 text-white/75'}`}
              >
                <Icon className="h-4 w-4" /> {label}
                {navBadges[key] > 0 && <span className="rounded-full bg-white px-1.5 text-[11px] font-extrabold text-[#B44E00]">{navBadges[key]}</span>}
              </button>
            ))}
          </nav>
        </header>

        <main className="mx-auto w-full max-w-[1240px] px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
          {/* Page header */}
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF7A1A]">Super Admin Console</p>
              <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight">{activeTab?.label}</h1>
              <p className="mt-1 text-sm text-[#64746B]">{tabSubtitles[tab]}</p>
            </div>
            <button onClick={loadAdminData} disabled={loading} className="btn btn-ghost">
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
          </div>

          {/* Toasts */}
          {notice && (
            <div className="toast-in mb-5 flex items-center gap-2.5 rounded-2xl border border-[#BFE6D4] bg-[#E2F4EC] px-4 py-3.5 text-sm font-medium text-[#0B6B47]" role="status">
              <CheckCircle2 className="h-5 w-5 shrink-0" /> <span className="flex-1">{notice}</span>
              <button onClick={() => setNotice('')} aria-label="Dismiss" className="rounded-full p-1 hover:bg-white/60"><X className="h-4 w-4" /></button>
            </div>
          )}
          {error && (
            <div className="toast-in mb-5 flex items-center gap-2.5 rounded-2xl border border-[#F5C6C6] bg-[#FDECEC] px-4 py-3.5 text-sm font-medium text-[#B42323]" role="alert">
              <AlertTriangle className="h-5 w-5 shrink-0" /> <span className="flex-1">{error}</span>
              <button onClick={() => setError('')} aria-label="Dismiss" className="rounded-full p-1 hover:bg-white/60"><X className="h-4 w-4" /></button>
            </div>
          )}

          {loading && !overview ? (
            <Skeletons rows={5} />
          ) : (
            <>
              {tab === 'overview' && (
                <div className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    <StatCard icon={IndianRupee} tone="dark" label="Total Revenue (GMV)" value={formatRupees(overview?.totalRevenuePaise)} sub="Cancelled/rejected orders excluded" />
                    <StatCard icon={ShoppingBag} tone="orange" label="Total Orders" value={overview?.totalOrders ?? orders.length} sub={`${orders.filter((o) => o.status === 'DELIVERED').length} delivered (recent ${orders.length})`} onClick={() => setTab('orders')} />
                    <StatCard icon={Users} tone="green" label="Total Users" value={overview?.totalUsers ?? users.length} sub={`${roleCounts.CUSTOMER || 0} customers · ${roleCounts.VENDOR || 0} vendors · ${roleCounts.DELIVERY_PARTNER || 0} riders`} onClick={() => setTab('users')} />
                    <StatCard icon={Store} tone="green" label="Total Shops" value={overview?.totalShops ?? shops.length} sub={`${shops.filter((s) => s.verificationStatus === 'APPROVED').length} approved · ${shops.filter((s) => s.isOpenNow).length} open now`} onClick={() => setTab('shops')} />
                    <StatCard icon={BadgeCheck} tone="gold" label="Pending Approvals" value={overview?.pendingShops ?? pendingShops.length} sub={pendingShops.length ? 'Review karke shops live karo' : 'Sab clear hai'} onClick={() => { setShopFilter('PENDING'); setTab('shops'); }} />
                    <StatCard icon={Package} tone="orange" label="Catalog Products" value={overview?.totalProducts ?? productTotal} sub={`${conflicts.length} barcode conflict${conflicts.length === 1 ? '' : 's'} open`} onClick={() => setTab('products')} />
                  </div>

                  <div className="grid gap-6 xl:grid-cols-5">
                    <section className="card p-6 xl:col-span-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <h2 className="font-display text-lg font-bold">Revenue — last 7 days</h2>
                          <p className="text-xs text-[#64746B]">Recent orders se daily GMV</p>
                        </div>
                        <span className="flex items-center gap-1.5 rounded-full bg-[#E2F4EC] px-3 py-1.5 text-xs font-bold text-[#0B6B47]">
                          <TrendingUp className="h-3.5 w-3.5" /> {formatRupees(weekBars.reduce((sum, d) => sum + d.revenuePaise, 0))}
                        </span>
                      </div>
                      <div className="mt-7 flex h-44 items-end gap-3 sm:gap-5">
                        {weekBars.map((day) => (
                          <div key={day.label + day.date.getTime()} className="flex flex-1 flex-col items-center gap-2">
                            <span className="text-[11px] font-bold text-[#14231D]">{day.revenuePaise ? formatRupees(day.revenuePaise) : ''}</span>
                            <div className="flex h-32 w-full items-end rounded-xl bg-[#F6F3EC]">
                              <div
                                className={`w-full rounded-xl transition-all duration-500 ${day.revenuePaise ? 'bg-gradient-to-t from-[#0B3D2E] to-[#12A06B]' : 'bg-[#E4E0D4]'}`}
                                style={{ height: `${day.heightPct}%` }}
                                title={`${day.label}: ${day.orders} orders · ${formatRupees(day.revenuePaise)}`}
                              />
                            </div>
                            <span className="text-xs font-semibold text-[#64746B]">{day.label}</span>
                            <span className="-mt-1.5 text-[10px] text-[#9AA79E]">{day.orders} orders</span>
                          </div>
                        ))}
                      </div>
                    </section>

                    <section className="card p-6 xl:col-span-2">
                      <div className="flex items-center justify-between">
                        <h2 className="font-display text-lg font-bold">Attention chahiye</h2>
                        {(pendingShops.length + conflicts.length) > 0 && (
                          <span className="badge badge-red">{pendingShops.length + conflicts.length} pending</span>
                        )}
                      </div>
                      <div className="mt-5 space-y-3">
                        <button onClick={() => { setShopFilter('PENDING'); setTab('shops'); }} className="flex w-full items-center gap-3 rounded-2xl bg-[#FFF4D6] px-4 py-3.5 text-left transition hover:brightness-[0.98]">
                          <Store className="h-5 w-5 shrink-0 text-[#B8860B]" />
                          <span className="flex-1 text-sm"><strong>{pendingShops.length}</strong> shop{pendingShops.length === 1 ? '' : 's'} approval ke liye ruki hain</span>
                          <ChevronRight className="h-4 w-4 text-[#B8860B]" />
                        </button>
                        <button onClick={() => setTab('conflicts')} className="flex w-full items-center gap-3 rounded-2xl bg-[#FDECEC] px-4 py-3.5 text-left transition hover:brightness-[0.98]">
                          <Barcode className="h-5 w-5 shrink-0 text-[#D64545]" />
                          <span className="flex-1 text-sm"><strong>{conflicts.length}</strong> barcode conflict{conflicts.length === 1 ? '' : 's'} resolve karne hain</span>
                          <ChevronRight className="h-4 w-4 text-[#D64545]" />
                        </button>
                        <button onClick={() => { setOrderStatus('PLACED'); setTab('orders'); }} className="flex w-full items-center gap-3 rounded-2xl bg-[#FFF1E3] px-4 py-3.5 text-left transition hover:brightness-[0.98]">
                          <ShoppingBag className="h-5 w-5 shrink-0 text-[#FF7A1A]" />
                          <span className="flex-1 text-sm"><strong>{orders.filter((o) => o.status === 'PLACED').length}</strong> naye orders shop acceptance ke intezaar mein</span>
                          <ChevronRight className="h-4 w-4 text-[#FF7A1A]" />
                        </button>
                      </div>
                      <h3 className="mt-7 font-display text-sm font-bold uppercase tracking-wide text-[#64746B]">Recent orders</h3>
                      <div className="mt-3 divide-y divide-[#F0EBDD]">
                        {orders.slice(0, 4).map((order) => (
                          <div key={order._id} className="flex items-center justify-between gap-3 py-3">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold">{order.orderNumber}</p>
                              <p className="truncate text-xs text-[#64746B]">{order.shopId?.name || 'Shop'} → {order.customerId?.name || 'Customer'}</p>
                            </div>
                            <div className="shrink-0 text-right">
                              <p className="text-sm font-bold">{formatRupees(order.totalPaise)}</p>
                              <Badge status={order.status} />
                            </div>
                          </div>
                        ))}
                        {orders.length === 0 && <p className="py-4 text-sm text-[#64746B]">Abhi koi order nahi aaya.</p>}
                      </div>
                    </section>
                  </div>
                </div>
              )}

              {tab === 'shops' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center gap-3">
                    <SearchBox value={shopSearch} onChange={setShopSearch} placeholder="Shop, owner, city ya category search…" />
                    <div className="flex flex-wrap gap-1.5">
                      {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((f) => (
                        <button
                          key={f}
                          onClick={() => setShopFilter(f)}
                          className={`rounded-full px-3.5 py-2 text-[13px] font-semibold transition ${shopFilter === f ? 'bg-[#0B3D2E] text-white' : 'bg-white text-[#64746B] ring-1 ring-[#E4E0D4] hover:text-[#14231D]'}`}
                        >
                          {f === 'ALL' ? `All (${shops.length})` : `${prettyStatus(f)} (${shops.filter((s) => s.verificationStatus === f).length})`}
                        </button>
                      ))}
                    </div>
                  </div>

                  {filteredShops.length === 0 ? (
                    <EmptyState icon={Store} title="Koi shop nahi mili" hint={shopFilter === 'PENDING' ? 'Approval ke liye koi shop pending nahi hai. Sab clear!' : 'Search ya filter badal kar dekho.'} />
                  ) : (
                    <div className="grid gap-4 xl:grid-cols-2">
                      {filteredShops.map((shop) => (
                        <article key={shop._id} className="card fade-up p-5">
                          <div className="flex items-start gap-4">
                            <Avatar name={shop.name} tone={shop.verificationStatus === 'PENDING' ? 'gold' : 'green'} />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="font-display text-[17px] font-bold">{shop.name}</h3>
                                <Badge status={shop.verificationStatus} />
                                {shop.isOpenNow && <span className="badge badge-green"><span className="h-1.5 w-1.5 rounded-full bg-[#12A06B]" /> Open now</span>}
                              </div>
                              <p className="mt-1 text-sm text-[#64746B]">
                                {[shop.address?.line1, shop.address?.city, shop.address?.pincode].filter(Boolean).join(', ') || 'Address nahi diya'}
                              </p>
                              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[#64746B]">
                                <span>Owner: <strong className="text-[#14231D]">{shop.ownerId?.name || '—'}</strong></span>
                                {shop.ownerId?.phone && (
                                  <a href={`tel:${shop.ownerId.phone}`} className="inline-flex items-center gap-1 font-semibold text-[#0B6B47] hover:underline">
                                    <Phone className="h-3.5 w-3.5" /> {shop.ownerId.phone}
                                  </a>
                                )}
                                <span>Joined {formatDate(shop.createdAt)}</span>
                                {shop.ratingCount > 0 && <span>★ {Number(shop.ratingAverage || 0).toFixed(1)} ({shop.ratingCount})</span>}
                              </div>
                              {(shop.categories || []).length > 0 && (
                                <div className="mt-3 flex flex-wrap gap-1.5">
                                  {shop.categories.map((cat) => (
                                    <span key={cat} className="rounded-full bg-[#F6F3EC] px-2.5 py-1 text-[11px] font-semibold capitalize text-[#64746B]">{cat}</span>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="mt-5 flex flex-wrap gap-2 border-t border-[#F0EBDD] pt-4">
                            {shop.verificationStatus !== 'APPROVED' && (
                              <button
                                disabled={busyKey === `shop-${shop._id}`}
                                onClick={() => setConfirm({
                                  title: `“${shop.name}” approve karein?`,
                                  body: 'Approve hote hi ye shop customers ko nearby search aur price comparison mein dikhne lagegi.',
                                  actionLabel: 'Haan, Approve karo',
                                  onConfirm: () => handleShopApproval(shop, 'APPROVED'),
                                })}
                                className="btn btn-emerald btn-sm flex-1 sm:flex-none"
                              >
                                <BadgeCheck className="h-4 w-4" /> Approve Shop
                              </button>
                            )}
                            {shop.verificationStatus !== 'REJECTED' && (
                              <button
                                disabled={busyKey === `shop-${shop._id}`}
                                onClick={() => setConfirm({
                                  title: `“${shop.name}” reject karein?`,
                                  body: 'Rejected shop customers ko nahi dikhegi. Owner ko details theek karke dobara apply karna hoga.',
                                  actionLabel: 'Reject karo',
                                  danger: true,
                                  onConfirm: () => handleShopApproval(shop, 'REJECTED'),
                                })}
                                className="btn btn-danger-soft btn-sm flex-1 sm:flex-none"
                              >
                                <XCircle className="h-4 w-4" /> Reject
                              </button>
                            )}
                            {shop.verificationStatus === 'APPROVED' && (
                              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B6B47]">
                                <CheckCircle2 className="h-4 w-4" /> Live hai — customers order kar sakte hain
                              </span>
                            )}
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tab === 'orders' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center gap-3">
                    <SearchBox value={orderSearch} onChange={setOrderSearch} placeholder="Order number, shop ya customer…" />
                    <select value={orderStatus} onChange={(e) => setOrderStatus(e.target.value)} className="input cursor-pointer" style={{ width: "auto" }} aria-label="Filter by status">
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>{s === 'ALL' ? 'All statuses' : prettyStatus(s)}</option>
                      ))}
                    </select>
                    <span className="text-sm text-[#64746B]">{filteredOrders.length} order{filteredOrders.length === 1 ? '' : 's'} · {formatRupees(filteredOrders.reduce((sum, o) => sum + (o.totalPaise || 0), 0))}</span>
                  </div>

                  {filteredOrders.length === 0 ? (
                    <EmptyState icon={ShoppingBag} title="Koi order nahi mila" hint="Is filter/search ke liye orders nahi hain." />
                  ) : (
                    <div className="card table-wrap">
                      <table className="data-table">
                        <thead>
                          <tr><th>Order</th><th>Shop → Customer</th><th>Items</th><th>Payment</th><th>Total</th><th>Status</th></tr>
                        </thead>
                        <tbody>
                          {filteredOrders.map((order) => (
                            <tr key={order._id}>
                              <td>
                                <p className="font-bold">{order.orderNumber}</p>
                                <p className="text-xs text-[#64746B]">{formatDate(order.createdAt)} · {prettyStatus(order.deliveryMode)}</p>
                              </td>
                              <td>
                                <p className="font-semibold">{order.shopId?.name || '—'}</p>
                                <p className="text-xs text-[#64746B]">→ {order.customerId?.name || 'Customer'}{order.customerId?.phone ? ` · ${order.customerId.phone}` : ''}</p>
                              </td>
                              <td className="text-[#64746B]">
                                {(order.items || []).length
                                  ? `${order.items.reduce((n, i) => n + (i.quantity || 0), 0)} items`
                                  : '—'}
                                {(order.items || [])[0] && (
                                  <span className="block max-w-[180px] truncate text-xs">{order.items.map((i) => i.productName).filter(Boolean).join(', ')}</span>
                                )}
                              </td>
                              <td><span className="badge badge-grey">{order.paymentMethod || 'COD'} · {prettyStatus(order.paymentStatus)}</span></td>
                              <td className="font-display font-bold">{formatRupees(order.totalPaise)}</td>
                              <td><Badge status={order.status} /></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {tab === 'users' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center gap-3">
                    <SearchBox value={userSearch} onChange={setUserSearch} placeholder="Naam, phone ya email search…" />
                    <div className="flex flex-wrap gap-1.5">
                      {['ALL', 'CUSTOMER', 'VENDOR', 'DELIVERY_PARTNER', 'ADMIN'].map((role) => (
                        <button
                          key={role}
                          onClick={() => setRoleFilter(role)}
                          className={`rounded-full px-3.5 py-2 text-[13px] font-semibold transition ${roleFilter === role ? 'bg-[#0B3D2E] text-white' : 'bg-white text-[#64746B] ring-1 ring-[#E4E0D4] hover:text-[#14231D]'}`}
                        >
                          {role === 'ALL' ? `All (${users.length})` : `${prettyStatus(role)} (${roleCounts[role] || 0})`}
                        </button>
                      ))}
                    </div>
                  </div>

                  {filteredUsers.length === 0 ? (
                    <EmptyState icon={Users} title="Koi user nahi mila" hint="Search ya role filter badal kar dekho." />
                  ) : (
                    <div className="card table-wrap">
                      <table className="data-table">
                        <thead>
                          <tr><th>User</th><th>Contact</th><th>Role</th><th>Phone Verified</th><th>Joined</th><th>Last Login</th></tr>
                        </thead>
                        <tbody>
                          {filteredUsers.map((u) => (
                            <tr key={u.id || u._id}>
                              <td>
                                <div className="flex items-center gap-3">
                                  <Avatar name={u.name} tone={u.role === 'ADMIN' ? 'dark' : u.role === 'VENDOR' ? 'orange' : u.role === 'DELIVERY_PARTNER' ? 'gold' : 'green'} />
                                  <span className="font-bold">{u.name}</span>
                                </div>
                              </td>
                              <td>
                                <p className="font-medium">{u.phone || '—'}</p>
                                {u.email && <p className="text-xs text-[#64746B]">{u.email}</p>}
                              </td>
                              <td>
                                <span className={`badge ${u.role === 'ADMIN' ? 'badge-dark' : u.role === 'VENDOR' ? 'badge-orange' : u.role === 'DELIVERY_PARTNER' ? 'badge-gold' : 'badge-green'}`}>
                                  {u.role === 'ADMIN' ? 'SUPER ADMIN' : prettyStatus(u.role)}
                                </span>
                              </td>
                              <td>{u.isPhoneVerified ? <span className="badge badge-green">Verified</span> : <span className="badge badge-grey">Not verified</span>}</td>
                              <td className="text-[#64746B]">{formatDate(u.createdAt)}</td>
                              <td className="text-[#64746B]">{u.lastLoginAt ? formatDate(u.lastLoginAt) : '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {tab === 'products' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center gap-3">
                    <SearchBox value={productSearch} onChange={setProductSearch} placeholder="Product, brand, barcode ya category…" />
                    <span className="text-sm text-[#64746B]">
                      Catalog mein <strong className="text-[#14231D]">{productTotal}</strong> products · {products.filter((p) => resolveImageUrl(p.images?.[0])).length}/{products.length} ke paas image hai
                    </span>
                  </div>

                  {filteredProducts.length === 0 ? (
                    <EmptyState icon={Package} title="Catalog khaali hai" hint="Vendors ke add kiye products yahan images ke saath dikhenge." />
                  ) : (
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                      {filteredProducts.map((product) => (
                        <article key={product._id} className="card fade-up flex gap-4 p-4">
                          <ProductImage product={product} size="h-[76px] w-[76px]" />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {product.brand && <span className="text-[11px] font-bold uppercase tracking-wide text-[#FF7A1A]">{product.brand}</span>}
                              <Badge status={product.verificationStatus} />
                            </div>
                            <h3 className="mt-0.5 line-clamp-2 font-display font-bold leading-snug">{product.name}</h3>
                            <p className="mt-1 text-[13px] text-[#64746B]">
                              {[product.variant, product.packageSize && `${product.packageSize} ${product.unit || ''}`].filter(Boolean).join(' · ')}
                            </p>
                            <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-semibold text-[#64746B]">
                              {product.categoryId?.name && <span className="rounded-full bg-[#F6F3EC] px-2.5 py-1">{product.categoryId.name}</span>}
                              {product.barcode && <span className="inline-flex items-center gap-1 rounded-full bg-[#F6F3EC] px-2.5 py-1"><Barcode className="h-3 w-3" /> {product.barcode}</span>}
                              {!resolveImageUrl(product.images?.[0]) && <span className="rounded-full bg-[#FFF4D6] px-2.5 py-1 text-[#8A6400]">Image missing</span>}
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tab === 'conflicts' && (
                <div className="space-y-5">
                  {conflicts.length === 0 ? (
                    <EmptyState icon={Barcode} title="Koi barcode conflict nahi" hint="Sab barcodes saaf hain. Jab koi mismatch report hoga, wo yahan review ke liye aayega." />
                  ) : (
                    <div className="grid gap-4 xl:grid-cols-2">
                      {conflicts.map((conflict) => (
                        <article key={conflict._id} className="card fade-up p-5" style={{ borderLeftWidth: 4, borderLeftColor: "#D64545" }}>
                          <div className="flex items-start gap-4">
                            <ProductImage product={conflict.productId} />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 font-display font-bold">
                                  <AlertTriangle className="h-4 w-4 text-[#D64545]" /> {conflict.barcode}
                                </span>
                                <Badge status="CONFLICT" />
                                <span className="badge badge-grey">{prettyStatus(conflict.barcodeType || conflict.type || 'BARCODE')}</span>
                              </div>
                              <p className="mt-1.5 font-semibold">
                                {conflict.productId?.name || 'Unknown product'}
                                {conflict.productId?.packageSize && (
                                  <span className="font-normal text-[#64746B]"> ({conflict.productId.packageSize} {conflict.productId.unit})</span>
                                )}
                              </p>
                              <p className="mt-1 text-sm leading-relaxed text-[#64746B]">
                                Is barcode par alag product report hua hai. Original product confirm karke conflict resolve karo, taaki vendors galat listing na banayein.
                              </p>
                              {(conflict.conflictReports || []).length > 0 && (
                                <p className="mt-2 text-xs font-semibold text-[#B42323]">
                                  {(conflict.conflictReports || []).filter((r) => r.status === 'OPEN').length || conflict.conflictReports.length} open report(s)
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="mt-5 flex flex-wrap gap-2 border-t border-[#F0EBDD] pt-4">
                            <button
                              disabled={busyKey === `barcode-${conflict._id}`}
                              onClick={() => setConfirm({
                                title: 'Original product confirm karein?',
                                body: `Barcode ${conflict.barcode} ko “${conflict.productId?.name || 'is product'}” ke liye verified mark karke conflict band kar diya jayega.`,
                                actionLabel: 'Confirm & Resolve',
                                onConfirm: () => handleVerifyBarcode(conflict, 'VERIFIED'),
                              })}
                              className="btn btn-emerald btn-sm"
                            >
                              <BadgeCheck className="h-4 w-4" /> Confirm Original & Resolve
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Confirmation modal */}
      {confirm && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#07231B]/60 p-4 backdrop-blur-sm sm:items-center" role="dialog" aria-modal="true">
          <div className="card toast-in w-full max-w-md p-6">
            <span className={`mb-4 flex h-12 w-12 items-center justify-center rounded-2xl ${confirm.danger ? 'bg-[#FDECEC] text-[#D64545]' : 'bg-[#E2F4EC] text-[#0B6B47]'}`}>
              {confirm.danger ? <AlertTriangle className="h-6 w-6" /> : <ShieldCheck className="h-6 w-6" />}
            </span>
            <h2 className="font-display text-xl font-extrabold">{confirm.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#64746B]">{confirm.body}</p>
            <div className="mt-6 flex gap-2">
              <button onClick={() => setConfirm(null)} className="btn btn-ghost flex-1">Cancel</button>
              <button onClick={confirm.onConfirm} className={`btn flex-1 ${confirm.danger ? 'bg-[#D64545] text-white hover:bg-[#C23A3A]' : 'btn-emerald'}`}>
                {confirm.actionLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
