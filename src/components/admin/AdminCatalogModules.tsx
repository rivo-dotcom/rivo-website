import React, { useState } from 'react';
import {
  Check,
  Database,
  Edit3,
  Image as ImageIcon,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { STUDIO_IMAGE_PRESETS } from '../../data/defaultCatalog';
import {
  deleteAdminCategory,
  deleteAdminDemoWebsite,
  deleteAdminProduct,
  deleteAdminService,
  saveAdminCategory,
  saveAdminDemoWebsite,
  saveAdminProduct,
  saveAdminService,
  seedStarterCatalog,
  seedStarterCategories,
  seedStarterDemoWebsites,
  seedStarterServices,
  slugify,
  toggleAdminProductActive,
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

// ============================================================================
// 1. PRODUCTS MANAGER (Full CRUD + Album Upload + Discount + Stock + Specs)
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
  const [stockCount, setStockCount] = useState(20);
  const [deliveryEstimate, setDeliveryEstimate] = useState('2–4 days');
  const [digitalDeliveryNote, setDigitalDeliveryNote] = useState('');
  const [summary, setSummary] = useState('');
  const [deliverablesText, setDeliverablesText] = useState('');
  const [variantsText, setVariantsText] = useState('Standard:0');
  const [specsText, setSpecsText] = useState('');
  const [imageUrl, setImageUrl] = useState<string>(STUDIO_IMAGE_PRESETS[0].url);
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [featured, setFeatured] = useState(true);
  const [bestSeller, setBestSeller] = useState(false);
  const [active, setActive] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategoryName(categories[0]?.name || 'Gaming Equipment');
    setItemType('digital');
    setRegularPriceInr(2999);
    setPriceInr(1999);
    setStockCount(20);
    setDeliveryEstimate('2–4 days');
    setDigitalDeliveryNote('');
    setSummary('');
    setDeliverablesText('');
    setVariantsText('Standard:0');
    setSpecsText('');
    setImageUrl(STUDIO_IMAGE_PRESETS[0].url);
    setGalleryImages([]);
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
    setStockCount(p.stockCount < 0 ? 20 : p.stockCount);
    setDeliveryEstimate(p.deliveryEstimate);
    setDigitalDeliveryNote(p.digitalDeliveryNote || '');
    setSummary(p.summary);
    setDeliverablesText(p.deliverables.join('\n'));
    setVariantsText(p.variants.map((v) => `${v.label}:${v.priceDeltaInr}`).join('\n'));
    setSpecsText((p.specifications || []).map((s) => `${s.label}:${s.value}`).join('\n'));
    setImageUrl(p.imageUrl);
    setGalleryImages(p.galleryImages || []);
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
      const matchedCat = categories.find((c) => c.name === categoryName);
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
          stockCount: itemType === 'physical' ? stockCount : -1,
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-950">Products &amp; Inventory</h2>
          <p className="text-xs text-slate-500">
            Add unlimited products with direct album photo upload, regular/sale pricing, stock &amp; variations.
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await seedStarterCatalog();
            setMsg('Starter catalog imported into Firestore.');
            setBusy(false);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Database className="h-3.5 w-3.5 text-sky-600" />
          Import Starter Products
        </button>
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
            onChange={(e) => setCategoryName(e.target.value)}
            className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <select
            value={itemType}
            onChange={(e) => setItemType(e.target.value as ItemType)}
            className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
          >
            <option value="digital">Digital Product</option>
            <option value="service">Creative Service</option>
            <option value="physical">Physical Gaming Gear</option>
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
              value={stockCount}
              onChange={(e) => setStockCount(Number(e.target.value))}
              placeholder="Stock Qty"
              className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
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

        <textarea
          required
          rows={2}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="Product description & highlights *"
          className="w-full rounded-lg border border-slate-300 p-3 text-sm"
        />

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
              Published Live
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

      {/* Products Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Stock / Type</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={p.imageUrl}
                        alt={p.title}
                        referrerPolicy="no-referrer"
                        className="h-10 w-14 shrink-0 rounded-md object-cover bg-slate-100"
                      />
                      <span className="font-semibold text-slate-900">{p.title}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{p.category}</td>
                  <td className="px-4 py-3 font-mono font-bold text-slate-900 tabular-nums">
                    {formatInr(p.priceInr)}
                  </td>
                  <td className="px-4 py-3 text-slate-600 capitalize">
                    {p.itemType === 'physical' ? `${p.stockCount} units` : p.itemType}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => void toggleAdminProductActive(p.id, !p.active)}
                      className={`font-semibold ${p.active ? 'text-emerald-700' : 'text-slate-400'}`}
                    >
                      {p.active ? 'Live' : 'Draft'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => startEdit(p)}
                      className="mr-2 inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 text-slate-700 hover:bg-slate-100"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteAdminProduct(p.id)}
                      className="inline-flex items-center rounded border border-rose-200 p-1 text-rose-600 hover:bg-rose-50"
                      aria-label="Delete product"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. CATEGORIES MANAGER (Unlimited Dynamic Categories)
// ============================================================================
export const AdminCategoriesManager: React.FC<{ categories: RivoCategoryItem[] }> = ({
  categories,
}) => {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [group, setGroup] = useState<'digital' | 'service' | 'gaming'>('digital');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState<string>(STUDIO_IMAGE_PRESETS[1].url);
  const [busy, setBusy] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveAdminCategory(
        {
          name,
          slug: slug || slugify(name),
          group,
          tagline,
          description,
          imageUrl,
          highlights: ['Verified RIVO quality', 'Fast INR checkout'],
          active: true,
          sortOrder: categories.length + 1,
        },
        false
      );
      setName('');
      setSlug('');
      setTagline('');
      setDescription('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-950">Dynamic Categories</h2>
          <p className="text-xs text-slate-500">
            Every category automatically gets its own live storefront URL and navigation link.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void seedStarterCategories()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Database className="h-3.5 w-3.5 text-sky-600" />
          Import Default 11 Categories
        </button>
      </div>

      <form
        onSubmit={handleSave}
        className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 md:grid-cols-3"
      >
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Category Name (e.g. AI Agents)"
          className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
        />
        <input
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          placeholder="URL Slug (auto-generated if blank)"
          className="h-10 rounded-lg border border-slate-300 px-3 font-mono text-xs"
        />
        <select
          value={group}
          onChange={(e) => setGroup(e.target.value as 'digital' | 'service' | 'gaming')}
          className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
        >
          <option value="digital">Digital</option>
          <option value="service">Service</option>
          <option value="gaming">Gaming</option>
        </select>
        <input
          value={tagline}
          onChange={(e) => setTagline(e.target.value)}
          placeholder="Short tagline"
          className="h-10 rounded-lg border border-slate-300 px-3 text-sm md:col-span-2"
        />
        <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs font-semibold text-slate-700">
          <Upload className="h-3.5 w-3.5" /> Category Photo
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
        <button
          type="submit"
          disabled={busy}
          className="h-10 self-end rounded-lg bg-sky-600 px-4 text-xs font-bold text-white hover:bg-sky-700"
        >
          + Add Category
        </button>
      </form>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((c) => (
          <div
            key={c.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5"
          >
            <div className="flex min-w-0 items-center gap-3">
              <img
                src={c.imageUrl}
                alt={c.name}
                referrerPolicy="no-referrer"
                className="h-11 w-14 shrink-0 rounded-lg object-cover bg-slate-100"
              />
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold text-slate-900">{c.name}</p>
                <p className="truncate font-mono text-[11px] text-sky-700">/{c.slug}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void deleteAdminCategory(c.id)}
              className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              aria-label={`Delete ${c.name}`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// 3. DEMO WEBSITES MANAGER (₹2,000 / ₹3,000 editable anytime + album upload)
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
            Edit ₹2,000 standard and ₹3,000 flagship demo website listings &amp; prices anytime.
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
        {demos.map((d) => (
          <div
            key={d.id}
            className="flex gap-4 rounded-xl border border-slate-200 bg-white p-4"
          >
            <img
              src={d.imageUrl}
              alt={d.title}
              referrerPolicy="no-referrer"
              className="h-20 w-28 shrink-0 rounded-lg object-cover bg-slate-100"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-display text-sm font-bold text-slate-950">{d.title}</p>
                  <p className="text-xs text-slate-500">{d.niche}</p>
                </div>
                <span className="font-mono text-sm font-bold text-sky-700 tabular-nums">
                  {formatInr(d.startingPriceInr)}
                </span>
              </div>
              <div className="mt-3 flex gap-2">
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
                  }}
                  className="rounded border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Edit Price / Details
                </button>
                <button
                  type="button"
                  onClick={() => void deleteAdminDemoWebsite(d.id)}
                  className="rounded border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// 4. SERVICES MANAGER
// ============================================================================
export const AdminServicesManager: React.FC<{ services: RivoService[] }> = ({ services }) => {
  const [title, setTitle] = useState('');
  const [categorySlug, setCategorySlug] = useState('website-development');
  const [priceInr, setPriceInr] = useState(4999);
  const [turnaround, setTurnaround] = useState('3–5 days');
  const [summary, setSummary] = useState('');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveAdminService(
      {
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
      false
    );
    setTitle('');
    setSummary('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold text-slate-950">Creative Services Manager</h2>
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
        onSubmit={handleAdd}
        className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 md:grid-cols-4"
      >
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
          + Add Service
        </button>
      </form>

      <div className="grid gap-3 md:grid-cols-2">
        {services.map((s) => (
          <div
            key={s.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4"
          >
            <div>
              <p className="font-display text-sm font-bold text-slate-950">{s.title}</p>
              <p className="text-xs text-slate-500">
                {formatInr(s.priceInr)} · {s.turnaround}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void deleteAdminService(s.id)}
              className="rounded border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-600"
            >
              Delete
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
