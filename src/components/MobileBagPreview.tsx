'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Maximize2, X } from 'lucide-react';
import { resolveTranslation } from '@/i18n';
import { configuratorCopy } from '@/i18n/configurator-copy';
import type { ConfiguredBag } from '@/lib/configurator';
import type { Locale } from '@/lib/types';
import { BagPreview } from './BagPreview';
import { ConfigurationSummary } from './ConfigurationSummary';

export function MobileBagPreview({ bag, locale, open, onOpenChange }: {
  bag: ConfiguredBag; locale: Locale; open: boolean; onOpenChange: (open: boolean) => void;
}) {
  const copy = configuratorCopy(locale);
  const dialog = useRef<HTMLDivElement>(null);
  const compactCard = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const measure = () => {
      if (!compactCard.current || window.innerWidth >= 1024) return;
      const top = window.innerWidth >= 640 ? 68 : 60;
      setStuck(compactCard.current.getBoundingClientRect().top <= top + 1);
    };
    measure();
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    return () => { window.removeEventListener('scroll', measure); window.removeEventListener('resize', measure); };
  }, []);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.current?.querySelector<HTMLButtonElement>('button')?.focus();
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); onOpenChange(false); }
      if (event.key !== 'Tab') return;
      const items = dialog.current?.querySelectorAll<HTMLElement>('button, a[href], input, select, textarea, summary, [tabindex="0"]');
      if (!items?.length) return;
      const first = items[0]; const last = items[items.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', keydown);
    return () => { document.body.style.overflow = overflow; document.removeEventListener('keydown', keydown); previous?.focus({ preventScroll: true }); };
  }, [open, onOpenChange]);

  return <>
    <div ref={compactCard} className="lg:hidden sticky top-15 sm:top-[68px] z-20 -mx-1 px-1 py-2 bg-[#fdfcf9]/95 backdrop-blur-md">
      <button type="button" onClick={() => onOpenChange(true)} aria-label={copy.expandPreview} className={`w-full grid items-center gap-x-3 rounded-2xl border border-[#dcd4c8] bg-[#f0ece5] px-4 py-3 text-left shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 ${stuck ? 'grid-cols-[minmax(0,1fr)_auto] gap-y-1' : 'grid-cols-1 gap-y-2 sm:px-6 sm:py-4'}`}>
        <div className="min-w-0"><p className={`${stuck ? 'text-xs' : 'text-sm'} text-[#776b5d]`}>{copy.preview}</p><p className={`${stuck ? 'text-base' : 'text-xl sm:text-2xl'} mt-1 font-medium leading-snug break-words`}>{resolveTranslation(bag.modelName, locale)}</p></div>
        <BagPreview bag={bag} label={copy.preview} className={`${stuck ? "col-start-2 row-start-1 row-span-2 h-[clamp(84px,18svh,144px)] max-w-[38vw]" : "h-[clamp(190px,30svh,250px)] w-full"} justify-self-center transition-[height] duration-200 motion-reduce:transition-none`} />
        <div className={`min-w-0 ${stuck ? 'col-start-1 row-start-2' : 'flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-[#dcd4c8] pt-3'}`}><p className={`${stuck ? 'text-xs' : 'text-sm'} text-[#776b5d] break-words`}>{resolveTranslation(bag.materialName, locale)}</p><span className={`${stuck ? 'mt-2 text-xs' : 'text-sm'} inline-flex items-center gap-2 underline underline-offset-2`}><Maximize2 className="h-4 w-4 shrink-0" aria-hidden="true" />{copy.expandPreview}</span></div>
      </button>
    </div>
    {open && createPortal(<div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm" onClick={() => onOpenChange(false)}>
      <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="bag-preview-title" onClick={event => event.stopPropagation()} className="w-full max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain rounded-2xl bg-[#fdfcf9] shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-stone-200 bg-[#fdfcf9] px-4 py-3"><h2 id="bag-preview-title" className="text-sm font-medium">{copy.preview}</h2><button type="button" aria-label={copy.closePreview} onClick={() => onOpenChange(false)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-stone-300"><X className="h-5 w-5" /></button></div>
        <BagPreview bag={bag} label={resolveTranslation(bag.modelName, locale)} className="w-full h-[min(46dvh,390px)] bg-[#f0ece5]" />
        <div className="p-5 space-y-4"><ConfigurationSummary bag={bag} locale={locale} /><p className="text-xs leading-relaxed text-stone-500">{copy.previewNote}</p></div>
      </div>
    </div>, document.body)}
  </>;
}
