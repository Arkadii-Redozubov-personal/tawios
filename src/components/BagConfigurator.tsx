'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Check, Eye, RotateCcw } from 'lucide-react';
import { resolveTranslation } from '@/i18n';
import { configuratorCopy } from '@/i18n/configurator-copy';
import { BAG_PARTS, BAG_TYPES, collectionModels, configurationKey, availableColors, BagConfigurationSchema, configureBag, initialDesignConfiguration, type BagConfiguration, type BagPart, type ConfiguratorStepKind, type ConfiguratorModel } from '@/lib/configurator';
import { formatDisplayPrice } from '@/lib/currency';
import { MobileBagPreview } from './MobileBagPreview';
import { ComplementaryProducts } from './ComplementaryProducts';
import { getProductCollection } from '@/lib/collections';
import { CATALOG_COPY, collectionText } from '@/i18n/catalog-copy';
import type { Locale, ProductCollection } from '@/lib/types';
import { useStore } from './StoreProvider';
import { BagPreview, MaterialSwatch } from './BagPreview';
import { ConfiguratorStep } from './ConfiguratorStep';
import { ConfigurationSummary } from './ConfigurationSummary';

const DRAFT_KEY = 'tawios-bag-design-v1';
export function BagConfigurator({ locale, initialModel, initialSelection, initialType, initialCollection }: { locale: Locale; initialModel?: string; initialSelection?: string; initialType?: ConfiguratorModel['type']; initialCollection?: ProductCollection }) {
  const { products, configurator, cart, addConfiguredToCart, setCartOpen, activeCurrency, isHydrated } = useStore();
  const copy = configuratorCopy(locale);
  const router = useRouter();
  let original: BagConfiguration | undefined;
  try { if (initialSelection) original = BagConfigurationSchema.parse(JSON.parse(initialSelection)); } catch { /* invalid query is handled by restoration */ }
  const entryProduct = products.find(p => p.id === (original?.modelId ?? initialModel));
  const activeCollection = initialCollection ?? (entryProduct ? getProductCollection(entryProduct) : undefined);
  const scopedModels = activeCollection ? collectionModels(products, configurator.models, activeCollection) : configurator.models;
  const models = scopedModels.filter(m => m.enabled && (!m.designs || m.designs.some(d => d.enabled)) && products.some(p => p.id === m.productId && p.status === 'published' && !p.previewOnly) && initialDesignConfiguration(configurator, m));
  const editing = original && cart.some(item => item.configuration && configurationKey(item.configuration) === configurationKey(original));
  const actionLabel = editing ? copy.saveDesign : copy.add;
  const first = models.find(m => m.productId === initialModel) ?? models.find(m => m.type === initialType) ?? models[0];
  const [selection, setSelection] = useState<BagConfiguration | null>(() => first ? initialDesignConfiguration(configurator, first) : null);
  const [chosenType, setChosenType] = useState<ConfiguratorModel['type'] | undefined>(initialType);
  const [stage, setStage] = useState(initialType ? 2 : 0);
  const [editingLength, setEditingLength] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [hasDraft, setHasDraft] = useState(false);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState('');
  const [handleOn, setHandleOn] = useState(false);
  const [strapOn, setStrapOn] = useState(false);
  const [handleValue, setHandleValue] = useState('');
  const [strapValue, setStrapValue] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const started = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [activeStep, setActiveStep] = useState('1');
  const [completedSteps, setCompletedSteps] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const focused = document.activeElement;
        if ((focused instanceof HTMLInputElement && focused.type === 'number') || focused instanceof HTMLTextAreaElement) return;
        const headings = Array.from(formRef.current?.querySelectorAll<HTMLElement>('[data-configurator-step]') ?? []);
        const threshold = Math.max(window.innerWidth < 1024 && stage >= 3 ? 260 : 130, window.innerHeight * 0.45);
        const current = headings.filter(h => h.getBoundingClientRect().top <= threshold).at(-1) ?? headings[0];
        if (current?.dataset.configuratorStep) setActiveStep(current.dataset.configuratorStep);
      });
    };
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', measure); window.removeEventListener('resize', measure); };
  }, [stage]);
  function activateForTarget(target: EventTarget) {
    if (!(target instanceof Element) || !target.closest('button, input, textarea, select')) return;
    const headings = Array.from(formRef.current?.querySelectorAll<HTMLElement>('[data-configurator-step]') ?? []);
    const preceding = headings.filter(h => !!(h.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING)).at(-1);
    if (preceding?.dataset.configuratorStep) setActiveStep(preceding.dataset.configuratorStep);
  }
  const typeModels = models.filter(m => m.type === chosenType).sort((a, b) => Number(b.productId === selection?.modelId) - Number(a.productId === selection?.modelId));
  const namedModels = typeModels.filter(m => m.designs?.some(d => d.enabled));
  const choiceModels = namedModels.length ? namedModels : typeModels;
  const seenDesigns = new Set<string>();
  const sourceModel = models.find(m => m.productId === selection?.modelId);
  const design = sourceModel?.designs?.find(d => d.id === selection?.designId && d.enabled);
  const model = sourceModel && { ...sourceModel, ...(design ? { shape: design.shape, basePricePln: design.basePricePln, parts: design.parts ?? sourceModel.parts } : {}) };
  const product = products.find(p => p.id === model?.productId);
  let bag: ReturnType<typeof configureBag> | null = null;
  try { if (selection && sourceModel && stage >= 3) bag = configureBag(products, configurator, selection); } catch { /* unavailable designs cannot be ordered */ }
  const lengthValid = (on: boolean, value: string, range?: [number, number]) => !on || !!range && /^\d+$/.test(value) && Number(value) >= range[0] && Number(value) <= range[1];
  const handleValid = lengthValid(handleOn, handleValue, model?.handleRange);
  const strapValid = lengthValid(strapOn, strapValue, model?.strapRange);
  const valid = stage >= 4 && !!bag && handleValid && strapValid;
  const unitPrice = bag ? bag.basePricePln + bag.materialPricePln + bag.pocketPricePln + (handleOn ? configurator.extras.handles : 0) + (strapOn ? configurator.extras.strap : 0) : 0;
  useEffect(() => {
    const preceding = Array.from(formRef.current?.querySelectorAll<HTMLElement>('[data-configurator-step]') ?? []).map(h => h.dataset.configuratorStep!).filter(n => Number(n) < Number(activeStep));
    const extrasNumber = String(3 + (model?.parts.length ?? 1) * 2);
    setCompletedSteps(previous => {
      const next = new Set([...previous, ...preceding]);
      if (!handleValid || !strapValid) next.delete(extrasNumber);
      return next.size === previous.size && [...next].every(n => previous.has(n)) ? previous : next;
    });
  }, [activeStep, handleValid, strapValid, model?.parts.length]);
  const money = (amount: number) => formatDisplayPrice(amount, activeCurrency, locale, '≈').formatted;

  useEffect(() => {
    if (!isHydrated || started.current) return;
    started.current = true;
    let restored: BagConfiguration | undefined;
    try {
      const raw = initialSelection ?? (!initialModel && !initialType && !activeCollection ? window.localStorage.getItem(DRAFT_KEY) : null);
      if (raw) {
        restored = BagConfigurationSchema.parse(JSON.parse(raw));
        if (restored.version !== configurator.version) {
          restored = { ...restored, version: configurator.version };
          setNotice(copy.updated);
        }
        if (!models.some(m => m.productId === restored!.modelId)) throw new Error('MODEL_OUTSIDE_COLLECTION');
        configureBag(products, configurator, restored);
      }
    } catch { restored = undefined; if (initialSelection) setNotice(copy.unavailable); }
    if (initialSelection && !restored) {
      setSelection(null); setChosenType(initialType); setStage(initialType ? 2 : 0); setReady(true); return;
    }
    const next = restored ?? (first ? initialDesignConfiguration(configurator, first) : null);
    setSelection(next);
    setHasDraft(!!restored && !initialSelection && !initialModel);
    if (initialSelection || initialModel) {
      setChosenType(models.find(m => m.productId === next?.modelId)?.type);
      setStage(initialSelection ? 4 : 3);
    }
    if (initialType && !initialSelection && !initialModel) { setChosenType(initialType); setSelection(null); setStage(2); }
    setHandleOn(next?.handleLengthCm !== undefined); setHandleValue(next?.handleLengthCm?.toString() ?? '');
    setStrapOn(next?.strapLengthCm !== undefined); setStrapValue(next?.strapLengthCm?.toString() ?? '');
    setReady(true);
  }, [isHydrated, initialSelection, initialModel, initialType, activeCollection, products, configurator, first, models, copy.unavailable, copy.updated]);
  useEffect(() => {
    if (!ready || !selection || stage < 3) return;
    try { window.localStorage.setItem(DRAFT_KEY, JSON.stringify(selection)); } catch { /* storage can be unavailable */ }
  }, [selection, ready, stage]);

  function selectModel(nextModel: ConfiguratorModel, reset = false, designId?: string) {
    if (!reset && selection?.modelId === nextModel.productId && selection?.designId === designId && stage >= 3) return;
    let next = initialDesignConfiguration(configurator, nextModel, designId);
    if (next && selection && !reset) {
      const material = configurator.materials.find(m => m.id === selection.materialId && m.enabled && nextModel.materialIds.includes(m.id));
      const palette = material ? availableColors(configurator, nextModel, material.id) : [];
      const parts = nextModel.designs?.find(d => d.id === designId)?.parts ?? nextModel.parts;
      if (material && palette.length) next = { ...next, materialId: material.id, colors: Object.fromEntries(parts.map(part => [part, palette.some(c => c.id === selection.colors[part]) ? selection.colors[part]! : palette[0]!.id])) as BagConfiguration['colors'] };
      next.partMaterials = Object.fromEntries(parts.filter(part => selection.partMaterials?.[part] && nextModel.materialIds.includes(selection.partMaterials[part]!) && configurator.materials.some(m => m.id === selection.partMaterials![part] && m.enabled) && availableColors(configurator, nextModel, selection.partMaterials[part]!).length > 0).map(part => [part, selection.partMaterials![part]]));
      for (const part of parts) { const palette = availableColors(configurator, nextModel, next.partMaterials?.[part] ?? next.materialId); next.colors[part] = palette.some(c => c.id === selection.colors[part]) ? selection.colors[part]! : palette[0]!.id; }
      next.note = selection.note;
      next.pocket = selection.pocket && nextModel.pocket;
      if (selection.hardware && nextModel.hardwareChoices?.includes(selection.hardware)) next.hardware = selection.hardware;
      if (parts.includes('handles') && selection.handleLengthCm !== undefined && selection.handleLengthCm >= nextModel.handleRange[0] && selection.handleLengthCm <= nextModel.handleRange[1]) next.handleLengthCm = selection.handleLengthCm;
      if (parts.includes('strap') && selection.strapLengthCm !== undefined && selection.strapLengthCm >= nextModel.strapRange[0] && selection.strapLengthCm <= nextModel.strapRange[1]) next.strapLengthCm = selection.strapLengthCm;
    }
    setCompletedSteps(new Set(['1'])); setActiveStep('2');
    setStage(!reset && stage >= 4 ? 4 : 3); setSelection(next);
    setHandleOn(next?.handleLengthCm !== undefined); setStrapOn(next?.strapLengthCm !== undefined);
    setHandleValue(next?.handleLengthCm?.toString() ?? ''); setStrapValue(next?.strapLengthCm?.toString() ?? ''); setShowErrors(false); setNotice('');
  }
  function selectMaterial(id: string, part: BagPart = 'body') {
    if (!model || !selection) return;
    const colors = availableColors(configurator, model, id);
    if (!colors.length) return;
    const next = { ...selection, partMaterials: { ...Object.fromEntries(model.parts.map(p => [p, selection.partMaterials?.[p] ?? selection.materialId])), [part]: id }, colors: { ...selection.colors } };
    if (part === 'body') next.materialId = id;
    if (!colors.some(c => c.id === next.colors[part])) next.colors[part] = colors[0]!.id;
    setStage(4);
    setSelection(next);
  }
  function lengthChange(part: 'handles' | 'strap', value: string, on: boolean) {
    if (!selection || !model) return;
    if (part === 'handles') { setHandleOn(on); setHandleValue(value); } else { setStrapOn(on); setStrapValue(value); }
    const key = part === 'handles' ? 'handleLengthCm' : 'strapLengthCm';
    const range = part === 'handles' ? model.handleRange : model.strapRange;
    const next = { ...selection };
    if (on && lengthValid(true, value, range)) next[key] = Number(value); else delete next[key];
    setSelection(next);
  }
  function submit(event: FormEvent) {
    event.preventDefault(); setShowErrors(true);
    if (!valid || !selection) { document.getElementById(!handleValid ? 'design-handles' : 'design-strap')?.focus(); return; }
    try {
      addConfiguredToCart(selection, editing ? original : undefined);
      if (editing) router.replace(`/${locale}/create-bag?${activeCollection ? `view=${activeCollection}&` : ""}configuration=${encodeURIComponent(JSON.stringify(selection))}`, { scroll: false });
      setCartOpen(true);
    }
    catch { setNotice(copy.unavailable); }
  }
  if (!first) return <div className="max-w-3xl mx-auto px-5 py-16 space-y-5"><h1 className="font-display text-4xl">{copy.title}</h1><p>{copy.empty}</p>{activeCollection && <Link className="underline underline-offset-4" href={`/${locale}/create-bag`}>{CATALOG_COPY[locale].allModels}</Link>}<Link className="underline underline-offset-4" href={`/${locale}/contact`}>{copy.contact}</Link></div>;
  const imageUrl = model?.imageUrl || product?.variants.flatMap(v => v.images).find(i => i.role !== 'editorial')?.url || product?.variants[0]?.images[0]?.url;
  const breakdown = bag ? [[copy.base, bag.basePricePln], [copy.material, bag.materialPricePln], ...(selection?.pocket ? [[copy.pocket, configurator.extras.pocket]] : []), ...(handleOn ? [[copy.handles, configurator.extras.handles]] : []), ...(strapOn ? [[copy.strap, configurator.extras.strap]] : [])] : [];
  const priceRows = <dl className="text-sm space-y-2 border-t border-[#eee8df] pt-4">{breakdown.map(([name, amount]) => <div key={String(name)} className="flex justify-between gap-4"><dt className="text-[#71685e]">{name}</dt><dd className="font-medium tabular-nums">{money(Number(amount))}</dd></div>)}</dl>;
  const step = (n: string, title: string, kind: ConfiguratorStepKind) => <ConfiguratorStep number={n} title={title} kind={kind} active={activeStep === n} complete={completedSteps.has(n)} imageUrl={sourceModel?.stepIcons?.[kind] ?? configurator.stepIcons?.[kind]} />;
  const extraStep = 3 + (model?.parts.length ?? 1) * 2;
  return <div className="bg-[#fdfcf9]">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 pb-7 sm:pb-10">
      <h1 className="font-display text-[32px] sm:text-5xl leading-tight">{copy.title}</h1>
      {activeCollection && <p className="mt-3 text-base text-[#6c645b]">{activeCollection.toUpperCase()} — {collectionText(locale, activeCollection).tagline}</p>}
      <p className="mt-3 max-w-xl text-sm sm:text-base leading-relaxed text-[#6c645b]">{copy.chooseFirst}</p>
      {hasDraft && stage === 0 && <button type="button" onClick={() => { setChosenType(model?.type); setStage(4); }} className="mt-4 text-sm underline underline-offset-4">{copy.resume}</button>}

    </div>
    <form ref={formRef} onClickCapture={event => activateForTarget(event.target)} onFocusCapture={event => activateForTarget(event.target)} onSubmit={submit} noValidate className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-32 lg:pb-20 grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] gap-8 lg:gap-14 items-start">
      <div className={`${stage < 3 ? "hidden" : "hidden lg:block"} lg:order-last lg:sticky lg:top-28 min-w-0 scroll-mt-24`}>
        {bag && <div className="rounded-2xl sm:rounded-3xl bg-[#f0ece5] overflow-hidden border border-[#e8e1d7]">
          <div className="px-5 pt-5 sm:px-7 sm:pt-6 flex items-center justify-between gap-3">
            <h2 className="text-sm font-medium">{copy.preview}</h2>
            <button type="button" aria-label={copy.reset} title={copy.reset} onClick={() => model && selectModel(model, true, selection?.designId)} className="h-10 w-10 rounded-full border border-[#d7cfc2] flex items-center justify-center hover:bg-white"><RotateCcw className="h-4 w-4" /></button>
          </div>
          <BagPreview bag={bag} label={`${resolveTranslation(bag.modelName, locale)} · ${resolveTranslation(bag.materialName, locale)}`} className="w-full h-[245px] sm:h-[350px] lg:h-[min(30vh,300px)]" />
          <div className="px-5 pb-5 sm:px-7 sm:pb-7 flex gap-4 items-center">
            {imageUrl && !design && <div className="h-16 w-14 sm:h-20 sm:w-16 rounded-lg shrink-0 overflow-hidden bg-white"><Image src={imageUrl} alt={copy.photo} width={64} height={80} className="w-full h-full object-cover" /></div>}
            <div><p className="text-sm font-medium">{resolveTranslation(bag.modelName, locale)}</p><p className="text-xs mt-1 leading-relaxed text-[#776b5d]">{copy.previewNote}</p></div>
          </div>
        </div>}
        {bag && <div className="hidden lg:block mt-5 rounded-2xl bg-white border border-[#e8e1d7] p-6 space-y-5">
          <details><summary className="font-display text-2xl cursor-pointer">{copy.summary}</summary><div className="pt-5 space-y-5"><ConfigurationSummary bag={bag} locale={locale} />{priceRows}</div></details>
          <div aria-live="polite" className="flex justify-between items-center pt-3 border-t border-[#eee8df]"><span className="font-medium">{copy.total}</span><strong className="text-2xl tabular-nums">{money(unitPrice)}</strong></div>
          <p className="text-xs text-[#71685e] leading-relaxed">{copy.delivery}</p>
          <button type="submit" disabled={!ready || !bag || stage < 4} className="w-full rounded-full py-3.5 px-5 bg-[#25221e] text-white text-sm font-medium flex items-center justify-center gap-3 disabled:opacity-40">{actionLabel}<ArrowRight className="h-4 w-4" /></button>
        </div>}
      </div>
      <div className="min-w-0 space-y-8 sm:space-y-10">
        <section className="space-y-4">{step('1', copy.type, 'type')}
          <div className="grid grid-cols-2 gap-2.5">{BAG_TYPES.filter(type => !activeCollection || models.some(m => m.type === type)).map(type => <button key={type} type="button" disabled={!ready || !models.some(m => m.type === type)} onClick={() => { if (type === chosenType) return; setCompletedSteps(new Set()); setActiveStep('1'); setChosenType(type); setSelection(null); setStage(2); setNotice(''); setShowErrors(false); }} aria-pressed={chosenType === type} className={`min-h-12 px-3 py-3 text-sm rounded-xl border transition-colors disabled:opacity-40 ${chosenType === type ? 'bg-[#29251f] border-[#29251f] text-white' : 'bg-white border-[#ddd5c9] hover:border-[#9c8a72]'}`}>{copy.types[type]}</button>)}</div>
        </section>
        <>{stage >= 2 && <section className="space-y-4">{step('2', copy.model, 'model')}
          {!choiceModels.length && <p role="status" className="text-sm text-stone-500">{copy.empty}</p>}
          <div className="grid grid-cols-3 gap-2 sm:gap-3">{choiceModels.flatMap(m => {
            const p = products.find(p => p.id === m.productId)!;
            const options = m.designs ? m.designs.filter(d => d.enabled) : [undefined];
            return options.map(option => {
              const key = option?.id ?? m.productId;
              if (seenDesigns.has(key)) return null;
              seenDesigns.add(key);
              const selected = model?.productId === p.id && selection?.designId === option?.id;
              const initial = initialDesignConfiguration(configurator, m, option?.id);
              if (!initial) return null;
              // Apply current material and each part's colour to every model thumbnail.
              let thumbnail: ReturnType<typeof configureBag>;
              const palette = selection ? availableColors(configurator, m, selection.materialId) : [];
              const next = selection && m.materialIds.includes(selection.materialId) && palette.length ? {
                ...initial, materialId: selection.materialId,
                colors: Object.fromEntries((option?.parts ?? m.parts).map(part => [part, palette.some(c => c.id === selection.colors[part]) ? selection.colors[part]! : palette[0]!.id])) as BagConfiguration['colors'],
              } : initial;
              if (selection?.partMaterials) {
                next.partMaterials = Object.fromEntries((option?.parts ?? m.parts).filter(part => selection.partMaterials?.[part] && configurator.materials.some(f => f.id === selection.partMaterials![part] && f.enabled && m.materialIds.includes(f.id)) && availableColors(configurator, m, selection.partMaterials[part]!).length).map(part => [part, selection.partMaterials![part]]));
                for (const part of (option?.parts ?? m.parts)) { const palette = availableColors(configurator, m, next.partMaterials[part] ?? next.materialId); next.colors[part] = palette.some(c => c.id === selection.colors[part]) ? selection.colors[part]! : palette[0]!.id; }
              }
              try { thumbnail = configureBag(products, configurator, next); } catch { thumbnail = configureBag(products, configurator, initial); }
              const title = resolveTranslation(option?.name ?? p.name, locale);
              return <button type="button" disabled={!ready} key={`${p.id}:${option?.id ?? 'base'}`} onClick={() => selectModel(m, false, option?.id)} aria-pressed={selected} className={`text-left rounded-xl overflow-hidden border bg-white transition-colors ${selected ? 'border-[#8c7556] ring-1 ring-[#8c7556]' : 'border-[#e2dbd0] hover:border-[#9c8a72]'}`}>
                <div className="relative bg-[#f1eeea]"><BagPreview bag={thumbnail} label={title} className="w-full aspect-[4/5]" />{selected && <span className="absolute top-2 right-2 h-5 w-5 bg-[#29251f] text-white rounded-full flex items-center justify-center"><Check className="h-3 w-3" /></span>}</div>
                <div className="p-2 sm:p-3"><p className="text-xs sm:text-sm leading-relaxed font-medium line-clamp-2">{title}</p><p className="text-xs sm:text-sm font-semibold mt-1">{money(thumbnail.basePricePln)}</p></div>
              </button>;
            });
          })}</div>

        </section>}
        </>
        {stage >= 3 && model && selection && <div className="space-y-8 sm:space-y-10">
          {bag && <MobileBagPreview bag={bag} locale={locale} open={previewOpen} onOpenChange={setPreviewOpen} />}
          <section className="space-y-4">{step('3', `${copy.fabricFor} — ${copy.fabricParts.body}`, 'material')}
            <div className="grid grid-cols-2 gap-3">{configurator.materials.filter(m => m.enabled && model.materialIds.includes(m.id) && availableColors(configurator, model, m.id).length).map(material => <button key={material.id} type="button" onClick={() => selectMaterial(material.id)} aria-pressed={stage >= 4 && selection.materialId === material.id} className={`text-left rounded-xl p-2.5 sm:p-3 bg-white border ${stage >= 4 && selection.materialId === material.id ? 'border-[#8c7556] ring-1 ring-[#8c7556]' : 'border-[#e2dbd0] hover:border-[#9c8a72]'}`}>
              {material.imageUrl ? <Image src={material.imageUrl} alt={resolveTranslation(material.name, locale)} width={220} height={110} className="w-full aspect-[2/1] object-cover rounded-lg" /> : <MaterialSwatch color={bag?.colors.body?.hex ?? '#c8b69c'} texture={material.texture} className="w-full aspect-[2/1] rounded-lg" />}
              <div className="pt-2.5 flex items-start justify-between gap-2"><span className="text-sm font-medium leading-snug">{resolveTranslation(material.name, locale)}</span>{stage >= 4 && selection.materialId === material.id && <Check className="w-4 h-4 shrink-0" />}</div><p className="mt-1 text-xs text-[#776b5d]">+ {money(material.surchargePln)}</p>
            </button>)}</div>
          </section>
          {stage >= 4 && BAG_PARTS.filter(part => model.parts.includes(part)).map((part, index) => <section key={part} className="space-y-4">
            {part !== 'body' && <>
              {step(String(3 + index * 2), `${copy.fabricFor} — ${copy.fabricParts[part]}`, 'material')}
              <div className="grid grid-cols-2 gap-3">{configurator.materials.filter(m => m.enabled && model.materialIds.includes(m.id) && availableColors(configurator, model, m.id).length).map(material => <button key={material.id} type="button" onClick={() => selectMaterial(material.id, part)} aria-pressed={(selection.partMaterials?.[part] ?? selection.materialId) === material.id} className={`text-left rounded-xl p-2.5 border bg-white ${(selection.partMaterials?.[part] ?? selection.materialId) === material.id ? 'border-[#8c7556] ring-1 ring-[#8c7556]' : 'border-[#e2dbd0]'}`}>
                {material.imageUrl ? <Image src={material.imageUrl} alt={resolveTranslation(material.name, locale)} width={220} height={110} className="w-full aspect-[2/1] object-cover rounded-lg" /> : <MaterialSwatch color={bag?.colors[part]?.hex ?? '#8ab9d1'} texture={material.texture} className="w-full aspect-[2/1] rounded-lg" />}
                <span className="mt-2 block text-sm font-medium">{resolveTranslation(material.name, locale)}</span>
              </button>)}</div>
            </>}
            {step(String(4 + index * 2), `${copy.colorFor} — ${copy.fabricParts[part]}`, 'color')}
            <fieldset className="rounded-xl border border-[#e6dfd4] bg-white p-4 scroll-mt-[250px]"><legend className="sr-only">{copy.partNames[part]}</legend>
              <div className="flex flex-wrap gap-2.5">{availableColors(configurator, model, selection.partMaterials?.[part] ?? selection.materialId).map(color => <label key={color.id} title={resolveTranslation(color.name, locale)} className="relative cursor-pointer">
                <input type="radio" className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0" name={`color-${part}`} checked={selection.colors[part] === color.id} onChange={() => setSelection({ ...selection, colors: { ...selection.colors, [part]: color.id } })} aria-label={resolveTranslation(color.name, locale)} />
                <span className="h-11 w-11 flex items-center justify-center rounded-full border border-black/15 ring-offset-2 peer-checked:ring-1 peer-checked:ring-[#6e5b41] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4" style={{ backgroundColor: color.hex }}>{selection.colors[part] === color.id && <Check className="w-4 h-4 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]" />}</span>
              </label>)}</div><p className="mt-3 text-xs text-[#776b5d]">{resolveTranslation(bag?.colors[part]?.name, locale)}</p>
            </fieldset>
          </section>)}
          {stage >= 4 && <section className="space-y-4">{step(String(extraStep), copy.extras, 'extras')}
            <div className="rounded-xl border border-[#e6dfd4] bg-white divide-y divide-[#e6dfd4]">
              {!!model.hardwareChoices?.length && <div className="p-4 space-y-3"><label className="flex items-center gap-3 text-sm cursor-pointer"><input type="checkbox" checked={selection.hardware !== undefined} onChange={event => { const next = { ...selection }; if (event.target.checked) next.hardware = model.hardwareChoices![0]; else delete next.hardware; setSelection(next); }} className="h-4 w-4 accent-stone-800" /><span>{copy.hardware}</span></label>
                {selection.hardware !== undefined && <fieldset className="pl-7"><legend className="sr-only">{copy.hardware}</legend><div className="flex flex-wrap gap-3">{model.hardwareChoices.map(finish => <label key={finish} className="flex gap-2 items-center text-sm border rounded-lg px-3 py-2.5 cursor-pointer"><input type="radio" name="hardware" value={finish} checked={selection.hardware === finish} onChange={() => setSelection({ ...selection, hardware: finish })} className="accent-stone-800" /><span className="w-4 h-4 rounded-full border border-black/10" style={{ background: finish === 'gold' ? '#c3a468' : '#b7bdc5' }} />{copy[finish]}</label>)}</div></fieldset>}
              </div>}
              {model.pocket && <label className="flex items-center gap-3 p-4 text-sm cursor-pointer"><input type="checkbox" className="w-4 h-4 accent-[#29251f]" checked={selection.pocket} onChange={e => setSelection({ ...selection, pocket: e.target.checked })} /><span className="flex-1">{copy.pocket}</span><span className="whitespace-nowrap">+ {money(configurator.extras.pocket)}</span></label>}
              {(['handles', 'strap'] as const).filter(part => model.parts.includes(part)).map(part => {
                const on = part === 'handles' ? handleOn : strapOn; const value = part === 'handles' ? handleValue : strapValue; const range = part === 'handles' ? model.handleRange : model.strapRange; const isValid = part === 'handles' ? handleValid : strapValid;
                return <div key={part} className="p-4"><label className="flex items-center gap-3 text-sm cursor-pointer"><input type="checkbox" className="w-4 h-4 accent-[#29251f]" checked={on} onChange={e => lengthChange(part, value, e.target.checked)} /><span className="flex-1">{copy[part]}</span><span className="whitespace-nowrap">+ {money(configurator.extras[part])}</span></label>
                  {on && <div className="mt-4 pl-7 space-y-2"><label htmlFor={`design-${part}`} className="block text-xs">{copy.length} · {range[0]}–{range[1]}</label><input id={`design-${part}`} type="number" inputMode="numeric" min={range[0]} max={range[1]} step="1" enterKeyHint="done" onFocus={() => setEditingLength(true)} onBlur={() => setEditingLength(false)} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); event.currentTarget.blur(); } }} required value={value} onChange={e => lengthChange(part, e.target.value, true)} aria-invalid={showErrors && !isValid} aria-describedby={`design-${part}-help`} className="w-full max-w-48 px-3 py-2.5 rounded-lg border border-[#bfb5a6] bg-white text-base focus:outline-2 focus:outline-offset-2" /><p id={`design-${part}-help`} className={`text-xs leading-relaxed ${showErrors && !isValid ? 'text-red-700' : 'text-[#776b5d]'}`}>{showErrors && !isValid ? copy.lengthError : copy.measure}</p></div>}
                </div>;
              })}
            </div>
          </section>}
          {stage >= 4 && <label className="block space-y-2 text-sm"><span className="font-medium">{copy.wishes}</span><textarea rows={3} maxLength={500} onFocus={() => setEditingLength(true)} onBlur={() => setEditingLength(false)} value={selection.note ?? ''} onChange={event => setSelection({ ...selection, note: event.target.value })} className="block w-full rounded-xl border border-[#d8cebf] bg-white p-3 text-base" /></label>}
          {stage >= 4 && <p className="text-xs leading-relaxed text-stone-500">{copy.mixedPrice}</p>}
          {stage >= 4 && <ComplementaryProducts key={model.productId} locale={locale} model={model} />}
        </div>}
        <div role="status" className="text-xs leading-relaxed text-[#776b5d]">{notice}</div>
        {stage >= 3 && !bag && ready && <p role="alert" className="text-sm text-red-700">{copy.unavailable}</p>}
        {bag && stage >= 4 && <div className="space-y-4 border-t border-[#e6dfd4] pt-6">{step(String(extraStep + 1), copy.summary, 'summary')}<ConfigurationSummary bag={bag} locale={locale} />{priceRows}<div aria-live="polite" className="flex items-center justify-between border-t border-stone-200 pt-4"><span>{copy.total}</span><strong className="text-xl">{money(unitPrice)}</strong></div><p className="text-xs text-[#776b5d] leading-relaxed">{copy.delivery}</p><button type="submit" disabled={!ready || !bag} className="w-full rounded-full bg-[#29251f] px-5 py-3.5 text-sm font-medium text-white">{actionLabel}</button></div>}
      </div>
      {stage >= 3 && !editingLength && <div className="fixed lg:hidden inset-x-0 bottom-0 z-30 bg-[#fdfcf9]/95 backdrop-blur-md border-t border-[#e0d8cc] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center justify-between gap-3">
        <div aria-live="polite" className="shrink-0"><p className="text-[10px] text-[#776b5d]">{copy.total}</p><strong className="block text-lg tabular-nums">{money(unitPrice)}</strong></div>
        <button type="button" aria-label={copy.preview} onClick={() => setPreviewOpen(true)} className="w-11 h-11 shrink-0 rounded-full border border-[#d3c9ba] flex items-center justify-center"><Eye className="w-4 h-4" /></button>
        <button type="submit" disabled={!ready || !bag || stage < 4} className="min-h-11 px-4 py-2.5 rounded-full bg-[#29251f] text-white text-xs font-medium flex-1 max-w-64 disabled:opacity-40">{actionLabel}</button>
      </div>}
    </form>
  </div>;
}
