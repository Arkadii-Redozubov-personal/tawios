'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown } from 'lucide-react';

interface CatalogDropdownProps {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChange: (value: string) => void;
}

export function CatalogDropdown({ label, value, options, open, onOpenChange, onChange }: CatalogDropdownProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const focusOptions = useRef(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === value));

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) onOpenChange(false);
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (open && focusOptions.current) items.current[activeIndex]?.focus({ preventScroll: true });
  }, [open, activeIndex]);

  function show() {
    focusOptions.current = true;
    setActiveIndex(selectedIndex);
    onOpenChange(true);
    if (open) items.current[selectedIndex]?.focus({ preventScroll: true });
  }

  function handleKeys(event: KeyboardEvent<HTMLDivElement>) {
    focusOptions.current = true;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onOpenChange(false);
      trigger.current?.focus({ preventScroll: true });
    } else if (event.key === 'Tab') {
      onOpenChange(false);
    } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      if (event.key === 'Home') setActiveIndex(0);
      else if (event.key === 'End') setActiveIndex(options.length - 1);
      else setActiveIndex((index) => (index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length);
    }
  }

  return <div ref={root} className="relative flex-1 min-w-0" onMouseEnter={() => { if (window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)').matches) { focusOptions.current = false; setActiveIndex(selectedIndex); onOpenChange(true); } }} onMouseLeave={() => { if (window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)').matches) onOpenChange(false); }}>
    <button ref={trigger} type="button" aria-label={`${label}: ${options[selectedIndex]?.label}`}
      aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? id : undefined}
      onClick={event => open && (event.detail === 0 || !window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)').matches) ? onOpenChange(false) : show()}
      onKeyDown={(event) => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); show(); }
      }}
      className={`flex w-full items-center justify-between gap-2 h-10 px-3 rounded-lg border bg-white text-left transition-colors ${open ? 'border-black' : 'border-[#e5e5e5] hover:border-[#999]'}`}>
      <span className="truncate text-xs text-[#333]">{options[selectedIndex]?.label}</span>
      <ChevronDown aria-hidden="true" className={`w-3.5 h-3.5 shrink-0 text-[#777] transition-transform ${open ? 'rotate-180' : ''}`} />
    </button>
    {open && <div id={id} role="listbox" aria-label={label} onKeyDown={handleKeys}
      className="tawios-fade-down absolute inset-x-0 top-full z-40 max-h-[min(18rem,50dvh)] overflow-y-auto overscroll-contain rounded-xl border border-[#e5e5e5] bg-white p-1.5 shadow-[0_12px_30px_rgba(0,0,0,0.10)]">
      {options.map((option, index) => <button key={option.value} type="button" role="option"
        ref={(element) => { items.current[index] = element; }} tabIndex={-1} aria-selected={value === option.value}
        onFocus={() => setActiveIndex(index)}
        onClick={() => {
          onOpenChange(false);
          trigger.current?.focus({ preventScroll: true });
          if (option.value !== value) onChange(option.value);
        }}
        className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-3 text-left text-xs leading-relaxed transition-colors focus-visible:outline-none focus-visible:bg-[#f1f1f1] hover:bg-[#f5f5f5] ${value === option.value ? 'font-semibold text-black bg-[#f7f7f7]' : 'text-[#666]'}`}>
        <span>{option.label}</span>
        {value === option.value && <Check aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />}
      </button>)}
    </div>}
  </div>;
}
