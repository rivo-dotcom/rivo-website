import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Database,
  Edit3,
  Eye,
  EyeOff,
  Flame,
  Image as ImageIcon,
  Link2,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { STUDIO_IMAGE_PRESETS } from '../../data/defaultCatalog';
import {
  deleteAdminCategory,
  deleteAdminDemoWebsite,
  deleteAdminProduct,
  deleteAdminService,
  quickUpdateDemoPrice,
  quickUpdateProductControls,
  quickUpdateServicePrice,
  reorderAdminCategory,
  saveAdminCategory,
  saveAdminDemoWebsite,
  saveAdminProduct,
  saveAdminService,
  seedStarterCatalog,
  seedStarterCategories,
  seedStarterDemoWebsites,
  seedStarterServices,
  slugify,
  toggleAdminCategoryActive,
  toggleAdminDemoWebsiteActive,
  toggleAdminProductActive,
  toggleAdminServiceActive,
} from '../../lib/firebase';
import { compressGalleryImage } from '../../lib/imageUpload';
import {
  DemoWebsiteItem,
  formatInr,
  ItemType,
  RivoCategoryItem,
  RivoProduct,
  RivoService,
} from '../../types/rivo';

const CATEGORY_ICON_OPTIONS = [
  'Video',
  'Sparkles',
  'Layers',
  'Box',
  'Gamepad2',
  'Globe',
  'Cpu',
  'Shirt',
  'Palette',
  'Megaphone',
  'Code',
  'Zap',
  'ShoppingBag',
];

