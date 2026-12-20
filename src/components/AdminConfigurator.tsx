'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { resolveTranslation } from '@/i18n';
import { configuratorCopy } from '@/i18n/configurator-copy';
import { CONFIGURATOR_STEP_KINDS, BAG_TYPES, BAG_SHAPES, BAG_PARTS, defaultConfigurator, referenceDesigns, complementaryProducts, initialConfiguration, configureBag, type ConfiguratorCatalog, type ConfiguratorModel, type ConfiguratorStepKind } from '@/lib/configurator';
import type { Locale, LocalizedText } from '@/lib/types';
import { useStore } from './StoreProvider';
import { AdminPhotoUpload } from './AdminPhotoUpload';
import { ConfiguratorStep } from './ConfiguratorStep';
import { BagPreview, MaterialSwatch } from './BagPreview';

export function AdminConfigurator({ locale, onBusyChange }: { locale: Locale; onBusyChange: (busy: boolean) => void }) {
  const { products, configurator: catalog, updateConfigurator, backend, remoteSaving } = useStore();
  const copy = configuratorCopy(locale);
  const [modelId, setModelId] = useState(catalog.models[0]?.productId ?? '');
  const [iconModelId, setIconModelId] = useState('');
  const [editLocale, setEditLocale] = useState<Locale>(locale);
  const [busy, setBusy] = useState(false);
  const model = catalog.models.find(m => m.productId === modelId);
  const product = products.find(p => p.id === modelId);
  const change = (next: ConfiguratorCatalog) => updateConfigurator(next);
  const patchModel = (patch: Partial<ConfiguratorModel>) => change({ ...catalog, models: catalog.models.map(m => m.productId === modelId ? { ...m, ...patch } : m) });
  const uploadBusy = (value: boolean) => { setBusy(value); onBusyChange(value); };
  const amount = (value: string) => Math.max(0, Math.min(100000, Math.round(Number(value) || 0)));
  const updateName = (value: LocalizedText, text: string) => ({ ...value, [editLocale]: text.slice(0, 150) }) as ConfiguratorCatalog['colors'][number]['name'];
  const iconLabels = { type: copy.type, model: copy.model, material: copy.material, color: copy.colors, extras: copy.extras, summary: copy.summary };
  const iconScope = iconModelId ? catalog.models.find(m => m.productId === iconModelId)?.stepIcons : catalog.stepIcons;
  function changeIcon(kind: ConfiguratorStepKind, url?: string) {
    const next = { ...iconScope };
    if (url) next[kind] = url; else delete next[kind];
    change(iconModelId ? { ...catalog, models: catalog.models.map(m => m.productId === iconModelId ? { ...m, stepIcons: next } : m) } : { ...catalog, stepIcons: next });
  }
  const inputClass = 'block mt-1.5 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm';
  const toggle = (ids: string[], id: string) => ids.includes(id) ? ids.length > 1 ? ids.filter(x => x !== id) : ids : [...ids, id];
  const colorChoices = (selected: string[], onChange: (ids: string[]) => void) => <div className="flex flex-wrap gap-2">{catalog.colors.map(c => <label key={c.id} className={`flex items-center gap-2 border rounded-lg p-2 text-xs ${selected.includes(c.id) ? 'border-black bg-stone-50' : 'border-stone-200'}`}>
    <input type="checkbox" className="accent-black" checked={selected.includes(c.id)} onChange={() => onChange(toggle(selected, c.id))} /><span className="h-4 w-4 rounded-full border border-black/10" style={{ background: c.hex }} />{resolveTranslation(c.name, locale)}{!c.enabled && ' ×'}
  </label>)}</div>;
  let preview: ReturnType<typeof configureBag> | null = null;
  try { const selection = model && initialConfiguration(catalog, model); if (selection) preview = configureBag(products, catalog, selection); } catch { /* draft/disabled models do not have a public preview */ }
  return <section className="space-y-6">
    <div className="bg-white border border-stone-200 rounded-xl p-5 sm:p-6 space-y-3"><h2 className="font-display text-2xl">{copy.adminTitle}</h2><p className="text-sm text-stone-600 max-w-3xl leading-relaxed">{backend === 'firebase' ? copy.adminIntro : copy.adminLocal}</p>
      <Link href={`/${locale}/create-bag`} target="_blank" className="inline-block underline underline-offset-4 text-sm">{copy.preview} ↗</Link>
    </div>
    <section className="bg-white border border-stone-200 rounded-xl p-5 sm:p-6 space-y-4">
      <h3 className="font-display text-2xl">{copy.stepIcons}</h3><p className="text-sm text-stone-500">{copy.iconHint}</p>
      <label className="block max-w-md text-sm">{copy.model}<select disabled={remoteSaving || busy} value={iconModelId} onChange={event => setIconModelId(event.target.value)} className={inputClass}><option value="">{copy.allModels}</option>{catalog.models.map(m => <option key={m.productId} value={m.productId}>{resolveTranslation(products.find(p => p.id === m.productId)?.name, locale)}</option>)}</select></label>
      <fieldset disabled={remoteSaving || busy} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{CONFIGURATOR_STEP_KINDS.map((kind, index) => <div key={`${iconModelId}:${kind}`} className="space-y-3 rounded-xl border border-stone-200 p-3">
        <ConfiguratorStep number={String(index + 1)} title={iconLabels[kind]} kind={kind} active={false} complete={false} imageUrl={iconScope?.[kind] ?? catalog.stepIcons?.[kind]} />
        <AdminPhotoUpload locale={locale} cloud={backend === 'firebase'} count={0} disabled={remoteSaving || busy} onBusyChange={uploadBusy} onPhoto={photo => changeIcon(kind, photo.url)} />
        {iconScope?.[kind] && <button type="button" className="text-xs underline" onClick={() => changeIcon(kind)}>{copy.removePhoto}</button>}
      </div>)}</fieldset>
    </section>
    <fieldset disabled={remoteSaving || busy} className="grid lg:grid-cols-[240px_minmax(0,1fr)] gap-5 disabled:opacity-60">
      <aside className="bg-white border border-stone-200 rounded-xl p-3 space-y-1 self-start">
        {catalog.models.map(m => <button key={m.productId} type="button" onClick={() => setModelId(m.productId)} className={`w-full px-3 py-2.5 text-left rounded-lg text-sm ${m.productId === modelId ? 'bg-black text-white' : 'hover:bg-stone-100'}`}><span className="line-clamp-2">{resolveTranslation(products.find(p => p.id === m.productId)?.name, locale) || m.productId}</span>{!m.enabled && <span className="text-xs opacity-60">×</span>}</button>)}
        {products.filter(p => !p.previewOnly && p.category !== 'wallets' && !catalog.models.some(m => m.productId === p.id)).map(p => <button key={p.id} type="button" className="text-left text-xs border rounded-lg p-3 w-full flex gap-2" onClick={() => {
          const newModel = defaultConfigurator([p]).models[0];
          if (!newModel) return;
          change({ ...catalog, models: [...catalog.models, { ...newModel, materialIds: catalog.materials.map(m => m.id), colorIds: catalog.colors.map(c => c.id) }] }); setModelId(p.id);
        }}><Plus className="w-4 h-4 shrink-0" />{resolveTranslation(p.name, locale)}</button>)}
      </aside>
      {model && product && <div className="bg-white border border-stone-200 rounded-xl p-5 sm:p-6 space-y-6 min-w-0">
        <h3 className="font-display text-2xl">{resolveTranslation(product.name, locale)}</h3>
        <label className="flex gap-2 items-center text-sm"><input className="accent-black" type="checkbox" checked={model.enabled} onChange={e => patchModel({ enabled: e.target.checked })} />{copy.enabled}</label>
        <div className="grid sm:grid-cols-2 gap-4">
          <label className="text-sm">{copy.type}<select className={inputClass} value={model.type} onChange={e => patchModel({ type: e.target.value as ConfiguratorModel['type'] })}>{BAG_TYPES.map(t => <option key={t} value={t}>{copy.types[t]}</option>)}</select></label>
          <label className="text-sm">{copy.price}<input className={inputClass} type="number" min={1} max={100000} placeholder={`${copy.catalogPrice}: ${product.basePricePln}`} value={model.basePricePln ?? ''} onChange={e => patchModel({ basePricePln: e.target.value === '' ? undefined : Math.max(1, amount(e.target.value)) })} /></label>
          <label className="text-sm">{copy.template}<select className={inputClass} value={model.shape} onChange={e => patchModel({ shape: e.target.value as ConfiguratorModel['shape'] })}>{BAG_SHAPES.map(shape => <option key={shape} value={shape}>{copy.shapeNames[shape]}</option>)}</select></label>
        </div>
        <p className="text-xs text-stone-500">{copy.templateHint}</p>
        <section className="border-y border-stone-200 py-5 space-y-4"><h4 className="text-sm font-medium">{copy.styles}</h4>
          {model.designs?.map(design => <div key={design.id} className="border border-stone-200 rounded-xl p-4 space-y-3">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-black" checked={design.enabled} onChange={e => patchModel({ designs: model.designs!.map(d => d.id === design.id ? { ...d, enabled: e.target.checked } : d) })} />{resolveTranslation(design.name, locale)}</label>
            <div className="grid sm:grid-cols-3 gap-3"><label className="text-xs">{copy.name} ({editLocale.toUpperCase()})<input className={inputClass} maxLength={150} value={design.name[editLocale] ?? ''} onChange={e => patchModel({ designs: model.designs!.map(d => d.id === design.id ? { ...d, name: updateName(d.name, e.target.value) } : d) })} /></label>
              <label className="text-xs">{copy.price}<input type="number" min={1} max={100000} className={inputClass} value={design.basePricePln} onChange={e => patchModel({ designs: model.designs!.map(d => d.id === design.id ? { ...d, basePricePln: Math.max(1, amount(e.target.value)) } : d) })} /></label>
              <label className="text-xs">{copy.template}<select className={inputClass} value={design.shape} onChange={e => patchModel({ designs: model.designs!.map(d => d.id === design.id ? { ...d, shape: e.target.value as typeof d.shape } : d) })}>{BAG_SHAPES.map(shape => <option key={shape} value={shape}>{copy.shapeNames[shape]}</option>)}</select></label>
            </div>
            <fieldset><legend className="text-xs mb-2">{copy.parts}</legend><div className="flex flex-wrap gap-3">{BAG_PARTS.map(part => <label key={part} className="flex gap-2 items-center text-xs"><input type="checkbox" className="accent-black" disabled={part === 'body'} checked={(design.parts ?? model.parts).includes(part)} onChange={() => { const parts = design.parts ?? model.parts; patchModel({ designs: model.designs!.map(d => d.id === design.id ? { ...d, parts: parts.includes(part) ? parts.filter(p => p !== part) : [...parts, part] } : d) }); }} />{copy.partNames[part]}</label>)}</div></fieldset>
          </div>)}
          {!model.designs?.length && <button type="button" className="text-sm underline underline-offset-4" onClick={() => patchModel({ designs: referenceDesigns(model.type, model.basePricePln ?? product.basePricePln) })}>{copy.referenceModels}</button>}
        </section>
        <fieldset className="space-y-3"><legend className="text-sm font-medium mb-3">{copy.parts}</legend><div className="flex flex-wrap gap-4">{BAG_PARTS.map(part => <label key={part} className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-black" disabled={part === 'body'} checked={model.parts.includes(part)} onChange={() => patchModel({ parts: model.parts.includes(part) ? model.parts.filter(p => p !== part) : [...model.parts, part] })} />{copy.partNames[part]}</label>)}</div></fieldset>
        <fieldset className="space-y-3"><legend className="text-sm font-medium mb-3">{copy.material}</legend><div className="flex flex-wrap gap-4">{catalog.materials.map(m => <label key={m.id} className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-black" checked={model.materialIds.includes(m.id)} onChange={() => patchModel({ materialIds: toggle(model.materialIds, m.id) })} />{resolveTranslation(m.name, locale)}</label>)}</div></fieldset>
        <fieldset><legend className="text-sm font-medium mb-3">{copy.colors}</legend>{colorChoices(model.colorIds, ids => patchModel({ colorIds: ids }))}</fieldset>
        <fieldset className="space-y-3"><legend className="text-sm font-medium">{copy.hardware}</legend>{(['gold', 'silver'] as const).map(finish => <label key={finish} className="inline-flex items-center gap-2 mr-5 text-sm"><input type="checkbox" className="accent-black" checked={model.hardwareChoices?.includes(finish) ?? false} onChange={() => patchModel({ hardwareChoices: model.hardwareChoices?.includes(finish) ? model.hardwareChoices.filter(f => f !== finish) : [...(model.hardwareChoices ?? []), finish] })} />{copy[finish]}</label>)}</fieldset>
        <fieldset className="space-y-3"><legend className="text-sm font-medium">{copy.accessories}</legend>{products.filter(p => p.category === 'wallets' && p.id !== model.productId && p.status === 'published' && !p.previewOnly).map(p => <label key={p.id} className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-black" checked={model.accessoryProductIds ? model.accessoryProductIds.includes(p.id) : complementaryProducts(products, model).some(x => x.id === p.id)} onChange={e => { const ids = model.accessoryProductIds ?? complementaryProducts(products, model).map(x => x.id); patchModel({ accessoryProductIds: e.target.checked ? [...ids, p.id] : ids.filter(id => id !== p.id) }); }} />{resolveTranslation(p.name, locale)}</label>)}</fieldset>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-black" checked={model.pocket} onChange={e => patchModel({ pocket: e.target.checked })} />{copy.pocket}</label>
        {(['handles', 'strap'] as const).filter(p => model.parts.includes(p)).map(part => {
          const key = part === 'handles' ? 'handleRange' : 'strapRange'; const range = model[key];
          return <fieldset key={part}><legend className="text-sm font-medium mb-2">{copy[part]}</legend><div className="grid grid-cols-2 gap-3"><label className="text-xs">{copy.min}<input type="number" min={5} max={250} value={range[0]} className={inputClass} onChange={e => { const min = Math.max(5, Math.min(250, Number(e.target.value) || 5)); patchModel({ [key]: [min, Math.max(min, range[1])] }); }} /></label><label className="text-xs">{copy.max}<input type="number" min={range[0]} max={250} value={range[1]} className={inputClass} onChange={e => patchModel({ [key]: [range[0], Math.max(range[0], Math.min(250, Number(e.target.value) || range[0]))] })} /></label></div></fieldset>;
        })}
        <div className="grid sm:grid-cols-2 gap-5 items-start">
          <div className="space-y-3"><p className="text-sm font-medium">{copy.photo}</p>{model.imageUrl && <Image src={model.imageUrl} alt={copy.photo} width={180} height={180} className="w-32 h-32 object-cover rounded-lg" />}
            <AdminPhotoUpload key={model.productId} locale={locale} cloud={backend === 'firebase'} count={0} disabled={remoteSaving} onBusyChange={uploadBusy} onPhoto={photo => patchModel({ imageUrl: photo.url })} />
            {model.imageUrl && <button type="button" onClick={() => patchModel({ imageUrl: undefined })} className="text-xs underline">{copy.restorePhoto}</button>}
          </div>
          {preview && <BagPreview bag={preview} label={copy.preview} className="bg-stone-50 rounded-xl w-full h-64" />}
        </div>
      </div>}
    </fieldset>
    <section className="bg-white border border-stone-200 rounded-xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="font-display text-2xl">{copy.material}</h3><div className="flex gap-1">{(['pl', 'uk', 'en', 'de'] as const).map(l => <button type="button" key={l} onClick={() => setEditLocale(l)} className={`px-3 py-2 text-xs border rounded-lg ${l === editLocale ? 'bg-black text-white' : ''}`}>{l.toUpperCase()}</button>)}</div></div>
      <fieldset disabled={remoteSaving || busy} className="grid sm:grid-cols-2 gap-4">
        {catalog.materials.map(m => <div key={m.id} className="border border-stone-200 rounded-xl p-4 space-y-4">
          {m.imageUrl ? <Image src={m.imageUrl} alt={resolveTranslation(m.name, locale)} width={300} height={110} className="w-full h-28 object-cover rounded-lg" /> : <MaterialSwatch color="#b6a185" texture={m.texture} className="h-28 w-full rounded-lg" />}
          <label className="text-sm flex items-center gap-2"><input type="checkbox" checked={m.enabled} className="accent-black" onChange={e => change({ ...catalog, materials: catalog.materials.map(x => x.id === m.id ? { ...x, enabled: e.target.checked } : x) })} />{copy.enabled}</label>
          <label className="block text-xs">{copy.name} ({editLocale.toUpperCase()})<input maxLength={150} value={m.name[editLocale] ?? ''} className={inputClass} onChange={e => change({ ...catalog, materials: catalog.materials.map(x => x.id === m.id ? { ...x, name: updateName(x.name, e.target.value) } : x) })} /></label>
          <div className="grid grid-cols-2 gap-3"><label className="text-xs">{copy.price}<input type="number" min={0} max={100000} value={m.surchargePln} className={inputClass} onChange={e => change({ ...catalog, materials: catalog.materials.map(x => x.id === m.id ? { ...x, surchargePln: amount(e.target.value) } : x) })} /></label>
            <label className="text-xs">{copy.texture}<select value={m.texture} className={inputClass} onChange={e => change({ ...catalog, materials: catalog.materials.map(x => x.id === m.id ? { ...x, texture: e.target.value as typeof m.texture } : x) })}>{(['cotton', 'velvet', 'woven', 'leather'] as const).map(texture => <option key={texture} value={texture}>{copy.textureNames[texture]}</option>)}</select></label></div>
          <fieldset><legend className="text-xs mb-2">{copy.colors}</legend>{colorChoices(m.colorIds, ids => change({ ...catalog, materials: catalog.materials.map(x => x.id === m.id ? { ...x, colorIds: ids } : x) }))}</fieldset>
          <AdminPhotoUpload locale={locale} cloud={backend === 'firebase'} count={0} disabled={remoteSaving} onBusyChange={uploadBusy} onPhoto={photo => change({ ...catalog, materials: catalog.materials.map(x => x.id === m.id ? { ...x, imageUrl: photo.url } : x) })} />
          {m.imageUrl && <button type="button" className="text-xs underline" onClick={() => change({ ...catalog, materials: catalog.materials.map(x => x.id === m.id ? { ...x, imageUrl: undefined } : x) })}>{copy.removePhoto}</button>}
        </div>)}
      </fieldset>
      <button type="button" disabled={busy || remoteSaving || catalog.materials.length >= 30} className="flex gap-2 items-center border rounded-lg px-4 py-2 text-sm" onClick={() => change({ ...catalog, materials: [...catalog.materials, { id: `material-${crypto.randomUUID()}`, name: { pl: copy.newMaterial }, surchargePln: 0, enabled: false, texture: 'woven', colorIds: catalog.colors.map(c => c.id) }] })}><Plus className="w-4 h-4" />{copy.newMaterial}</button>
    </section>
    <section className="bg-white border border-stone-200 rounded-xl p-5 sm:p-6 space-y-5"><h3 className="font-display text-2xl">{copy.colors}</h3>
      <fieldset disabled={busy || remoteSaving} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{catalog.colors.map(color => <div key={color.id} className="border rounded-xl p-4 space-y-3">
        <label className="flex items-center gap-3 text-sm"><input aria-label={resolveTranslation(color.name, locale)} type="color" value={color.hex} onChange={e => change({ ...catalog, colors: catalog.colors.map(c => c.id === color.id ? { ...c, hex: e.target.value } : c) })} className="h-10 w-12" />{resolveTranslation(color.name, locale)}</label>
        <label className="block text-xs">{copy.name} ({editLocale.toUpperCase()})<input maxLength={150} className={inputClass} value={color.name[editLocale] ?? ''} onChange={e => change({ ...catalog, colors: catalog.colors.map(c => c.id === color.id ? { ...c, name: updateName(c.name, e.target.value) } : c) })} /></label>
        <label className="flex gap-2 items-center text-xs"><input className="accent-black" type="checkbox" checked={color.enabled} onChange={e => change({ ...catalog, colors: catalog.colors.map(c => c.id === color.id ? { ...c, enabled: e.target.checked } : c) })} />{copy.enabled}</label>
      </div>)}</fieldset>
      <button type="button" disabled={busy || remoteSaving || catalog.colors.length >= 50} className="flex gap-2 items-center border rounded-lg px-4 py-2 text-sm" onClick={() => {
        const id = `color-${crypto.randomUUID()}`;
        change({ ...catalog, colors: [...catalog.colors, { id, name: { pl: copy.newColor }, hex: '#c8b69c', enabled: false }], materials: catalog.materials.map(m => ({ ...m, colorIds: [...m.colorIds, id] })), models: catalog.models.map(m => ({ ...m, colorIds: [...m.colorIds, id] })) });
      }}><Plus className="w-4 h-4" />{copy.newColor}</button>
    </section>
    <section className="bg-white border border-stone-200 rounded-xl p-5 sm:p-6 space-y-4"><h3 className="font-display text-2xl">{copy.extras}</h3><fieldset disabled={busy || remoteSaving} className="grid sm:grid-cols-3 gap-4">{(['pocket', 'handles', 'strap'] as const).map(option => <label key={option} className="text-sm">{copy[option]} (PLN)<input className={inputClass} type="number" min={0} max={100000} value={catalog.extras[option]} onChange={e => change({ ...catalog, extras: { ...catalog.extras, [option]: amount(e.target.value) } })} /></label>)}</fieldset><p className="text-xs text-stone-500">{copy.adminSaved}</p></section>
  </section>;
}
