import React, { useState } from 'react';
import {
  Edit3,
  IndianRupee,
  Layers,
  Package,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { STUDIO_IMAGE_PRESETS } from '../../data/defaultCatalog';
import {
  deleteAdminCategory,
  deleteAdminPlan,
  deleteAdminProduct,
  quickUpdatePlanControls,
  quickUpdateProductControls,
  saveAdminCategory,
  saveAdminPlan,
  saveAdminProduct,
  slugify,
} from '../../lib/firebase';
import { compressGalleryImage } from '../../lib/imageUpload';
import {
  ItemType,
  PLAN_TIERS,
  PlanTier,
  RivoCategoryItem,
  RivoPlan,
  RivoProduct,
} from '../../types/rivo';

export type AdminQuickAction =
  | { kind: 'add-category' }
  | { kind: 'edit-category'; category: RivoCategoryItem }
  | { kind: 'add-product'; categorySlug?: string; categoryName?: string }
  | { kind: 'edit-product'; product: RivoProduct }
  | { kind: 'quick-price-product'; product: RivoProduct }
  | { kind: 'add-plan'; categorySlug: string; categoryName: string }
  | { kind: 'edit-plan'; plan: RivoPlan }
  | { kind: 'quick-price-plan'; plan: RivoPlan };

interface AdminCategoryQuickBarProps {
  category: RivoCategoryItem;
  onAction: (action: AdminQuickAction) => void;
  onOpenAdmin: () => void;
}

export const AdminCategoryQuickBar: React.FC<AdminCategoryQuickBarProps> = ({
  category,
  onAction,
  onOpenAdmin,
}) => {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-sky-200 bg-sky-50/80 px-4 py-2.5 text-xs">
      <div className="flex items-center gap-2 font-bold text-slate-900">
        <ShieldCheck className="h-4 w-4 text-sky-600" />
        <span>Admin Quick Manage</span>
        <span className="hidden text-slate-500 sm:inline">· {category.name}</span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onAction({ kind: 'edit-category', category })}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold text-slate-800 hover:border-sky-500 hover:text-sky-700"
        >
          <Edit3 className="h-3.5 w-3.5" /> Edit Category
        </button>
        <button
          type="button"
          onClick={() =>
            onAction({
              kind: 'add-product',
              categorySlug: category.slug,
              categoryName: category.name,
            })
          }
          className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 font-semibold text-white hover:bg-sky-700"
        >
          <Package className="h-3.5 w-3.5" /> + Quick Add Product
        </button>
        <button
          type="button"
          onClick={() =>
            onAction({
              kind: 'add-plan',
              categorySlug: category.slug,
              categoryName: category.name,
            })
          }
          className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1.5 font-semibold text-white hover:bg-sky-700"
        >
          <Layers className="h-3.5 w-3.5" /> + Quick Add Plan
        </button>
        <button
          type="button"
          onClick={onOpenAdmin}
          className="inline-flex items-center gap-1 rounded-lg border border-sky-300 bg-white px-2.5 py-1.5 font-semibold text-sky-700 hover:bg-sky-100"
        >
          Full Dashboard
        </button>
      </div>
    </div>
  );
};

interface AdminQuickModalProps {
  action: AdminQuickAction | null;
  categories: RivoCategoryItem[];
  onClose: () => void;
}

