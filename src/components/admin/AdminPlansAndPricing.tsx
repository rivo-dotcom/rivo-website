import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Database,
  Edit3,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Layers,
  Percent,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  deleteAdminMediaAsset,
  deleteAdminPlan,
  quickUpdateDemoPrice,
  quickUpdatePlanControls,
  quickUpdateProductControls,
  quickUpdateServicePrice,
  saveAdminMediaAsset,
  saveAdminPlan,
  seedStarterPlans,
} from '../../lib/firebase';
import { compressGalleryImage } from '../../lib/imageUpload';
import {
  DemoWebsiteItem,
  formatInr,
  MediaAsset,
  PLAN_TIERS,
  PlanTier,
  RivoCategoryItem,
  RivoPlan,
  RivoProduct,
  RivoService,
} from '../../types/rivo';

const BILLING_PRESETS = [
  'One-Time',
  'Per Month',
  'Per Quarter',
  'Per Year',
  'Per Video',
  'Per Project',
];

// ============================================================================
// 1. PER-CATEGORY PLAN MANAGER (Independent plans for every category)
// ============================================================================
export const AdminPlansManager: React.FC<{
  plans: RivoPlan[];
  categories: RivoCategoryItem[];
}> = ({ plans, categories }) => {
  const [selectedCatSlug, setSelectedCatSlug] = useState<string>(
    categories[0]?.slug || 'faceless-videos'
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formCategorySlug, setFormCategorySlug] = useState<string>(
    categories[0]?.slug || 'faceless-videos'
  );
  const [name, setName] = useState('');
  const [tier, setTier] = useState<PlanTier>('Basic');
  const [regularPriceInr, setRegularPriceInr] = useState(2499);
  const [priceInr, setPriceInr] = useState(1499);
  const [billingCycle, setBillingCycle] = useState('One-Time');
  const [description, setDescription] = useState('');
  const [features, setFeatures] = useState<string[]>(['']);
  const [popular, setPopular] = useState(false);
  const [active, setActive] = useState(true);
  const [sortOrder, setSortOrder] = useState(1);

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [priceDrafts, setPriceDrafts] = useState<
    Record<string, { regular: string; selling: string }>
  >({});
  const [savedRowId, setSavedRowId] = useState<string | null>(null);

  const activeCategory = useMemo(
    () => categories.find((c) => c.slug === selectedCatSlug) || categories[0],
    [categories, selectedCatSlug]
  );

  const filteredPlans = useMemo(() => {
    const list =
      selectedCatSlug === '__all__'
        ? plans
        : plans.filter((p) => p.categorySlug === selectedCatSlug);
    return [...list].sort((a, b) => a.sortOrder - b.sortOrder);
  }, [plans, selectedCatSlug]);

  const countByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of plans) {
      map[p.categorySlug] = (map[p.categorySlug] || 0) + 1;
    }
    return map;
  }, [plans]);

  const resetForm = (targetSlug?: string) => {
    const catSlug =
      targetSlug ||
      (selectedCatSlug !== '__all__' ? selectedCatSlug : categories[0]?.slug || 'faceless-videos');
    const existingCount = plans.filter((p) => p.categorySlug === catSlug).length;
    setEditingId(null);
    setFormCategorySlug(catSlug);
    setName('');
    setTier('Standard');
    setRegularPriceInr(2999);
    setPriceInr(1999);
    setBillingCycle('One-Time');
    setDescription('');
    setFeatures(['']);
    setPopular(false);
    setActive(true);
    setSortOrder(existingCount + 1);
  };

  const startEdit = (p: RivoPlan) => {
    setEditingId(p.id);
    setFormCategorySlug(p.categorySlug);
    setName(p.name);
    setTier(p.tier);
    setRegularPriceInr(p.regularPriceInr);
    setPriceInr(p.priceInr);
    setBillingCycle(p.billingCycle);
    setDescription(p.description);
    setFeatures(p.features.length > 0 ? [...p.features] : ['']);
    setPopular(p.popular);
    setActive(p.active);
    setSortOrder(p.sortOrder);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setFeedback(null);
    try {
      const cat = categories.find((c) => c.slug === formCategorySlug);
      const cleanFeatures = features.map((f) => f.trim()).filter(Boolean);
      await saveAdminPlan(
        {
          id: editingId || undefined,
          categorySlug: formCategorySlug,
          categoryName: cat?.name || formCategorySlug,
          name: name.trim(),
          tier,
          regularPriceInr,
          priceInr,
          billingCycle: billingCycle.trim() || 'One-Time',
          description: description.trim(),
          features: cleanFeatures,
          popular,
          active,
          sortOrder,
        },
        Boolean(editingId)
      );
      setFeedback({
        type: 'ok',
        text: editingId
          ? `Plan "${name.trim()}" updated for ${cat?.name || formCategorySlug}.`
          : `New plan "${name.trim()}" added to ${cat?.name || formCategorySlug}.`,
      });
      if (selectedCatSlug !== '__all__' && selectedCatSlug !== formCategorySlug) {
        setSelectedCatSlug(formCategorySlug);
      }
      resetForm(formCategorySlug);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not save plan.',
      });
    } finally {
      setBusy(false);
    }
  };

  const movePlanOrder = async (plan: RivoPlan, direction: -1 | 1) => {
    const siblings = plans
      .filter((p) => p.categorySlug === plan.categorySlug)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const idx = siblings.findIndex((p) => p.id === plan.id);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= siblings.length) return;
    const swapTarget = siblings[targetIdx];
    const orderA = plan.sortOrder === swapTarget.sortOrder ? idx + 1 : plan.sortOrder;
    const orderB = plan.sortOrder === swapTarget.sortOrder ? targetIdx + 1 : swapTarget.sortOrder;
    await Promise.all([
      quickUpdatePlanControls(plan.id, { sortOrder: orderB }, plan),
      quickUpdatePlanControls(swapTarget.id, { sortOrder: orderA }, swapTarget),
    ]);
  };

  const getDraft = (p: RivoPlan) =>
    priceDrafts[p.id] ?? {
      regular: String(p.regularPriceInr),
      selling: String(p.priceInr),
    };

  const saveQuickPlanPrice = async (p: RivoPlan) => {
    const d = getDraft(p);
    const nextSelling = Math.max(1, Number(d.selling) || p.priceInr);
    const nextRegular = Math.max(nextSelling, Number(d.regular) || nextSelling);
    await quickUpdatePlanControls(
      p.id,
      { priceInr: nextSelling, regularPriceInr: nextRegular },
      p
    );
    setSavedRowId(p.id);
    setTimeout(() => setSavedRowId((cur) => (cur === p.id ? null : cur)), 1500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-950">
            Independent Category Plans &amp; Subscriptions
          </h2>
          <p className="text-xs text-slate-500">
            Every category has its own completely independent pricing plans (Basic, Standard, Premium, Custom). Editing one category never affects another.
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await seedStarterPlans();
            setFeedback({ type: 'ok', text: 'Starter plans imported to database.' });
            setBusy(false);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Database className="h-3.5 w-3.5 text-sky-600" />
          Import Starter Plans
        </button>
      </div>

      {/* Category Switcher Pills */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5">
        <p className="mb-2 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
          Select Category to Manage Plans
        </p>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCatSlug('__all__')}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              selectedCatSlug === '__all__'
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            All Categories ({plans.length})
          </button>
          {categories.map((cat) => {
            const count = countByCategory[cat.slug] || 0;
            const activeTab = selectedCatSlug === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCatSlug(cat.slug);
                  if (!editingId) {
                    setFormCategorySlug(cat.slug);
                    setSortOrder((countByCategory[cat.slug] || 0) + 1);
                  }
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  activeTab
                    ? 'border-sky-600 bg-sky-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {cat.name}{' '}
                <span className={activeTab ? 'text-sky-100' : 'text-slate-400'}>({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-lg border px-4 py-2.5 text-xs font-medium ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-rose-200 bg-rose-50 text-rose-900'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Create / Edit Plan Form */}
      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              {editingId ? 'Edit Pricing Plan' : 'Add New Plan'}
            </h3>
            <p className="text-[11px] text-slate-500">
              Scoped strictly to the selected category below.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={() => resetForm()}
              className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid gap-3 md:grid-cols-4">
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-600">Category *</label>
            <select
              value={formCategorySlug}
              onChange={(e) => setFormCategorySlug(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-600">Plan Tier *</label>
            <select
              value={tier}
              onChange={(e) => setTier(e.target.value as PlanTier)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
            >
              {PLAN_TIERS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1 md:col-span-2">
            <label className="text-[11px] font-semibold text-slate-600">Plan Name *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Starter 5-Video Pack / Pro Growth Plan"
              className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-600">
              Regular / MRP Price (₹)
            </label>
            <input
              type="number"
              min={1}
              value={regularPriceInr}
              onChange={(e) => setRegularPriceInr(Number(e.target.value))}
              className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-600">
              Selling / Discounted Price (₹) *
            </label>
            <input
              required
              type="number"
              min={1}
              value={priceInr}
              onChange={(e) => setPriceInr(Number(e.target.value))}
              className="h-10 w-full rounded-lg border border-sky-300 bg-sky-50/40 px-3 text-sm font-bold"
            />
          </div>
          <div className="space-y-1 lg:col-span-2">
            <label className="text-[11px] font-semibold text-slate-600">
              Subscription / Billing Duration *
            </label>
            <div className="flex gap-1.5">
              <input
                required
                value={billingCycle}
                onChange={(e) => setBillingCycle(e.target.value)}
                placeholder="e.g. Per Month, One-Time, 15 Videos"
                className="h-10 flex-1 rounded-lg border border-slate-300 px-3 text-sm"
              />
              <select
                value=""
                onChange={(e) => e.target.value && setBillingCycle(e.target.value)}
                className="h-10 rounded-lg border border-slate-300 bg-slate-50 px-2 text-xs"
              >
                <option value="">Presets…</option>
                {BILLING_PRESETS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-600">Display Order</label>
            <input
              type="number"
              min={1}
              value={sortOrder}
              onChange={(e) => setSortOrder(Number(e.target.value))}
              className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-slate-600">Plan Description</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short summary of who this plan is built for and turnaround expectations..."
            className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
          />
        </div>

        {/* Dynamic Feature List Editor */}
        <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">
              Plan Features ({features.filter((f) => f.trim()).length})
            </span>
            <button
              type="button"
              onClick={() => setFeatures((prev) => [...prev, ''])}
              className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-sky-700"
            >
              <Plus className="h-3 w-3" /> Add Feature
            </button>
          </div>
          <div className="space-y-2">
            {features.map((feat, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="w-5 text-center font-mono text-[11px] text-slate-400">
                  {idx + 1}.
                </span>
                <input
                  value={feat}
                  onChange={(e) =>
                    setFeatures((prev) => prev.map((item, i) => (i === idx ? e.target.value : item)))
                  }
                  placeholder="e.g. 1080p / 4K export + custom thumbnails + 2 revisions"
                  className="h-9 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    setFeatures((prev) =>
                      prev.length > 1 ? prev.filter((_, i) => i !== idx) : ['']
                    )
                  }
                  className="rounded-lg border border-slate-200 bg-white p-2 text-slate-400 hover:border-rose-200 hover:text-rose-600"
                  aria-label="Remove feature"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-700">
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={popular}
                onChange={(e) => setPopular(e.target.checked)}
              />
              Mark as Most Popular
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
              />
              Enabled (Visible on Website)
            </label>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-60"
          >
            <Layers className="h-4 w-4" />
            {editingId ? 'Save Plan Changes' : 'Publish Plan'}
          </button>
        </div>
      </form>

      {/* Plans Grid for Selected Category */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-bold text-slate-900">
            {selectedCatSlug === '__all__'
              ? `All Plans (${filteredPlans.length})`
              : `${activeCategory?.name || selectedCatSlug} Plans (${filteredPlans.length})`}
          </h3>
        </div>

        {filteredPlans.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="font-display text-sm font-bold text-slate-900">
              No plans created for this category yet
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Use the form above to add Basic, Standard, Premium, or Custom pricing plans for this category.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredPlans.map((plan, idx) => {
              const draft = getDraft(plan);
              const isSaved = savedRowId === plan.id;
              const discountPct =
                plan.regularPriceInr > plan.priceInr
                  ? Math.round(((plan.regularPriceInr - plan.priceInr) / plan.regularPriceInr) * 100)
                  : 0;
              return (
                <div
                  key={plan.id}
                  className={`flex flex-col justify-between rounded-xl border bg-white p-4 transition-all ${
                    plan.popular
                      ? 'border-sky-400 ring-1 ring-sky-200'
                      : 'border-slate-200'
                  } ${!plan.active ? 'opacity-65' : ''}`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold tracking-wider text-slate-700 uppercase">
                          {plan.tier}
                        </span>
                        <span className="rounded bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700">
                          {plan.categoryName || plan.categorySlug}
                        </span>
                        {plan.popular && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                            <Sparkles className="h-2.5 w-2.5" /> Popular
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          title="Move plan up"
                          disabled={idx === 0}
                          onClick={() => void movePlanOrder(plan, -1)}
                          className="rounded border border-slate-200 p-1 text-slate-500 hover:bg-slate-50 disabled:opacity-30"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          title="Move plan down"
                          disabled={idx === filteredPlans.length - 1}
                          onClick={() => void movePlanOrder(plan, 1)}
                          className="rounded border border-slate-200 p-1 text-slate-500 hover:bg-slate-50 disabled:opacity-30"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    <h4 className="mt-2 font-display text-base font-bold text-slate-950">
                      {plan.name}
                    </h4>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="font-mono text-xl font-extrabold text-slate-950 tabular-nums">
                        {formatInr(plan.priceInr)}
                      </span>
                      {plan.regularPriceInr > plan.priceInr && (
                        <span className="font-mono text-xs text-slate-400 line-through tabular-nums">
                          {formatInr(plan.regularPriceInr)}
                        </span>
                      )}
                      <span className="text-[11px] font-medium text-slate-500">
                        / {plan.billingCycle}
                      </span>
                      {discountPct > 0 && (
                        <span className="ml-auto font-mono text-[10px] font-bold text-emerald-700">
                          -{discountPct}%
                        </span>
                      )}
                    </div>
                    {plan.description && (
                      <p className="mt-1.5 text-xs text-slate-600">{plan.description}</p>
                    )}

                    <ul className="mt-3 space-y-1 border-t border-slate-100 pt-2.5 text-xs text-slate-700">
                      {plan.features.slice(0, 6).map((f, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          <span>{f}</span>
                        </li>
                      ))}
                      {plan.features.length > 6 && (
                        <li className="text-[11px] text-slate-400">
                          +{plan.features.length - 6} more features
                        </li>
                      )}
                    </ul>
                  </div>

                  <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3">
                    {/* Quick Inline Price Update */}
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={1}
                        title="Regular MRP ₹"
                        value={draft.regular}
                        onChange={(e) =>
                          setPriceDrafts((prev) => ({
                            ...prev,
                            [plan.id]: { ...draft, regular: e.target.value },
                          }))
                        }
                        className="h-8 w-20 rounded border border-slate-300 px-2 font-mono text-[11px] text-slate-500"
                      />
                      <input
                        type="number"
                        min={1}
                        title="Selling Price ₹"
                        value={draft.selling}
                        onChange={(e) =>
                          setPriceDrafts((prev) => ({
                            ...prev,
                            [plan.id]: { ...draft, selling: e.target.value },
                          }))
                        }
                        className="h-8 flex-1 rounded border border-sky-300 bg-sky-50/40 px-2 font-mono text-[11px] font-bold text-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() => void saveQuickPlanPrice(plan)}
                        className={`h-8 rounded px-2.5 text-[11px] font-bold text-white ${
                          isSaved ? 'bg-emerald-600' : 'bg-slate-900 hover:bg-sky-700'
                        }`}
                      >
                        {isSaved ? 'Saved' : 'Price'}
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            void quickUpdatePlanControls(plan.id, { active: !plan.active }, plan)
                          }
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold ${
                            plan.active
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-slate-200 bg-slate-100 text-slate-500'
                          }`}
                        >
                          {plan.active ? (
                            <>
                              <Eye className="h-3 w-3" /> Active
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3 w-3" /> Disabled
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void quickUpdatePlanControls(plan.id, { popular: !plan.popular }, plan)
                          }
                          className={`rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                            plan.popular
                              ? 'border-amber-300 bg-amber-50 text-amber-800'
                              : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                          }`}
                        >
                          Popular
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEdit(plan)}
                          className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Edit3 className="h-3 w-3" /> Edit
                        </button>
                        {confirmDeleteId === plan.id ? (
                          <>
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteAdminPlan(plan.id);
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
                            onClick={() => setConfirmDeleteId(plan.id)}
                            className="rounded border border-rose-200 p-1 text-rose-600 hover:bg-rose-50"
                            aria-label={`Delete ${plan.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 2. UNIFIED PRICING MANAGEMENT CENTER (Plans, Products, Services, Demos)
// ============================================================================
export const AdminPricingManager: React.FC<{
  plans: RivoPlan[];
  products: RivoProduct[];
  services: RivoService[];
  demos: DemoWebsiteItem[];
  categories: RivoCategoryItem[];
}> = ({ plans, products, services, demos, categories }) => {
  const [section, setSection] = useState<'plans' | 'products' | 'services' | 'demos'>('plans');
  const [catFilter, setCatFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [drafts, setDrafts] = useState<Record<string, { regular: string; selling: string }>>({});
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const [bulkPercent, setBulkPercent] = useState(10);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const filteredPlans = useMemo(() => {
    const q = search.trim().toLowerCase();
    return plans.filter((p) => {
      if (catFilter !== 'all' && p.categorySlug !== catFilter) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.categoryName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [plans, catFilter, search]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (catFilter !== 'all' && p.categorySlug !== catFilter) return false;
      if (q && !p.title.toLowerCase().includes(q) && !p.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [products, catFilter, search]);

  const applyBulkDiscountToPlans = async () => {
    const pct = Math.max(1, Math.min(80, Number(bulkPercent) || 10));
    if (filteredPlans.length === 0) return;
    setBulkBusy(true);
    try {
      await Promise.all(
        filteredPlans.map((p) => {
          const base = Math.max(p.regularPriceInr, p.priceInr);
          const discounted = Math.max(1, Math.round(base * (1 - pct / 100)));
          return quickUpdatePlanControls(
            p.id,
            { regularPriceInr: base, priceInr: discounted },
            p
          );
        })
      );
      setMsg(`Applied ${pct}% discount across ${filteredPlans.length} plan(s).`);
    } finally {
      setBulkBusy(false);
    }
  };

  const applyBulkDiscountToProducts = async () => {
    const pct = Math.max(1, Math.min(80, Number(bulkPercent) || 10));
    if (filteredProducts.length === 0) return;
    setBulkBusy(true);
    try {
      await Promise.all(
        filteredProducts.map((p) => {
          const base = Math.max(p.regularPriceInr, p.priceInr);
          const discounted = Math.max(1, Math.round(base * (1 - pct / 100)));
          return quickUpdateProductControls(
            p.id,
            { regularPriceInr: base, priceInr: discounted },
            p
          );
        })
      );
      setMsg(`Applied ${pct}% discount across ${filteredProducts.length} product(s).`);
    } finally {
      setBulkBusy(false);
    }
  };

  const markSaved = (key: string) => {
    setSavedKey(key);
    setTimeout(() => setSavedKey((cur) => (cur === key ? null : cur)), 1500);
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-950">
          Central Pricing Control Panel
        </h2>
        <p className="text-xs text-slate-500">
          Update Regular MRP and Discounted Selling Prices across every Plan, Product, Service, and Demo Website with instant live sync.
        </p>
      </div>

      {msg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-900">
          {msg}
        </div>
      )}

      {/* Section Tabs + Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'plans', label: `Category Plans (${plans.length})` },
              { id: 'products', label: `Products (${products.length})` },
              { id: 'services', label: `Services (${services.length})` },
              { id: 'demos', label: `Demo Websites (${demos.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                section === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(section === 'plans' || section === 'products') && (
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search items..."
              className="h-9 w-44 rounded-lg border border-slate-300 pl-8 pr-3 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Bulk Discount Bar for Plans & Products */}
      {(section === 'plans' || section === 'products') && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50/70 px-4 py-3 text-xs">
          <div className="flex items-center gap-2 font-semibold text-sky-950">
            <Percent className="h-4 w-4 text-sky-600" />
            <span>
              Bulk Discount Tool (applies to currently filtered{' '}
              {section === 'plans' ? `${filteredPlans.length} plans` : `${filteredProducts.length} products`}
              )
            </span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={1}
              max={80}
              value={bulkPercent}
              onChange={(e) => setBulkPercent(Number(e.target.value))}
              className="h-8 w-16 rounded-lg border border-sky-300 bg-white px-2 font-mono text-xs font-bold"
            />
            <span className="font-semibold text-sky-900">% OFF MRP</span>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() =>
                void (section === 'plans'
                  ? applyBulkDiscountToPlans()
                  : applyBulkDiscountToProducts())
              }
              className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-50"
            >
              {bulkBusy ? 'Applying...' : 'Apply Live'}
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">Category / Group</th>
                <th className="px-4 py-3">Regular Price (MRP ₹)</th>
                <th className="px-4 py-3">Selling Price (₹)</th>
                <th className="px-4 py-3 text-right">Save</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {section === 'plans' &&
                filteredPlans.map((p) => {
                  const key = `plan:${p.id}`;
                  const d = drafts[key] ?? {
                    regular: String(p.regularPriceInr),
                    selling: String(p.priceInr),
                  };
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{p.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {p.tier} · {p.billingCycle}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {p.categoryName || p.categorySlug}
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min={1}
                          value={d.regular}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [key]: { ...d, regular: e.target.value },
                            }))
                          }
                          className="h-8 w-24 rounded border border-slate-300 px-2 font-mono text-xs"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min={1}
                          value={d.selling}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [key]: { ...d, selling: e.target.value },
                            }))
                          }
                          className="h-8 w-24 rounded border border-sky-300 bg-sky-50/40 px-2 font-mono text-xs font-bold"
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={async () => {
                            const sell = Math.max(1, Number(d.selling) || p.priceInr);
                            const reg = Math.max(sell, Number(d.regular) || sell);
                            await quickUpdatePlanControls(
                              p.id,
                              { priceInr: sell, regularPriceInr: reg },
                              p
                            );
                            markSaved(key);
                          }}
                          className={`inline-flex h-8 items-center gap-1 rounded px-3 text-xs font-bold text-white ${
                            savedKey === key ? 'bg-emerald-600' : 'bg-slate-900 hover:bg-sky-700'
                          }`}
                        >
                          {savedKey === key ? <Check className="h-3.5 w-3.5" /> : null}
                          {savedKey === key ? 'Saved' : 'Save'}
                        </button>
                      </td>
                    </tr>
                  );
                })}

              {section === 'products' &&
                filteredProducts.map((p) => {
                  const key = `prod:${p.id}`;
                  const d = drafts[key] ?? {
                    regular: String(p.regularPriceInr),
                    selling: String(p.priceInr),
                  };
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-semibold text-slate-900">{p.title}</td>
                      <td className="px-4 py-3 text-slate-600">{p.category}</td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min={1}
                          value={d.regular}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [key]: { ...d, regular: e.target.value },
                            }))
                          }
                          className="h-8 w-24 rounded border border-slate-300 px-2 font-mono text-xs"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min={1}
                          value={d.selling}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [key]: { ...d, selling: e.target.value },
                            }))
                          }
                          className="h-8 w-24 rounded border border-sky-300 bg-sky-50/40 px-2 font-mono text-xs font-bold"
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={async () => {
                            const sell = Math.max(1, Number(d.selling) || p.priceInr);
                            const reg = Math.max(sell, Number(d.regular) || sell);
                            await quickUpdateProductControls(
                              p.id,
                              { priceInr: sell, regularPriceInr: reg },
                              p
                            );
                            markSaved(key);
                          }}
                          className={`inline-flex h-8 items-center gap-1 rounded px-3 text-xs font-bold text-white ${
                            savedKey === key ? 'bg-emerald-600' : 'bg-slate-900 hover:bg-sky-700'
                          }`}
                        >
                          {savedKey === key ? <Check className="h-3.5 w-3.5" /> : null}
                          {savedKey === key ? 'Saved' : 'Save'}
                        </button>
                      </td>
                    </tr>
                  );
                })}

              {section === 'services' &&
                services.map((s) => {
                  const key = `srv:${s.id}`;
                  const d = drafts[key] ?? { regular: String(s.priceInr), selling: String(s.priceInr) };
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-semibold text-slate-900">{s.title}</td>
                      <td className="px-4 py-3 text-slate-600">{s.categorySlug}</td>
                      <td className="px-4 py-3 text-slate-400">—</td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min={1}
                          value={d.selling}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [key]: { ...d, selling: e.target.value },
                            }))
                          }
                          className="h-8 w-24 rounded border border-sky-300 bg-sky-50/40 px-2 font-mono text-xs font-bold"
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={async () => {
                            await quickUpdateServicePrice(s.id, Number(d.selling) || s.priceInr);
                            markSaved(key);
                          }}
                          className={`inline-flex h-8 items-center gap-1 rounded px-3 text-xs font-bold text-white ${
                            savedKey === key ? 'bg-emerald-600' : 'bg-slate-900 hover:bg-sky-700'
                          }`}
                        >
                          {savedKey === key ? 'Saved' : 'Save'}
                        </button>
                      </td>
                    </tr>
                  );
                })}

              {section === 'demos' &&
                demos.map((demo) => {
                  const key = `demo:${demo.id}`;
                  const d = drafts[key] ?? {
                    regular: String(demo.startingPriceInr),
                    selling: String(demo.startingPriceInr),
                  };
                  return (
                    <tr key={demo.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-semibold text-slate-900">{demo.title}</td>
                      <td className="px-4 py-3 text-slate-600">{demo.niche}</td>
                      <td className="px-4 py-3 text-slate-400">—</td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min={1}
                          value={d.selling}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [key]: { ...d, selling: e.target.value },
                            }))
                          }
                          className="h-8 w-24 rounded border border-sky-300 bg-sky-50/40 px-2 font-mono text-xs font-bold"
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={async () => {
                            await quickUpdateDemoPrice(
                              demo.id,
                              Number(d.selling) || demo.startingPriceInr
                            );
                            markSaved(key);
                          }}
                          className={`inline-flex h-8 items-center gap-1 rounded px-3 text-xs font-bold text-white ${
                            savedKey === key ? 'bg-emerald-600' : 'bg-slate-900 hover:bg-sky-700'
                          }`}
                        >
                          {savedKey === key ? 'Saved' : 'Save'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. IMAGE / MEDIA MANAGEMENT LIBRARY (`mediaAssets` collection)
// ============================================================================
export const AdminMediaManager: React.FC<{ assets: MediaAsset[] }> = ({ assets }) => {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [folder, setFolder] = useState<MediaAsset['folder']>('product');
  const [altText, setAltText] = useState('');
  const [filterFolder, setFilterFolder] = useState<'all' | MediaAsset['folder']>('all');
  const [busy, setBusy] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [msg, setMsg] = useState('');

  const filtered = useMemo(
    () => (filterFolder === 'all' ? assets : assets.filter((a) => a.folder === filterFolder)),
    [assets, filterFolder]
  );

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const res = await compressGalleryImage(file);
      const assetName = name.trim() || file.name.replace(/\.[^.]+$/, '');
      await saveAdminMediaAsset({
        name: assetName,
        url: res.dataUrl,
        folder,
        altText: altText.trim() || assetName,
      });
      setName('');
      setAltText('');
      setMsg(`Uploaded "${assetName}" (${res.sizeKb} KB) to image library.`);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleSaveUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim() || !name.trim()) return;
    setBusy(true);
    try {
      await saveAdminMediaAsset({
        name: name.trim(),
        url: url.trim(),
        folder,
        altText: altText.trim() || name.trim(),
      });
      setName('');
      setUrl('');
      setAltText('');
      setMsg('Image link saved to library.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-950">Image Management Library</h2>
        <p className="text-xs text-slate-500">
          Upload product thumbnails, category covers, and banners once, then copy their URL anywhere across your store.
        </p>
      </div>

      {msg && (
        <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-2 text-xs font-medium text-sky-900">
          {msg}
        </div>
      )}

      <form
        onSubmit={handleSaveUrl}
        className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 md:grid-cols-4"
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Image Label (e.g. Faceless Cover)"
          className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
        />
        <select
          value={folder}
          onChange={(e) => setFolder(e.target.value as MediaAsset['folder'])}
          className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm"
        >
          <option value="product">Products</option>
          <option value="category">Categories</option>
          <option value="banner">Homepage Banners</option>
          <option value="plan">Plans</option>
          <option value="general">General</option>
        </select>
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Paste HTTPS Image URL..."
          className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
        />
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={busy || !name.trim() || !url.trim()}
            className="h-10 flex-1 rounded-lg bg-sky-600 px-3 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-50"
          >
            Save URL
          </button>
          <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-bold text-white hover:bg-sky-700">
            <Upload className="h-3.5 w-3.5" /> Upload
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void handleUploadFile(e)}
            />
          </label>
        </div>
      </form>

      <div className="flex flex-wrap gap-1.5">
        {(['all', 'product', 'category', 'banner', 'plan', 'general'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilterFolder(f)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
              filterFolder === f
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <ImageIcon className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-2 font-display text-sm font-bold text-slate-900">
            No uploaded images yet
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Upload from your device or paste an image URL above to build your reusable media library.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {filtered.map((asset) => (
            <div
              key={asset.id}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white"
            >
              <div className="aspect-[16/10] bg-slate-100">
                <img
                  src={asset.url}
                  alt={asset.altText || asset.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-3">
                <p className="truncate text-xs font-bold text-slate-900">{asset.name}</p>
                <p className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                  {asset.folder}
                </p>
                <div className="mt-2.5 flex items-center justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(asset.url);
                      setCopiedId(asset.id);
                      setTimeout(() => setCopiedId((c) => (c === asset.id ? null : c)), 1500);
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-md border border-slate-200 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {copiedId === asset.id ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-600" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> Copy URL
                      </>
                    )}
                  </button>
                  {confirmDeleteId === asset.id ? (
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteAdminMediaAsset(asset.id);
                        setConfirmDeleteId(null);
                      }}
                      className="rounded-md bg-rose-600 px-2 py-1 text-[11px] font-bold text-white"
                    >
                      Confirm
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(asset.id)}
                      className="rounded-md border border-rose-200 p-1 text-rose-600 hover:bg-rose-50"
                      aria-label={`Delete ${asset.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
