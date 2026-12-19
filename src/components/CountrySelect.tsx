'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import type { Locale } from '@/lib/types';
import { countryOptions, normalizeCountrySearch } from '@/lib/countries';
import { CHECKOUT_COPY } from '@/i18n/checkout-copy';

export function CountrySelect({ locale, label, value, onChange, error }: {
  locale: Locale; label: string; value: string; onChange: (code: string) => void; error?: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const focusSearch = useRef(true);
  const input = useRef<HTMLInputElement>(null);
  const options = useMemo(() => countryOptions(locale), [locale]);
  const copy = CHECKOUT_COPY[locale];
  const query = normalizeCountrySearch(search);
  const filtered = options.filter((option) => normalizeCountrySearch(`${option.name} ${option.english} ${option.code}`).includes(query));

  useEffect(() => {
    if (!open) return;
    if (focusSearch.current) input.current?.focus();
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  useEffect(() => {
    if (open && focusSearch.current) document.getElementById(`country-option-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  function choose(code: string) {
    onChange(code);
    setOpen(false);
    trigger.current?.focus();
  }

  return <div ref={root} className="relative" onMouseEnter={() => { if (window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)').matches) { focusSearch.current = false; setOpen(true); setSearch(''); setActive(0); } }} onMouseLeave={() => { if (window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)').matches) setOpen(false); }}>
    <label htmlFor="co-country" className="block text-sm font-medium mb-2">{label} *</label>
    <button ref={trigger} id="co-country" type="button" aria-haspopup="listbox" aria-expanded={open}
      aria-controls="country-options" aria-describedby={error ? 'country-error' : undefined}
      onClick={event => { focusSearch.current = true; if (open && event.detail > 0 && window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)').matches) { input.current?.focus(); return; } setOpen(!open); setSearch(''); setActive(0); }}
      onKeyDown={(event) => { if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); focusSearch.current = true; setOpen(true); setSearch(''); setActive(0); } }}
      className={`flex w-full items-center justify-between gap-3 rounded-xl border bg-white px-4 py-3.5 text-left text-sm focus-visible:outline-2 focus-visible:outline-offset-2 ${error ? 'border-red-600' : 'border-[#ddd]'}`}>
      <span>{options.find((option) => option.code === value)?.name ?? label}</span><ChevronDown className="h-4 w-4 shrink-0" />
    </button>
    {open && <div className="absolute top-full left-0 right-0 z-30 rounded-xl border border-[#ddd] bg-white shadow-xl overflow-hidden"
      onKeyDown={(event) => {
        if (event.key === 'Escape') { event.preventDefault(); setOpen(false); trigger.current?.focus(); }
        if (event.key === 'Tab') setOpen(false);
      }}>
      <div className="relative p-3 border-b border-[#eee]">
        <Search className="absolute left-6 top-6 h-4 w-4 text-[#777]" />
        <input ref={input} role="combobox" aria-label={copy.searchCountry} aria-expanded="true" aria-autocomplete="list"
          aria-controls="country-options" aria-activedescendant={filtered[active] ? `country-option-${active}` : undefined}
          placeholder={copy.searchCountry} value={search} autoComplete="off" onFocus={() => { focusSearch.current = true; }}
          onChange={(event) => { setSearch(event.target.value); setActive(0); }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') { event.preventDefault(); setActive(Math.min(active + 1, filtered.length - 1)); }
            if (event.key === 'ArrowUp') { event.preventDefault(); setActive(Math.max(active - 1, 0)); }
            if (event.key === 'Enter') { event.preventDefault(); if (filtered[active]) choose(filtered[active].code); }
          }}
          className="w-full rounded-lg bg-[#f5f5f5] py-2.5 pl-9 pr-3 text-sm outline-offset-2" />
      </div>
      <div id="country-options" role="listbox" aria-label={label} className="max-h-60 overflow-y-auto overscroll-contain p-1.5">
        {filtered.map((option, index) => <button key={option.code} type="button" role="option" id={`country-option-${index}`}
          aria-selected={value === option.code} tabIndex={-1} onClick={() => choose(option.code)}
          className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm text-left hover:bg-[#f5f5f5] ${index === active ? 'bg-[#f5f5f5]' : ''}`}>
          {option.name}{value === option.code && <Check className="h-4 w-4" />}
        </button>)}
        {!filtered.length && <p role="status" className="px-3 py-4 text-sm text-[#666]">{copy.noCountries}</p>}
      </div>
    </div>}
    {error && <p id="country-error" className="mt-1.5 text-xs text-red-700">{error}</p>}
  </div>;
}