export const AdminQuickModal: React.FC<AdminQuickModalProps> = ({
  action,
  categories,
  onClose,
}) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Category state
  const [catName, setCatName] = useState(
    action?.kind === 'edit-category' ? action.category.name : ''
  );
  const [catSlug, setCatSlug] = useState(
    action?.kind === 'edit-category' ? action.category.slug : ''
  );
  const [catGroup, setCatGroup] = useState<'digital' | 'service' | 'gaming'>(
    action?.kind === 'edit-category' ? action.category.group : 'digital'
  );
  const [catTagline, setCatTagline] = useState(
    action?.kind === 'edit-category' ? action.category.tagline : ''
  );
  const [catDesc, setCatDesc] = useState(
    action?.kind === 'edit-category' ? action.category.description : ''
  );
  const [catImg, setCatImg] = useState(
    action?.kind === 'edit-category' ? action.category.imageUrl : STUDIO_IMAGE_PRESETS[0].url
  );
  const [catOrder, setCatOrder] = useState(
    action?.kind === 'edit-category' ? action.category.sortOrder : categories.length + 1
  );
  const [catActive, setCatActive] = useState(
    action?.kind === 'edit-category' ? action.category.active : true
  );

  // Product state
  const [prodTitle, setProdTitle] = useState(
    action?.kind === 'edit-product' ? action.product.title : ''
  );
  const [prodCatName, setProdCatName] = useState(
    action?.kind === 'edit-product'
      ? action.product.category
      : action?.kind === 'add-product' && action.categoryName
        ? action.categoryName
        : categories[0]?.name || 'Website Development'
  );
  const [prodType, setProdType] = useState<ItemType>(
    action?.kind === 'edit-product' ? action.product.itemType : 'digital'
  );
  const [prodRegPrice, setProdRegPrice] = useState(
    action?.kind === 'edit-product'
      ? action.product.regularPriceInr
      : action?.kind === 'quick-price-product'
        ? action.product.regularPriceInr
        : 2499
  );
  const [prodPrice, setProdPrice] = useState(
    action?.kind === 'edit-product'
      ? action.product.priceInr
      : action?.kind === 'quick-price-product'
        ? action.product.priceInr
        : 1499
  );
  const [prodDelivery, setProdDelivery] = useState(
    action?.kind === 'edit-product' ? action.product.deliveryEstimate : '2–4 days'
  );
  const [prodSummary, setProdSummary] = useState(
    action?.kind === 'edit-product' ? action.product.summary : ''
  );
  const [prodDeliverables, setProdDeliverables] = useState(
    action?.kind === 'edit-product' ? action.product.deliverables.join('\n') : ''
  );
  const [prodUrl, setProdUrl] = useState(
    action?.kind === 'edit-product' ? action.product.productUrl || '' : ''
  );
  const [prodImg, setProdImg] = useState(
    action?.kind === 'edit-product' ? action.product.imageUrl : STUDIO_IMAGE_PRESETS[0].url
  );
  const [prodFeatured, setProdFeatured] = useState(
    action?.kind === 'edit-product' ? action.product.featured : false
  );
  const [prodBestSeller, setProdBestSeller] = useState(
    action?.kind === 'edit-product' ? action.product.bestSeller : false
  );
  const [prodActive, setProdActive] = useState(
    action?.kind === 'edit-product' ? action.product.active : true
  );

  // Plan state
  const [planCatSlug, setPlanCatSlug] = useState(
    action?.kind === 'edit-plan'
      ? action.plan.categorySlug
      : action?.kind === 'add-plan'
        ? action.categorySlug
        : categories[0]?.slug || 'faceless-videos'
  );
  const [planTier, setPlanTier] = useState<PlanTier>(
    action?.kind === 'edit-plan' ? action.plan.tier : 'Standard'
  );
  const [planName, setPlanName] = useState(
    action?.kind === 'edit-plan' ? action.plan.name : ''
  );
  const [planRegPrice, setPlanRegPrice] = useState(
    action?.kind === 'edit-plan'
      ? action.plan.regularPriceInr
      : action?.kind === 'quick-price-plan'
        ? action.plan.regularPriceInr
        : 2999
  );
  const [planPrice, setPlanPrice] = useState(
    action?.kind === 'edit-plan'
      ? action.plan.priceInr
      : action?.kind === 'quick-price-plan'
        ? action.plan.priceInr
        : 1999
  );
  const [planBilling, setPlanBilling] = useState(
    action?.kind === 'edit-plan' ? action.plan.billingCycle : 'Per Month'
  );
  const [planDesc, setPlanDesc] = useState(
    action?.kind === 'edit-plan' ? action.plan.description : ''
  );
  const [planFeaturesText, setPlanFeaturesText] = useState(
    action?.kind === 'edit-plan' ? action.plan.features.join('\n') : ''
  );
  const [planPopular, setPlanPopular] = useState(
    action?.kind === 'edit-plan' ? action.plan.popular : false
  );
  const [planActive, setPlanActive] = useState(
    action?.kind === 'edit-plan' ? action.plan.active : true
  );

  if (!action) return null;

  const handleUploadImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (url: string) => void
  ) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setBusy(true);
    try {
      const res = await compressGalleryImage(f);
      setter(res.dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (action.kind === 'add-category' || action.kind === 'edit-category') {
        await saveAdminCategory(
          {
            id: action.kind === 'edit-category' ? action.category.id : undefined,
            name: catName.trim(),
            slug: catSlug.trim() || slugify(catName),
            group: catGroup,
            tagline: catTagline.trim(),
            description: catDesc.trim(),
            imageUrl: catImg,
            icon: action.kind === 'edit-category' ? action.category.icon : 'Sparkles',
            highlights:
              action.kind === 'edit-category' && action.category.highlights.length > 0
                ? action.category.highlights
                : ['Verified RIVO quality', 'Fast INR checkout'],
            active: catActive,
            sortOrder: Number(catOrder) || 1,
          },
          action.kind === 'edit-category'
        );
      } else if (action.kind === 'add-product' || action.kind === 'edit-product') {
        const matchedCat = categories.find((c) => c.name === prodCatName);
        await saveAdminProduct(
          {
            id: action.kind === 'edit-product' ? action.product.id : undefined,
            title: prodTitle.trim(),
            category: prodCatName,
            categorySlug: matchedCat?.slug || slugify(prodCatName),
            itemType: prodType,
            regularPriceInr: Number(prodRegPrice) || Number(prodPrice) || 1,
            priceInr: Number(prodPrice) || 1,
            deliveryEstimate: prodDelivery.trim() || '2–4 days',
            summary: prodSummary.trim() || prodTitle.trim(),
            deliverables: prodDeliverables
              .split('\n')
              .map((d) => d.trim())
              .filter(Boolean),
            specifications:
              action.kind === 'edit-product' ? action.product.specifications : [],
            variants:
              action.kind === 'edit-product'
                ? action.product.variants
                : [{ label: 'Standard', priceDeltaInr: 0 }],
            imageUrl: prodImg,
            galleryImages:
              action.kind === 'edit-product' ? action.product.galleryImages : [prodImg],
            visualKey: action.kind === 'edit-product' ? action.product.visualKey || '' : '',
            productUrl: prodUrl.trim(),
            stockCount:
              action.kind === 'edit-product'
                ? action.product.stockCount
                : prodType === 'physical'
                  ? 20
                  : -1,
            digitalDeliveryNote:
              action.kind === 'edit-product' ? action.product.digitalDeliveryNote || '' : '',
            featured: prodFeatured,
            bestSeller: prodBestSeller,
            active: prodActive,
          },
          action.kind === 'edit-product'
        );
      } else if (action.kind === 'quick-price-product') {
        await quickUpdateProductControls(
          action.product.id,
          {
            priceInr: Math.max(1, Number(prodPrice) || action.product.priceInr),
            regularPriceInr: Math.max(
              Number(prodPrice) || 1,
              Number(prodRegPrice) || action.product.regularPriceInr
            ),
          },
          action.product
        );
      } else if (action.kind === 'add-plan' || action.kind === 'edit-plan') {
        const cat = categories.find((c) => c.slug === planCatSlug);
        await saveAdminPlan(
          {
            id: action.kind === 'edit-plan' ? action.plan.id : undefined,
            categorySlug: planCatSlug,
            categoryName: cat?.name || planCatSlug,
            name: planName.trim(),
            tier: planTier,
            regularPriceInr: Number(planRegPrice) || Number(planPrice) || 1,
            priceInr: Number(planPrice) || 1,
            billingCycle: planBilling.trim() || 'One-Time',
            description: planDesc.trim(),
            features: planFeaturesText
              .split('\n')
              .map((f) => f.trim())
              .filter(Boolean),
            popular: planPopular,
            active: planActive,
            sortOrder: action.kind === 'edit-plan' ? action.plan.sortOrder : 10,
          },
          action.kind === 'edit-plan'
        );
      } else if (action.kind === 'quick-price-plan') {
        await quickUpdatePlanControls(
          action.plan.id,
          {
            priceInr: Math.max(1, Number(planPrice) || action.plan.priceInr),
            regularPriceInr: Math.max(
              Number(planPrice) || 1,
              Number(planRegPrice) || action.plan.regularPriceInr
            ),
          },
          action.plan
        );
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    try {
      if (action.kind === 'edit-category') {
        await deleteAdminCategory(action.category.id);
      } else if (action.kind === 'edit-product') {
        await deleteAdminProduct(action.product.id);
      } else if (action.kind === 'edit-plan') {
        await deleteAdminPlan(action.plan.id);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusy(false);
    }
  };

  const heading =
    action.kind === 'add-category'
      ? 'Quick Add Category'
      : action.kind === 'edit-category'
        ? `Quick Edit: ${action.category.name}`
        : action.kind === 'add-product'
          ? 'Quick Add Product'
          : action.kind === 'edit-product'
            ? `Quick Edit Product`
            : action.kind === 'quick-price-product'
              ? `Quick Change Price: ${action.product.title}`
              : action.kind === 'add-plan'
                ? `Quick Add Plan (${action.categoryName})`
                : action.kind === 'edit-plan'
                  ? `Quick Edit Plan`
                  : `Quick Change Plan Price: ${action.plan.name}`;

  const canDelete =
    action.kind === 'edit-category' ||
    action.kind === 'edit-product' ||
    action.kind === 'edit-plan';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-sky-600" />
            <h3 className="font-display text-base font-bold text-slate-950">{heading}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-xs">
          {/* CATEGORY FORM */}
          {(action.kind === 'add-category' || action.kind === 'edit-category') && (
            <>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <input
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="Category Name *"
                  className="h-9 rounded-lg border border-slate-300 px-3 text-sm"
                />
                <input
                  value={catSlug}
                  onChange={(e) => setCatSlug(e.target.value)}
                  placeholder="Slug (auto if blank)"
                  className="h-9 rounded-lg border border-slate-300 px-3 font-mono text-xs"
                />
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <select
                  value={catGroup}
                  onChange={(e) => setCatGroup(e.target.value as 'digital' | 'service' | 'gaming')}
                  className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs"
                >
                  <option value="digital">Digital</option>
                  <option value="service">Service</option>
                  <option value="gaming">Gaming / Apparel</option>
                </select>
                <input
                  type="number"
                  min={1}
                  value={catOrder}
                  onChange={(e) => setCatOrder(Number(e.target.value))}
                  placeholder="Order #"
                  className="h-9 rounded-lg border border-slate-300 px-3 text-xs"
                />
              </div>
              <input
                value={catTagline}
                onChange={(e) => setCatTagline(e.target.value)}
                placeholder="Tagline"
                className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs"
              />
              <textarea
                rows={2}
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                placeholder="Category description"
                className="w-full rounded-lg border border-slate-300 p-2.5 text-xs"
              />
              <div className="flex items-center gap-2">
                <input
                  type="url"
                  value={catImg.startsWith('data:') ? '' : catImg}
                  onChange={(e) => e.target.value && setCatImg(e.target.value)}
                  placeholder="Cover image URL"
                  className="h-9 flex-1 rounded-lg border border-slate-300 px-3 text-xs"
                />
                <label className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-3 font-semibold text-slate-700">
                  <Upload className="h-3.5 w-3.5" /> Upload
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => void handleUploadImage(e, setCatImg)}
                  />
                </label>
              </div>
              <label className="inline-flex items-center gap-2 font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={catActive}
                  onChange={(e) => setCatActive(e.target.checked)}
                />
                Visible on Website
              </label>
            </>
          )}

          {/* PRODUCT FULL FORM */}
          {(action.kind === 'add-product' || action.kind === 'edit-product') && (
            <>
              <input
                required
                value={prodTitle}
                onChange={(e) => setProdTitle(e.target.value)}
                placeholder="Product Title *"
                className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
              <div className="grid gap-2.5 sm:grid-cols-2">
                <select
                  value={prodCatName}
                  onChange={(e) => setProdCatName(e.target.value)}
                  className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={prodType}
                  onChange={(e) => setProdType(e.target.value as ItemType)}
                  className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
                >
                  <option value="digital">Digital Product</option>
                  <option value="service">Creative Service</option>
                  <option value="physical">Physical Product</option>
                </select>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-3">
                <input
                  type="number"
                  min={1}
                  value={prodRegPrice}
                  onChange={(e) => setProdRegPrice(Number(e.target.value))}
                  placeholder="Regular ₹"
                  className="h-9 rounded-lg border border-slate-300 px-3 text-xs"
                />
                <input
                  required
                  type="number"
                  min={1}
                  value={prodPrice}
                  onChange={(e) => setProdPrice(Number(e.target.value))}
                  placeholder="Selling ₹ *"
                  className="h-9 rounded-lg border border-sky-300 bg-sky-50/40 px-3 font-bold text-slate-900"
                />
                <input
                  value={prodDelivery}
                  onChange={(e) => setProdDelivery(e.target.value)}
                  placeholder="Delivery"
                  className="h-9 rounded-lg border border-slate-300 px-3 text-xs"
                />
              </div>
              <textarea
                required
                rows={2}
                value={prodSummary}
                onChange={(e) => setProdSummary(e.target.value)}
                placeholder="Product description *"
                className="w-full rounded-lg border border-slate-300 p-2.5 text-xs"
              />
              <textarea
                rows={2}
                value={prodDeliverables}
                onChange={(e) => setProdDeliverables(e.target.value)}
                placeholder="Features / Deliverables (one per line)"
                className="w-full rounded-lg border border-slate-300 p-2.5 text-xs"
              />
              <input
                type="url"
                value={prodUrl}
                onChange={(e) => setProdUrl(e.target.value)}
                placeholder="Product / Demo Link (https://..., optional)"
                className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs"
              />
              <div className="flex items-center gap-2">
                <input
                  type="url"
                  value={prodImg.startsWith('data:') ? '' : prodImg}
                  onChange={(e) => e.target.value && setProdImg(e.target.value)}
                  placeholder="Thumbnail image URL"
                  className="h-9 flex-1 rounded-lg border border-slate-300 px-3 text-xs"
                />
                <label className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-3 font-semibold text-slate-700">
                  <Upload className="h-3.5 w-3.5" /> Photo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => void handleUploadImage(e, setProdImg)}
                  />
                </label>
              </div>
              <div className="flex flex-wrap gap-4 font-semibold text-slate-700">
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={prodFeatured}
                    onChange={(e) => setProdFeatured(e.target.checked)}
                  />
                  Featured
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={prodBestSeller}
                    onChange={(e) => setProdBestSeller(e.target.checked)}
                  />
                  Popular
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={prodActive}
                    onChange={(e) => setProdActive(e.target.checked)}
                  />
                  Live
                </label>
              </div>
            </>
          )}

          {/* QUICK PRICE PRODUCT */}
          {action.kind === 'quick-price-product' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Regular / MRP Price (₹)</label>
                <input
                  type="number"
                  min={1}
                  value={prodRegPrice}
                  onChange={(e) => setProdRegPrice(Number(e.target.value))}
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 font-mono text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Selling Price (₹) *</label>
                <input
                  required
                  type="number"
                  min={1}
                  value={prodPrice}
                  onChange={(e) => setProdPrice(Number(e.target.value))}
                  className="h-10 w-full rounded-lg border border-sky-400 bg-sky-50/40 px-3 font-mono text-sm font-bold"
                />
              </div>
            </div>
          )}

          {/* PLAN FULL FORM */}
          {(action.kind === 'add-plan' || action.kind === 'edit-plan') && (
            <>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <select
                  value={planCatSlug}
                  onChange={(e) => setPlanCatSlug(e.target.value)}
                  className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={planTier}
                  onChange={(e) => setPlanTier(e.target.value as PlanTier)}
                  className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
                >
                  {PLAN_TIERS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <input
                required
                value={planName}
                onChange={(e) => setPlanName(e.target.value)}
                placeholder="Plan Name * (e.g. Growth Pack)"
                className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
              <div className="grid gap-2.5 sm:grid-cols-3">
                <input
                  type="number"
                  min={1}
                  value={planRegPrice}
                  onChange={(e) => setPlanRegPrice(Number(e.target.value))}
                  placeholder="Regular ₹"
                  className="h-9 rounded-lg border border-slate-300 px-3 text-xs"
                />
                <input
                  required
                  type="number"
                  min={1}
                  value={planPrice}
                  onChange={(e) => setPlanPrice(Number(e.target.value))}
                  placeholder="Selling ₹ *"
                  className="h-9 rounded-lg border border-sky-300 bg-sky-50/40 px-3 font-bold"
                />
                <input
                  required
                  value={planBilling}
                  onChange={(e) => setPlanBilling(e.target.value)}
                  placeholder="Duration (e.g. Per Month)"
                  className="h-9 rounded-lg border border-slate-300 px-3 text-xs"
                />
              </div>
              <textarea
                rows={2}
                value={planDesc}
                onChange={(e) => setPlanDesc(e.target.value)}
                placeholder="Plan description"
                className="w-full rounded-lg border border-slate-300 p-2.5 text-xs"
              />
              <textarea
                rows={3}
                value={planFeaturesText}
                onChange={(e) => setPlanFeaturesText(e.target.value)}
                placeholder="Plan features (one per line)"
                className="w-full rounded-lg border border-slate-300 p-2.5 text-xs"
              />
              <div className="flex gap-4 font-semibold text-slate-700">
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={planPopular}
                    onChange={(e) => setPlanPopular(e.target.checked)}
                  />
                  Popular
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={planActive}
                    onChange={(e) => setPlanActive(e.target.checked)}
                  />
                  Active
                </label>
              </div>
            </>
          )}

          {/* QUICK PRICE PLAN */}
          {action.kind === 'quick-price-plan' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Regular / MRP Price (₹)</label>
                <input
                  type="number"
                  min={1}
                  value={planRegPrice}
                  onChange={(e) => setPlanRegPrice(Number(e.target.value))}
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 font-mono text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Selling Price (₹) *</label>
                <input
                  required
                  type="number"
                  min={1}
                  value={planPrice}
                  onChange={(e) => setPlanPrice(Number(e.target.value))}
                  className="h-10 w-full rounded-lg border border-sky-400 bg-sky-50/40 px-3 font-mono text-sm font-bold"
                />
              </div>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <div>
              {canDelete &&
                (confirmDelete ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleDelete()}
                      className="rounded-lg bg-rose-600 px-3 py-1.5 font-bold text-white hover:bg-rose-700"
                    >
                      Confirm Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-slate-600"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-200 px-3.5 py-2 font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 font-bold text-white hover:bg-sky-700 disabled:opacity-60"
              >
                {action.kind.startsWith('quick-price') ? (
                  <IndianRupee className="h-3.5 w-3.5" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                {busy ? 'Saving...' : 'Save Live'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
