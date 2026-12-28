import { useState } from 'react';
import type { FormEvent } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { catalogApi } from '../../api/catalog.api';
import { errorMessage } from '../../api/axiosClient';
import { CATALOG_CATEGORIES } from '../../types/api.types';
import type { CatalogCategory, CatalogItem, CatalogItemInput, CustomAttribute, Variant, VariantType } from '../../types/api.types';
import { CATEGORY_LABEL, formatDelta } from '../../lib/format';
import { Alert, Button, Card, CheckboxField, IconButton, Modal, SelectField, TextAreaField, TextField } from '../../components/ui';

interface OptionDraft {
  label: string;
  priceDelta: string;
}

interface VariantDraft {
  name: string;
  type: VariantType;
  required: boolean;
  options: OptionDraft[];
}

const CATEGORY_OPTIONS = CATALOG_CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABEL[c] }));
const VARIANT_TYPE_OPTIONS: ReadonlyArray<{ value: VariantType; label: string }> = [
  { value: 'SINGLE', label: 'Single-select' },
  { value: 'MULTI', label: 'Multi-select' },
];

const emptyOption = (): OptionDraft => ({ label: '', priceDelta: '0' });
const emptyVariant = (): VariantDraft => ({ name: '', type: 'SINGLE', required: false, options: [emptyOption()] });

const toDraft = (v: Variant): VariantDraft => ({
  name: v.name,
  type: v.type,
  required: v.required,
  options: v.options.map((o) => ({ label: o.label, priceDelta: String(o.priceDelta) })),
});

interface Props {
  /** Item yang diedit; null untuk item baru. */
  initial: CatalogItem | null;
  defaultCategory: CatalogCategory;
  onClose: () => void;
  onSaved: (item: CatalogItem) => void;
}

