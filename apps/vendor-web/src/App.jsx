import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Barcode,
  Check,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  ImagePlus,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  MapPin,
  Minus,
  Package,
  PackagePlus,
  Pencil,
  Percent,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  TrendingUp,
  Truck,
  Upload,
  X,
} from 'lucide-react';
import { api, formatRupees, resolveImageUrl } from './lib/api';
import { useVendorAuth } from './store/useVendorAuth';

const UNITS = ['ml', 'litre', 'gram', 'kg', 'piece', 'packet', 'dozen', 'bundle'];
const PACKAGE_PRESETS = [
  { label: '200 ml', packageSize: '200', unit: 'ml' },
  { label: '500 ml', packageSize: '500', unit: 'ml' },
  { label: '1 L', packageSize: '1', unit: 'litre' },
  { label: '250 g', packageSize: '250', unit: 'gram' },
  { label: '500 g', packageSize: '500', unit: 'gram' },
  { label: '1 kg', packageSize: '1', unit: 'kg' },
  { label: '5 kg', packageSize: '5', unit: 'kg' },
  { label: '10 kg', packageSize: '10', unit: 'kg' },
  { label: '1 packet', packageSize: '1', unit: 'packet' },
  { label: '6 piece', packageSize: '6', unit: 'piece' },
  { label: '12 piece', packageSize: '12', unit: 'piece' },
  { label: '1 dozen', packageSize: '1', unit: 'dozen' },
];
const STOCK_PRESETS = [5, 10, 20, 50, 100];
const DISCOUNT_PRESETS = [5, 10, 15, 20];

const STATUS_STYLES = {
  PLACED: 'bg-gold/15 text-[#8a6100]',
  ACCEPTED: 'bg-emerald-brand/10 text-forest',
  PREPARING: 'bg-accent-soft text-[#b34d00]',
  READY: 'bg-emerald-brand/15 text-forest',
  PICKED_UP: 'bg-forest/10 text-forest',
  OUT_FOR_DELIVERY: 'bg-forest/10 text-forest',
  DELIVERED: 'bg-emerald-brand/15 text-forest',
  REJECTED: 'bg-danger/10 text-danger',
  CANCELLED: 'bg-danger/10 text-danger',
  PENDING: 'bg-gold/15 text-[#8a6100]',
  COUNTERED: 'bg-accent-soft text-[#b34d00]',
  APPROVED: 'bg-emerald-brand/15 text-forest',
  IN_STOCK: 'bg-emerald-brand/10 text-forest',
  LOW_STOCK: 'bg-gold/15 text-[#8a6100]',
  OUT_OF_STOCK: 'bg-danger/10 text-danger',
};
const STATUS_LABELS = {
  PLACED: 'Naya order',
  ACCEPTED: 'Accept kiya',
  PREPARING: 'Ban raha hai',
  READY: 'Ready hai',
  PICKED_UP: 'Pickup ho gaya',
  OUT_FOR_DELIVERY: 'Delivery par hai',
  DELIVERED: 'Deliver ho gaya',
  REJECTED: 'Reject kiya',
  CANCELLED: 'Cancel',
  PENDING: 'Jawaab baaki',
  COUNTERED: 'Counter bheja',
  APPROVED: 'Approved',
  IN_STOCK: 'Stock mein hai',
  LOW_STOCK: 'Stock kam hai',
  OUT_OF_STOCK: 'Stock khatam',
  USED: 'Use ho gaya',
  EXPIRED: 'Expire ho gaya',
};

function statusBadge(status) {
  return (
    <span className={`badge ${STATUS_STYLES[status] || 'bg-forest/10 text-forest'}`}>
      {STATUS_LABELS[status] || String(status || '').replaceAll('_', ' ')}
    </span>
  );
}

function productImage(product) {
  return resolveImageUrl(product?.images?.[0] || '');
}

function categoryPlaceholder(category) {
  const slug = String(category?.slug || category?.name || 'grocery')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `/product-images/${slug || 'grocery'}.svg`;
}

function ProductImage({ src, alt = '', className = 'h-full w-full object-cover', iconClassName = 'h-8 w-8' }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (!src || failed) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-emerald-brand/15 via-accent-soft to-gold/20 text-forest/50">
        <Package className={iconClassName} />
      </div>
    );
  }
  return <img src={src} alt={alt} className={className} loading="lazy" onError={() => setFailed(true)} />;
}