// ============================================================================
// 1. PRODUCTS MANAGER (Full CRUD + Inline Pricing + Availability + Listing)
// ============================================================================
export const AdminProductsManager: React.FC<{
  products: RivoProduct[];
  categories: RivoCategoryItem[];
}> = ({ products, categories }) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [categoryName, setCategoryName] = useState(categories[0]?.name || 'Gaming Equipment');
  const [itemType, setItemType] = useState<ItemType>('digital');
  const [regularPriceInr, setRegularPriceInr] = useState(2999);
  const [priceInr, setPriceInr] = useState(1999);
  const [available, setAvailable] = useState(true);
  const [stockCount, setStockCount] = useState(20);
  const [deliveryEstimate, setDeliveryEstimate] = useState('2–4 days');
  const [digitalDeliveryNote, setDigitalDeliveryNote] = useState('');
  const [summary, setSummary] = useState('');
  const [deliverablesText, setDeliverablesText] = useState('');
  const [variantsText, setVariantsText] = useState('Standard:0');
  const [specsText, setSpecsText] = useState('');
  const [imageUrl, setImageUrl] = useState<string>(STUDIO_IMAGE_PRESETS[0].url);
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [productUrl, setProductUrl] = useState('');
  const [featured, setFeatured] = useState(true);
  const [bestSeller, setBestSeller] = useState(false);
  const [active, setActive] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  // Quick filter + inline pricing drafts
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'available' | 'unavailable' | 'hidden'>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [priceDrafts, setPriceDrafts] = useState<
    Record<string, { regular: string; selling: string; stock: string }>
  >({});
  const [savedRowId, setSavedRowId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const productCategoryOptions = useMemo(() => {
    const hasJerseys = categories.some(
      (c) => c.slug === 'jerseys' || c.name.toLowerCase() === 'jerseys'
    );
    if (hasJerseys) return categories;
    return [
      ...categories,
      {
        id: 'cat-jerseys',
        name: 'Jerseys',
        slug: 'jerseys',
        group: 'gaming' as const,
        tagline: 'Matchday, retro & custom squad jerseys',
        description: 'Dedicated RIVO Jerseys shop category.',
        imageUrl: '',
        highlights: [],
        active: true,
        sortOrder: 99,
      },
    ];
  }, [categories]);

  const stats = useMemo(() => {
    const liveAvailable = products.filter((p) => p.active && p.stockCount !== 0).length;
    const unavailable = products.filter((p) => p.stockCount === 0).length;
    const hidden = products.filter((p) => !p.active).length;
    return { total: products.length, liveAvailable, unavailable, hidden };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter === 'available' && (!p.active || p.stockCount === 0)) return false;
      if (statusFilter === 'unavailable' && p.stockCount !== 0) return false;
      if (statusFilter === 'hidden' && p.active) return false;
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (q && !p.title.toLowerCase().includes(q) && !p.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [products, searchTerm, statusFilter, categoryFilter]);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategoryName(categories[0]?.name || 'Gaming Equipment');
    setItemType('digital');
    setRegularPriceInr(2999);
    setPriceInr(1999);
    setAvailable(true);
    setStockCount(20);
    setDeliveryEstimate('2–4 days');
    setDigitalDeliveryNote('');
    setSummary('');
    setDeliverablesText('');
    setVariantsText('Standard:0');
    setSpecsText('');
    setImageUrl(STUDIO_IMAGE_PRESETS[0].url);
    setGalleryImages([]);
    setProductUrl('');
    setFeatured(true);
    setBestSeller(false);
    setActive(true);
  };

  const startEdit = (p: RivoProduct) => {
    setEditingId(p.id);
    setTitle(p.title);
    setCategoryName(p.category);
    setItemType(p.itemType);
    setRegularPriceInr(p.regularPriceInr);
    setPriceInr(p.priceInr);
    setAvailable(p.stockCount !== 0);
    setStockCount(p.stockCount <= 0 ? 20 : p.stockCount);
    setDeliveryEstimate(p.deliveryEstimate);
    setDigitalDeliveryNote(p.digitalDeliveryNote || '');
    setSummary(p.summary);
    setDeliverablesText(p.deliverables.join('\n'));
    setVariantsText(p.variants.map((v) => `${v.label}:${v.priceDeltaInr}`).join('\n'));
    setSpecsText((p.specifications || []).map((s) => `${s.label}:${s.value}`).join('\n'));
    setImageUrl(p.imageUrl);
    setGalleryImages(p.galleryImages || []);
    setProductUrl(p.productUrl || '');
    setFeatured(p.featured);
    setBestSeller(p.bestSeller);
    setActive(p.active);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAlbumUpload = async (e: React.ChangeEvent<HTMLInputElement>, addToGallery = false) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const res = await compressGalleryImage(file);
      if (addToGallery) {
        setGalleryImages((prev) => [...prev, res.dataUrl].slice(0, 5));
      } else {
        setImageUrl(res.dataUrl);
      }
      setMsg(`Photo uploaded (${res.sizeKb} KB).`);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    try {
      const matchedCat = productCategoryOptions.find((c) => c.name === categoryName);
      const variants = variantsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [label, delta] = line.split(':');
          return { label: label.trim(), priceDeltaInr: Number(delta || 0) };
        });
      const specs = specsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const idx = line.indexOf(':');
          return idx > 0
            ? { label: line.slice(0, idx).trim(), value: line.slice(idx + 1).trim() }
            : { label: 'Detail', value: line };
        });

      const resolvedStock = !available
        ? 0
        : itemType === 'physical'
          ? Math.max(1, stockCount)
          : -1;

      await saveAdminProduct(
        {
          id: editingId || undefined,
          title,
          category: categoryName,
          categorySlug: matchedCat?.slug || slugify(categoryName),
          itemType,
          regularPriceInr,
          priceInr,
          deliveryEstimate,
          summary,
          deliverables: deliverablesText.split('\n').filter(Boolean),
          specifications: specs,
          variants,
          imageUrl,
          galleryImages,
          visualKey: '',
          productUrl: productUrl.trim(),
          stockCount: resolvedStock,
          digitalDeliveryNote,
          featured,
          bestSeller,
          active,
        },
        Boolean(editingId)
      );
      setMsg(editingId ? 'Product updated live.' : 'New product published to storefront.');
      resetForm();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setBusy(false);
    }
  };

  const getDraft = (p: RivoProduct) =>
    priceDrafts[p.id] ?? {
      regular: String(p.regularPriceInr),
      selling: String(p.priceInr),
      stock: String(p.stockCount < 0 ? 20 : p.stockCount),
    };

  const saveQuickRow = async (p: RivoProduct) => {
    const draft = getDraft(p);
    const nextSelling = Math.max(1, Number(draft.selling) || p.priceInr);
    const nextRegular = Math.max(nextSelling, Number(draft.regular) || nextSelling);
    const patch: Parameters<typeof quickUpdateProductControls>[1] = {
      priceInr: nextSelling,
      regularPriceInr: nextRegular,
    };
    if (p.itemType === 'physical') {
      patch.stockCount = Math.max(0, Number(draft.stock) || 0);
    }
    await quickUpdateProductControls(p.id, patch, p);
    setSavedRowId(p.id);
    setTimeout(() => setSavedRowId((cur) => (cur === p.id ? null : cur)), 1600);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-950">
            Products, Pricing &amp; Availability
          </h2>
          <p className="text-xs text-slate-500">
            Control which products are Live or Hidden, toggle Available vs Unavailable, and update INR prices directly.
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await seedStarterCatalog();
            setMsg('Starter catalog imported.');
            setBusy(false);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Database className="h-3.5 w-3.5 text-sky-600" />
          Import Starter Products
        </button>
      </div>

      {/* Live Availability Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Total Listed</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-slate-950 tabular-nums">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">Live &amp; Available</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-emerald-900 tabular-nums">{stats.liveAvailable}</p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-700">Unavailable</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-amber-900 tabular-nums">{stats.unavailable}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-100/70 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">Hidden / Draft</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-slate-800 tabular-nums">{stats.hidden}</p>
        </div>
      </div>

      {msg && (
        <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs font-medium text-sky-900">
          {msg}
        </div>
      )}

      {/* Product Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-slate-900">
            {editingId ? 'Edit Product' : 'Add New Product'}
          </h3>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-xs font-semibold text-slate-500">
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Product Title *"
            className="h-10 rounded-lg border border-slate-300 px-3 text-sm md:col-span-2"
          />
          <select
            value={categoryName}
            onChange={(e) => {
              const nextCat = e.target.value;
              setCategoryName(nextCat);
              if (nextCat.toLowerCase() === 'jerseys' && !editingId) {
                setItemType('physical');
                if (variantsText.trim() === 'Standard:0' || !variantsText.trim()) {
                  setVariantsText('S:0\nM:0\nL:0\nXL:0\nXXL:0');
                }
              }
            }}
            className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
          >
            {productCategoryOptions.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <select
            value={itemType}
            onChange={(e) => setItemType(e.target.value as ItemType)}
            className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
          >
            <option value="digital">Digital Product</option>
            <option value="service">Creative Service</option>
            <option value="physical">Physical Product / Jersey</option>
          </select>
          <select
            value={available ? 'available' : 'unavailable'}
            onChange={(e) => setAvailable(e.target.value === 'available')}
            className={`h-10 rounded-lg border px-3 text-sm font-semibold ${
              available
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                : 'border-amber-300 bg-amber-50 text-amber-900'
            }`}
          >
            <option value="available">Available (In Stock)</option>
            <option value="unavailable">Unavailable (Out of Stock)</option>
          </select>
          <input
            type="number"
            min={1}
            value={regularPriceInr}
            onChange={(e) => setRegularPriceInr(Number(e.target.value))}
            placeholder="Regular Price (₹)"
            className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
          />
          <input
            required
            type="number"
            min={1}
            value={priceInr}
            onChange={(e) => setPriceInr(Number(e.target.value))}
            placeholder="Selling Price (₹) *"
            className="h-10 rounded-lg border border-slate-300 px-3 text-sm font-semibold"
          />
          <input
            value={deliveryEstimate}
            onChange={(e) => setDeliveryEstimate(e.target.value)}
            placeholder="Delivery (e.g. 2–4 days)"
            className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
          />
          {itemType === 'physical' ? (
            <input
              type="number"
              min={0}
              disabled={!available}
              value={available ? stockCount : 0}
              onChange={(e) => setStockCount(Number(e.target.value))}
              placeholder="Stock Qty"
              className="h-10 rounded-lg border border-slate-300 px-3 text-sm disabled:bg-slate-100"
            />
          ) : (
            <input
              value={digitalDeliveryNote}
              onChange={(e) => setDigitalDeliveryNote(e.target.value)}
              placeholder="Digital delivery note"
              className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
            />
          )}
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <textarea
            required
            rows={2}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Product description & highlights *"
            className="w-full rounded-lg border border-slate-300 p-3 text-sm md:col-span-2"
          />
          <div className="flex flex-col justify-center gap-1 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
            <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600">
              <Link2 className="h-3.5 w-3.5 text-sky-600" /> Product / Demo / Download Link
            </label>
            <input
              type="url"
              value={productUrl}
              onChange={(e) => setProductUrl(e.target.value)}
              placeholder="https://... (optional)"
              className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
            />
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <textarea
            rows={3}
            value={deliverablesText}
            onChange={(e) => setDeliverablesText(e.target.value)}
            placeholder="Deliverables (one per line)"
            className="rounded-lg border border-slate-300 p-2.5 text-xs"
          />
          <textarea
            rows={3}
            value={variantsText}
            onChange={(e) => setVariantsText(e.target.value)}
            placeholder="Variants (Label:PriceDelta per line)"
            className="rounded-lg border border-slate-300 p-2.5 font-mono text-xs"
          />
          <textarea
            rows={3}
            value={specsText}
            onChange={(e) => setSpecsText(e.target.value)}
            placeholder="Specs (Key:Value per line)"
            className="rounded-lg border border-slate-300 p-2.5 font-mono text-xs"
          />
        </div>

        {/* Direct Album / Gallery Image Upload */}
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
          <div className="flex flex-wrap items-center gap-3">
            <img
              src={imageUrl}
              alt="Preview"
              referrerPolicy="no-referrer"
              className="h-14 w-20 rounded-lg border border-slate-200 bg-white object-cover"
            />
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-700">
              <Upload className="h-3.5 w-3.5" />
              Upload Cover from Album
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void handleAlbumUpload(e, false)}
              />
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
              <ImageIcon className="h-3.5 w-3.5" />
              + Gallery Photo ({galleryImages.length})
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void handleAlbumUpload(e, true)}
              />
            </label>
            <select
              onChange={(e) => e.target.value && setImageUrl(e.target.value)}
              value=""
              className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
            >
              <option value="">Or pick studio preset…</option>
              {STUDIO_IMAGE_PRESETS.map((p) => (
                <option key={p.label} value={p.url}>
                  {p.label}
                </option>
              ))}
            </select>
            <input
              type="url"
              value={imageUrl.startsWith('data:') ? '' : imageUrl}
              onChange={(e) => e.target.value && setImageUrl(e.target.value)}
              placeholder="Or paste cover image URL (https://...)"
              className="h-9 min-w-[200px] flex-1 rounded-lg border border-slate-300 bg-white px-3 text-xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-700">
            <label className="inline-flex items-center gap-1.5">
              <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
              Featured
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input type="checkbox" checked={bestSeller} onChange={(e) => setBestSeller(e.target.checked)} />
              Best Seller
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
              Show on Website (Live)
            </label>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            {editingId ? 'Save Product Changes' : 'Publish Product'}
          </button>
        </div>
      </form>

      {/* Filter & Quick Control Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `All (${stats.total})` },
              { id: 'available', label: `Available (${stats.liveAvailable})` },
              { id: 'unavailable', label: `Unavailable (${stats.unavailable})` },
              { id: 'hidden', label: `Hidden (${stats.hidden})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search products..."
              className="h-9 w-48 rounded-lg border border-slate-300 pl-8 pr-3 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Products Quick-Manage Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Quick Pricing (Regular / Selling ₹)</th>
                <th className="px-4 py-3">Availability</th>
                <th className="px-4 py-3">Store Visibility</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    No products match the current filter.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const draft = getDraft(p);
                  const isAvailable = p.stockCount !== 0;
                  const isSaved = savedRowId === p.id;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.imageUrl}
                            alt={p.title}
                            referrerPolicy="no-referrer"
                            className="h-11 w-14 shrink-0 rounded-md bg-slate-100 object-cover"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900">{p.title}</p>
                            <p className="text-[11px] text-slate-500">
                              {p.category} · <span className="capitalize">{p.itemType}</span>
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <input
                            type="number"
                            min={1}
                            title="Regular Price (MRP ₹)"
                            value={draft.regular}
                            onChange={(e) =>
                              setPriceDrafts((prev) => ({
                                ...prev,
                                [p.id]: { ...draft, regular: e.target.value },
                              }))
                            }
                            className="h-8 w-20 rounded border border-slate-300 px-2 font-mono text-[11px] text-slate-500"
                          />
                          <input
                            type="number"
                            min={1}
                            title="Selling Price (₹)"
                            value={draft.selling}
                            onChange={(e) =>
                              setPriceDrafts((prev) => ({
                                ...prev,
                                [p.id]: { ...draft, selling: e.target.value },
                              }))
                            }
                            className="h-8 w-22 rounded border border-sky-300 bg-sky-50/40 px-2 font-mono text-[11px] font-bold text-slate-900"
                          />
                          {p.itemType === 'physical' && (
                            <input
                              type="number"
                              min={0}
                              title="Stock Quantity"
                              value={draft.stock}
                              onChange={(e) =>
                                setPriceDrafts((prev) => ({
                                  ...prev,
                                  [p.id]: { ...draft, stock: e.target.value },
                                }))
                              }
                              className="h-8 w-16 rounded border border-slate-300 px-2 font-mono text-[11px]"
                            />
                          )}
                          <button
                            type="button"
                            onClick={() => void saveQuickRow(p)}
                            className={`inline-flex h-8 items-center gap-1 rounded px-2.5 text-[11px] font-bold transition-colors ${
                              isSaved
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-900 text-white hover:bg-sky-700'
                            }`}
                          >
                            {isSaved ? <Check className="h-3 w-3" /> : null}
                            {isSaved ? 'Saved' : 'Save'}
                          </button>
                          {Number(draft.regular) > Number(draft.selling) &&
                            Number(draft.regular) > 0 && (
                              <span className="font-mono text-[10px] font-bold text-emerald-700 tabular-nums">
                                -
                                {Math.round(
                                  ((Number(draft.regular) - Number(draft.selling)) /
                                    Number(draft.regular)) *
                                    100
                                )}
                                %
                              </span>
                            )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() =>
                            void quickUpdateProductControls(
                              p.id,
                              {
                                stockCount: isAvailable ? 0 : p.itemType === 'physical' ? 20 : -1,
                              },
                              p
                            )
                          }
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                            isAvailable
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                              : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                          }`}
                        >
                          <span
                            className={`h-2 w-2 rounded-full ${
                              isAvailable ? 'bg-emerald-500' : 'bg-amber-500'
                            }`}
                          />
                          {isAvailable
                            ? p.itemType === 'physical'
                              ? `Available (${p.stockCount})`
                              : 'Available'
                            : 'Unavailable'}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void toggleAdminProductActive(p.id, !p.active, p)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                              p.active
                                ? 'border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100'
                                : 'border-slate-200 bg-slate-100 text-slate-500 hover:bg-slate-200'
                            }`}
                          >
                            {p.active ? (
                              <>
                                <Eye className="h-3.5 w-3.5" /> Live
                              </>
                            ) : (
                              <>
                                <EyeOff className="h-3.5 w-3.5" /> Hidden
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            title={p.featured ? 'Remove from Home Featured' : 'Mark as Featured on Home'}
                            onClick={() =>
                              void quickUpdateProductControls(p.id, { featured: !p.featured }, p)
                            }
                            className={`rounded-lg border p-1.5 transition-colors ${
                              p.featured
                                ? 'border-amber-300 bg-amber-50 text-amber-600'
                                : 'border-slate-200 text-slate-400 hover:text-slate-700'
                            }`}
                          >
                            <Star className={`h-3.5 w-3.5 ${p.featured ? 'fill-amber-400' : ''}`} />
                          </button>
                          <button
                            type="button"
                            title={p.bestSeller ? 'Unmark Popular / Best Seller' : 'Mark as Popular / Best Seller'}
                            onClick={() =>
                              void quickUpdateProductControls(p.id, { bestSeller: !p.bestSeller }, p)
                            }
                            className={`rounded-lg border p-1.5 transition-colors ${
                              p.bestSeller
                                ? 'border-rose-300 bg-rose-50 text-rose-600'
                                : 'border-slate-200 text-slate-400 hover:text-slate-700'
                            }`}
                          >
                            <Flame className={`h-3.5 w-3.5 ${p.bestSeller ? 'fill-rose-500' : ''}`} />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => startEdit(p)}
                          className="mr-1.5 inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 text-slate-700 hover:bg-slate-100"
                        >
                          <Edit3 className="h-3.5 w-3.5" /> Edit
                        </button>
                        {confirmDeleteId === p.id ? (
                          <span className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteAdminProduct(p.id);
                                setConfirmDeleteId(null);
                              }}
                              className="rounded bg-rose-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-rose-700"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded border border-slate-200 px-1.5 py-1 text-[11px] text-slate-600"
                            >
                              No
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(p.id)}
                            className="inline-flex items-center rounded border border-rose-200 p-1 text-rose-600 hover:bg-rose-50"
                            aria-label="Delete product"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. CATEGORIES MANAGER (Unlimited Categories + Reorder + Icon + Image + Toggle)
// ============================================================================
export const AdminCategoriesManager: React.FC<{
  categories: RivoCategoryItem[];
  products?: RivoProduct[];
}> = ({ categories, products = [] }) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [group, setGroup] = useState<'digital' | 'service' | 'gaming'>('digital');
  const [icon, setIcon] = useState('Sparkles');
  const [sortOrder, setSortOrder] = useState(categories.length + 1);
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [highlightsText, setHighlightsText] = useState('Verified RIVO quality\nFast INR checkout');
  const [imageUrl, setImageUrl] = useState<string>(STUDIO_IMAGE_PRESETS[1].url);
  const [active, setActive] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const sortedCategories = useMemo(
    () => [...categories].sort((a, b) => a.sortOrder - b.sortOrder),
    [categories]
  );

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setSlug('');
    setGroup('digital');
    setIcon('Sparkles');
    setSortOrder(categories.length + 1);
    setTagline('');
    setDescription('');
    setHighlightsText('Verified RIVO quality\nFast INR checkout');
    setImageUrl(STUDIO_IMAGE_PRESETS[1].url);
    setActive(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setMsg('');
    try {
      const highlights = highlightsText
        .split('\n')
        .map((h) => h.trim())
        .filter(Boolean);
      await saveAdminCategory(
        {
          id: editingId || undefined,
          name: name.trim(),
          slug: slug.trim() || slugify(name),
          group,
          icon,
          tagline: tagline.trim(),
          description: description.trim(),
          imageUrl,
          highlights: highlights.length > 0 ? highlights : ['Verified RIVO quality'],
          active,
          sortOrder: Number(sortOrder) || categories.length + 1,
        },
        Boolean(editingId)
      );
      setMsg(editingId ? `Category "${name.trim()}" updated live.` : `Category "${name.trim()}" published to storefront.`);
      resetForm();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Failed to save category.');
    } finally {
      setBusy(false);
    }
  };

  const moveOrder = async (cat: RivoCategoryItem, dir: -1 | 1) => {
    const idx = sortedCategories.findIndex((c) => c.id === cat.id);
    const targetIdx = idx + dir;
    if (idx < 0 || targetIdx < 0 || targetIdx >= sortedCategories.length) return;
    const swap = sortedCategories[targetIdx];
    const orderA = cat.sortOrder === swap.sortOrder ? idx + 1 : cat.sortOrder;
    const orderB = cat.sortOrder === swap.sortOrder ? targetIdx + 1 : swap.sortOrder;
    await Promise.all([
      reorderAdminCategory(cat, orderB),
      reorderAdminCategory(swap, orderA),
    ]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-950">
            Categories &amp; Dedicated Pages ({categories.length})
          </h2>
          <p className="text-xs text-slate-500">
            Add unlimited categories, customize icons &amp; covers, reorder display sequence, or toggle storefront visibility.
          </p>
        </div>
        <button
          type="button"
          onClick={async () => {
            await seedStarterCategories();
            setMsg('Default categories synced to database.');
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Database className="h-3.5 w-3.5 text-sky-600" />
          Import Starter Categories
        </button>
      </div>

      {msg && (
        <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-2 text-xs font-medium text-sky-900">
          {msg}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 md:grid-cols-4"
      >
        <div className="flex items-center justify-between md:col-span-4">
          <h3 className="font-display text-sm font-bold text-slate-900">
            {editingId ? 'Edit Category' : 'Add New Category'}
          </h3>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-xs font-semibold text-slate-500">
              Cancel Edit
            </button>
          )}
        </div>
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Category Name (e.g. AI Videos, 3D Animation)"
          className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
        />
        <input
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          placeholder="URL Slug (auto if blank)"
          className="h-10 rounded-lg border border-slate-300 px-3 font-mono text-xs"
        />
        <select
          value={group}
          onChange={(e) => setGroup(e.target.value as 'digital' | 'service' | 'gaming')}
          className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm"
        >
          <option value="digital">Digital</option>
          <option value="service">Service</option>
          <option value="gaming">Gaming / Apparel</option>
        </select>
        <div className="grid grid-cols-2 gap-2">
          <select
            value={icon}
            onChange={(e) => setIcon(e.target.value)}
            title="Category Icon"
            className="h-10 rounded-lg border border-slate-300 bg-white px-2 text-xs"
          >
            {CATEGORY_ICON_OPTIONS.map((ic) => (
              <option key={ic} value={ic}>
                Icon: {ic}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={1}
            value={sortOrder}
            onChange={(e) => setSortOrder(Number(e.target.value))}
            title="Display Order"
            placeholder="Order #"
            className="h-10 rounded-lg border border-slate-300 px-2.5 text-xs"
          />
        </div>

        <input
          value={tagline}
          onChange={(e) => setTagline(e.target.value)}
          placeholder="Short tagline"
          className="h-10 rounded-lg border border-slate-300 px-3 text-sm md:col-span-2"
        />
        <input
          type="url"
          value={imageUrl.startsWith('data:') ? '' : imageUrl}
          onChange={(e) => e.target.value && setImageUrl(e.target.value)}
          placeholder="Cover Image URL (or upload →)"
          className="h-10 rounded-lg border border-slate-300 px-3 text-xs"
        />
        <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100">
          <Upload className="h-3.5 w-3.5" /> Upload Cover
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const r = await compressGalleryImage(f);
              setImageUrl(r.dataUrl);
            }}
          />
        </label>

        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Category description displayed on its dedicated page"
          className="rounded-lg border border-slate-300 p-2.5 text-sm md:col-span-2"
        />
        <textarea
          rows={2}
          value={highlightsText}
          onChange={(e) => setHighlightsText(e.target.value)}
          placeholder="Category highlights (one per line)"
          className="rounded-lg border border-slate-300 p-2.5 text-xs"
        />
        <div className="flex flex-col justify-between gap-2">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
            />
            Visible on Storefront
          </label>
          <button
            type="submit"
            disabled={busy}
            className="h-10 rounded-lg bg-sky-600 px-4 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-60"
          >
            {editingId ? 'Save Category' : '+ Add Category'}
          </button>
        </div>
      </form>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {sortedCategories.map((c, idx) => {
          const itemCount = products.filter(
            (p) => p.categorySlug === c.slug || p.category.toLowerCase() === c.name.toLowerCase()
          ).length;
          return (
            <div
              key={c.id}
              className={`flex flex-col justify-between gap-3 rounded-xl border bg-white p-3.5 ${
                c.active ? 'border-slate-200' : 'border-slate-200 opacity-70'
              }`}
            >
              <div className="flex items-center gap-3">
                <img
                  src={c.imageUrl || STUDIO_IMAGE_PRESETS[0].url}
                  alt={c.name}
                  referrerPolicy="no-referrer"
                  className="h-11 w-14 shrink-0 rounded-lg bg-slate-100 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-500">
                      #{c.sortOrder}
                    </span>
                    <p className="truncate font-display text-sm font-bold text-slate-900">{c.name}</p>
                  </div>
                  <p className="truncate font-mono text-[11px] text-sky-700">
                    /{c.slug} · {itemCount} products
                  </p>
                </div>
                <div className="flex flex-col gap-0.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => void moveOrder(c, -1)}
                    title="Move earlier"
                    className="rounded border border-slate-200 p-0.5 text-slate-500 hover:bg-slate-50 disabled:opacity-30"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === sortedCategories.length - 1}
                    onClick={() => void moveOrder(c, 1)}
                    title="Move later"
                    className="rounded border border-slate-200 p-0.5 text-slate-500 hover:bg-slate-50 disabled:opacity-30"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                <button
                  type="button"
                  onClick={() => void toggleAdminCategoryActive(c.id, !c.active, c)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                    c.active
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                      : 'border-slate-200 bg-slate-100 text-slate-500 hover:bg-slate-200'
                  }`}
                >
                  {c.active ? (
                    <>
                      <Eye className="h-3.5 w-3.5" /> Enabled
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3.5 w-3.5" /> Disabled
                    </>
                  )}
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(c.id);
                      setName(c.name);
                      setSlug(c.slug);
                      setGroup(c.group);
                      setIcon(c.icon || 'Sparkles');
                      setSortOrder(c.sortOrder);
                      setTagline(c.tagline);
                      setDescription(c.description);
                      setHighlightsText((c.highlights || []).join('\n'));
                      setImageUrl(c.imageUrl || STUDIO_IMAGE_PRESETS[1].url);
                      setActive(c.active);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="rounded border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Edit
                  </button>
                  {confirmDeleteId === c.id ? (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteAdminCategory(c.id);
                          setConfirmDeleteId(null);
                        }}
                        className="rounded bg-rose-600 px-2 py-1 text-[11px] font-bold text-white"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded border border-slate-200 px-1.5 py-1 text-[11px]"
                      >
                        No
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(c.id)}
                      className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      aria-label={`Delete ${c.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// 3. DEMO WEBSITES MANAGER (Inline Pricing + Available/Hidden Toggle + CRUD)
// ============================================================================
export const AdminDemoWebsitesManager: React.FC<{ demos: DemoWebsiteItem[] }> = ({ demos }) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [niche, setNiche] = useState('');
  const [startingPriceInr, setStartingPriceInr] = useState(2000);
  const [deliveryDays, setDeliveryDays] = useState('2–3 days');
  const [summary, setSummary] = useState('');
  const [highlightsText, setHighlightsText] = useState('');
  const [imageUrl, setImageUrl] = useState<string>(STUDIO_IMAGE_PRESETS[6].url);
  const [savedNote, setSavedNote] = useState('');
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [savedId, setSavedId] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveAdminDemoWebsite(
      {
        id: editingId || undefined,
        title,
        niche,
        startingPriceInr,
        deliveryDays,
        summary,
        highlights: highlightsText.split('\n').filter(Boolean),
        imageUrl,
        active: true,
        sortOrder: editingId ? undefined : demos.length + 1,
      },
      Boolean(editingId)
    );
    setEditingId(null);
    setTitle('');
    setNiche('');
    setStartingPriceInr(2000);
    setSummary('');
    setHighlightsText('');
    setSavedNote('Demo website saved to storefront.');
    setTimeout(() => setSavedNote(''), 2500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-950">Demo Websites Manager</h2>
          <p className="text-xs text-slate-500">
            Edit ₹2,000 / ₹3,000 demo prices inline, toggle Available vs Hidden, or add new templates.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void seedStarterDemoWebsites()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Database className="h-3.5 w-3.5 text-sky-600" />
          Import ₹2,000 / ₹3,000 Demos
        </button>
      </div>

      {savedNote && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
          <Check className="h-4 w-4" /> {savedNote}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 md:grid-cols-4"
      >
        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Demo Website Name *"
          className="h-10 rounded-lg border border-slate-300 px-3 text-sm md:col-span-2"
        />
        <input
          required
          value={niche}
          onChange={(e) => setNiche(e.target.value)}
          placeholder="Niche (e.g. Fashion Store)"
          className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
        />
        <input
          required
          type="number"
          min={1}
          value={startingPriceInr}
          onChange={(e) => setStartingPriceInr(Number(e.target.value))}
          placeholder="Price (₹)"
          className="h-10 rounded-lg border border-slate-300 px-3 font-mono text-sm font-bold"
        />
        <input
          value={deliveryDays}
          onChange={(e) => setDeliveryDays(e.target.value)}
          placeholder="Delivery (e.g. 2–3 days)"
          className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
        />
        <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs font-semibold text-slate-700">
          <Upload className="h-3.5 w-3.5" /> Preview Screenshot
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const r = await compressGalleryImage(f);
              setImageUrl(r.dataUrl);
            }}
          />
        </label>
        <input
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="Short description"
          className="h-10 rounded-lg border border-slate-300 px-3 text-sm md:col-span-2"
        />
        <textarea
          rows={2}
          value={highlightsText}
          onChange={(e) => setHighlightsText(e.target.value)}
          placeholder="Features (one per line)"
          className="rounded-lg border border-slate-300 p-2.5 text-xs md:col-span-3"
        />
        <button
          type="submit"
          className="h-10 self-end rounded-lg bg-sky-600 px-4 text-xs font-bold text-white hover:bg-sky-700"
        >
          {editingId ? 'Save Demo' : '+ Add Demo'}
        </button>
      </form>

      <div className="grid gap-4 md:grid-cols-2">
        {demos.map((d) => {
          const draftPrice = priceDrafts[d.id] ?? String(d.startingPriceInr);
          return (
            <div
              key={d.id}
              className={`flex gap-4 rounded-xl border bg-white p-4 ${
                d.active ? 'border-slate-200' : 'border-slate-200 opacity-75'
              }`}
            >
              <img
                src={d.imageUrl}
                alt={d.title}
                referrerPolicy="no-referrer"
                className="h-20 w-28 shrink-0 rounded-lg bg-slate-100 object-cover"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-sm font-bold text-slate-950">{d.title}</p>
                    <p className="text-xs text-slate-500">{d.niche}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void toggleAdminDemoWebsiteActive(d.id, !d.active)}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-bold ${
                      d.active
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-slate-100 text-slate-500'
                    }`}
                  >
                    {d.active ? 'Available' : 'Hidden'}
                  </button>
                </div>

                {/* Inline Price Control */}
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-slate-500">₹</span>
                  <input
                    type="number"
                    min={1}
                    value={draftPrice}
                    onChange={(e) =>
                      setPriceDrafts((prev) => ({ ...prev, [d.id]: e.target.value }))
                    }
                    className="h-8 w-24 rounded border border-sky-300 bg-sky-50/40 px-2 font-mono text-xs font-bold text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await quickUpdateDemoPrice(d.id, Number(draftPrice) || d.startingPriceInr);
                      setSavedId(d.id);
                      setTimeout(() => setSavedId((c) => (c === d.id ? null : c)), 1500);
                    }}
                    className={`h-8 rounded px-2.5 text-[11px] font-bold text-white ${
                      savedId === d.id ? 'bg-emerald-600' : 'bg-slate-900 hover:bg-sky-700'
                    }`}
                  >
                    {savedId === d.id ? 'Saved' : 'Update ₹'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(d.id);
                      setTitle(d.title);
                      setNiche(d.niche);
                      setStartingPriceInr(d.startingPriceInr);
                      setDeliveryDays(d.deliveryDays);
                      setSummary(d.summary);
                      setHighlightsText(d.highlights.join('\n'));
                      setImageUrl(d.imageUrl);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="h-8 rounded border border-slate-200 px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteAdminDemoWebsite(d.id)}
                    className="h-8 rounded border border-rose-200 px-2 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// 4. SERVICES MANAGER (Edit + Inline Pricing + Available/Hidden Toggle)
// ============================================================================
export const AdminServicesManager: React.FC<{ services: RivoService[] }> = ({ services }) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [categorySlug, setCategorySlug] = useState('website-development');
  const [priceInr, setPriceInr] = useState(4999);
  const [turnaround, setTurnaround] = useState('3–5 days');
  const [summary, setSummary] = useState('');
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [savedId, setSavedId] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategorySlug('website-development');
    setPriceInr(4999);
    setTurnaround('3–5 days');
    setSummary('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveAdminService(
      {
        id: editingId || undefined,
        title,
        categorySlug,
        priceInr,
        turnaround,
        summary,
        deliverables: ['Dedicated RIVO specialist', 'Structured revisions'],
        imageUrl: STUDIO_IMAGE_PRESETS[6].url,
        featured: true,
        active: true,
      },
      Boolean(editingId)
    );
    resetForm();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-950">
            Creative Services Manager
          </h2>
          <p className="text-xs text-slate-500">
            Toggle service availability, update pricing inline, or add new creative service packages.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void seedStarterServices()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Database className="h-3.5 w-3.5 text-sky-600" />
          Import Starter Services
        </button>
      </div>

      <form
        onSubmit={handleSave}
        className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 md:grid-cols-4"
      >
        <div className="flex items-center justify-between md:col-span-4">
          <h3 className="font-display text-sm font-bold text-slate-900">
            {editingId ? 'Edit Service' : 'Add New Service'}
          </h3>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-xs font-semibold text-slate-500">
              Cancel Edit
            </button>
          )}
        </div>
        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Service Title *"
          className="h-10 rounded-lg border border-slate-300 px-3 text-sm md:col-span-2"
        />
        <input
          required
          type="number"
          min={1}
          value={priceInr}
          onChange={(e) => setPriceInr(Number(e.target.value))}
          placeholder="Starting Price (₹)"
          className="h-10 rounded-lg border border-slate-300 px-3 font-mono text-sm"
        />
        <input
          value={turnaround}
          onChange={(e) => setTurnaround(e.target.value)}
          placeholder="Turnaround"
          className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
        />
        <input
          value={categorySlug}
          onChange={(e) => setCategorySlug(e.target.value)}
          placeholder="Category slug"
          className="h-10 rounded-lg border border-slate-300 px-3 font-mono text-xs"
        />
        <input
          required
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="Service summary"
          className="h-10 rounded-lg border border-slate-300 px-3 text-sm md:col-span-2"
        />
        <button
          type="submit"
          className="h-10 rounded-lg bg-sky-600 px-4 text-xs font-bold text-white hover:bg-sky-700"
        >
          {editingId ? 'Save Service' : '+ Add Service'}
        </button>
      </form>

      <div className="grid gap-3 md:grid-cols-2">
        {services.map((s) => {
          const draftPrice = priceDrafts[s.id] ?? String(s.priceInr);
          return (
            <div
              key={s.id}
              className={`space-y-3 rounded-xl border bg-white p-4 ${
                s.active ? 'border-slate-200' : 'border-slate-200 opacity-75'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-display text-sm font-bold text-slate-950">{s.title}</p>
                  <p className="text-xs text-slate-500">
                    {formatInr(s.priceInr)} · {s.turnaround}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void toggleAdminServiceActive(s.id, !s.active)}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                    s.active
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-slate-100 text-slate-500'
                  }`}
                >
                  {s.active ? 'Available' : 'Hidden'}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5">
                <span className="text-[11px] font-semibold text-slate-500">₹</span>
                <input
                  type="number"
                  min={1}
                  value={draftPrice}
                  onChange={(e) =>
                    setPriceDrafts((prev) => ({ ...prev, [s.id]: e.target.value }))
                  }
                  className="h-8 w-24 rounded border border-sky-300 bg-sky-50/40 px-2 font-mono text-xs font-bold text-slate-900"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await quickUpdateServicePrice(s.id, Number(draftPrice) || s.priceInr);
                    setSavedId(s.id);
                    setTimeout(() => setSavedId((c) => (c === s.id ? null : c)), 1500);
                  }}
                  className={`h-8 rounded px-2.5 text-[11px] font-bold text-white ${
                    savedId === s.id ? 'bg-emerald-600' : 'bg-slate-900 hover:bg-sky-700'
                  }`}
                >
                  {savedId === s.id ? 'Saved' : 'Update ₹'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(s.id);
                    setTitle(s.title);
                    setCategorySlug(s.categorySlug);
                    setPriceInr(s.priceInr);
                    setTurnaround(s.turnaround);
                    setSummary(s.summary);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="h-8 rounded border border-slate-200 px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => void deleteAdminService(s.id)}
                  className="h-8 rounded border border-rose-200 px-2.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                >
                  Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
