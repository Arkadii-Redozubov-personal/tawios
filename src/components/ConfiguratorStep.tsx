import Image from 'next/image';
import { Check, ClipboardCheck, Palette, Shapes, ShoppingBag, SlidersHorizontal, SwatchBook } from 'lucide-react';
import type { ConfiguratorStepKind } from '@/lib/configurator';

const icons = { type: ShoppingBag, model: Shapes, material: SwatchBook, color: Palette, extras: SlidersHorizontal, summary: ClipboardCheck };
export function ConfiguratorStep({ number, title, kind, active, complete, imageUrl }: {
  number: string; title: string; kind: ConfiguratorStepKind; active: boolean; complete: boolean; imageUrl?: string;
}) {
  const Icon = icons[kind];
  const words = title.trim().split(/\s+/);
  const lastWord = words.pop();
  return <h2 data-configurator-step={number} aria-current={active ? 'step' : undefined} style={{ fontFamily: 'var(--font-manrope), ui-sans-serif, system-ui, sans-serif', letterSpacing: 'normal' }} className="grid grid-cols-[auto_minmax(0,1fr)_20px] items-start gap-x-2.5 rounded-xl border border-[#ddd5ca] bg-[#f5f2ed] px-4 py-4 font-sans text-[#332e28]">
    <span className="text-[23px] font-semibold leading-6 tabular-nums sm:text-[27px]">{number}.</span>
    <span className="min-w-0"><span className="block text-base font-semibold leading-6 sm:text-lg">{words.length ? `${words.join(' ')} ` : ''}<span className="inline-flex items-center gap-1.5 whitespace-nowrap align-top">{lastWord}<span className="inline-flex h-5 w-5 shrink-0 self-center" aria-hidden="true">{imageUrl ? <Image src={imageUrl} alt="" width={20} height={20} className="h-5 w-5 object-contain" /> : <Icon className="h-5 w-5" strokeWidth={1.5} />}</span></span></span></span>
    <span className="mt-0.5 h-5 w-5" aria-hidden="true">{complete && !active && <Check className="h-5 w-5 text-[#5e705b]" />}</span>
  </h2>;
}