function EmptyState({ icon: Icon = Package, title, text, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <div className="icon-tile mb-4 bg-accent-soft text-accent">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-base font-bold text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>
      {action}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, sub, tone = 'bg-emerald-brand/10 text-forest', delay = '' }) {
  return (
    <div className={`stat-card animate-rise ${delay}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</p>
          <p className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink">{value}</p>
          <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-muted">{sub}</p>
        </div>
        <div className={`icon-tile ${tone}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

function Field({ label, error, hint, children }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {error ? <p className="field-error">{error}</p> : hint ? <p className="hint">{hint}</p> : null}
    </div>
  );
}

async function compressImageToJpeg(file, maxSize = 1000, quality = 0.85) {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = objectUrl;
    });
    const scale = Math.min(1, maxSize / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export default function App() {
  const { user, setAuth, clearAuth } = useVendorAuth();
  const [tab, setTab] = useState('dashboard'); // dashboard | add | inventory | orders | offers
  const [shops, setShops] = useState([]);
  const [selectedShopId, setSelectedShopId] = useState('');
  const [categories, setCategories] = useState([]);
  const [listings, setListings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [offers, setOffers] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [busyKey, setBusyKey] = useState('');

  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ name: '', phone: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);

  const [shopForm, setShopForm] = useState({
    name: '',
    phone: '',
    line1: '',
    city: '',
    state: '',
    pincode: '',
    deliveryRadiusKm: 3,
    categories: ['grocery'],
  });

  // ---- Add-product wizard ----
  const [wizardStep, setWizardStep] = useState(1);
  const [wizardDone, setWizardDone] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [existingListing, setExistingListing] = useState(null);
  const [catalogQuery, setCatalogQuery] = useState('');
  const [catalogResults, setCatalogResults] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogTouched, setCatalogTouched] = useState(false);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [barcodeBusy, setBarcodeBusy] = useState(false);
  const [productForm, setProductForm] = useState({
    name: '',
    brand: '',
    categoryId: '',
    variant: '',
    barcode: '',
    packageSize: '500',
    unit: 'ml',
    imageUrl: '',
  });
  const [showMoreDetails, setShowMoreDetails] = useState(false);
  const [imagePreview, setImagePreview] = useState('');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [pendingImageData, setPendingImageData] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);
  const [listingForm, setListingForm] = useState({
    mrpRupees: '',
    sellingPriceRupees: '',
    stockQuantity: '20',
    lowStockThreshold: '5',
  });
  const [wizardErrors, setWizardErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // ---- Inventory / offers / orders UI ----
  const [inventoryQuery, setInventoryQuery] = useState('');
  const [inventoryFilter, setInventoryFilter] = useState('all');
  const [editingListingId, setEditingListingId] = useState('');
  const [editDraft, setEditDraft] = useState({ sellingPriceRupees: '', mrpRupees: '', stockQuantity: '' });
  const [counterDrafts, setCounterDrafts] = useState({});
  const [orderFilter, setOrderFilter] = useState('all');

  const activeShop = shops.find((s) => s._id === selectedShopId) || shops[0] || null;
  const selectedCategory = categories.find((c) => c._id === productForm.categoryId) || null;

  useEffect(() => {
    if (user) loadVendorData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, selectedShopId]);

  async function loadVendorData() {
    setLoading(true);
    try {
      const [shopData, catData] = await Promise.all([api.get('/shops/my-shops'), api.get('/categories')]);
      const myShops = shopData.shops || [];
      setShops(myShops);
      setCategories(catData.categories || []);
      setProductForm((p) =>
        p.categoryId || !catData.categories?.length ? p : { ...p, categoryId: catData.categories[0]._id }
      );
      const activeId = selectedShopId || myShops[0]?._id || '';
      if (activeId && activeId !== selectedShopId) setSelectedShopId(activeId);
      if (activeId) {
        const [invData, ordData, offerData] = await Promise.all([
          api.get(`/vendor-listings/my-shop?shopId=${activeId}`),
          api.get(`/orders?shopId=${activeId}&limit=50`),
          api.get(`/offers/shop/${activeId}`),
        ]);
        setListings(invData.listings || []);
        setOrders(ordData.orders || []);
        setOffers(offerData.offers || []);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function flash(message) {
    setError('');
    setNotice(message);
  }

  async function handleAuthSubmit(e) {
    e.preventDefault();
    setError('');
    setBusyKey('auth');
    try {
      const phone = authForm.phone.replace(/\D/g, '').slice(-10);
      const data =
        authMode === 'login'
          ? await api.post('/auth/login', { identifier: phone, password: authForm.password })
          : await api.post('/auth/register', {
              name: authForm.name.trim(),
              phone,
              password: authForm.password,
              role: 'VENDOR',
            });
      setAuth(data);
      flash(`Namaste, ${data.user?.name || ''}! Dukaan sambhalne ke liye taiyaar hain.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyKey('');
    }
  }

  async function handleCreateShop(e) {
    e.preventDefault();
    setError('');
    setBusyKey('create-shop');
    try {
      const data = await api.post('/shops', {
        name: shopForm.name.trim(),
        phone: (shopForm.phone || user.phone || '').replace(/\D/g, '').slice(-10),
        categories: shopForm.categories.length ? shopForm.categories : ['grocery'],
        address: {
          line1: shopForm.line1.trim(),
          city: shopForm.city.trim(),
          state: shopForm.state.trim(),
          pincode: shopForm.pincode.trim(),
        },
        location: { latitude: 22.7196, longitude: 75.8577 },
        deliveryRadiusKm: Number(shopForm.deliveryRadiusKm),
      });
      flash('Shop register ho gayi! Admin approval ke baad customers ko dikhne lagegi.');
      setSelectedShopId(data.shop._id);
      await loadVendorData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyKey('');
    }
  }

  async function handleToggleShopOpen(shop) {
    setBusyKey('toggle-shop');
    try {
      await api.patch(`/shops/${shop._id}`, { isOpenNow: !shop.isOpenNow });
      flash(!shop.isOpenNow ? 'Shop OPEN hai — customers order kar sakte hain.' : 'Shop band kar di. Aaram karo!');
      await loadVendorData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyKey('');
    }
  }

  // ---------- Add-product wizard logic ----------
  function resetWizard() {
    setWizardStep(1);
    setWizardDone(null);
    setSelectedProduct(null);
    setExistingListing(null);
    setCatalogQuery('');
    setCatalogResults([]);
    setCatalogTouched(false);
    setBarcodeInput('');
    setProductForm((p) => ({
      name: '',
      brand: '',
      categoryId: p.categoryId || categories[0]?._id || '',
      variant: '',
      barcode: '',
      packageSize: '500',
      unit: 'ml',
      imageUrl: '',
    }));
    setShowMoreDetails(false);
    setImagePreview('');
    setImageUrlInput('');
    setUploadError('');
    setPendingImageData(null);
    setListingForm({ mrpRupees: '', sellingPriceRupees: '', stockQuantity: '20', lowStockThreshold: '5' });
    setWizardErrors({});
  }

  function openAddProduct() {
    resetWizard();
    setTab('add');
  }

  // Catalog search (debounced). Empty query shows a starter slice of the catalog.
  useEffect(() => {
    if (tab !== 'add' || wizardStep !== 1 || wizardDone) return undefined;
    const query = catalogQuery.trim();
    if (query.length === 1) {
      setCatalogResults([]);
      return undefined;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      setCatalogLoading(true);
      try {
        const data = await api.get(
          query
            ? `/products?q=${encodeURIComponent(query)}&limit=12`
            : '/products?limit=8'
        );
        if (!cancelled) {
          setCatalogResults(data.products || []);
          if (query) setCatalogTouched(true);
        }
      } catch {
        if (!cancelled) setCatalogResults([]);
      } finally {
        if (!cancelled) setCatalogLoading(false);
      }
    }, query ? 350 : 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [tab, wizardStep, wizardDone, catalogQuery]);

  function chooseExistingProduct(product, listingFromBarcode = null) {
    const alreadyListed =
      listingFromBarcode ||
      listings.find((l) => (l.productId?._id || l.productId) === product._id) ||
      null;
    setSelectedProduct(product);
    setExistingListing(alreadyListed);
    setListingForm({
      mrpRupees: alreadyListed?.mrpPaise ? String(alreadyListed.mrpPaise / 100) : '',
      sellingPriceRupees: alreadyListed ? String(alreadyListed.sellingPricePaise / 100) : '',
      stockQuantity: alreadyListed ? String(alreadyListed.stockQuantity) : '20',
      lowStockThreshold: String(alreadyListed?.lowStockThreshold ?? 5),
    });
    setWizardErrors({});
    setWizardStep(3);
  }

  async function handleBarcodeLookup(e) {
    e.preventDefault();
    const code = barcodeInput.trim();
    if (!code || !activeShop) return;
    setBarcodeBusy(true);
    setError('');
    try {
      const data = await api.get(
        `/barcodes/${encodeURIComponent(code)}/lookup?shopId=${activeShop._id}`
      );
      if (data.product) {
        flash(`Mil gaya: ${data.product.name}. Bas price aur stock bharo.`);
        chooseExistingProduct(data.product, data.existingListing || null);
      } else {
        setSelectedProduct(null);
        setExistingListing(null);
        setProductForm((p) => ({ ...p, barcode: data.barcode || code }));
        setShowMoreDetails(true);
        flash('Ye barcode naya hai. Product ki basic details bharo — agli baar sabko mil jayega.');
        setWizardStep(2);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBarcodeBusy(false);
    }
  }

  function startManualProduct() {
    setSelectedProduct(null);
    setExistingListing(null);
    if (catalogQuery.trim() && !productForm.name) {
      setProductForm((p) => ({ ...p, name: catalogQuery.trim() }));
    }
    setWizardStep(2);
  }

  async function uploadProductImage(dataUrl, fileName = 'product.jpg') {
    setUploadingImage(true);
    setUploadError('');
    try {
      const data = await api.post('/uploads/product-image', {
        fileName,
        mimeType: 'image/jpeg',
        dataBase64: dataUrl.split(',')[1] || dataUrl,
      });
      const imageUrl = data.imageUrl || data.url || data.path || '';
      if (!imageUrl) throw new Error('Upload ho gaya par image URL nahi mila.');
      setProductForm((p) => ({ ...p, imageUrl }));
      setImagePreview(resolveImageUrl(imageUrl));
      setPendingImageData(null);
      flash('Photo upload ho gayi!');
    } catch (err) {
      setUploadError(err.message || 'Photo upload nahi ho payi. Dobara try karo ya image URL daal do.');
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleImageFile(file) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Sirf image file chuno (JPG, PNG, WebP).');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setUploadError('Photo bahut badi hai (8 MB se chhoti rakho).');
      return;
    }
    setUploadError('');
    try {
      const dataUrl = await compressImageToJpeg(file);
      setImagePreview(dataUrl);
      setPendingImageData({ dataUrl, fileName: file.name.replace(/\.[^.]+$/, '') + '.jpg' });
      await uploadProductImage(dataUrl, file.name.replace(/\.[^.]+$/, '') + '.jpg');
    } catch {
      setUploadError('Photo padh nahi paye. Doosri photo try karo.');
    }
  }

  function applyImageUrl() {
    const value = imageUrlInput.trim();
    if (!value) return;
    setProductForm((p) => ({ ...p, imageUrl: value }));
    setImagePreview(resolveImageUrl(value));
    setUploadError('');
    setPendingImageData(null);
  }

  function validateDetailsStep() {
    const errors = {};
    if (productForm.name.trim().length < 2) errors.name = 'Product ka naam likho (jaise Amul Taaza Milk).';
    if (!productForm.categoryId) errors.categoryId = 'Category chuno.';
    if (!String(productForm.packageSize).trim()) errors.packageSize = 'Pack size chuno ya likho.';
    if (!productForm.unit) errors.unit = 'Unit chuno.';
    setWizardErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function validatePriceStep() {
    const errors = {};
    const selling = Number(listingForm.sellingPriceRupees);
    const mrp = Number(listingForm.mrpRupees);
    const stock = Number(listingForm.stockQuantity);
    if (!listingForm.sellingPriceRupees || !(selling > 0)) errors.selling = 'Bechne ki price likho.';
    if (listingForm.mrpRupees && !(mrp > 0)) errors.mrp = 'MRP sahi likho ya khaali chhodo.';
    if (listingForm.mrpRupees && mrp > 0 && selling > mrp) {
      errors.selling = 'Selling price MRP se zyada nahi ho sakti.';
    }
    if (listingForm.stockQuantity === '' || !Number.isInteger(stock) || stock < 0) {
      errors.stock = 'Stock 0 ya usse zyada rakho.';
    }
    setWizardErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleWizardSubmit() {
    if (!validatePriceStep() || !activeShop) return;
    setSubmitting(true);
    setError('');
    const listingPayload = {
      sellingPricePaise: Math.round(Number(listingForm.sellingPriceRupees) * 100),
      mrpPaise: listingForm.mrpRupees ? Math.round(Number(listingForm.mrpRupees) * 100) : null,
      stockQuantity: Number(listingForm.stockQuantity),
      ...(listingForm.lowStockThreshold !== ''
        ? { lowStockThreshold: Math.max(0, Number(listingForm.lowStockThreshold) || 0) }
        : {}),
    };
    try {
      let product = selectedProduct;
      if (existingListing) {
        await api.patch(`/vendor-listings/${existingListing._id}`, listingPayload);
      } else {
        if (!product) {
          const imageUrl = productForm.imageUrl || categoryPlaceholder(selectedCategory);
          const keywords = Array.from(
            new Set(
              [productForm.name, productForm.brand, productForm.variant, selectedCategory?.name]
                .filter(Boolean)
                .flatMap((text) => text.toLowerCase().split(/\s+/))
                .filter((word) => word.length > 1)
            )
          );
          const payload = {
            name: productForm.name.trim(),
            brand: productForm.brand.trim(),
            categoryId: productForm.categoryId,
            variant: productForm.variant.trim(),
            packageSize: String(productForm.packageSize).trim(),
            unit: productForm.unit,
            images: [resolveImageUrl(imageUrl)],
            searchKeywords: keywords,
          };
          const created = productForm.barcode.trim()
            ? await api.post('/barcodes/register', {
                barcode: productForm.barcode.trim(),
                shopId: activeShop._id,
                ...payload,
              })
            : await api.post('/products', payload);
          product = created.product;
        }
        await api.post('/vendor-listings', {
          shopId: activeShop._id,
          productId: product._id,
          unit: product.unit || productForm.unit,
          ...listingPayload,
        });
      }
      setWizardDone({
        productName: product?.name || productForm.name,
        updated: Boolean(existingListing),
      });
      flash(existingListing ? 'Price aur stock update ho gaya!' : 'Product dukaan mein live ho gaya!');
      await loadVendorData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  // ---------- Inventory / offers / orders actions ----------
  async function patchListing(listing, updates, successMessage) {
    setBusyKey(`listing-${listing._id}`);
    try {
      await api.patch(`/vendor-listings/${listing._id}`, updates);
      setListings((current) =>
        current.map((l) => {
          if (l._id !== listing._id) return l;
          const next = { ...l, ...updates };
          next.availability =
            next.stockQuantity <= 0
              ? 'OUT_OF_STOCK'
              : next.stockQuantity <= (next.lowStockThreshold ?? 5)
                ? 'LOW_STOCK'
                : 'IN_STOCK';
          return next;
        })
      );
      if (successMessage) flash(successMessage);
      loadVendorData();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusyKey('');
    }
  }

  function startEditListing(listing) {
    setEditingListingId(listing._id);
    setEditDraft({
      sellingPriceRupees: String(listing.sellingPricePaise / 100),
      mrpRupees: listing.mrpPaise ? String(listing.mrpPaise / 100) : '',
      stockQuantity: String(listing.stockQuantity),
    });
  }

  async function saveEditListing(listing) {
    const selling = Number(editDraft.sellingPriceRupees);
    const stock = Number(editDraft.stockQuantity);
    if (!(selling > 0) || !Number.isInteger(stock) || stock < 0) {
      setError('Price aur stock sahi bharo.');
      return;
    }
    const ok = await patchListing(
      listing,
      {
        sellingPricePaise: Math.round(selling * 100),
        mrpPaise: editDraft.mrpRupees ? Math.round(Number(editDraft.mrpRupees) * 100) : null,
        stockQuantity: stock,
      },
      `${listing.productId?.name || 'Product'} update ho gaya.`
    );
    if (ok) setEditingListingId('');
  }

  async function handleOrderStatus(orderId, status) {
    setBusyKey(`order-${orderId}`);
    try {
      await api.patch(`/orders/${orderId}/status`, { status });
      flash(`Order ${STATUS_LABELS[status] || status} mark ho gaya.`);
      await loadVendorData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyKey('');
    }
  }

  async function handleRespondOffer(offer, action) {
    const counterRupees = counterDrafts[offer._id];
    if (action === 'COUNTER' && !(Number(counterRupees) > 0)) {
      setError('Counter price likho pehle.');
      return;
    }
    setBusyKey(`offer-${offer._id}`);
    try {
      await api.patch(`/offers/${offer._id}/respond`, {
        action,
        ...(action === 'COUNTER'
          ? { counterUnitPricePaise: Math.round(Number(counterRupees) * 100) }
          : {}),
      });
      flash(
        action === 'ACCEPT'
          ? 'Offer accept ho gaya — customer ko pata chal jayega.'
          : action === 'COUNTER'
            ? 'Counter-offer bhej diya.'
            : 'Offer mana kar diya.'
      );
      await loadVendorData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyKey('');
    }
  }

  const stats = useMemo(() => {
    const today = new Date();
    const isToday = (value) => {
      const d = new Date(value);
      return (
        d.getDate() === today.getDate() &&
        d.getMonth() === today.getMonth() &&
        d.getFullYear() === today.getFullYear()
      );
    };
    const validOrders = orders.filter((o) => !['CANCELLED', 'REJECTED'].includes(o.status));
    const todayOrders = validOrders.filter((o) => isToday(o.createdAt));
    return {
      todayOrderCount: todayOrders.length,
      todayRevenuePaise: todayOrders.reduce((sum, o) => sum + (o.totalPaise || 0), 0),
      totalRevenuePaise: validOrders.reduce((sum, o) => sum + (o.totalPaise || 0), 0),
      pendingOrders: orders.filter((o) => o.status === 'PLACED').length,
      lowStock: listings.filter((l) => l.availability === 'LOW_STOCK'),
      outOfStock: listings.filter((l) => l.availability === 'OUT_OF_STOCK'),
      pendingOffers: offers.filter((o) => o.status === 'PENDING'),
    };
  }, [orders, listings, offers]);

  const visibleListings = useMemo(() => {
    const q = inventoryQuery.trim().toLowerCase();
    return listings.filter((l) => {
      if (inventoryFilter === 'low' && l.availability !== 'LOW_STOCK') return false;
      if (inventoryFilter === 'out' && l.availability !== 'OUT_OF_STOCK') return false;
      if (inventoryFilter === 'in' && l.availability !== 'IN_STOCK') return false;
      if (!q) return true;
      const haystack = `${l.productId?.name || ''} ${l.productId?.brand || ''} ${l.productId?.barcode || ''}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [listings, inventoryQuery, inventoryFilter]);

  const visibleOrders = useMemo(() => {
    if (orderFilter === 'new') return orders.filter((o) => o.status === 'PLACED');
    if (orderFilter === 'active')
      return orders.filter((o) =>
        ['ACCEPTED', 'PREPARING', 'READY', 'PICKED_UP', 'OUT_FOR_DELIVERY'].includes(o.status)
      );
    if (orderFilter === 'done')
      return orders.filter((o) => ['DELIVERED', 'CANCELLED', 'REJECTED'].includes(o.status));
    return orders;
  }, [orders, orderFilter]);

  const previewProduct = selectedProduct || {
    name: productForm.name || 'Product ka naam',
    brand: productForm.brand,
    variant: productForm.variant,
    packageSize: productForm.packageSize,
    unit: productForm.unit,
    images: [],
  };
  const previewImage =
    imagePreview ||
    productImage(selectedProduct) ||
    resolveImageUrl(categoryPlaceholder(selectedCategory));
  const previewMrp = Number(listingForm.mrpRupees) || 0;
  const previewSelling = Number(listingForm.sellingPriceRupees) || 0;
  const previewDiscount =
    previewMrp > 0 && previewSelling > 0 && previewSelling < previewMrp
      ? Math.round(((previewMrp - previewSelling) / previewMrp) * 100)
      : 0;

  // ---------- Auth screen ----------
  if (!user) {
    return (
      <div className="grid min-h-screen lg:grid-cols-2">
        <div className="relative hidden overflow-hidden bg-forest p-12 text-white lg:flex lg:flex-col lg:justify-between">
          <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-emerald-brand/30 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-accent/25 blur-3xl" />
          <div className="relative flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent font-display text-lg font-extrabold shadow-lg">
              DG
            </div>
            <div>
              <p className="font-display text-xl font-extrabold">DukaanGo</p>
              <p className="text-xs text-white/70">Har Dukaan, Ab Online!</p>
            </div>
          </div>
          <div className="relative max-w-md">
            <h1 className="font-display text-5xl font-extrabold leading-[1.05] tracking-tight">
              Aapki dukaan,
              <br />
              ab har phone mein.
            </h1>
            <p className="mt-5 text-base leading-relaxed text-white/75">
              Product add karna ab 1 minute ka kaam hai — photo lagao, price bharo, aur aas-paas ke
              customers ko dikhne lago.
            </p>
            <div className="mt-8 space-y-3 text-sm font-medium">
              {['Photo ke saath product, bina jhanjhat', 'Orders aur bargain ek hi jagah', 'Stock khatam hone se pehle alert'].map(
                (line) => (
                  <p key={line} className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-brand">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                    {line}
                  </p>
                )
              )}
            </div>
          </div>
          <p className="relative text-xs text-white/50">Made for India ke dukaan-daar 🇮🇳</p>
        </div>

        <div className="flex items-center justify-center bg-cream p-5">
          <div className="w-full max-w-md animate-rise">
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-forest font-display font-extrabold text-white">
                DG
              </div>
              <div>
                <p className="font-display text-lg font-extrabold">DukaanGo Vendor</p>
                <p className="text-xs text-muted">Har Dukaan, Ab Online!</p>
              </div>
            </div>
            <h2 className="font-display text-3xl font-extrabold tracking-tight">
              {authMode === 'login' ? 'Wapas swagat hai 👋' : 'Dukaan online le chalo'}
            </h2>
            <p className="mt-2 text-sm text-muted">
              {authMode === 'login'
                ? 'Mobile number se login karke dashboard kholo.'
                : '2 minute mein account banao, phir apni shop register karo.'}
            </p>
            {error && (
              <div className="mt-5 flex items-start gap-2 rounded-2xl border border-danger/20 bg-danger/5 px-4 py-3 text-sm font-medium text-danger">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
              </div>
            )}
            <form onSubmit={handleAuthSubmit} className="mt-7 space-y-4">
              {authMode === 'register' && (
                <Field label="Aapka naam">
                  <input
                    value={authForm.name}
                    onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                    placeholder="Jaise Ramesh Gupta"
                    className="input"
                    autoComplete="name"
                    required
                  />
                </Field>
              )}
              <Field label="Mobile number">
                <input
                  value={authForm.phone}
                  onChange={(e) => setAuthForm({ ...authForm, phone: e.target.value })}
                  placeholder="10-digit mobile number"
                  className="input"
                  inputMode="tel"
                  autoComplete="tel"
                  required
                />
              </Field>
              <Field label="Password" hint={authMode === 'register' ? 'Kam se kam 8 characters.' : undefined}>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={authForm.password}
                    onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                    placeholder="••••••••"
                    className="input pr-12"
                    autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted transition hover:bg-cream hover:text-ink"
                    aria-label={showPassword ? 'Password chhupao' : 'Password dikhao'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </Field>
              <button type="submit" disabled={busyKey === 'auth'} className="btn-primary w-full">
                {busyKey === 'auth'
                  ? 'Ek second…'
                  : authMode === 'login'
                    ? 'Dashboard kholo'
                    : 'Account banao'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
            <p className="mt-6 text-center text-sm text-muted">
              {authMode === 'login' ? 'Naye dukaan-daar ho? ' : 'Pehle se account hai? '}
              <button
                onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
                className="font-bold text-forest underline decoration-accent decoration-2 underline-offset-4 hover:text-accent"
              >
                {authMode === 'login' ? 'Register karo' : 'Login karo'}
              </button>
            </p>
          </div>
        </div>
      </div>
    );
  }

  const navItems = [
    { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { key: 'add', label: 'Product Add Karo', icon: PackagePlus },
    { key: 'inventory', label: 'Inventory', icon: Package, count: listings.length },
    { key: 'orders', label: 'Orders', icon: ShoppingBag, count: stats.pendingOrders || undefined },
    { key: 'offers', label: 'Bargain Offers', icon: Percent, count: stats.pendingOffers.length || undefined },
  ];

  function goTo(key) {
    if (key === 'add') openAddProduct();
    else setTab(key);
  }

  return (
    <div className="min-h-screen bg-cream lg:grid lg:grid-cols-[280px_1fr]">
      {/* Sidebar (desktop) */}
      <aside className="sticky top-0 hidden h-screen flex-col overflow-y-auto bg-forest p-5 text-white lg:flex">
        <div className="flex items-center gap-3 px-1">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent font-display font-extrabold shadow-lg">
            DG
          </div>
          <div className="min-w-0">
            <p className="font-display text-lg font-extrabold leading-tight">DukaanGo</p>
            <p className="truncate text-xs text-white/60">{activeShop?.name || 'Shop setup baaki hai'}</p>
          </div>
        </div>

        {shops.length > 1 && (
          <select
            value={selectedShopId}
            onChange={(e) => setSelectedShopId(e.target.value)}
            className="mt-6 w-full rounded-2xl border border-white/15 bg-white/10 px-3 py-2.5 text-sm font-semibold text-white outline-none focus:ring-2 focus:ring-white/40 [&>option]:text-ink"
            aria-label="Shop chuno"
          >
            {shops.map((shop) => (
              <option key={shop._id} value={shop._id}>
                {shop.name}
              </option>
            ))}
          </select>
        )}

        {activeShop && (
          <button
            onClick={() => handleToggleShopOpen(activeShop)}
            disabled={busyKey === 'toggle-shop'}
            className={`mt-6 flex items-center justify-between rounded-2xl px-4 py-3.5 text-left transition focus:outline-none focus:ring-2 focus:ring-white/50 ${
              activeShop.isOpenNow ? 'bg-emerald-brand text-white' : 'bg-white/10 text-white hover:bg-white/15'
            }`}
          >
            <span>
              <span className="block text-sm font-bold">{activeShop.isOpenNow ? 'Shop OPEN hai' : 'Shop band hai'}</span>
              <span className="block text-xs opacity-80">
                {activeShop.isOpenNow ? 'Band karne ke liye tap karo' : 'Kholo, orders aane do'}
              </span>
            </span>
            <span className={`relative h-7 w-12 shrink-0 rounded-full transition ${activeShop.isOpenNow ? 'bg-white/30' : 'bg-white/20'}`}>
              <span
                className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${activeShop.isOpenNow ? 'left-6' : 'left-1'}`}
              />
            </span>
          </button>
        )}

        <nav className="mt-7 space-y-1.5" aria-label="Main">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => goTo(item.key)}
              className={`nav-item ${tab === item.key ? 'nav-item-active' : ''}`}
              aria-current={tab === item.key ? 'page' : undefined}
            >
              <item.icon className="h-5 w-5 shrink-0" />
              <span className="flex-1 text-left">{item.label}</span>
              {item.count !== undefined && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    tab === item.key ? 'bg-accent-soft text-[#b34d00]' : 'bg-white/15 text-white'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="mt-auto pt-8">
          <div className="rounded-2xl bg-white/10 p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-gold">
              <Sparkles className="h-3.5 w-3.5" /> Tip
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-white/75">
              Photo wale products par customers zyada bharosa karte hain. Har product mein photo zaroor lagao.
            </p>
          </div>
          <div className="mt-4 flex items-center gap-3 px-1">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 font-display text-sm font-bold">
              {(user.name || 'D').slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold">{user.name}</p>
              <p className="truncate text-xs text-white/60">{user.phone}</p>
            </div>
            <button
              onClick={clearAuth}
              className="rounded-xl p-2 text-white/70 transition hover:bg-white/10 hover:text-white"
              aria-label="Logout"
              title="Logout"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        {/* Topbar (mobile / tablet) */}
        <header className="sticky top-0 z-30 border-b border-line bg-cream/90 backdrop-blur lg:hidden">
          <div className="flex items-center gap-3 px-4 py-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest font-display text-sm font-extrabold text-white">
              DG
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-display font-extrabold leading-tight">{activeShop?.name || 'DukaanGo Vendor'}</p>
              <p className="text-xs text-muted">Namaste, {user.name?.split(' ')[0]}</p>
            </div>
            {activeShop && (
              <button
                onClick={() => handleToggleShopOpen(activeShop)}
                className={`badge ${activeShop.isOpenNow ? 'bg-emerald-brand text-white' : 'bg-danger/10 text-danger'} px-3 py-2`}
              >
                <span className={`h-2 w-2 rounded-full ${activeShop.isOpenNow ? 'bg-white' : 'bg-danger'}`} />
                {activeShop.isOpenNow ? 'OPEN' : 'BAND'}
              </button>
            )}
            <button onClick={clearAuth} className="rounded-xl p-2 text-muted hover:bg-white" aria-label="Logout">
              <LogOut className="h-5 w-5" />
            </button>
          </div>
          <nav className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-3" aria-label="Main">
            {navItems.map((item) => (
              <button
                key={item.key}
                onClick={() => goTo(item.key)}
                className={`chip shrink-0 ${tab === item.key ? 'chip-active' : ''}`}
              >
                <item.icon className="h-4 w-4" /> {item.label}
                {item.count !== undefined && <span className="rounded-full bg-accent px-1.5 text-[10px] text-white">{item.count}</span>}
              </button>
            ))}
          </nav>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
          {error && (
            <div className="mb-5 flex items-start gap-3 rounded-2xl border border-danger/20 bg-danger/5 px-4 py-3.5 text-sm font-medium text-danger animate-rise" role="alert">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <p className="flex-1">{error}</p>
              <button onClick={() => setError('')} className="rounded-lg p-1 hover:bg-danger/10" aria-label="Band karo">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
          {notice && (
            <div className="mb-5 flex items-start gap-3 rounded-2xl border border-emerald-brand/25 bg-emerald-brand/10 px-4 py-3.5 text-sm font-medium text-forest animate-rise" role="status">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-brand" />
              <p className="flex-1">{notice}</p>
              <button onClick={() => setNotice('')} className="rounded-lg p-1 hover:bg-emerald-brand/10" aria-label="Band karo">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {loading && shops.length === 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Loading">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-36 animate-pulse rounded-3xl bg-white/70" />
              ))}
            </div>
          ) : shops.length === 0 ? (
            /* ---------- Shop setup ---------- */
            <div className="mx-auto max-w-2xl animate-rise">
              <div className="card overflow-hidden">
                <div className="bg-forest px-7 py-8 text-white">
                  <div className="icon-tile bg-white/15 text-white">
                    <Store className="h-6 w-6" />
                  </div>
                  <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight">Apni dukaan register karo</h2>
                  <p className="mt-2 max-w-md text-sm text-white/75">
                    Bas ye details bharo. Admin approval ke baad aapke products aas-paas ke customers ko dikhne lagenge.
                  </p>
                </div>
                <form onSubmit={handleCreateShop} className="space-y-5 px-7 py-7">
                  <Field label="Dukaan ka naam *">
                    <input
                      value={shopForm.name}
                      onChange={(e) => setShopForm({ ...shopForm, name: e.target.value })}
                      placeholder="Jaise Gupta Kirana Store"
                      className="input"
                      required
                    />
                  </Field>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Dukaan ka phone">
                      <input
                        value={shopForm.phone}
                        onChange={(e) => setShopForm({ ...shopForm, phone: e.target.value })}
                        placeholder={user.phone || '10-digit number'}
                        className="input"
                        inputMode="tel"
                      />
                    </Field>
                    <Field label="Delivery kitni door tak?">
                      <select
                        value={shopForm.deliveryRadiusKm}
                        onChange={(e) => setShopForm({ ...shopForm, deliveryRadiusKm: e.target.value })}
                        className="input"
                      >
                        {[1, 2, 3, 5, 8, 10].map((km) => (
                          <option key={km} value={km}>
                            {km} km ke andar
                          </option>
                        ))}
                      </select>
                    </Field>
                  </div>
                  <Field label="Dukaan ka address *">
                    <input
                      value={shopForm.line1}
                      onChange={(e) => setShopForm({ ...shopForm, line1: e.target.value })}
                      placeholder="Shop no., gali, landmark"
                      className="input"
                      required
                    />
                  </Field>
                  <div className="grid gap-5 sm:grid-cols-3">
                    <Field label="Sheher *">
                      <input
                        value={shopForm.city}
                        onChange={(e) => setShopForm({ ...shopForm, city: e.target.value })}
                        placeholder="Indore"
                        className="input"
                        required
                      />
                    </Field>
                    <Field label="State *">
                      <input
                        value={shopForm.state}
                        onChange={(e) => setShopForm({ ...shopForm, state: e.target.value })}
                        placeholder="Madhya Pradesh"
                        className="input"
                        required
                      />
                    </Field>
                    <Field label="Pincode *">
                      <input
                        value={shopForm.pincode}
                        onChange={(e) => setShopForm({ ...shopForm, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                        placeholder="452001"
                        className="input"
                        inputMode="numeric"
                        pattern="[0-9]{6}"
                        required
                      />
                    </Field>
                  </div>
                  <Field label="Dukaan mein kya milta hai?" hint="Jo apply ho, wo chuno.">
                    <div className="flex flex-wrap gap-2">
                      {(categories.length
                        ? categories.map((c) => ({ value: (c.slug || c.name).toLowerCase(), label: c.name }))
                        : [
                            { value: 'grocery', label: 'Grocery' },
                            { value: 'dairy', label: 'Dairy' },
                            { value: 'snacks', label: 'Snacks' },
                            { value: 'household', label: 'Household' },
                          ]
                      ).map((cat) => {
                        const active = shopForm.categories.includes(cat.value);
                        return (
                          <button
                            type="button"
                            key={cat.value}
                            onClick={() =>
                              setShopForm((p) => ({
                                ...p,
                                categories: active
                                  ? p.categories.filter((c) => c !== cat.value)
                                  : [...p.categories, cat.value],
                              }))
                            }
                            className={`chip ${active ? 'chip-active' : ''}`}
                            aria-pressed={active}
                          >
                            {active && <Check className="h-3.5 w-3.5" />} {cat.label}
                          </button>
                        );
                      })}
                    </div>
                  </Field>
                  <button type="submit" disabled={busyKey === 'create-shop'} className="btn-primary w-full">
                    {busyKey === 'create-shop' ? 'Register ho rahi hai…' : 'Dukaan register karo'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <>
              {activeShop && activeShop.verificationStatus !== 'APPROVED' && (
                <div className="mb-6 flex items-start gap-3 rounded-3xl border border-gold/40 bg-gold/10 px-5 py-4 text-sm animate-rise">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#8a6100]" />
                  <p>
                    <strong>Approval baaki hai ({activeShop.verificationStatus}).</strong>{' '}
                    <span className="text-muted">
                      Tab tak products add karke taiyaar rakho — approve hote hi sab live ho jayega.
                    </span>
                  </p>
                </div>
              )}

              {tab === 'dashboard' && (
                <div className="space-y-7">
                  <div className="flex flex-wrap items-end justify-between gap-4 animate-rise">
                    <div>
                      <p className="text-sm font-semibold text-emerald-brand">
                        {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
                      </p>
                      <h2 className="mt-1 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                        Namaste, {user.name?.split(' ')[0]} 🙏
                      </h2>
                      <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                        <span className="inline-flex items-center gap-1">
                          <Store className="h-4 w-4" /> {activeShop?.name}
                        </span>
                        {activeShop?.ratingAverage > 0 && (
                          <span className="inline-flex items-center gap-1 font-semibold text-ink">
                            <Star className="h-4 w-4 fill-gold text-gold" />
                            {Number(activeShop.ratingAverage).toFixed(1)} ({activeShop.ratingCount || 0} reviews)
                          </span>
                        )}
                        {statusBadge(activeShop?.verificationStatus)}
                      </p>
                    </div>
                    <button onClick={openAddProduct} className="btn-primary">
                      <PackagePlus className="h-5 w-5" /> Product Add Karo
                    </button>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard
                      icon={ShoppingBag}
                      label="Aaj ke orders"
                      value={stats.todayOrderCount}
                      sub={
                        stats.pendingOrders > 0 ? (
                          <span className="font-bold text-[#b34d00]">{stats.pendingOrders} order jawaab ke intezaar mein</span>
                        ) : (
                          'Sab orders sambhal liye'
                        )
                      }
                      tone="bg-accent-soft text-accent"
                    />
                    <StatCard
                      icon={IndianRupee}
                      label="Aaj ki kamai"
                      value={formatRupees(stats.todayRevenuePaise)}
                      sub={
                        <>
                          <TrendingUp className="h-3.5 w-3.5 text-emerald-brand" />
                          Kul kamai {formatRupees(stats.totalRevenuePaise)}
                        </>
                      }
                      delay="animate-rise-1"
                    />
                    <StatCard
                      icon={Package}
                      label="Products live"
                      value={listings.length}
                      sub={`${listings.filter((l) => l.availability === 'IN_STOCK').length} stock mein hain`}
                      tone="bg-forest/10 text-forest"
                      delay="animate-rise-2"
                    />
                    <StatCard
                      icon={AlertTriangle}
                      label="Stock alert"
                      value={stats.lowStock.length + stats.outOfStock.length}
                      sub={
                        stats.outOfStock.length > 0
                          ? `${stats.outOfStock.length} khatam, ${stats.lowStock.length} kam bache`
                          : stats.lowStock.length > 0
                            ? 'Jaldi restock kar lo'
                            : 'Sab theek hai'
                      }
                      tone="bg-gold/15 text-[#8a6100]"
                      delay="animate-rise-3"
                    />
                  </div>

                  <div className="grid gap-5 lg:grid-cols-5">
                    <section className="card p-6 lg:col-span-3 animate-rise animate-rise-2">
                      <div className="mb-4 flex items-center justify-between">
                        <h3 className="font-display text-lg font-bold">Haal ke orders</h3>
                        <button onClick={() => setTab('orders')} className="text-sm font-bold text-forest hover:text-accent">
                          Sab dekho →
                        </button>
                      </div>
                      {orders.length === 0 ? (
                        <EmptyState
                          icon={ShoppingBag}
                          title="Abhi koi order nahi"
                          text="Shop open rakho aur products add karo — pehla order jald aayega."
                          action={
                            <button onClick={openAddProduct} className="btn-primary mt-5">
                              <PackagePlus className="h-4 w-4" /> Pehla product add karo
                            </button>
                          }
                        />
                      ) : (
                        <ul className="divide-y divide-line">
                          {orders.slice(0, 5).map((order) => (
                            <li key={order._id} className="flex items-center gap-4 py-3.5">
                              <div className="icon-tile bg-cream text-forest">
                                <ShoppingBag className="h-5 w-5" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-bold">{order.orderNumber}</p>
                                <p className="truncate text-xs text-muted">
                                  {order.customerId?.name || 'Customer'} · {order.items?.length || 0} items ·{' '}
                                  {new Date(order.createdAt).toLocaleTimeString('en-IN', {
                                    hour: 'numeric',
                                    minute: '2-digit',
                                  })}
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="text-sm font-extrabold">{formatRupees(order.totalPaise)}</p>
                                {statusBadge(order.status)}
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>

                    <section className="card p-6 lg:col-span-2 animate-rise animate-rise-3">
                      <div className="mb-4 flex items-center justify-between">
                        <h3 className="font-display text-lg font-bold">Dhyaan do</h3>
                        {stats.pendingOffers.length > 0 && (
                          <button onClick={() => setTab('offers')} className="badge bg-accent-soft text-[#b34d00]">
                            {stats.pendingOffers.length} bargain offer
                          </button>
                        )}
                      </div>
                      {stats.lowStock.length + stats.outOfStock.length === 0 ? (
                        <EmptyState
                          icon={CheckCircle2}
                          title="Stock bilkul theek hai"
                          text="Koi product khatam hone wala nahi hai. Aise hi chalao!"
                        />
                      ) : (
                        <ul className="space-y-3">
                          {[...stats.outOfStock, ...stats.lowStock].slice(0, 5).map((listing) => (
                            <li key={listing._id} className="flex items-center gap-3">
                              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-2xl border border-line">
                                <ProductImage src={productImage(listing.productId)} alt={listing.productId?.name} iconClassName="h-5 w-5" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-bold">{listing.productId?.name}</p>
                                <p className="text-xs text-muted">Sirf {listing.stockQuantity} bache hain</p>
                              </div>
                              <button
                                onClick={() =>
                                  patchListing(
                                    listing,
                                    { stockQuantity: listing.stockQuantity + 10 },
                                    `${listing.productId?.name} mein 10 aur add ho gaye.`
                                  )
                                }
                                disabled={busyKey === `listing-${listing._id}`}
                                className="chip shrink-0"
                              >
                                <Plus className="h-3.5 w-3.5" /> 10 stock
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                      <button
                        onClick={() => {
                          setInventoryFilter('low');
                          setTab('inventory');
                        }}
                        className="btn-ghost mt-5 w-full"
                      >
                        Inventory sambhalo
                      </button>
                    </section>
                  </div>
                </div>
              )}

              {tab === 'add' && (
                <div className="mx-auto max-w-4xl animate-rise">
                  <div className="mb-6 text-center sm:text-left">
                    <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                      Product add karo, <span className="text-accent">1 minute mein</span>
                    </h2>
                    <p className="mt-2 text-sm text-muted">
                      Koi jhanjhat nahi — product dhoondo ya banao, photo lagao, price bharo. Bas!
                    </p>
                  </div>

                  {wizardDone ? (
                    <div className="card px-6 py-14 text-center animate-rise">
                      <div className="animate-pop mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-brand text-white shadow-[0_16px_36px_-12px_rgba(18,160,107,0.8)]">
                        <Check className="h-10 w-10" strokeWidth={3} />
                      </div>
                      <h3 className="mt-6 font-display text-2xl font-extrabold">
                        {wizardDone.updated ? 'Update ho gaya! 🎉' : 'Product live ho gaya! 🎉'}
                      </h3>
                      <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
                        <strong className="text-ink">{wizardDone.productName}</strong>{' '}
                        {wizardDone.updated
                          ? 'ki price aur stock nayi details ke saath save ho gayi.'
                          : 'ab aapki dukaan mein customers ko dikhega.'}
                      </p>
                      <div className="mt-8 flex flex-wrap justify-center gap-3">
                        <button onClick={resetWizard} className="btn-primary">
                          <PackagePlus className="h-5 w-5" /> Ek aur product add karo
                        </button>
                        <button onClick={() => setTab('inventory')} className="btn-ghost">
                          <Package className="h-5 w-5" /> Inventory dekho
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* Progress */}
                      <ol className="mb-6 grid grid-cols-3 gap-2 sm:gap-3" aria-label="Product add karne ke steps">
                        {[
                          { step: 1, label: 'Product dhoondo', short: 'Dhoondo' },
                          { step: 2, label: 'Details + photo', short: 'Details' },
                          { step: 3, label: 'Price aur stock', short: 'Price' },
                        ].map((item) => {
                          const state =
                            wizardStep > item.step ? 'done' : wizardStep === item.step ? 'current' : 'todo';
                          const skipped = item.step === 2 && selectedProduct;
                          return (
                            <li
                              key={item.step}
                              className={`flex items-center gap-2.5 rounded-2xl border px-3 py-3 transition sm:px-4 ${
                                state === 'current'
                                  ? 'border-forest bg-forest text-white shadow-lg'
                                  : state === 'done'
                                    ? 'border-emerald-brand/30 bg-emerald-brand/10 text-forest'
                                    : 'border-line bg-white text-muted'
                              }`}
                              aria-current={state === 'current' ? 'step' : undefined}
                            >
                              <span
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${
                                  state === 'current'
                                    ? 'bg-accent text-white'
                                    : state === 'done'
                                      ? 'bg-emerald-brand text-white'
                                      : 'bg-cream text-muted'
                                }`}
                              >
                                {state === 'done' ? <Check className="h-4 w-4" strokeWidth={3} /> : item.step}
                              </span>
                              <span className="min-w-0">
                                <span className="block truncate text-sm font-bold">
                                  <span className="sm:hidden">{item.short}</span>
                                  <span className="hidden sm:inline">{item.label}</span>
                                </span>
                                {skipped && <span className="block text-[11px] opacity-75">Catalog se mila, skip!</span>}
                              </span>
                            </li>
                          );
                        })}
                      </ol>

                      {wizardStep === 1 && (
                        <div className="space-y-5 animate-rise">
                          <section className="card p-6 sm:p-8">
                            <h3 className="flex items-center gap-2.5 font-display text-xl font-extrabold">
                              <span className="icon-tile bg-accent-soft text-accent">
                                <Search className="h-5 w-5" />
                              </span>
                              Pehle catalog mein dhoondo
                            </h3>
                            <p className="mt-2 text-sm text-muted">
                              Agar product pehle se catalog mein hai, to sirf price bharna padega — photo aur details ready milengi.
                            </p>
                            <div className="relative mt-5">
                              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
                              <input
                                value={catalogQuery}
                                onChange={(e) => setCatalogQuery(e.target.value)}
                                placeholder="Product ka naam likho — jaise Amul Milk, Tata Salt, Atta…"
                                className="input py-4 pl-12 pr-12 text-base"
                                autoFocus
                                aria-label="Catalog mein product dhoondo"
                              />
                              {catalogQuery && (
                                <button
                                  onClick={() => setCatalogQuery('')}
                                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-muted hover:bg-cream"
                                  aria-label="Search saaf karo"
                                >
                                  <X className="h-4 w-4" />
                                </button>
                              )}
                            </div>

                            {catalogLoading ? (
                              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                                {[0, 1, 2, 3].map((i) => (
                                  <div key={i} className="h-24 animate-pulse rounded-3xl bg-cream" />
                                ))}
                              </div>
                            ) : catalogResults.length > 0 ? (
                              <>
                                <p className="mt-5 text-xs font-bold uppercase tracking-wider text-muted">
                                  {catalogQuery.trim() ? `${catalogResults.length} product mile` : 'Catalog ke kuch products'}
                                </p>
                                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                                  {catalogResults.map((product) => {
                                    const already = listings.some(
                                      (l) => (l.productId?._id || l.productId) === product._id
                                    );
                                    return (
                                      <button
                                        key={product._id}
                                        onClick={() => chooseExistingProduct(product)}
                                        className="group flex items-center gap-4 rounded-3xl border border-line bg-white p-3.5 text-left transition hover:-translate-y-0.5 hover:border-emerald-brand/60 hover:shadow-[0_16px_32px_-18px_rgba(7,35,27,0.4)] focus:outline-none focus:ring-4 focus:ring-emerald-brand/20"
                                      >
                                        <span className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-line bg-cream">
                                          <ProductImage src={productImage(product)} alt={product.name} iconClassName="h-6 w-6" />
                                        </span>
                                        <span className="min-w-0 flex-1">
                                          <span className="block truncate font-bold text-ink">{product.name}</span>
                                          <span className="mt-0.5 block truncate text-xs text-muted">
                                            {[product.brand, product.variant, `${product.packageSize} ${product.unit}`]
                                              .filter(Boolean)
                                              .join(' · ')}
                                          </span>
                                          {already && (
                                            <span className="badge mt-1.5 bg-gold/15 text-[#8a6100]">
                                              Pehle se dukaan mein hai — price update hoga
                                            </span>
                                          )}
                                        </span>
                                        <ArrowRight className="h-5 w-5 shrink-0 text-muted transition group-hover:translate-x-1 group-hover:text-accent" />
                                      </button>
                                    );
                                  })}
                                </div>
                              </>
                            ) : catalogTouched && catalogQuery.trim().length >= 2 ? (
                              <div className="mt-5 rounded-3xl border border-dashed border-line bg-cream/60 px-5 py-6 text-center">
                                <p className="font-bold">“{catalogQuery.trim()}” catalog mein nahi mila</p>
                                <p className="mt-1 text-sm text-muted">Koi baat nahi — 30 second mein naya bana lo.</p>
                                <button onClick={startManualProduct} className="btn-primary mt-4">
                                  <PackagePlus className="h-5 w-5" /> Naya product banao
                                </button>
                              </div>
                            ) : null}
                          </section>

                          <div className="grid gap-5 sm:grid-cols-2">
                            <section className="card p-6">
                              <h3 className="flex items-center gap-2.5 font-display text-lg font-extrabold">
                                <span className="icon-tile bg-forest/10 text-forest">
                                  <Barcode className="h-5 w-5" />
                                </span>
                                Barcode hai?
                              </h3>
                              <p className="mt-2 text-sm text-muted">
                                Packet par chhapa barcode scan ya type karo — product apne aap mil jayega.
                              </p>
                              <form onSubmit={handleBarcodeLookup} className="mt-4 flex gap-2">
                                <input
                                  value={barcodeInput}
                                  onChange={(e) => setBarcodeInput(e.target.value)}
                                  placeholder="Jaise 8901262010016"
                                  className="input min-w-0 flex-1"
                                  inputMode="numeric"
                                  aria-label="Barcode number"
                                />
                                <button type="submit" disabled={barcodeBusy || !barcodeInput.trim()} className="btn-green shrink-0 px-5">
                                  {barcodeBusy ? 'Dhoondh rahe…' : 'Dhoondo'}
                                </button>
                              </form>
                            </section>

                            <section className="card flex flex-col p-6">
                              <h3 className="flex items-center gap-2.5 font-display text-lg font-extrabold">
                                <span className="icon-tile bg-gold/15 text-[#8a6100]">
                                  <Sparkles className="h-5 w-5" />
                                </span>
                                Naya product hai?
                              </h3>
                              <p className="mt-2 flex-1 text-sm text-muted">
                                Loose item, ghar ka bana, ya catalog mein nahi hai — naam aur photo se khud bana lo.
                              </p>
                              <button onClick={startManualProduct} className="btn-primary mt-4 w-full">
                                <PackagePlus className="h-5 w-5" /> Naya product banao
                              </button>
                            </section>
                          </div>
                        </div>
                      )}

                      {wizardStep === 2 && (
                        <div className="card p-6 animate-rise sm:p-8">
                          <h3 className="font-display text-xl font-extrabold">Product ki details</h3>
                          <p className="mt-1.5 text-sm text-muted">
                            Sirf <strong className="text-ink">naam</strong> aur{' '}
                            <strong className="text-ink">category</strong> zaroori hai. Baaki sab optional.
                          </p>

                          <div className="mt-7 grid gap-7 lg:grid-cols-5">
                            <div className="space-y-5 lg:col-span-3">
                              <Field label="Product ka naam *" error={wizardErrors.name}>
                                <input
                                  value={productForm.name}
                                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                                  placeholder="Jaise Amul Taaza Milk, Aashirvaad Atta"
                                  className="input py-3.5 text-base"
                                  autoFocus
                                />
                              </Field>

                              <Field label="Category *" error={wizardErrors.categoryId}>
                                <div className="flex flex-wrap gap-2">
                                  {categories.map((category) => (
                                    <button
                                      type="button"
                                      key={category._id}
                                      onClick={() => setProductForm({ ...productForm, categoryId: category._id })}
                                      className={`chip ${productForm.categoryId === category._id ? 'chip-active' : ''}`}
                                      aria-pressed={productForm.categoryId === category._id}
                                    >
                                      {productForm.categoryId === category._id && <Check className="h-3.5 w-3.5" />}
                                      {category.name}
                                    </button>
                                  ))}
                                  {categories.length === 0 && (
                                    <p className="text-sm text-muted">Categories load ho rahi hain…</p>
                                  )}
                                </div>
                              </Field>

                              <Field label="Pack size *" error={wizardErrors.packageSize}>
                                <div className="flex flex-wrap gap-2">
                                  {PACKAGE_PRESETS.map((preset) => {
                                    const active =
                                      productForm.packageSize === preset.packageSize &&
                                      productForm.unit === preset.unit;
                                    return (
                                      <button
                                        type="button"
                                        key={preset.label}
                                        onClick={() =>
                                          setProductForm({
                                            ...productForm,
                                            packageSize: preset.packageSize,
                                            unit: preset.unit,
                                          })
                                        }
                                        className={`chip ${active ? 'chip-active' : ''}`}
                                        aria-pressed={active}
                                      >
                                        {preset.label}
                                      </button>
                                    );
                                  })}
                                </div>
                                <div className="mt-3 grid grid-cols-2 gap-3">
                                  <input
                                    value={productForm.packageSize}
                                    onChange={(e) => setProductForm({ ...productForm, packageSize: e.target.value })}
                                    placeholder="Apna size (jaise 750)"
                                    className="input"
                                    aria-label="Package size"
                                  />
                                  <select
                                    value={productForm.unit}
                                    onChange={(e) => setProductForm({ ...productForm, unit: e.target.value })}
                                    className="input"
                                    aria-label="Unit"
                                  >
                                    {UNITS.map((unit) => (
                                      <option key={unit} value={unit}>
                                        {unit}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              </Field>

                              <div className="rounded-3xl border border-line bg-cream/50">
                                <button
                                  type="button"
                                  onClick={() => setShowMoreDetails((v) => !v)}
                                  className="flex w-full items-center justify-between px-5 py-4 text-left font-bold focus:outline-none focus:ring-4 focus:ring-emerald-brand/15 rounded-3xl"
                                  aria-expanded={showMoreDetails}
                                >
                                  <span>
                                    Aur details{' '}
                                    <span className="text-xs font-semibold text-muted">(optional — brand, barcode…)</span>
                                  </span>
                                  <ChevronDown
                                    className={`h-5 w-5 text-muted transition ${showMoreDetails ? 'rotate-180' : ''}`}
                                  />
                                </button>
                                {showMoreDetails && (
                                  <div className="grid gap-4 px-5 pb-5 sm:grid-cols-2 animate-rise">
                                    <Field label="Brand">
                                      <input
                                        value={productForm.brand}
                                        onChange={(e) => setProductForm({ ...productForm, brand: e.target.value })}
                                        placeholder="Jaise Amul, Tata"
                                        className="input bg-white"
                                      />
                                    </Field>
                                    <Field label="Variant">
                                      <input
                                        value={productForm.variant}
                                        onChange={(e) => setProductForm({ ...productForm, variant: e.target.value })}
                                        placeholder="Jaise Taaza, Gold"
                                        className="input bg-white"
                                      />
                                    </Field>
                                    <Field
                                      label="Barcode"
                                      hint="Barcode daalne se agli baar scan karke turant mil jayega."
                                    >
                                      <input
                                        value={productForm.barcode}
                                        onChange={(e) => setProductForm({ ...productForm, barcode: e.target.value })}
                                        placeholder="Packet par chhapa number"
                                        className="input bg-white"
                                        inputMode="numeric"
                                      />
                                    </Field>
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Image picker */}
                            <div className="lg:col-span-2">
                              <span className="label">Product ki photo</span>
                              <div
                                role="button"
                                tabIndex={0}
                                aria-label="Product photo chuno ya yahan girao"
                                onClick={() => fileInputRef.current?.click()}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                                }}
                                onDragOver={(e) => {
                                  e.preventDefault();
                                  setDragOver(true);
                                }}
                                onDragLeave={() => setDragOver(false)}
                                onDrop={(e) => {
                                  e.preventDefault();
                                  setDragOver(false);
                                  handleImageFile(e.dataTransfer.files?.[0]);
                                }}
                                className={`group relative flex aspect-square cursor-pointer flex-col items-center justify-center overflow-hidden rounded-3xl border-2 border-dashed text-center transition focus:outline-none focus:ring-4 focus:ring-emerald-brand/20 ${
                                  dragOver
                                    ? 'border-accent bg-accent-soft'
                                    : 'border-line bg-cream/60 hover:border-emerald-brand/60 hover:bg-emerald-brand/5'
                                }`}
                              >
                                {imagePreview ? (
                                  <>
                                    <img src={imagePreview} alt="Product preview" className="absolute inset-0 h-full w-full object-cover" />
                                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-pine/80 to-transparent px-4 pb-3 pt-10 text-xs font-bold text-white">
                                      Photo badalne ke liye tap karo
                                    </span>
                                  </>
                                ) : (
                                  <span className="px-6">
                                    <span className="icon-tile mx-auto bg-white text-accent shadow-sm">
                                      <ImagePlus className="h-6 w-6" />
                                    </span>
                                    <span className="mt-3 block font-bold">Photo lagao</span>
                                    <span className="mt-1 block text-xs leading-relaxed text-muted">
                                      Yahan click karo ya photo kheench kar chhodo.
                                      <br />
                                      Photo wale product zyada bikte hain!
                                    </span>
                                  </span>
                                )}
                                {uploadingImage && (
                                  <span className="absolute inset-0 flex flex-col items-center justify-center bg-pine/60 text-white">
                                    <Upload className="h-7 w-7 animate-bounce" />
                                    <span className="mt-2 text-sm font-bold">Photo upload ho rahi hai…</span>
                                    <span className="mt-3 h-1.5 w-40 overflow-hidden rounded-full bg-white/25">
                                      <span className="block h-full w-1/2 animate-pulse rounded-full bg-accent" />
                                    </span>
                                  </span>
                                )}
                              </div>
                              <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  handleImageFile(e.target.files?.[0]);
                                  e.target.value = '';
                                }}
                              />
                              {uploadError && (
                                <div className="mt-3 rounded-2xl border border-danger/20 bg-danger/5 px-4 py-3 text-xs font-medium text-danger">
                                  {uploadError}
                                  {pendingImageData && (
                                    <button
                                      type="button"
                                      onClick={() => uploadProductImage(pendingImageData.dataUrl, pendingImageData.fileName)}
                                      className="ml-2 font-bold underline"
                                    >
                                      Dobara try karo
                                    </button>
                                  )}
                                </div>
                              )}
                              <div className="mt-4 flex gap-2">
                                <input
                                  value={imageUrlInput}
                                  onChange={(e) => setImageUrlInput(e.target.value)}
                                  placeholder="Ya image ka link paste karo"
                                  className="input min-w-0 flex-1 py-2.5 text-xs"
                                  aria-label="Image URL"
                                />
                                <button type="button" onClick={applyImageUrl} disabled={!imageUrlInput.trim()} className="btn-ghost shrink-0 px-4 py-2.5">
                                  Lagao
                                </button>
                              </div>
                              {!imagePreview && (
                                <p className="hint">
                                  Photo nahi lagayi to category ki ready-made tasveer lag jayegi — baad mein badal sakte ho.
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="sticky bottom-4 mt-8 flex gap-3 rounded-3xl border border-line bg-white/95 p-3 shadow-[0_18px_40px_-20px_rgba(7,35,27,0.45)] backdrop-blur">
                            <button onClick={() => setWizardStep(1)} className="btn-ghost">
                              <ArrowLeft className="h-4 w-4" /> Peeche
                            </button>
                            <button
                              onClick={() => validateDetailsStep() && setWizardStep(3)}
                              disabled={uploadingImage}
                              className="btn-primary flex-1"
                            >
                              {uploadingImage ? 'Photo upload ho rahi hai…' : 'Aage badho — price bharo'}
                              <ArrowRight className="h-5 w-5" />
                            </button>
                          </div>
                        </div>
                      )}

                      {wizardStep === 3 && (
                        <div className="card p-6 animate-rise sm:p-8">
                          <h3 className="font-display text-xl font-extrabold">Price aur stock</h3>
                          <p className="mt-1.5 text-sm text-muted">
                            {existingListing
                              ? 'Ye product pehle se dukaan mein hai — nayi price/stock save ho jayegi.'
                              : 'Bas ye bharo, product live ho jayega. Right side mein customer ko kaisa dikhega, wo bhi dekh lo.'}
                          </p>

                          <div className="mt-7 grid gap-8 lg:grid-cols-5">
                            <div className="space-y-6 lg:col-span-3">
                              <div className="grid gap-5 sm:grid-cols-2">
                                <Field label="MRP (packet par chhapi price)" error={wizardErrors.mrp}>
                                  <div className="relative">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-muted">₹</span>
                                    <input
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      value={listingForm.mrpRupees}
                                      onChange={(e) => setListingForm({ ...listingForm, mrpRupees: e.target.value })}
                                      placeholder="100"
                                      className="input py-3.5 pl-9 text-base"
                                      inputMode="decimal"
                                    />
                                  </div>
                                </Field>
                                <Field label="Aapki price (customer dega) *" error={wizardErrors.selling}>
                                  <div className="relative">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-accent">₹</span>
                                    <input
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      value={listingForm.sellingPriceRupees}
                                      onChange={(e) =>
                                        setListingForm({ ...listingForm, sellingPriceRupees: e.target.value })
                                      }
                                      placeholder="90"
                                      className="input border-accent/50 py-3.5 pl-9 text-base font-bold focus:border-accent focus:ring-accent/20"
                                      inputMode="decimal"
                                      autoFocus
                                    />
                                  </div>
                                </Field>
                              </div>

                              {previewMrp > 0 ? (
                                <div>
                                  <span className="label">MRP par discount do — ek tap mein</span>
                                  <div className="flex flex-wrap items-center gap-2">
                                    {DISCOUNT_PRESETS.map((percent) => {
                                      const price = Math.round(previewMrp * (1 - percent / 100) * 100) / 100;
                                      const active = previewSelling === price;
                                      return (
                                        <button
                                          type="button"
                                          key={percent}
                                          onClick={() =>
                                            setListingForm((p) => ({ ...p, sellingPriceRupees: String(price) }))
                                          }
                                          className={`chip ${active ? 'chip-active' : ''}`}
                                          aria-pressed={active}
                                        >
                                          {percent}% off · ₹{price}
                                        </button>
                                      );
                                    })}
                                    {previewDiscount > 0 && (
                                      <span className="badge bg-emerald-brand/15 text-forest">
                                        Customer ko {previewDiscount}% bachat dikhegi
                                      </span>
                                    )}
                                  </div>
                                </div>
                              ) : (
                                <p className="rounded-2xl bg-cream px-4 py-3 text-xs text-muted">
                                  MRP bharoge to discount ke ready-made button aa jayenge — jaise 10% off ek tap mein.
                                </p>
                              )}

                              <Field label="Stock kitna hai? *" error={wizardErrors.stock}>
                                <div className="flex flex-wrap gap-2">
                                  {STOCK_PRESETS.map((qty) => (
                                    <button
                                      type="button"
                                      key={qty}
                                      onClick={() => setListingForm((p) => ({ ...p, stockQuantity: String(qty) }))}
                                      className={`chip ${listingForm.stockQuantity === String(qty) ? 'chip-active' : ''}`}
                                      aria-pressed={listingForm.stockQuantity === String(qty)}
                                    >
                                      {qty} piece
                                    </button>
                                  ))}
                                </div>
                                <div className="mt-3 flex max-w-xs items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setListingForm((p) => ({
                                        ...p,
                                        stockQuantity: String(Math.max(0, (Number(p.stockQuantity) || 0) - 1)),
                                      }))
                                    }
                                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-line bg-white transition hover:border-emerald-brand/60 focus:outline-none focus:ring-4 focus:ring-emerald-brand/15"
                                    aria-label="Stock ek kam karo"
                                  >
                                    <Minus className="h-5 w-5" />
                                  </button>
                                  <input
                                    type="number"
                                    min="0"
                                    value={listingForm.stockQuantity}
                                    onChange={(e) => setListingForm({ ...listingForm, stockQuantity: e.target.value })}
                                    className="input py-3 text-center text-base font-bold"
                                    inputMode="numeric"
                                    aria-label="Stock quantity"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setListingForm((p) => ({
                                        ...p,
                                        stockQuantity: String((Number(p.stockQuantity) || 0) + 1),
                                      }))
                                    }
                                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-line bg-white transition hover:border-emerald-brand/60 focus:outline-none focus:ring-4 focus:ring-emerald-brand/15"
                                    aria-label="Stock ek badhao"
                                  >
                                    <Plus className="h-5 w-5" />
                                  </button>
                                </div>
                              </Field>

                              <Field
                                label="Stock kam hone par yaad dilao"
                                hint="Itna stock bache to dashboard par alert dikhega."
                              >
                                <div className="flex max-w-xs items-center gap-2">
                                  <input
                                    type="number"
                                    min="0"
                                    value={listingForm.lowStockThreshold}
                                    onChange={(e) =>
                                      setListingForm({ ...listingForm, lowStockThreshold: e.target.value })
                                    }
                                    className="input py-3 text-center font-bold"
                                    inputMode="numeric"
                                    aria-label="Low stock alert quantity"
                                  />
                                  <span className="text-sm text-muted">piece bachein tab</span>
                                </div>
                              </Field>
                            </div>

                            {/* Live customer preview */}
                            <div className="lg:col-span-2">
                              <span className="label">Customer ko aisa dikhega</span>
                              <div className="overflow-hidden rounded-3xl border border-line bg-white shadow-[0_20px_44px_-24px_rgba(7,35,27,0.45)]">
                                <div className="relative aspect-[4/3] bg-cream">
                                  <ProductImage src={previewImage} alt={previewProduct.name} iconClassName="h-12 w-12" />
                                  {previewDiscount > 0 && (
                                    <span className="absolute left-3 top-3 rounded-full bg-emerald-brand px-2.5 py-1 text-xs font-extrabold text-white shadow">
                                      {previewDiscount}% OFF
                                    </span>
                                  )}
                                  {Number(listingForm.stockQuantity) <= 0 ? (
                                    <span className="badge absolute right-3 top-3 bg-danger text-white">Stock khatam</span>
                                  ) : Number(listingForm.stockQuantity) <= (Number(listingForm.lowStockThreshold) || 5) ? (
                                    <span className="badge absolute right-3 top-3 bg-gold text-pine">
                                      Sirf {listingForm.stockQuantity} bache!
                                    </span>
                                  ) : null}
                                </div>
                                <div className="p-5">
                                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-brand">
                                    {activeShop?.name}
                                  </p>
                                  <h4 className="mt-1 font-display text-lg font-extrabold leading-snug">
                                    {previewProduct.name}
                                    {previewProduct.variant ? ` ${previewProduct.variant}` : ''}
                                  </h4>
                                  <p className="mt-0.5 text-xs text-muted">
                                    {[previewProduct.brand, `${previewProduct.packageSize} ${previewProduct.unit}`]
                                      .filter(Boolean)
                                      .join(' · ')}
                                  </p>
                                  <div className="mt-3 flex items-baseline gap-2">
                                    <span className="font-display text-2xl font-extrabold">
                                      {previewSelling > 0 ? `₹${previewSelling}` : '₹ —'}
                                    </span>
                                    {previewMrp > previewSelling && previewSelling > 0 && (
                                      <span className="text-sm font-medium text-muted line-through">₹{previewMrp}</span>
                                    )}
                                  </div>
                                  <div className="mt-4 rounded-2xl bg-accent py-3 text-center text-sm font-bold text-white">
                                    Cart mein daalo
                                  </div>
                                </div>
                              </div>
                              <p className="hint text-center">Jaise-jaise type karoge, preview badalta rahega.</p>
                            </div>
                          </div>

                          <div className="sticky bottom-4 mt-8 flex gap-3 rounded-3xl border border-line bg-white/95 p-3 shadow-[0_18px_40px_-20px_rgba(7,35,27,0.45)] backdrop-blur">
                            <button
                              onClick={() => setWizardStep(selectedProduct ? 1 : 2)}
                              className="btn-ghost"
                              disabled={submitting}
                            >
                              <ArrowLeft className="h-4 w-4" /> Peeche
                            </button>
                            <button onClick={handleWizardSubmit} disabled={submitting} className="btn-primary flex-1 text-base">
                              {submitting ? (
                                'Save ho raha hai…'
                              ) : existingListing ? (
                                <>
                                  <Check className="h-5 w-5" /> Price aur stock update karo
                                </>
                              ) : (
                                <>
                                  <Sparkles className="h-5 w-5" /> Product live karo
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {tab === 'inventory' && (
                <div className="animate-rise">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Inventory</h2>
                      <p className="mt-1.5 text-sm text-muted">
                        {listings.length} products dukaan mein hain. Stock aur price yahin se badlo — koi popup nahi.
                      </p>
                    </div>
                    <button onClick={openAddProduct} className="btn-primary">
                      <PackagePlus className="h-5 w-5" /> Product Add Karo
                    </button>
                  </div>

                  <div className="card mt-6 p-4 sm:p-5">
                    <div className="flex flex-col gap-3 md:flex-row md:items-center">
                      <div className="relative flex-1">
                        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
                        <input
                          value={inventoryQuery}
                          onChange={(e) => setInventoryQuery(e.target.value)}
                          placeholder="Product ya brand dhoondo…"
                          className="input pl-12"
                          aria-label="Inventory mein dhoondo"
                        />
                      </div>
                      <div className="no-scrollbar flex gap-2 overflow-x-auto">
                        {[
                          ['all', `Sab (${listings.length})`],
                          ['in', `Stock mein (${listings.filter((l) => l.availability === 'IN_STOCK').length})`],
                          ['low', `Kam stock (${stats.lowStock.length})`],
                          ['out', `Khatam (${stats.outOfStock.length})`],
                        ].map(([key, label]) => (
                          <button
                            key={key}
                            onClick={() => setInventoryFilter(key)}
                            className={`chip shrink-0 ${inventoryFilter === key ? 'chip-active' : ''}`}
                            aria-pressed={inventoryFilter === key}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {listings.length === 0 ? (
                    <div className="card mt-5">
                      <EmptyState
                        icon={Package}
                        title="Abhi koi product nahi hai"
                        text="Pehla product add karo — photo, price aur stock, bas 1 minute lagega."
                        action={
                          <button onClick={openAddProduct} className="btn-primary mt-5">
                            <PackagePlus className="h-5 w-5" /> Pehla product add karo
                          </button>
                        }
                      />
                    </div>
                  ) : visibleListings.length === 0 ? (
                    <div className="card mt-5">
                      <EmptyState
                        icon={Search}
                        title="Kuch nahi mila"
                        text="Search ya filter badal kar dekho."
                        action={
                          <button
                            onClick={() => {
                              setInventoryQuery('');
                              setInventoryFilter('all');
                            }}
                            className="btn-ghost mt-5"
                          >
                            Sab products dikhao
                          </button>
                        }
                      />
                    </div>
                  ) : (
                    <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                      {visibleListings.map((listing) => {
                        const product = listing.productId || {};
                        const editing = editingListingId === listing._id;
                        const discount =
                          listing.mrpPaise > listing.sellingPricePaise
                            ? Math.round(((listing.mrpPaise - listing.sellingPricePaise) / listing.mrpPaise) * 100)
                            : 0;
                        return (
                          <article
                            key={listing._id}
                            className="card group overflow-hidden transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_24px_44px_-24px_rgba(7,35,27,0.4)]"
                          >
                            <div className="flex gap-4 p-4 pb-0">
                              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-line bg-cream">
                                <ProductImage src={productImage(product)} alt={product.name} iconClassName="h-7 w-7" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <h3 className="truncate font-display font-extrabold leading-snug">{product.name}</h3>
                                <p className="mt-0.5 truncate text-xs text-muted">
                                  {[product.brand, product.variant, `${product.packageSize} ${product.unit}`]
                                    .filter(Boolean)
                                    .join(' · ')}
                                </p>
                                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                  {statusBadge(listing.availability)}
                                  {discount > 0 && (
                                    <span className="badge bg-emerald-brand/10 text-forest">{discount}% off</span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {editing ? (
                              <div className="space-y-3 p-4 animate-rise">
                                <div className="grid grid-cols-3 gap-2">
                                  <Field label="Price ₹">
                                    <input
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      value={editDraft.sellingPriceRupees}
                                      onChange={(e) => setEditDraft({ ...editDraft, sellingPriceRupees: e.target.value })}
                                      className="input px-3 py-2.5"
                                      inputMode="decimal"
                                      autoFocus
                                    />
                                  </Field>
                                  <Field label="MRP ₹">
                                    <input
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      value={editDraft.mrpRupees}
                                      onChange={(e) => setEditDraft({ ...editDraft, mrpRupees: e.target.value })}
                                      className="input px-3 py-2.5"
                                      inputMode="decimal"
                                    />
                                  </Field>
                                  <Field label="Stock">
                                    <input
                                      type="number"
                                      min="0"
                                      value={editDraft.stockQuantity}
                                      onChange={(e) => setEditDraft({ ...editDraft, stockQuantity: e.target.value })}
                                      className="input px-3 py-2.5"
                                      inputMode="numeric"
                                    />
                                  </Field>
                                </div>
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => saveEditListing(listing)}
                                    disabled={busyKey === `listing-${listing._id}`}
                                    className="btn-green flex-1 px-4 py-2.5"
                                  >
                                    <Check className="h-4 w-4" /> Save karo
                                  </button>
                                  <button onClick={() => setEditingListingId('')} className="btn-ghost px-4 py-2.5">
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="p-4">
                                <div className="flex items-baseline gap-2">
                                  <span className="font-display text-xl font-extrabold">
                                    {formatRupees(listing.sellingPricePaise)}
                                  </span>
                                  {listing.mrpPaise > listing.sellingPricePaise && (
                                    <span className="text-sm text-muted line-through">{formatRupees(listing.mrpPaise)}</span>
                                  )}
                                </div>
                                <div className="mt-3 flex items-center gap-2">
                                  <span className="text-xs font-semibold text-muted">Stock</span>
                                  <div className="ml-auto flex items-center gap-1.5">
                                    <button
                                      onClick={() =>
                                        patchListing(listing, {
                                          stockQuantity: Math.max(0, listing.stockQuantity - 1),
                                        })
                                      }
                                      disabled={listing.stockQuantity <= 0 || busyKey === `listing-${listing._id}`}
                                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-line transition hover:border-emerald-brand/60 disabled:opacity-40 focus:outline-none focus:ring-4 focus:ring-emerald-brand/15"
                                      aria-label={`${product.name} stock ek kam karo`}
                                    >
                                      <Minus className="h-4 w-4" />
                                    </button>
                                    <span className="min-w-10 text-center font-display text-base font-extrabold">
                                      {listing.stockQuantity}
                                    </span>
                                    <button
                                      onClick={() =>
                                        patchListing(listing, { stockQuantity: listing.stockQuantity + 1 })
                                      }
                                      disabled={busyKey === `listing-${listing._id}`}
                                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-line transition hover:border-emerald-brand/60 disabled:opacity-40 focus:outline-none focus:ring-4 focus:ring-emerald-brand/15"
                                      aria-label={`${product.name} stock ek badhao`}
                                    >
                                      <Plus className="h-4 w-4" />
                                    </button>
                                    <button
                                      onClick={() => startEditListing(listing)}
                                      className="ml-1 inline-flex items-center gap-1.5 rounded-xl bg-cream px-3 py-2 text-xs font-bold text-forest transition hover:bg-accent-soft focus:outline-none focus:ring-4 focus:ring-accent/20"
                                    >
                                      <Pencil className="h-3.5 w-3.5" /> Edit
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {tab === 'orders' && (
                <div className="animate-rise">
                  <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Orders</h2>
                  <p className="mt-1.5 text-sm text-muted">
                    {stats.pendingOrders > 0
                      ? `${stats.pendingOrders} naya order jawaab ke intezaar mein hai — jaldi accept karo!`
                      : 'Sab orders sambhal liye. Bahut badhiya!'}
                  </p>
                  <div className="no-scrollbar mt-6 flex gap-2 overflow-x-auto">
                    {[
                      ['all', `Sab (${orders.length})`],
                      ['new', `Naye (${stats.pendingOrders})`],
                      [
                        'active',
                        `Chal rahe hain (${orders.filter((o) => ['ACCEPTED', 'PREPARING', 'READY', 'PICKED_UP', 'OUT_FOR_DELIVERY'].includes(o.status)).length})`,
                      ],
                      [
                        'done',
                        `Poore hue (${orders.filter((o) => ['DELIVERED', 'CANCELLED', 'REJECTED'].includes(o.status)).length})`,
                      ],
                    ].map(([key, label]) => (
                      <button
                        key={key}
                        onClick={() => setOrderFilter(key)}
                        className={`chip shrink-0 ${orderFilter === key ? 'chip-active' : ''}`}
                        aria-pressed={orderFilter === key}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {visibleOrders.length === 0 ? (
                    <div className="card mt-5">
                      <EmptyState
                        icon={ShoppingBag}
                        title="Is filter mein koi order nahi"
                        text="Naya order aate hi yahan dikhega."
                      />
                    </div>
                  ) : (
                    <div className="mt-5 space-y-4">
                      {visibleOrders.map((order) => (
                        <article key={order._id} className="card p-5 transition hover:shadow-[0_20px_40px_-24px_rgba(7,35,27,0.4)] sm:p-6">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <p className="flex flex-wrap items-center gap-2.5">
                                <span className="font-display text-lg font-extrabold">{order.orderNumber}</span>
                                {statusBadge(order.status)}
                                {order.deliveryMode === 'STORE_PICKUP' && (
                                  <span className="badge bg-forest/10 text-forest">Store pickup</span>
                                )}
                              </p>
                              <p className="mt-1 text-xs text-muted">
                                {order.customerId?.name || 'Customer'}
                                {order.customerId?.phone ? ` · ${order.customerId.phone}` : ''} ·{' '}
                                {new Date(order.createdAt).toLocaleString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                  hour: 'numeric',
                                  minute: '2-digit',
                                })}{' '}
                                · {order.paymentMethod} ({order.paymentStatus})
                              </p>
                            </div>
                            <p className="font-display text-xl font-extrabold">{formatRupees(order.totalPaise)}</p>
                          </div>

                          {order.items?.length > 0 && (
                            <ul className="mt-4 space-y-1.5 rounded-2xl bg-cream/70 px-4 py-3 text-sm">
                              {order.items.map((item, index) => (
                                <li key={item._id || index} className="flex items-center justify-between gap-3">
                                  <span className="min-w-0 truncate">
                                    {item.productName}{' '}
                                    <span className="text-muted">
                                      ({item.packageSize} {item.unit}) × {item.quantity}
                                    </span>
                                  </span>
                                  <span className="shrink-0 font-semibold">{formatRupees(item.lineTotalPaise)}</span>
                                </li>
                              ))}
                            </ul>
                          )}

                          {(order.status === 'PLACED' ||
                            order.status === 'ACCEPTED' ||
                            order.status === 'PREPARING' ||
                            order.status === 'READY') && (
                            <div className="mt-4 flex flex-wrap gap-2">
                              {order.status === 'PLACED' && (
                                <>
                                  <button
                                    onClick={() => handleOrderStatus(order._id, 'ACCEPTED')}
                                    disabled={busyKey === `order-${order._id}`}
                                    className="btn-green px-5 py-2.5"
                                  >
                                    <Check className="h-4 w-4" /> Order accept karo
                                  </button>
                                  <button
                                    onClick={() => handleOrderStatus(order._id, 'REJECTED')}
                                    disabled={busyKey === `order-${order._id}`}
                                    className="btn-ghost px-5 py-2.5 text-danger hover:border-danger/40 hover:bg-danger/5"
                                  >
                                    Mana karo
                                  </button>
                                </>
                              )}
                              {order.status === 'ACCEPTED' && (
                                <button
                                  onClick={() => handleOrderStatus(order._id, 'PREPARING')}
                                  disabled={busyKey === `order-${order._id}`}
                                  className="btn-primary px-5 py-2.5"
                                >
                                  Packing shuru karo
                                </button>
                              )}
                              {order.status === 'PREPARING' && (
                                <button
                                  onClick={() => handleOrderStatus(order._id, 'READY')}
                                  disabled={busyKey === `order-${order._id}`}
                                  className="btn-primary px-5 py-2.5"
                                >
                                  <Check className="h-4 w-4" /> Ready hai
                                </button>
                              )}
                              {order.status === 'READY' && order.deliveryMode !== 'STORE_PICKUP' && (
                                <button
                                  onClick={() => handleOrderStatus(order._id, 'OUT_FOR_DELIVERY')}
                                  disabled={busyKey === `order-${order._id}`}
                                  className="btn-primary px-5 py-2.5"
                                >
                                  <Truck className="h-4 w-4" /> Delivery par bhejo
                                </button>
                              )}
                              {order.status === 'READY' && order.deliveryMode === 'STORE_PICKUP' && (
                                <p className="flex items-center gap-2 text-sm font-semibold text-forest">
                                  <MapPin className="h-4 w-4" /> Customer pickup ke liye aayega.
                                </p>
                              )}
                            </div>
                          )}
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tab === 'offers' && (
                <div className="animate-rise">
                  <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Bargain offers</h2>
                  <p className="mt-1.5 text-sm text-muted">
                    Customers ne price kam karne ko kaha hai. Accept karo, apni price batao, ya mana kar do.
                  </p>
                  {offers.length === 0 ? (
                    <div className="card mt-6">
                      <EmptyState
                        icon={Percent}
                        title="Abhi koi bargain offer nahi"
                        text="Customer price kam karne ko kahega to yahan dikhega."
                      />
                    </div>
                  ) : (
                    <div className="mt-6 space-y-4">
                      {offers.map((offer) => {
                        const savingPercent =
                          offer.originalUnitPricePaise > 0
                            ? Math.round(
                                ((offer.originalUnitPricePaise - offer.proposedUnitPricePaise) /
                                  offer.originalUnitPricePaise) *
                                  100
                              )
                            : 0;
                        return (
                          <article key={offer._id} className="card p-5 sm:p-6">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="flex flex-wrap items-center gap-2.5">
                                  <span className="font-display text-lg font-extrabold">
                                    {offer.productId?.name} × {offer.quantity}
                                  </span>
                                  {statusBadge(offer.status)}
                                </p>
                                <p className="mt-1 text-xs text-muted">
                                  {offer.customerId?.name || 'Customer'} · {String(offer.reason || '').replaceAll('_', ' ')}
                                  {offer.customerNote ? ` · “${offer.customerNote}”` : ''}
                                </p>
                              </div>
                              <div className="flex items-center gap-4 text-right">
                                <div>
                                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Aapki price</p>
                                  <p className="font-bold text-muted line-through">{formatRupees(offer.originalUnitPricePaise)}</p>
                                </div>
                                <ArrowRight className="h-4 w-4 text-muted" />
                                <div>
                                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Customer maang raha</p>
                                  <p className="font-display text-xl font-extrabold text-accent">
                                    {formatRupees(offer.proposedUnitPricePaise)}
                                    {savingPercent > 0 && (
                                      <span className="ml-1.5 text-xs font-bold text-muted">({savingPercent}% kam)</span>
                                    )}
                                  </p>
                                </div>
                              </div>
                            </div>

                            {offer.status === 'COUNTERED' && offer.counterUnitPricePaise && (
                              <p className="mt-4 rounded-2xl bg-accent-soft px-4 py-3 text-sm font-semibold text-[#b34d00]">
                                Aapne {formatRupees(offer.counterUnitPricePaise)} ka counter bheja hai — customer ke jawaab ka intezaar hai.
                              </p>
                            )}

                            {offer.status === 'PENDING' && (
                              <div className="mt-5 flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center">
                                <button
                                  onClick={() => handleRespondOffer(offer, 'ACCEPT')}
                                  disabled={busyKey === `offer-${offer._id}`}
                                  className="btn-green px-5 py-2.5"
                                >
                                  <Check className="h-4 w-4" /> {formatRupees(offer.proposedUnitPricePaise)} par maan jao
                                </button>
                                <div className="flex flex-1 gap-2">
                                  <div className="relative min-w-0 flex-1">
                                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-muted">₹</span>
                                    <input
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      value={counterDrafts[offer._id] ?? ''}
                                      onChange={(e) => setCounterDrafts({ ...counterDrafts, [offer._id]: e.target.value })}
                                      placeholder={String(
                                        Math.round((offer.originalUnitPricePaise + offer.proposedUnitPricePaise) / 200)
                                      )}
                                      className="input py-2.5 pl-8"
                                      inputMode="decimal"
                                      aria-label="Apni counter price"
                                    />
                                  </div>
                                  <button
                                    onClick={() => handleRespondOffer(offer, 'COUNTER')}
                                    disabled={busyKey === `offer-${offer._id}`}
                                    className="btn-primary shrink-0 px-5 py-2.5"
                                  >
                                    Ye price batao
                                  </button>
                                </div>
                                <button
                                  onClick={() => handleRespondOffer(offer, 'REJECT')}
                                  disabled={busyKey === `offer-${offer._id}`}
                                  className="btn-ghost px-5 py-2.5 text-danger hover:border-danger/40 hover:bg-danger/5"
                                >
                                  Mana karo
                                </button>
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
