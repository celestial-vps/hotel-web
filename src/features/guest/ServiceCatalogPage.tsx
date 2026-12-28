import { useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { PackageOpen, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { catalogApi } from '../../api/catalog.api';
import { requestApi } from '../../api/request.api';
import { errorMessage } from '../../api/axiosClient';
import type { CatalogCategory, CatalogItem, Variant } from '../../types/api.types';
import { cartSubtotal, toRequestItems, useCartStore } from '../../store/useCartStore';
import { useApiQuery } from '../../hooks/useApiQuery';
import { calcUnitPrice, defaultSelection, validateSelection } from '../../lib/pricing';
import type { VariantSelection } from '../../lib/pricing';
import { CATEGORY_LABEL, categoryFromSlug, formatDelta, formatPrice } from '../../lib/format';
import { cn } from '../../lib/cn';
import {
  Alert,
  Button,
  Card,
  EmptyState,
  IconButton,
  LoadingSpinner,
  Modal,
  PageHeader,
  QuantityStepper,
  TextAreaField,
} from '../../components/ui';

export function ServiceCatalogPage() {
  const { category: slug } = useParams<{ category: string }>();
  const category = categoryFromSlug(slug);

  if (!category) return <Navigate to="/guest/home" replace />;
  if (category === 'COMPENDIUM') return <Navigate to="/guest/compendium" replace />;
  // key: state halaman di-reset penuh saat kategori berganti.
  return <CategoryCatalog key={category} category={category} />;
}

function CategoryCatalog({ category }: { category: CatalogCategory }) {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useApiQuery(() => catalogApi.list(category), [category]);
  const items = data ?? [];
  const [selected, setSelected] = useState<CatalogItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  const allLines = useCartStore((s) => s.lines);
  const lines = useMemo(() => allLines.filter((l) => l.category === category), [allLines, category]);
  const subtotal = cartSubtotal(lines);
  const count = lines.reduce((n, l) => n + l.quantity, 0);

  return (
    <div className="p-4">
      <PageHeader title={CATEGORY_LABEL[category]} size="compact" />

      {loading && <LoadingSpinner className="py-16" label="Memuat layanan..." />}
      {!loading && error && (
        <EmptyState title="Gagal memuat" description={error} action={<Button variant="secondary" onClick={() => void reload()}>Coba lagi</Button>} />
      )}
      {!loading && !error && items.length === 0 && (
        <EmptyState icon={PackageOpen} title="Belum ada layanan" description="Layanan di kategori ini belum tersedia." />
      )}

      <div className="space-y-3">
        {items.map((item) => (
          <CatalogItemCard key={item.id} item={item} onSelect={() => setSelected(item)} />
        ))}
      </div>

      {count > 0 && (
        <div className="fixed bottom-16 left-1/2 z-20 w-full max-w-md -translate-x-1/2 px-4">
          <Button size="lg" fullWidth className="justify-between shadow-lg" onClick={() => setCartOpen(true)}>
            <span className="flex items-center gap-2">
              <ShoppingBag className="h-4 w-4" /> {count} item
            </span>
            <span>{formatPrice(subtotal)}</span>
          </Button>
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

function CatalogItemCard({ item, onSelect }: { item: CatalogItem; onSelect: () => void }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex w-full gap-3 overflow-hidden rounded-xl border border-slate-200 bg-white p-3 text-left shadow-sm transition hover:shadow-md active:scale-[0.99]"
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
      <Plus className="h-5 w-5 shrink-0 self-center text-brand-600" aria-hidden />
    </button>
  );
}

interface VariantPickerProps {
  itemId: string;
  variant: Variant;
  chosen: string[];
  showError: boolean;
  onToggle: (label: string) => void;
}

/** Pilihan variant: SINGLE = radio (opsional bisa dikosongkan lagi), MULTI = checkbox. */
function VariantPicker({ itemId, variant, chosen, showError, onToggle }: VariantPickerProps) {
  const missing = showError && variant.required && chosen.length === 0;
  return (
    <fieldset>
      <legend className="mb-2 flex w-full items-center justify-between">
        <span className="font-semibold">{variant.name}</span>
        <span className={cn('text-xs', missing ? 'font-semibold text-rose-600' : 'text-slate-500')}>
          {variant.required ? 'Wajib' : 'Opsional'} · {variant.type === 'SINGLE' ? 'Pilih 1' : 'Boleh lebih dari 1'}
        </span>
      </legend>
      <div className="space-y-2">
        {variant.options.map((option) => {
          const checked = chosen.includes(option.label);
          return (
            <label
              key={option.label}
              className={cn(
                'flex cursor-pointer items-center gap-3 rounded-lg border bg-white px-3 py-2.5 text-sm',
                checked ? 'border-brand-500 ring-1 ring-brand-500' : 'border-slate-200',
              )}
            >
              <input
                type={variant.type === 'SINGLE' ? 'radio' : 'checkbox'}
                name={`${itemId}-${variant.name}`}
                checked={checked}
                onChange={() => onToggle(option.label)}
                // Radio yang sudah terpilih tidak memicu onChange; klik ulang mengosongkan opsi opsional.
                onClick={() => variant.type === 'SINGLE' && checked && !variant.required && onToggle(option.label)}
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
      const has = current.includes(label);
      const next =
        variant.type === 'SINGLE'
          ? has && !variant.required
            ? []
            : [label]
          : has
            ? current.filter((l) => l !== label)
            : [...current, label];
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
          <QuantityStepper value={quantity} onChange={setQuantity} />
          <Button size="lg" className="flex-1 justify-between" onClick={submit}>
            <span>Tambah</span>
            <span>{formatPrice(unitPrice * quantity)}</span>
          </Button>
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

        {item.variants.map((variant) => (
          <VariantPicker
            key={variant.name}
            itemId={item.id}
            variant={variant}
            chosen={selection[variant.name] ?? []}
            showError={touched}
            onToggle={(label) => toggle(variant, label)}
          />
        ))}

        {touched && errors.length > 0 && <Alert>{errors.join('. ')}</Alert>}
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
          {error && <Alert>{error}</Alert>}
          <div className="flex justify-between font-semibold">
            <span>Subtotal</span>
            <span>{formatPrice(subtotal)}</span>
          </div>
          <Button size="lg" fullWidth onClick={() => void submit()} loading={submitting} disabled={lines.length === 0}>
            {submitting ? 'Mengirim...' : 'Kirim Permintaan'}
          </Button>
        </div>
      }
    >
      <div className="space-y-3 p-4">
        {lines.length === 0 && <EmptyState icon={ShoppingBag} title="Keranjang kosong" />}
        {lines.map((line) => (
          <Card key={line.key} padding="sm" className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <p className="font-medium">{line.name}</p>
              {line.summary && <p className="text-xs text-slate-500">{line.summary}</p>}
              <p className="mt-1 text-sm text-brand-700">{formatPrice(line.unitPrice * line.quantity)}</p>
            </div>
            <div className="flex items-center gap-1">
              <QuantityStepper size="sm" value={line.quantity} onChange={(q) => setQuantity(line.key, q)} removable />
              <IconButton icon={Trash2} label={`Hapus ${line.name}`} className="text-rose-600 hover:bg-rose-50" onClick={() => removeLine(line.key)} />
            </div>
          </Card>
        ))}
        {lines.length > 0 && (
          <TextAreaField
            label="Catatan"
            maxLength={500}
            placeholder="Contoh: tanpa bawang, antar setelah jam 7"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        )}
      </div>
    </Modal>
  );
}
