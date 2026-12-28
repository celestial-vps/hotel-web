import { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Minus, PackageOpen, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { catalogApi } from '../../api/catalog.api';
import { requestApi } from '../../api/request.api';
import { errorMessage } from '../../api/axiosClient';
import type { CatalogCategory, CatalogItem, Variant } from '../../types/api.types';
import { cartSubtotal, toRequestItems, useCartStore } from '../../store/useCartStore';
import { calcUnitPrice, defaultSelection, validateSelection } from '../../lib/pricing';
import type { VariantSelection } from '../../lib/pricing';
import { CATEGORY_LABEL, categoryFromSlug, formatDelta, formatPrice } from '../../lib/format';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';

export function ServiceCatalogPage() {
  const { category: slug } = useParams<{ category: string }>();
  const category = categoryFromSlug(slug);
  const navigate = useNavigate();

  const [items, setItems] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<CatalogItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  const allLines = useCartStore((s) => s.lines);
  const lines = useMemo(() => allLines.filter((l) => l.category === category), [allLines, category]);
  const subtotal = cartSubtotal(lines);
  const count = lines.reduce((n, l) => n + l.quantity, 0);

  useEffect(() => {
    if (!category || category === 'COMPENDIUM') return;
    let active = true;
    setLoading(true);
    catalogApi
      .list(category)
      .then((data) => active && setItems(data))
      .catch((err: unknown) => active && setError(errorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [category]);

  if (!category) return <Navigate to="/guest/home" replace />;
  if (category === 'COMPENDIUM') return <Navigate to="/guest/compendium" replace />;

  return (
    <div className="p-4">
      <h1 className="mb-4 text-xl font-bold">{CATEGORY_LABEL[category]}</h1>

      {loading && <LoadingSpinner className="py-16" label="Memuat layanan..." />}
      {!loading && error && <EmptyState title="Gagal memuat" description={error} />}
      {!loading && !error && items.length === 0 && (
        <EmptyState icon={PackageOpen} title="Belum ada layanan" description="Layanan di kategori ini belum tersedia." />
      )}

      <div className="space-y-3">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSelected(item)}
            className="card flex w-full gap-3 overflow-hidden p-3 text-left transition hover:shadow-md active:scale-[0.99]"
          >
            {item.imageUrl ? (
              <img src={item.imageUrl} alt="" className="h-20 w-20 shrink-0 rounded-lg object-cover" loading="lazy" />
            ) : (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <ShoppingBag className="h-6 w-6" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{item.name}</p>
              <p className="line-clamp-2 text-xs text-slate-500">{item.description}</p>
              <p className="mt-1 text-sm font-semibold text-brand-700">{formatPrice(item.basePrice)}</p>
            </div>
            <Plus className="h-5 w-5 shrink-0 self-center text-brand-600" />
          </button>
        ))}
      </div>

      {count > 0 && (
        <div className="fixed bottom-16 left-1/2 z-20 w-full max-w-md -translate-x-1/2 px-4">
          <button type="button" onClick={() => setCartOpen(true)} className="btn-primary w-full justify-between py-3 shadow-lg">
            <span className="flex items-center gap-2">
              <ShoppingBag className="h-4 w-4" /> {count} item
            </span>
            <span>{formatPrice(subtotal)}</span>
          </button>
        </div>
      )}

      {selected && <ItemModal item={selected} onClose={() => setSelected(null)} />}

      <CartSheet
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        onSubmitted={() => {
          setCartOpen(false);
          navigate('/guest/requests');
        }}
        category={category}
      />
    </div>
  );
}

function ItemModal({ item, onClose }: { item: CatalogItem; onClose: () => void }) {
  const addItem = useCartStore((s) => s.addItem);
  const [selection, setSelection] = useState<VariantSelection>(() => defaultSelection(item));
  const [quantity, setQuantity] = useState(1);
  const [touched, setTouched] = useState(false);

  const unitPrice = calcUnitPrice(item, selection);
  const errors = validateSelection(item, selection);

  const toggle = (variant: Variant, label: string) => {
    setSelection((prev) => {
      const current = prev[variant.name] ?? [];
      let next: string[];
      if (variant.type === 'SINGLE') {
        next = current.includes(label) && !variant.required ? [] : [label];
      } else {
        next = current.includes(label) ? current.filter((l) => l !== label) : [...current, label];
      }
      return { ...prev, [variant.name]: next };
    });
  };

  const submit = () => {
    setTouched(true);
    if (errors.length > 0) return;
    addItem(item, selection, quantity);
    onClose();
  };

  return (
    <Modal
      open
      variant="sheet"
      title={item.name}
      onClose={onClose}
      footer={
        <div className="flex items-center gap-3">
          <div className="flex items-center rounded-lg border border-slate-300 bg-white">
            <button type="button" className="p-2" onClick={() => setQuantity((q) => Math.max(1, q - 1))} aria-label="Kurangi">
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-8 text-center font-semibold">{quantity}</span>
            <button type="button" className="p-2" onClick={() => setQuantity((q) => Math.min(50, q + 1))} aria-label="Tambah">
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <button type="button" onClick={submit} className="btn-primary flex-1 justify-between py-3">
            <span>Tambah</span>
            <span>{formatPrice(unitPrice * quantity)}</span>
          </button>
        </div>
      }
    >
      {item.imageUrl && <img src={item.imageUrl} alt="" className="h-44 w-full object-cover" />}
      <div className="space-y-5 p-4">
        {item.description && <p className="text-sm text-slate-600">{item.description}</p>}
        {item.customAttributes.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {item.customAttributes.map((a) => (
              <span key={a.key} className="rounded-full bg-slate-200 px-2.5 py-1 text-xs text-slate-700">
                {a.key}: {a.value}
              </span>
            ))}
          </div>
        )}

        {item.variants.map((variant) => {
          const chosen = selection[variant.name] ?? [];
          const missing = touched && variant.required && chosen.length === 0;
          return (
            <fieldset key={variant.name}>
              <legend className="mb-2 flex w-full items-center justify-between">
                <span className="font-semibold">{variant.name}</span>
                <span className={`text-xs ${missing ? 'font-semibold text-rose-600' : 'text-slate-500'}`}>
                  {variant.required ? 'Wajib' : 'Opsional'} · {variant.type === 'SINGLE' ? 'Pilih 1' : 'Boleh lebih dari 1'}
                </span>
              </legend>
              <div className="space-y-2">
                {variant.options.map((option) => {
                  const checked = chosen.includes(option.label);
                  return (
                    <label
                      key={option.label}
                      className={`flex cursor-pointer items-center gap-3 rounded-lg border bg-white px-3 py-2.5 text-sm ${
                        checked ? 'border-brand-500 ring-1 ring-brand-500' : 'border-slate-200'
                      }`}
                    >
                      <input
                        type={variant.type === 'SINGLE' ? 'radio' : 'checkbox'}
                        name={`${item.id}-${variant.name}`}
                        checked={checked}
                        onChange={() => toggle(variant, option.label)}
                        className="accent-brand-700"
                      />
                      <span className="flex-1">{option.label}</span>
                      {option.priceDelta !== 0 && <span className="text-slate-500">{formatDelta(option.priceDelta)}</span>}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          );
        })}

        {touched && errors.length > 0 && <p className="text-sm text-rose-600">{errors.join('. ')}</p>}
      </div>
    </Modal>
  );
}

interface CartSheetProps {
  open: boolean;
  onClose: () => void;
  onSubmitted: () => void;
  category: CatalogCategory;
}

function CartSheet({ open, onClose, onSubmitted, category }: CartSheetProps) {
  const allLines = useCartStore((s) => s.lines);
  const setQuantity = useCartStore((s) => s.setQuantity);
  const removeLine = useCartStore((s) => s.removeLine);
  const clearCategory = useCartStore((s) => s.clearCategory);
  const lines = useMemo(() => allLines.filter((l) => l.category === category), [allLines, category]);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const subtotal = cartSubtotal(lines);

  const submit = async () => {
    if (lines.length === 0 || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await requestApi.create({ category, items: toRequestItems(lines), notes: notes.trim() });
      clearCategory(category);
      setNotes('');
      onSubmitted();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      variant="sheet"
      title={`Keranjang ${CATEGORY_LABEL[category]}`}
      onClose={onClose}
      footer={
        <div className="space-y-3">
          {error && <p className="text-sm text-rose-600">{error}</p>}
          <div className="flex justify-between font-semibold">
            <span>Subtotal</span>
            <span>{formatPrice(subtotal)}</span>
          </div>
          <button type="button" onClick={submit} disabled={submitting || lines.length === 0} className="btn-primary w-full py-3">
            {submitting ? 'Mengirim...' : 'Kirim Permintaan'}
          </button>
        </div>
      }
    >
      <div className="space-y-3 p-4">
        {lines.length === 0 && <EmptyState icon={ShoppingBag} title="Keranjang kosong" />}
        {lines.map((line) => (
          <div key={line.key} className="card flex items-start gap-3 p-3">
            <div className="min-w-0 flex-1">
              <p className="font-medium">{line.name}</p>
              {line.summary && <p className="text-xs text-slate-500">{line.summary}</p>}
              <p className="mt-1 text-sm text-brand-700">{formatPrice(line.unitPrice * line.quantity)}</p>
            </div>
            <div className="flex items-center gap-1">
              <button type="button" className="rounded-md border p-1" onClick={() => setQuantity(line.key, line.quantity - 1)} aria-label="Kurangi">
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-6 text-center text-sm font-semibold">{line.quantity}</span>
              <button type="button" className="rounded-md border p-1" onClick={() => setQuantity(line.key, line.quantity + 1)} aria-label="Tambah">
                <Plus className="h-3.5 w-3.5" />
              </button>
              <button type="button" className="ml-1 rounded-md p-1 text-rose-600 hover:bg-rose-50" onClick={() => removeLine(line.key)} aria-label="Hapus">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
        {lines.length > 0 && (
          <div>
            <label className="label" htmlFor="notes">Catatan</label>
            <textarea
              id="notes"
              className="input"
              rows={3}
              maxLength={500}
              placeholder="Contoh: tanpa bawang, antar setelah jam 7"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        )}
      </div>
    </Modal>
  );
}
