'use client';

import { resolveTranslation } from '@/i18n';
import { configuratorCopy } from '@/i18n/configurator-copy';
import type { ConfiguredBag } from '@/lib/configurator';
import type { Locale } from '@/lib/types';

export function ConfigurationSummary({ bag, locale, compact = false }: { bag: ConfiguredBag; locale: Locale; compact?: boolean }) {
  const copy = configuratorCopy(locale);
  const rows = [
    [copy.model, resolveTranslation(bag.modelName, locale)],
    ...(bag.selection.hardware ? [[copy.hardware, copy[bag.selection.hardware]]] : []),
    [copy.material, resolveTranslation(bag.materialName, locale)],
    ...bag.parts.map(part => [copy.partNames[part], `${resolveTranslation(bag.materials?.[part]?.name ?? bag.materialName, locale)} · ${resolveTranslation(bag.colors[part]?.name, locale)}`]),
    ...(bag.selection.note ? [[copy.wishes, bag.selection.note]] : []),
    ...(bag.selection.pocket ? [[copy.pocket, `+${bag.pocketPricePln} zł`]] : []),
    ...(bag.parts.includes('handles') ? [[copy.handleLength, bag.selection.handleLengthCm !== undefined ? `${bag.selection.handleLengthCm} cm` : copy.standard]] : []),
    ...(bag.parts.includes('strap') ? [[copy.strapLength, bag.selection.strapLengthCm !== undefined ? `${bag.selection.strapLengthCm} cm` : copy.standard]] : []),
  ];
  const content = <dl className="space-y-1.5 text-xs leading-relaxed">{rows.map(([label, value]) => <div className="flex justify-between gap-3" key={label}><dt className="text-[#666]">{label}</dt><dd className="text-right font-medium">{value}</dd></div>)}</dl>;
  return compact ? <details className="mt-2"><summary className="text-xs underline underline-offset-4 cursor-pointer py-1">{copy.custom}</summary><div className="pt-2">{content}</div></details> : content;
}
