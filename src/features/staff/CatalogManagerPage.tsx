import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { PackageOpen, Pencil, Plus, Trash2, X } from 'lucide-react';
import { catalogApi } from '../../api/catalog.api';
import { errorMessage } from '../../api/axiosClient';
import { CATALOG_CATEGORIES } from '../../types/api.types';
import type { CatalogCategory, CatalogItem, CatalogItemInput, CustomAttribute, Variant } from '../../types/api.types';
import { CATEGORY_LABEL, formatDelta, formatPrice } from '../../lib/format';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';

type CategoryFilter = 'ALL' | CatalogCategory;

export function CatalogManagerPage() {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<CategoryFilter>('ALL');
  /** 'new' = form tambah, CatalogItem = form edit, null = tertutup */
  const [editing, setEditing] = useState<CatalogItem | 'new' | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setItems(await catalogApi.list());
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = useMemo(() => (filter === 'ALL' ? items : items.filter((i) => i.category === filter)), [items, filter]);

  const toggleAvailability = async (item: CatalogItem) => {
    setBusyId(item.id);
    // Optimistic update
    setItems((list) => list.map((i) => (i.id === item.id ? { ...i, isAvailable: !i.isAvailable } : i)));
    try {
      const updated = await catalogApi.update(item.id, { isAvailable: !item.isAvailable });
      setItems((list) => list.map((i) => (i.id === updated.id ? updated : i)));
    } catch (err) {
      setItems((list) => list.map((i) => (i.id === item.id ? item : i)));
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (item: CatalogItem) => {
    if (!window.confirm(`Hapus "${item.name}" dari katalog?`)) return;
    setBusyId(item.id);
    try {
      await catalogApi.remove(item.id);
      setItems((list) => list.filter((i) => i.id !== item.id));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="p-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Catalog Manager</h1>
          <p className="text-sm text-slate-500">Kelola layanan yang tampil di aplikasi tamu</p>
        </div>
        <button type="button" className="btn-primary" onClick={() => setEditing('new')}>
          <Plus className="h-4 w-4" /> Tambah Item
        </button>
      </header>

      <div className="mb-4 flex flex-wrap gap-2">
        {(['ALL', ...CATALOG_CATEGORIES] as CategoryFilter[]).map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setFilter(c)}
            className={`rounded-full px-3 py-1.5 text-sm font-medium ${
              filter === c ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
            }`}
          >
            {c === 'ALL' ? 'Semua' : CATEGORY_LABEL[c]}
          </button>
        ))}
      </div>

      {error && <div className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}

      {loading ? (
        <LoadingSpinner className="py-16" label="Memuat katalog..." />
      ) : visible.length === 0 ? (
        <div className="card">
          <EmptyState icon={PackageOpen} title="Belum ada item" description="Tambahkan item pertama untuk kategori ini." />
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3">Harga</th>
                <th className="px-4 py-3">Variant</th>
                <th className="px-4 py-3">Tersedia</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((item) => (
                <tr key={item.id} className={item.isAvailable ? '' : 'bg-slate-50 text-slate-400'}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-800">{item.name}</p>
                    <p className="line-clamp-1 max-w-sm text-xs text-slate-500">{item.description}</p>
                  </td>
                  <td className="px-4 py-3">{CATEGORY_LABEL[item.category]}</td>
                  <td className="px-4 py-3">{formatPrice(item.basePrice)}</td>
                  <td className="px-4 py-3 text-xs">
                    {item.variants.length === 0
                      ? '-'
                      : item.variants.map((v) => `${v.name} (${v.options.length})`).join(', ')}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={item.isAvailable}
                      aria-label={`Ketersediaan ${item.name}`}
                      disabled={busyId === item.id}
                      onClick={() => void toggleAvailability(item)}
                      className={`relative h-6 w-11 rounded-full transition disabled:opacity-50 ${item.isAvailable ? 'bg-emerald-500' : 'bg-slate-300'}`}
                    >
                      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${item.isAvailable ? 'left-[22px]' : 'left-0.5'}`} />
                    </button>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => setEditing(item)}
                      className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                      aria-label={`Edit ${item.name}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => void remove(item)}
                      className="rounded-md p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                      aria-label={`Hapus ${item.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <CatalogItemForm
          initial={editing === 'new' ? null : editing}
          defaultCategory={filter === 'ALL' ? 'IN_ROOM_DINING' : filter}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            setItems((list) =>
              list.some((i) => i.id === saved.id) ? list.map((i) => (i.id === saved.id ? saved : i)) : [...list, saved],
            );
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

// ---------------- Form ----------------

interface OptionDraft {
  label: string;
  priceDelta: string;
}

interface VariantDraft {
  name: string;
  type: Variant['type'];
  required: boolean;
  options: OptionDraft[];
}

const emptyVariant = (): VariantDraft => ({ name: '', type: 'SINGLE', required: false, options: [{ label: '', priceDelta: '0' }] });

interface FormProps {
  /** Item yang diedit; null untuk item baru. */
  initial: CatalogItem | null;
  defaultCategory: CatalogCategory;
  onClose: () => void;
  onSaved: (item: CatalogItem) => void;
}

const toDraft = (v: Variant): VariantDraft => ({
  name: v.name,
  type: v.type,
  required: v.required,
  options: v.options.map((o) => ({ label: o.label, priceDelta: String(o.priceDelta) })),
});

function CatalogItemForm({ initial, defaultCategory, onClose, onSaved }: FormProps) {
  const [category, setCategory] = useState<CatalogCategory>(initial?.category ?? defaultCategory);
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [basePrice, setBasePrice] = useState(String(initial?.basePrice ?? 0));
  const [imageUrl, setImageUrl] = useState(initial?.imageUrl ?? '');
  const [isAvailable, setIsAvailable] = useState(initial?.isAvailable ?? true);
  const [variants, setVariants] = useState<VariantDraft[]>(() => initial?.variants.map(toDraft) ?? []);
  const [attributes, setAttributes] = useState<CustomAttribute[]>(() => initial?.customAttributes.map((a) => ({ ...a })) ?? []);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateVariant = (index: number, patch: Partial<VariantDraft>) =>
    setVariants((list) => list.map((v, i) => (i === index ? { ...v, ...patch } : v)));

  const updateOption = (vi: number, oi: number, patch: Partial<OptionDraft>) =>
    setVariants((list) =>
      list.map((v, i) => (i === vi ? { ...v, options: v.options.map((o, j) => (j === oi ? { ...o, ...patch } : o)) } : v)),
    );

  const buildPayload = (): CatalogItemInput | string => {
    const price = Number(basePrice);
    if (!name.trim()) return 'Nama item wajib diisi';
    if (!Number.isFinite(price) || price < 0) return 'Harga dasar tidak valid';

    const builtVariants: Variant[] = [];
    for (const v of variants) {
      if (!v.name.trim()) return 'Nama variant wajib diisi';
      const options = v.options
        .filter((o) => o.label.trim())
        .map((o) => ({ label: o.label.trim(), priceDelta: Number(o.priceDelta) || 0 }));
      if (options.length === 0) return `Variant "${v.name}" minimal punya 1 opsi`;
      if (new Set(options.map((o) => o.label)).size !== options.length) return `Label opsi di "${v.name}" harus unik`;
      builtVariants.push({ name: v.name.trim(), type: v.type, required: v.required, options });
    }
    if (new Set(builtVariants.map((v) => v.name)).size !== builtVariants.length) return 'Nama variant harus unik';

    return {
      category,
      name: name.trim(),
      description: description.trim(),
      basePrice: price,
      imageUrl: imageUrl.trim(),
      isAvailable,
      variants: builtVariants,
      customAttributes: attributes
        .filter((a) => a.key.trim())
        .map((a) => ({ key: a.key.trim(), value: a.value.trim() })),
    };
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const payload = buildPayload();
    if (typeof payload === 'string') {
      setError(payload);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      onSaved(initial ? await catalogApi.update(initial.id, payload) : await catalogApi.create(payload));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open
      variant="drawer"
      widthClass="max-w-2xl"
      title={initial ? `Edit: ${initial.name}` : 'Tambah Item Katalog'}
      onClose={onClose}
      footer={
        <div className="flex items-center justify-end gap-2">
          {error && <p className="mr-auto text-sm text-rose-600">{error}</p>}
          <button type="button" className="btn-secondary" onClick={onClose}>Batal</button>
          <button type="submit" form="catalog-form" className="btn-primary" disabled={submitting}>
            {submitting ? 'Menyimpan...' : 'Simpan'}
          </button>
        </div>
      }
    >
      <form id="catalog-form" onSubmit={submit} className="space-y-6 p-6">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label" htmlFor="cat">Kategori</label>
            <select id="cat" className="input" value={category} onChange={(e) => setCategory(e.target.value as CatalogCategory)}>
              {CATALOG_CATEGORIES.map((c) => (
                <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="price">Harga Dasar (IDR)</label>
            <input id="price" type="number" min={0} step={1000} className="input" value={basePrice} onChange={(e) => setBasePrice(e.target.value)} />
          </div>
          <div className="col-span-2">
            <label className="label" htmlFor="name">Nama</label>
            <input id="name" className="input" maxLength={150} value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="col-span-2">
            <label className="label" htmlFor="desc">Deskripsi</label>
            <textarea id="desc" className="input" rows={3} maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="col-span-2">
            <label className="label" htmlFor="img">URL Gambar</label>
            <input id="img" type="url" className="input" placeholder="https://..." value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
          </div>
          <label className="col-span-2 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={isAvailable} onChange={(e) => setIsAvailable(e.target.checked)} className="accent-brand-700" />
            Langsung tersedia untuk tamu
          </label>
        </div>

        <section>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-semibold">Variants</h3>
            <button type="button" className="btn-secondary py-1 text-xs" onClick={() => setVariants((l) => [...l, emptyVariant()])}>
              <Plus className="h-3.5 w-3.5" /> Variant
            </button>
          </div>
          {variants.length === 0 && <p className="text-sm text-slate-500">Tidak ada variant.</p>}
          <div className="space-y-3">
            {variants.map((v, vi) => (
              <div key={vi} className="card space-y-3 p-4">
                <div className="flex items-center gap-2">
                  <input className="input" placeholder="Nama variant, mis. Tingkat Pedas" value={v.name} onChange={(e) => updateVariant(vi, { name: e.target.value })} />
                  <select className="input w-40" value={v.type} onChange={(e) => updateVariant(vi, { type: e.target.value as Variant['type'] })}>
                    <option value="SINGLE">Single-select</option>
                    <option value="MULTI">Multi-select</option>
                  </select>
                  <label className="flex shrink-0 items-center gap-1 text-sm">
                    <input type="checkbox" checked={v.required} onChange={(e) => updateVariant(vi, { required: e.target.checked })} className="accent-brand-700" /> Wajib
                  </label>
                  <button type="button" className="rounded p-1 text-rose-600 hover:bg-rose-50" onClick={() => setVariants((l) => l.filter((_, i) => i !== vi))} aria-label="Hapus variant">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                {v.options.map((o, oi) => (
                  <div key={oi} className="flex items-center gap-2 pl-4">
                    <input className="input" placeholder="Label opsi" value={o.label} onChange={(e) => updateOption(vi, oi, { label: e.target.value })} />
                    <input className="input w-36" type="number" step={1000} placeholder="priceDelta" value={o.priceDelta} onChange={(e) => updateOption(vi, oi, { priceDelta: e.target.value })} />
                    <span className="w-24 shrink-0 text-xs text-slate-500">{formatDelta(Number(o.priceDelta) || 0)}</span>
                    <button
                      type="button"
                      className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                      disabled={v.options.length === 1}
                      onClick={() => updateVariant(vi, { options: v.options.filter((_, j) => j !== oi) })}
                      aria-label="Hapus opsi"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <button type="button" className="ml-4 text-xs font-medium text-brand-700 hover:underline" onClick={() => updateVariant(vi, { options: [...v.options, { label: '', priceDelta: '0' }] })}>
                  + Tambah opsi
                </button>
              </div>
            ))}
          </div>
        </section>

        <section>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-semibold">Custom Attributes</h3>
            <button type="button" className="btn-secondary py-1 text-xs" onClick={() => setAttributes((l) => [...l, { key: '', value: '' }])}>
              <Plus className="h-3.5 w-3.5" /> Atribut
            </button>
          </div>
          {attributes.length === 0 && <p className="text-sm text-slate-500">Contoh: Estimasi = 25 menit, Lokasi = Lantai 3.</p>}
          <div className="space-y-2">
            {attributes.map((a, i) => (
              <div key={i} className="flex items-center gap-2">
                <input className="input w-1/3" placeholder="Key" value={a.key} onChange={(e) => setAttributes((l) => l.map((x, j) => (j === i ? { ...x, key: e.target.value } : x)))} />
                <input className="input" placeholder="Value" value={a.value} onChange={(e) => setAttributes((l) => l.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} />
                <button type="button" className="rounded p-1 text-rose-600 hover:bg-rose-50" onClick={() => setAttributes((l) => l.filter((_, j) => j !== i))} aria-label="Hapus atribut">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      </form>
    </Modal>
  );
}
