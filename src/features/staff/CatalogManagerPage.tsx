import { useMemo, useState } from 'react';
import { PackageOpen, Pencil, Plus, Trash2 } from 'lucide-react';
import { catalogApi } from '../../api/catalog.api';
import { errorMessage } from '../../api/axiosClient';
import { useApiQuery } from '../../hooks/useApiQuery';
import { CATALOG_CATEGORIES } from '../../types/api.types';
import type { CatalogCategory, CatalogItem } from '../../types/api.types';
import { CATEGORY_LABEL, formatPrice } from '../../lib/format';
import { cn } from '../../lib/cn';
import { Alert, Button, Card, EmptyState, FilterTabs, IconButton, LoadingSpinner, PageHeader, Switch } from '../../components/ui';
import type { FilterTabOption } from '../../components/ui';
import { CatalogItemForm } from './CatalogItemForm';

type CategoryFilter = 'ALL' | CatalogCategory;

const FILTER_OPTIONS: FilterTabOption<CategoryFilter>[] = (['ALL', ...CATALOG_CATEGORIES] as CategoryFilter[]).map((c) => ({
  value: c,
  label: c === 'ALL' ? 'Semua' : CATEGORY_LABEL[c],
}));

export function CatalogManagerPage() {
  const { data, setData, loading, error } = useApiQuery(() => catalogApi.list(), []);
  const items = useMemo(() => data ?? [], [data]);
  const [filter, setFilter] = useState<CategoryFilter>('ALL');
  /** 'new' = form tambah, CatalogItem = form edit, null = tertutup */
  const [editing, setEditing] = useState<CatalogItem | 'new' | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const visible = useMemo(() => (filter === 'ALL' ? items : items.filter((i) => i.category === filter)), [items, filter]);

  const replaceItem = (item: CatalogItem) => setData((list) => (list ?? []).map((i) => (i.id === item.id ? item : i)));

  const toggleAvailability = async (item: CatalogItem) => {
    setBusyId(item.id);
    setActionError(null);
    replaceItem({ ...item, isAvailable: !item.isAvailable }); // optimistic
    try {
      replaceItem(await catalogApi.update(item.id, { isAvailable: !item.isAvailable }));
    } catch (err) {
      replaceItem(item);
      setActionError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (item: CatalogItem) => {
    if (!window.confirm(`Hapus "${item.name}" dari katalog?`)) return;
    setBusyId(item.id);
    setActionError(null);
    try {
      await catalogApi.remove(item.id);
      setData((list) => (list ?? []).filter((i) => i.id !== item.id));
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="p-6">
      <PageHeader
        title="Catalog Manager"
        description="Kelola layanan yang tampil di aplikasi tamu"
        actions={
          <Button icon={Plus} onClick={() => setEditing('new')}>
            Tambah Item
          </Button>
        }
      />

      <div className="mb-4">
        <FilterTabs label="Filter kategori" variant="pills" options={FILTER_OPTIONS} value={filter} onChange={setFilter} />
      </div>

      {(actionError ?? error) && <Alert className="mb-4">{actionError ?? error}</Alert>}

      {loading ? (
        <LoadingSpinner className="py-16" label="Memuat katalog..." />
      ) : visible.length === 0 ? (
        <Card>
          <EmptyState icon={PackageOpen} title="Belum ada item" description="Tambahkan item pertama untuk kategori ini." />
        </Card>
      ) : (
        <Card padding="none" className="overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3">Harga</th>
                <th className="px-4 py-3">Variant</th>
                <th className="px-4 py-3">Tersedia</th>
                <th className="px-4 py-3">
                  <span className="sr-only">Aksi</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((item) => (
                <tr key={item.id} className={cn(!item.isAvailable && 'bg-slate-50 text-slate-400')}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-800">{item.name}</p>
                    <p className="line-clamp-1 max-w-sm text-xs text-slate-500">{item.description}</p>
                  </td>
                  <td className="px-4 py-3">{CATEGORY_LABEL[item.category]}</td>
                  <td className="px-4 py-3">{formatPrice(item.basePrice)}</td>
                  <td className="px-4 py-3 text-xs">
                    {item.variants.length === 0 ? '-' : item.variants.map((v) => `${v.name} (${v.options.length})`).join(', ')}
                  </td>
                  <td className="px-4 py-3">
                    <Switch
                      label={`Ketersediaan ${item.name}`}
                      checked={item.isAvailable}
                      disabled={busyId === item.id}
                      onChange={() => void toggleAvailability(item)}
                    />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <IconButton icon={Pencil} label={`Edit ${item.name}`} disabled={busyId === item.id} onClick={() => setEditing(item)} />
                    <IconButton
                      icon={Trash2}
                      label={`Hapus ${item.name}`}
                      className="text-rose-600 hover:bg-rose-50"
                      disabled={busyId === item.id}
                      onClick={() => void remove(item)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {editing && (
        <CatalogItemForm
          initial={editing === 'new' ? null : editing}
          defaultCategory={filter === 'ALL' ? 'IN_ROOM_DINING' : filter}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            setData((list) => {
              const current = list ?? [];
              return current.some((i) => i.id === saved.id) ? current.map((i) => (i.id === saved.id ? saved : i)) : [...current, saved];
            });
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}
