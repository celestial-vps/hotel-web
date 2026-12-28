import { BookOpen } from 'lucide-react';
import { catalogApi } from '../../api/catalog.api';
import { useApiQuery } from '../../hooks/useApiQuery';
import { Button, Card, EmptyState, LoadingSpinner, PageHeader } from '../../components/ui';

export function CompendiumPage() {
  const { data: items, loading, error, reload } = useApiQuery(() => catalogApi.list('COMPENDIUM'), []);

  if (loading) return <LoadingSpinner className="py-16" label="Memuat informasi..." />;
  if (error) {
    return <EmptyState title="Gagal memuat" description={error} action={<Button variant="secondary" onClick={() => void reload()}>Coba lagi</Button>} />;
  }
  if (!items || items.length === 0) return <EmptyState icon={BookOpen} title="Belum ada informasi" />;

  return (
    <div className="space-y-4 p-4">
      <PageHeader title="Compendium" size="compact" />
      {items.map((item) => (
        <Card as="article" padding="none" key={item.id} className="overflow-hidden">
          {item.imageUrl && <img src={item.imageUrl} alt="" className="h-36 w-full object-cover" loading="lazy" />}
          <div className="p-4">
            <h2 className="font-semibold">{item.name}</h2>
            {item.description && <p className="mt-1 text-sm text-slate-600">{item.description}</p>}
            {item.customAttributes.length > 0 && (
              <dl className="mt-3 divide-y divide-slate-100 rounded-lg bg-slate-50">
                {item.customAttributes.map((attr) => (
                  <div key={attr.key} className="flex gap-3 px-3 py-2 text-sm">
                    <dt className="w-1/3 shrink-0 font-medium text-slate-700">{attr.key}</dt>
                    <dd className="text-slate-600">{attr.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </Card>
      ))}
    </div>
  );
}