export function CatalogItemForm({ initial, defaultCategory, onClose, onSaved }: Props) {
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
    setVariants((list) => list.map((v, i) => (i === vi ? { ...v, options: v.options.map((o, j) => (j === oi ? { ...o, ...patch } : o)) } : v)));

  const updateAttribute = (index: number, patch: Partial<CustomAttribute>) =>
    setAttributes((list) => list.map((a, i) => (i === index ? { ...a, ...patch } : a)));

  /** Validasi sisi klien selaras dengan Zod schema backend; mengembalikan pesan error atau payload. */
  const buildPayload = (): CatalogItemInput | string => {
    const price = Number(basePrice);
    if (!name.trim()) return 'Nama item wajib diisi';
    if (basePrice.trim() === '' || !Number.isFinite(price) || price < 0) return 'Harga dasar tidak valid';

    const builtVariants: Variant[] = [];
    for (const v of variants) {
      if (!v.name.trim()) return 'Nama variant wajib diisi';
      const filled = v.options.filter((o) => o.label.trim());
      if (filled.length === 0) return `Variant "${v.name}" minimal punya 1 opsi`;
      const options = [];
      for (const o of filled) {
        const delta = Number(o.priceDelta === '' ? 0 : o.priceDelta);
        if (!Number.isFinite(delta)) return `Selisih harga opsi "${o.label}" tidak valid`;
        options.push({ label: o.label.trim(), priceDelta: delta });
      }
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
      customAttributes: attributes.filter((a) => a.key.trim()).map((a) => ({ key: a.key.trim(), value: a.value.trim() })),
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
          {error && <Alert className="mr-auto flex-1 py-2">{error}</Alert>}
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="catalog-form" loading={submitting}>
            {submitting ? 'Menyimpan...' : 'Simpan'}
          </Button>
        </div>
      }
    >
      <form id="catalog-form" onSubmit={submit} className="space-y-6 p-6" noValidate>
        <div className="grid grid-cols-2 gap-4">
          <SelectField label="Kategori" value={category} options={CATEGORY_OPTIONS} onChange={setCategory} />
          <TextField label="Harga Dasar (IDR)" type="number" min={0} step={1} value={basePrice} onChange={(e) => setBasePrice(e.target.value)} />
          <TextField wrapperClassName="col-span-2" label="Nama" maxLength={150} value={name} onChange={(e) => setName(e.target.value)} required />
          <TextAreaField wrapperClassName="col-span-2" label="Deskripsi" maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} />
          <TextField wrapperClassName="col-span-2" label="URL Gambar" type="url" placeholder="https://..." value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
          <CheckboxField className="col-span-2" label="Langsung tersedia untuk tamu" checked={isAvailable} onChange={setIsAvailable} />
        </div>

        <section>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-semibold">Variants</h3>
            <Button size="sm" variant="secondary" icon={Plus} onClick={() => setVariants((l) => [...l, emptyVariant()])}>
              Variant
            </Button>
          </div>
          {variants.length === 0 && <p className="text-sm text-slate-500">Tidak ada variant.</p>}
          <div className="space-y-3">
            {variants.map((v, vi) => (
              <Card key={vi} className="space-y-3">
                <div className="flex items-center gap-2">
                  <TextField
                    wrapperClassName="flex-1"
                    aria-label={`Nama variant ${vi + 1}`}
                    placeholder="Nama variant, mis. Tingkat Pedas"
                    value={v.name}
                    onChange={(e) => updateVariant(vi, { name: e.target.value })}
                  />
                  <SelectField
                    wrapperClassName="w-40"
                    aria-label={`Tipe variant ${vi + 1}`}
                    value={v.type}
                    options={VARIANT_TYPE_OPTIONS}
                    onChange={(type) => updateVariant(vi, { type })}
                  />
                  <CheckboxField label="Wajib" checked={v.required} onChange={(required) => updateVariant(vi, { required })} />
                  <IconButton icon={Trash2} label="Hapus variant" className="text-rose-600 hover:bg-rose-50" onClick={() => setVariants((l) => l.filter((_, i) => i !== vi))} />
                </div>
                {v.options.map((o, oi) => (
                  <div key={oi} className="flex items-center gap-2 pl-4">
                    <TextField wrapperClassName="flex-1" aria-label="Label opsi" placeholder="Label opsi" value={o.label} onChange={(e) => updateOption(vi, oi, { label: e.target.value })} />
                    <TextField
                      wrapperClassName="w-36"
                      aria-label="Selisih harga"
                      type="number"
                      step={1}
                      placeholder="priceDelta"
                      value={o.priceDelta}
                      onChange={(e) => updateOption(vi, oi, { priceDelta: e.target.value })}
                    />
                    <span className="w-24 shrink-0 text-xs text-slate-500">{formatDelta(Number(o.priceDelta) || 0)}</span>
                    <IconButton
                      icon={X}
                      label="Hapus opsi"
                      disabled={v.options.length === 1}
                      onClick={() => updateVariant(vi, { options: v.options.filter((_, j) => j !== oi) })}
                    />
                  </div>
                ))}
                <Button size="sm" variant="ghost" className="ml-4 text-brand-700" icon={Plus} onClick={() => updateVariant(vi, { options: [...v.options, emptyOption()] })}>
                  Tambah opsi
                </Button>
              </Card>
            ))}
          </div>
        </section>

        <section>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-semibold">Custom Attributes</h3>
            <Button size="sm" variant="secondary" icon={Plus} onClick={() => setAttributes((l) => [...l, { key: '', value: '' }])}>
              Atribut
            </Button>
          </div>
          {attributes.length === 0 && <p className="text-sm text-slate-500">Contoh: Estimasi = 25 menit, Lokasi = Lantai 3.</p>}
          <div className="space-y-2">
            {attributes.map((a, i) => (
              <div key={i} className="flex items-center gap-2">
                <TextField wrapperClassName="w-1/3" aria-label="Key" placeholder="Key" value={a.key} onChange={(e) => updateAttribute(i, { key: e.target.value })} />
                <TextField wrapperClassName="flex-1" aria-label="Value" placeholder="Value" value={a.value} onChange={(e) => updateAttribute(i, { value: e.target.value })} />
                <IconButton icon={Trash2} label="Hapus atribut" className="text-rose-600 hover:bg-rose-50" onClick={() => setAttributes((l) => l.filter((_, j) => j !== i))} />
              </div>
            ))}
          </div>
        </section>
      </form>
    </Modal>
  );
}
