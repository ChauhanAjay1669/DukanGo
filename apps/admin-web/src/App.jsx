import React, { useEffect, useState } from 'react';
import { ShieldCheck, Store, AlertTriangle, LogOut, CheckCircle2 } from 'lucide-react';
import { api, formatRupees } from './lib/api';
import { useAdminAuth } from './store/useAdminAuth';

export default function App() {
  const { user, setAuth, clearAuth } = useAdminAuth();
  const [tab, setTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [shops, setShops] = useState([]);
  const [conflicts, setConflicts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loginForm, setLoginForm] = useState({ identifier: '', password: '' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (user) loadAdminData();
  }, [user?.id]);

  async function loadAdminData() {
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

  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    try {
      const data = await api.post('/auth/login', loginForm);
      if (data.user.role !== 'ADMIN' && data.user.role !== 'SUPER_ADMIN') {
        setError('Admin or Super Admin role required');
        return;
      }
      setAuth(data);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleShopApproval(shopId, status) {
    setError('');
    try {
      await api.patch(`/shops/${shopId}/approval`, { status });
      setNotice(`Shop ${status}`);
      await loadAdminData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleVerifyBarcode(barcodeId, verificationStatus) {
    setError('');
    try {
      await api.post('/barcodes/verify', { barcodeId, verificationStatus });
      setNotice(`Barcode marked ${verificationStatus}`);
      await loadAdminData();
    } catch (err) {
      setError(err.message);
    }
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] p-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-3">
            <ShieldCheck className="h-8 w-8 text-[#FF8A00]" />
            <div>
              <h1 className="text-lg font-bold text-[#14213D]">DukaanGo Admin</h1>
              <p className="text-xs text-[#697586]">Platform Governance & Monitoring</p>
            </div>
          </div>
          {error && <p className="mb-3 text-sm text-[#D64545]">{error}</p>}
          <form onSubmit={handleLogin} className="space-y-3">
            <input
              value={loginForm.identifier}
              onChange={(e) => setLoginForm({ ...loginForm, identifier: e.target.value })}
              placeholder="Admin Phone or Email"
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              required
            />
            <input
              type="password"
              value={loginForm.password}
              onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
              placeholder="Password"
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              required
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-[#14213D] py-2.5 text-sm font-bold text-white"
            >
              Sign In
            </button>
            {import.meta.env.DEV && (
              <button
                type="button"
                onClick={() =>
                  setLoginForm({ identifier: '9999999999', password: 'Password@123' })
                }
                className="w-full rounded-xl border border-slate-300 py-2 text-xs font-semibold text-[#14213D] hover:bg-slate-50"
              >
                Fill Demo Admin Credentials
              </button>
            )}
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA]">
      <header className="bg-[#14213D] text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-[#FF8A00]" />
            <h1 className="font-bold">DukaanGo Admin</h1>
          </div>
          <nav className="flex items-center gap-2">
            {[
              ['overview', 'Overview'],
              ['shops', `Shops (${shops.length})`],
              ['conflicts', `Barcode Conflicts (${conflicts.length})`],
              ['orders', `Orders (${orders.length})`],
            ].map(([key, label]) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium ${tab === key ? 'bg-[#FF8A00] text-white' : 'hover:bg-white/10'}`}
              >
                {label}
              </button>
            ))}
            <button onClick={clearAuth} className="rounded-lg p-2 hover:bg-white/10">
              <LogOut className="h-4 w-4" />
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 space-y-6">
        {error && <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-[#D64545]">{error}</div>}
        {notice && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-[#16865C]">
            <CheckCircle2 className="h-4 w-4" />
            <span>{notice}</span>
          </div>
        )}

        {tab === 'overview' && overview && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border bg-white p-5">
              <p className="text-xs text-[#697586]">Total Users</p>
              <p className="mt-1 text-2xl font-bold text-[#14213D]">{overview.totalUsers}</p>
            </div>
            <div className="rounded-2xl border bg-white p-5">
              <p className="text-xs text-[#697586]">Shops (Pending)</p>
              <p className="mt-1 text-2xl font-bold text-[#14213D]">
                {overview.totalShops} ({overview.pendingShops})
              </p>
            </div>
            <div className="rounded-2xl border bg-white p-5">
              <p className="text-xs text-[#697586]">Barcode Conflicts</p>
              <p className="mt-1 text-2xl font-bold text-[#D64545]">{overview.barcodeConflicts}</p>
            </div>
            <div className="rounded-2xl border bg-white p-5">
              <p className="text-xs text-[#697586]">GMV Revenue</p>
              <p className="mt-1 text-2xl font-bold text-[#16865C]">
                {formatRupees(overview.totalRevenuePaise)}
              </p>
            </div>
          </div>
        )}

        {tab === 'shops' && (
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-[#14213D]">Shop Approvals</h2>
            {shops.map((shop) => (
              <div
                key={shop._id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-white p-5"
              >
                <div className="flex items-center gap-3">
                  <Store className="h-5 w-5 text-[#FF8A00]" />
                  <div>
                    <p className="font-bold">{shop.name}</p>
                    <p className="text-xs text-[#697586]">
                      {shop.address?.city} · Owner: {shop.ownerId?.name} · Status:{' '}
                      <strong>{shop.verificationStatus}</strong>
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleShopApproval(shop._id, 'APPROVED')}
                    className="rounded-lg bg-[#16865C] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => handleShopApproval(shop._id, 'REJECTED')}
                    className="rounded-lg bg-[#D64545] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'conflicts' && (
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-[#14213D]">Barcode Conflict Review</h2>
            {conflicts.length === 0 ? (
              <p className="text-sm text-[#697586]">No open barcode conflicts.</p>
            ) : (
              conflicts.map((c) => (
                <div key={c._id} className="rounded-2xl border bg-white p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-bold text-[#14213D]">
                      <AlertTriangle className="h-4 w-4 text-[#D64545]" />
                      <span>
                        {c.barcode} — {c.productId?.name} ({c.productId?.packageSize}{' '}
                        {c.productId?.unit})
                      </span>
                    </div>
                    <button
                      onClick={() => handleVerifyBarcode(c._id, 'VERIFIED')}
                      className="rounded-lg bg-[#16865C] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Confirm Original & Resolve
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'orders' && (
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-[#14213D]">All Platform Orders</h2>
            {orders.map((o) => (
              <div key={o._id} className="flex justify-between rounded-2xl border bg-white p-4 text-sm">
                <div>
                  <p className="font-bold">{o.orderNumber}</p>
                  <p className="text-xs text-[#697586]">
                    {o.shopId?.name} → {o.customerId?.name}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold">{formatRupees(o.totalPaise)}</p>
                  <p className="text-xs font-semibold text-[#14213D]">{o.status}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
