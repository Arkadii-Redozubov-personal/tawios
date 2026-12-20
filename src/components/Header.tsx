'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Globe,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { LOCALE_META, LOCALES } from '@/i18n/config';
import { buildLocalizedPath, type Dictionary } from '@/i18n';
import { COLLECTION_IDS, type ProductCollection } from '@/lib/types';
import { CATALOG_NAV_EVENT, NAV_BAG_TYPES, navigationCopy, navigationHref, type CatalogTarget } from '@/lib/catalog-navigation';
import type { Locale } from '@/lib/types';
import { CATALOG_COPY } from '@/i18n/catalog-copy';
import { TawiosLogo } from '@/components/TawiosLogo';
import { useStore } from '@/components/StoreProvider';
import { SearchDropdown } from '@/components/SearchDropdown';

interface HeaderProps {
  locale: Locale;
  dict: Dictionary;
}

/**
 * Monochrome hybrid header fusing 105.Store's centered-logo sticky bar & utility icons
 * with Mauri's inline horizontally expanding Globe language switcher pill.
 * Zero public admin links or DEMO badges.
 */
export function Header({ locale, dict }: HeaderProps) {
  const pathname = usePathname() || `/${locale}`;
  const router = useRouter();
  const {
    activeCurrencies,
    activeCurrency,
    setActiveCurrencyCode,
    cartCount,
    wishlistCount,
    setCartOpen,
  } = useStore();

  const [isScrolled, setIsScrolled] = useState(false);
  const [langHover, setLangHover] = useState(false);
  const [langPinned, setLangPinned] = useState(false);
  const [mobileLangOpen, setMobileLangOpen] = useState(false);
  const [currOpen, setCurrOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [desktopMenu, setDesktopMenu] = useState<CatalogTarget | null>(null);
  const [mobileSection, setMobileSection] = useState<CatalogTarget | null>(null);
  const [navLevel, setNavLevel] = useState<'collections' | 'types'>('types');
  const [navCollection, setNavCollection] = useState<ProductCollection>();
  const [collectionEntry, setCollectionEntry] = useState(false);
  const catalogNavRef = useRef<HTMLElement>(null);
  const navCopy = navigationCopy(locale);

  const openSection = useCallback((target: CatalogTarget, collectionsFirst = false) => {
    setNavCollection(undefined); setNavLevel(collectionsFirst ? 'collections' : 'types'); setCollectionEntry(collectionsFirst);
    setCurrOpen(false); setSearchOpen(false);
    if (window.matchMedia('(min-width: 1024px)').matches) { setDesktopMenu(target); setMobileMenuOpen(false); }
    else { setMobileSection(target); setDesktopMenu(null); setMobileMenuOpen(true); }
  }, []);
  useEffect(() => {
    const open = (event: Event) => {
      const target = (event as CustomEvent<{ target?: string }>).detail?.target;
      if (target === 'shop' || target === 'create') openSection(target, true);
    };
    window.addEventListener(CATALOG_NAV_EVENT, open);
    return () => window.removeEventListener(CATALOG_NAV_EVENT, open);
  }, [openSection]);

  const langExpanded = langHover || langPinned;

  const desktopLangRef = useRef<HTMLDivElement>(null);
  const mobileLangRef = useRef<HTMLDivElement>(null);
  const mobileCurrRef = useRef<HTMLDivElement>(null);
  const desktopCurrRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onScroll() {
      setIsScrolled(window.scrollY > 36);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (!catalogNavRef.current?.contains(target)) setDesktopMenu(null);
      if (desktopLangRef.current && !desktopLangRef.current.contains(target)) {
        setLangPinned(false);
      }
      if (mobileLangRef.current && !mobileLangRef.current.contains(target)) {
        setMobileLangOpen(false);
      }
      const insideMobileCurr = mobileCurrRef.current?.contains(target) ?? false;
      const insideDesktopCurr = desktopCurrRef.current?.contains(target) ?? false;
      if (!insideMobileCurr && !insideDesktopCurr) {
        setCurrOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(target)) {
        setSearchOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setDesktopMenu(null);
        setLangPinned(false);
        setLangHover(false);
        setMobileLangOpen(false);
        setCurrOpen(false);
        setSearchOpen(false);
        setMobileMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  useEffect(() => {
    setDesktopMenu(null);
    setMobileSection(null);
    setMobileMenuOpen(false);
    setMobileLangOpen(false);
    setCurrOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileMenuOpen]);

  function switchLocale(target: Locale) {
    setLangPinned(false);
    setLangHover(false);
    setMobileLangOpen(false);
    setMobileMenuOpen(false);
    try {
      document.cookie = `tawios_locale=${target};path=/;max-age=31536000;SameSite=Lax`;
      window.localStorage.setItem('tawios_locale', target);
    } catch {
      // ignore storage errors
    }
    const query =
      typeof window !== 'undefined'
        ? window.location.search.replace(/^\?/, '')
        : '';
    router.push(buildLocalizedPath(pathname, target, query));
  }

  const desktopNavItems = [
    { href: `/${locale}`, label: dict.nav.home, exact: true },
    { href: `/${locale}/shop`, label: CATALOG_COPY[locale].catalog, exact: false },
    { href: `/${locale}/create-bag`, label: CATALOG_COPY[locale].order, exact: false },
    { href: `/${locale}/track-order`, label: dict.nav.trackOrder, exact: false },
  ];

  const mobileNavItems = [
    { href: `/${locale}/about`, label: dict.topBar.about },
    { href: `/${locale}/track-order`, label: dict.nav.trackOrder },
    { href: `/${locale}/contact`, label: dict.nav.contact },
  ];

  function renderCatalogChoices(target: CatalogTarget, mobile = false) {
    const back = () => {
      if (collectionEntry && navLevel === 'types') { setNavLevel('collections'); setNavCollection(undefined); }
      else if (mobile) setMobileSection(null);
      else setDesktopMenu(null);
    };
    const close = () => { setDesktopMenu(null); setMobileMenuOpen(false); };
    return <div className="space-y-2">
      {mobile && <button type="button" onClick={back} className="flex min-h-11 items-center gap-2 text-xs text-stone-500"><ChevronLeft className="h-4 w-4" />{navCopy.back}</button>}
      <p className="pb-2 text-xs font-medium text-stone-500">{navCollection ? navCopy[navCollection] : target === 'shop' ? CATALOG_COPY[locale].catalog : CATALOG_COPY[locale].order}</p>
      {navLevel === 'collections' ? COLLECTION_IDS.map(id => id === 'elegant' ? <Link key={id} href={navigationHref(locale, target, target === 'create' ? 'evening' : undefined, id)} onClick={close} className="flex min-h-12 w-full items-center justify-between gap-3 border-b border-stone-100 py-3 text-left text-sm font-semibold uppercase tracking-wide">{navCopy[id]}<ChevronRight className="h-4 w-4 shrink-0" /></Link> : <button key={id} type="button" onClick={() => { setNavCollection(id); setNavLevel('types'); }} className="flex min-h-12 w-full items-center justify-between gap-3 border-b border-stone-100 py-3 text-left text-sm font-semibold uppercase tracking-wide">{navCopy[id]}<ChevronRight className="h-4 w-4 shrink-0" /></button>) : <>
        {NAV_BAG_TYPES.map(type => <Link key={type} href={navigationHref(locale, target, type, navCollection)} onClick={close} className="flex min-h-12 items-center justify-between border-b border-stone-100 py-3 text-sm font-semibold uppercase tracking-wide">{navCopy[type]}<ChevronRight className="h-4 w-4" /></Link>)}
        {target === 'shop' && <Link href={`/${locale}/shop?type=accessories`} onClick={close} className="flex min-h-12 items-center justify-between border-b border-stone-100 py-3 text-sm font-semibold uppercase tracking-wide">{dict.categories.wallets}<ChevronRight className="h-4 w-4" /></Link>}
        <Link href={navigationHref(locale, target, undefined, navCollection)} onClick={close} className="inline-flex min-h-11 items-center py-2 text-xs text-stone-500 underline underline-offset-4">{navCopy.all}</Link>
      </>}
    </div>;
  }

  const otherLocales = LOCALES.filter((l) => l !== locale);

  function renderCurrencyDropdown(align: 'left' | 'right') {
    if (!currOpen) return null;
    return (
      <div
        role="listbox"
        aria-label={dict.nav.currencyLabel}
        className={`tawios-fade-down absolute ${
          align === 'left' ? 'left-0' : 'right-0'
        } before:absolute before:inset-x-0 before:bottom-full before:h-2 mt-1.5 sm:mt-2 w-52 sm:w-64 bg-white border border-[#E5E5E5] rounded-[14px] shadow-[0_14px_36px_rgba(0,0,0,0.10)] py-2 z-50`}
      >
        {activeCurrencies.map((curr) => {
          const isSelected = curr.code === activeCurrency.code;
          return (
            <button
              key={curr.code}
              type="button"
              role="option"
              aria-selected={isSelected}
              onClick={() => {
                setActiveCurrencyCode(curr.code);
                setCurrOpen(false);
              }}
              className={`w-full px-4 py-2.5 text-left text-xs flex items-center justify-between transition-colors ${
                isSelected
                  ? 'bg-[#F4F4F4] text-[#111111] font-bold'
                  : 'text-[#111111] hover:bg-[#FAFAFA]'
              }`}
            >
              <span>
                {curr.code} · {curr.symbol}
              </span>
              <span className="text-[11px] text-[#666666] truncate ml-2">
                {curr.isBase ? 'PLN Base' : `1 PLN ≈ ${curr.rateFromPln}`}
              </span>
            </button>
          );
        })}
        <div className="mt-1 pt-2.5 px-4 border-t border-[#EAEAEA] text-[11px] text-[#666666] leading-snug">
          {dict.currency.baseCaption}
        </div>
      </div>
    );
  }

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-250 border-b ${
        isScrolled
          ? 'bg-white/95 backdrop-blur-md border-[#EAEAEA] shadow-[0_2px_12px_rgba(0,0,0,0.06)]'
          : 'bg-white border-[#EAEAEA]'
      }`}
    >
      <div
        className={`max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 grid grid-cols-[1fr_auto_1fr] items-center gap-0.5 sm:gap-4 transition-all duration-250 ${
          isScrolled ? 'h-15 sm:h-[68px]' : 'h-15 sm:h-[82px]'
        }`}
      >
        {/* LEFT CLUSTER */}
        <div className="flex items-center justify-start gap-0 sm:gap-4 min-w-0">
          <button
            type="button"
            onClick={() => {
              setMobileSection(null); setNavCollection(undefined); setNavLevel('types'); setCollectionEntry(false);
              setMobileMenuOpen(true);
              setMobileLangOpen(false);
              setCurrOpen(false);
              setSearchOpen(false);
            }}
            aria-label={dict.nav.menuOpen}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden inline-flex items-center justify-center w-8 h-11 min-[375px]:w-9 -ml-1 rounded-full text-[#111111] hover:bg-[#F4F4F4] transition-colors shrink-0"
          >
            <Menu className="w-5 h-5" strokeWidth={1.6} />
          </button>

          {/* Mobile & Tablet Compact Globe Language Icon + Currency Symbol Side-by-Side */}
          <div className="lg:hidden flex items-center gap-0 sm:gap-1 shrink-0">
            <div className="relative shrink-0" ref={mobileLangRef}>
              <button
                type="button"
                onClick={() => {
                  setMobileLangOpen((v) => !v);
                  setCurrOpen(false);
                  setSearchOpen(false);
                }}
                aria-haspopup="listbox"
                aria-expanded={mobileLangOpen}
                aria-label={`${dict.nav.languageLabel}: ${LOCALE_META[locale].nativeName}`}
                title={`${dict.nav.languageLabel} (${LOCALE_META[locale].shortCode})`}
                className={`inline-flex items-center justify-center w-8 h-11 min-[375px]:w-9 sm:w-11 lg:w-8 lg:h-8 rounded-full transition-colors ${
                  mobileLangOpen
                    ? 'bg-[#111111] text-white'
                    : 'text-[#111111] hover:bg-[#F4F4F4]'
                }`}
              >
                <Globe className="w-[18px] h-[18px]" strokeWidth={1.6} aria-hidden="true" />
              </button>

              {mobileLangOpen && (
                <div
                  role="listbox"
                  aria-label={dict.nav.languageLabel}
                  className="tawios-fade-down absolute left-0 mt-1.5 w-44 bg-white border border-[#E5E5E5] rounded-[12px] shadow-lg py-1.5 z-50 overflow-hidden"
                >
                  {LOCALES.map((loc) => {
                    const meta = LOCALE_META[loc];
                    const active = loc === locale;
                    return (
                      <button
                        key={loc}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => switchLocale(loc)}
                        className={`w-full px-3.5 py-2 text-left text-xs flex items-center justify-between transition-colors ${
                          active
                            ? 'bg-[#F4F4F4] text-[#111111] font-bold'
                            : 'text-[#111111] hover:bg-[#FAFAFA]'
                        }`}
                      >
                        <span>{meta.nativeName}</span>
                        <span className="font-semibold tracking-[0.12em] text-[#555555]">
                          {meta.shortCode}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="relative shrink-0" ref={mobileCurrRef}>
              <button
                type="button"
                onClick={() => {
                  setCurrOpen((v) => !v);
                  setMobileLangOpen(false);
                  setSearchOpen(false);
                }}
                aria-haspopup="listbox"
                aria-expanded={currOpen}
                aria-label={`${dict.nav.currencyLabel}: ${activeCurrency.code}`}
                title={`${dict.nav.currencyLabel} (${activeCurrency.code})`}
                className="inline-flex items-center justify-center w-8 h-11 min-[375px]:w-9 sm:w-11 text-[13px] sm:text-[16px] font-semibold leading-none"
              >
                <span className={`inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-full border transition-colors ${
                  currOpen
                    ? 'bg-[#111111] text-white border-[#111111]'
                    : 'bg-[#F7F7F7] text-[#111111] border-[#D4D4D4] hover:border-[#111111] hover:bg-[#EFEFEF]'
                }`}>{activeCurrency.symbol}</span>
              </button>
              {renderCurrencyDropdown('left')}
            </div>
          </div>

          {/* Primary Desktop Navigation */}
          <nav ref={catalogNavRef} aria-label="Main navigation" className="hidden lg:flex items-center lg:gap-4 xl:gap-5 2xl:gap-6">
            {desktopNavItems.map((item) => {
              const isActive = item.exact
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
              const target: CatalogTarget | null = item.href.endsWith('/shop') ? 'shop' : item.href.endsWith('/create-bag') ? 'create' : null;
              if (target) return <div key={item.href} className="relative" onMouseEnter={() => { if (window.matchMedia('(hover: hover) and (pointer: fine)').matches && desktopMenu !== target) openSection(target); }} onMouseLeave={() => setDesktopMenu(null)} onBlur={event => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node)) setDesktopMenu(null); }}>
                <button type="button" aria-expanded={desktopMenu === target} aria-controls={`desktop-${target}-submenu`} onClick={event => { if (desktopMenu === target) { if (event.detail === 0 || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) setDesktopMenu(null); } else openSection(target); }} className={`inline-flex items-center gap-1 whitespace-nowrap border-b-2 py-1 lg:text-[10px] xl:text-[11.5px] font-semibold uppercase lg:tracking-[0.04em] xl:tracking-[0.08em] ${isActive ? 'border-black' : 'border-transparent'}`}>{item.label}<ChevronDown className={`h-3 w-3 transition-transform ${desktopMenu === target ? 'rotate-180' : ''}`} /></button>
                {desktopMenu === target && <div id={`desktop-${target}-submenu`} className="absolute left-0 top-full pt-3 w-64 z-50"><div className="rounded-xl border border-stone-200 bg-white p-4 shadow-lg">{renderCatalogChoices(target)}</div></div>}
              </div>;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`lg:text-[10px] xl:text-[11.5px] font-semibold uppercase lg:tracking-[0.04em] xl:tracking-[0.08em] transition-colors duration-200 whitespace-nowrap py-1 border-b-2 ${
                    isActive
                      ? 'text-[#111111] border-[#111111]'
                      : 'text-[#111111] border-transparent hover:text-[#666666]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* CENTER: Prominent Dead-Center TAWIOS Wordmark */}
        <Link
          href={`/${locale}`}
          aria-label={dict.nav.homeAria}
          className="flex items-center justify-center shrink-0"
        >
          <TawiosLogo
            className={`transition-all duration-250 tracking-[0.14em] sm:tracking-[0.18em] xl:tracking-[0.22em] ${
              isScrolled
                ? 'text-[19px] sm:text-[26px] lg:text-[25px] xl:text-[32px]'
                : 'text-[21px] sm:text-[28px] lg:text-[27px] xl:text-[36px]'
            }`}
          />
        </Link>

        {/* RIGHT CLUSTER */}
        <div className="flex items-center justify-end gap-0 sm:gap-2">
          {/* Desktop Mauri Inline Horizontally Expanding Globe Language Pill */}
          <div
            ref={desktopLangRef}
            className="hidden lg:flex items-center"
            onMouseEnter={() => setLangHover(true)}
            onMouseLeave={() => setLangHover(false)}
          >
            <div
              role="group"
              aria-label={dict.nav.languageLabel}
              className={`h-9 rounded-full flex items-center bg-white border px-3 transition-all duration-300 ${
                langExpanded
                  ? 'border-[#111111] shadow-[0_6px_20px_rgba(0,0,0,0.06)]'
                  : 'border-[#E0E0E0] hover:border-[#111111]'
              }`}
            >
              <button
                type="button"
                onClick={() => setLangPinned((v) => !v)}
                aria-expanded={langExpanded}
                aria-label={dict.nav.languageLabel}
                className="inline-flex items-center gap-1.5 text-[#111111] shrink-0 focus:outline-none"
              >
                <Globe className="w-[15px] h-[15px] text-[#111111]" strokeWidth={1.6} aria-hidden="true" />
                <span className="text-[12px] font-bold tracking-[0.1em] uppercase border-b border-[#111111] leading-tight">
                  {LOCALE_META[locale].shortCode}
                </span>
              </button>

              <div
                className={`flex items-center overflow-hidden transition-all duration-400 ease-out ${
                  langExpanded
                    ? 'max-w-[140px] opacity-100 ml-2.5 gap-2.5'
                    : 'max-w-0 opacity-0 ml-0 gap-0 pointer-events-none'
                }`}
                aria-hidden={!langExpanded}
              >
                {otherLocales.map((loc) => {
                  const meta = LOCALE_META[loc];
                  return (
                    <button
                      key={loc}
                      type="button"
                      tabIndex={langExpanded ? 0 : -1}
                      onClick={() => switchLocale(loc)}
                      title={meta.nativeName}
                      className="text-[12px] font-medium tracking-[0.1em] uppercase text-[#666666] hover:text-[#111111] whitespace-nowrap transition-colors py-0.5"
                    >
                      {meta.shortCode}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Desktop Currency Pill */}
          <div className="hidden lg:block relative shrink-0" ref={desktopCurrRef} onMouseEnter={() => { if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) { setCurrOpen(true); setDesktopMenu(null); } }} onMouseLeave={() => setCurrOpen(false)}>
            <button
              type="button"
              onClick={() => {
                setCurrOpen((v) => !v);
                setSearchOpen(false);
                setMobileLangOpen(false);
              }}
              aria-haspopup="listbox"
              aria-expanded={currOpen}
              aria-label={dict.nav.currencyLabel}
              className="inline-flex items-center gap-1 h-9 px-3 rounded-full border border-[#E0E0E0] bg-white hover:border-[#111111] text-[#111111] text-xs font-semibold tracking-wider tabular-nums transition-colors"
            >
              <span>{activeCurrency.code}</span>
              <ChevronDown
                className={`w-3 h-3 text-[#666666] transition-transform ${
                  currOpen ? 'rotate-180' : ''
                }`}
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </button>

            {renderCurrencyDropdown('right')}
          </div>

          {/* Account / Profile Icon */}
          <Link
            href={`/${locale}/account`}
            aria-label={dict.nav.account}
            title={dict.nav.account}
            className="hidden sm:inline-flex items-center justify-center w-11 h-11 lg:w-9 lg:h-9 rounded-full text-[#111111] hover:bg-[#F4F4F4] transition-colors"
          >
            <User className="w-[19px] h-[19px]" strokeWidth={1.6} aria-hidden="true" />
          </Link>

          {/* Live Search Button + Dropdown */}
          <div className="static lg:relative" ref={searchRef}>
            <button
              type="button"
              onClick={() => {
                setSearchOpen((v) => !v);
                setCurrOpen(false);
                setMobileLangOpen(false);
              }}
              aria-expanded={searchOpen}
              aria-label={dict.nav.search}
              title={dict.nav.search}
              className={`inline-flex items-center justify-center w-8 h-11 min-[375px]:w-9 sm:w-11 lg:w-9 lg:h-9 rounded-full transition-colors ${
                searchOpen
                  ? 'bg-[#111111] text-white'
                  : 'text-[#111111] hover:bg-[#F4F4F4]'
              }`}
            >
              {searchOpen ? (
                <X className="w-[17px] sm:w-[18px] h-[17px] sm:h-[18px]" strokeWidth={1.7} aria-hidden="true" />
              ) : (
                <Search className="w-[17px] sm:w-[19px] h-[17px] sm:h-[19px]" strokeWidth={1.6} aria-hidden="true" />
              )}
            </button>

            {searchOpen && (
              <SearchDropdown
                locale={locale}
                dict={dict}
                query={searchQuery}
                onQueryChange={setSearchQuery}
                onClose={() => setSearchOpen(false)}
              />
            )}
          </div>

          {/* Wishlist Heart (badge renders only when count > 0) */}
          <Link
            href={`/${locale}/wishlist`}
            aria-label={`${dict.nav.wishlist} (${wishlistCount})`}
            title={dict.nav.wishlist}
            className="relative inline-flex items-center justify-center w-8 h-11 min-[375px]:w-9 sm:w-11 lg:w-9 lg:h-9 rounded-full text-[#111111] hover:bg-[#F4F4F4] transition-colors"
          >
            <Heart
              className={`w-[17px] sm:w-[19px] h-[17px] sm:h-[19px] transition-colors ${
                wishlistCount > 0 ? 'fill-[#111111]' : ''
              }`}
              strokeWidth={1.6}
              aria-hidden="true"
            />
            {wishlistCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#111111] text-white text-[10px] font-bold flex items-center justify-center tabular-nums leading-none">
                {wishlistCount}
              </span>
            )}
          </Link>

          {/* Shopping Bag (badge renders only when count > 0) */}
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`${dict.nav.cart} (${cartCount})`}
            title={dict.nav.cart}
            className="relative inline-flex items-center justify-center w-8 h-11 min-[375px]:w-9 sm:w-11 lg:w-9 lg:h-9 rounded-full text-[#111111] hover:bg-[#F4F4F4] transition-colors"
          >
            <ShoppingBag className="w-[17px] sm:w-[19px] h-[17px] sm:h-[19px]" strokeWidth={1.6} aria-hidden="true" />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#111111] text-white text-[10px] font-bold flex items-center justify-center tabular-nums leading-none">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer portaled to document.body so header backdrop-blur never traps fixed positioning */}
      {mobileMenuOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[90] lg:hidden flex"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile menu"
          >
            <div
              className="fixed inset-0 bg-black/50 backdrop-blur-[4px]"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative w-80 max-w-[86vw] bg-white h-[100dvh] shadow-2xl flex flex-col justify-between p-6 z-10 overflow-y-auto">
              <div className="space-y-5">
                <div className="flex items-center justify-between pb-4 border-b border-[#EAEAEA]">
                  <Link
                    href={`/${locale}`}
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label={dict.nav.homeAria}
                  >
                    <TawiosLogo className="text-xl tracking-[0.2em]" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label={dict.nav.menuClose}
                    className="p-2 -mr-2 rounded-full text-[#111111] hover:bg-[#F4F4F4] transition-colors"
                  >
                    <X className="w-5 h-5" strokeWidth={1.6} />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href={`/${locale}/account`}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] text-xs font-semibold text-[#111111] transition-colors"
                  >
                    <User className="w-3.5 h-3.5 text-[#111111]" strokeWidth={1.7} />
                    <span>{dict.nav.account}</span>
                  </Link>
                  <Link
                    href={`/${locale}/wishlist`}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] text-xs font-semibold text-[#111111] transition-colors"
                  >
                    <Heart className="w-3.5 h-3.5 text-[#111111]" strokeWidth={1.7} />
                    <span>
                      {dict.nav.wishlist}
                      {wishlistCount > 0 ? ` (${wishlistCount})` : ''}
                    </span>
                  </Link>
                </div>

                <nav
                  aria-label="Mobile navigation"
                  className="flex flex-col divide-y divide-[#F0F0F0]"
                >
                  {mobileSection ? renderCatalogChoices(mobileSection, true) : <>
                  <Link
                    href={`/${locale}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-3.5 text-sm font-semibold uppercase tracking-[0.14em] text-[#111111] hover:text-[#666666] transition-colors"
                  >
                    {dict.nav.home}
                  </Link>
                  <button type="button" aria-expanded={mobileSection === 'shop'} onClick={() => openSection('shop')} className="flex items-center justify-between py-3.5 text-left text-sm font-semibold uppercase tracking-[0.14em]">{CATALOG_COPY[locale].catalog}<ChevronRight className="h-4 w-4" /></button>
                  <button type="button" onClick={() => { setMobileMenuOpen(false); setCartOpen(true); }} className="py-3.5 text-left text-sm font-semibold uppercase tracking-[0.14em]">{dict.nav.cart}</button>
                  <button type="button" aria-expanded={mobileSection === 'create'} onClick={() => openSection('create')} className="flex items-center justify-between gap-2 py-3.5 text-left text-sm font-semibold uppercase tracking-[0.14em]">{CATALOG_COPY[locale].order}<ChevronRight className="h-4 w-4 shrink-0" /></button>
                  {mobileNavItems.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="py-3.5 text-sm font-semibold uppercase tracking-[0.14em] text-[#111111] hover:text-[#666666] transition-colors"
                    >
                      {item.label}
                    </Link>
                  ))}
                  <Link
                    href={`/${locale}/legal/delivery-returns`}
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-3.5 text-xs font-medium text-[#666666] hover:text-[#111111] transition-colors"
                  >
                    {dict.topBar.delivery}
                  </Link>
                  </>}
                </nav>
              </div>

              <div className="pt-5 mt-5 border-t border-[#EAEAEA] space-y-4">
                <div className="space-y-2">
                  <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#666666]">
                    {dict.nav.currencyLabel}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {activeCurrencies.map((curr) => {
                      const selected = curr.code === activeCurrency.code;
                      return (
                        <button
                          key={curr.code}
                          type="button"
                          onClick={() => setActiveCurrencyCode(curr.code)}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold border tabular-nums transition-colors ${
                            selected
                              ? 'bg-[#111111] text-white border-[#111111]'
                              : 'bg-white text-[#111111] border-[#E0E0E0] hover:border-[#111111]'
                          }`}
                        >
                          {curr.code} {curr.symbol}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#666666]">
                    {dict.nav.languageLabel}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {LOCALES.map((loc) => {
                      const meta = LOCALE_META[loc];
                      const active = loc === locale;
                      return (
                        <button
                          key={loc}
                          type="button"
                          onClick={() => switchLocale(loc)}
                          className={`px-3 py-2 rounded-full text-xs font-semibold border transition-colors ${
                            active
                              ? 'bg-[#111111] text-white border-[#111111]'
                              : 'bg-white text-[#111111] border-[#E0E0E0] hover:border-[#111111]'
                          }`}
                        >
                          {meta.shortCode} · {meta.nativeName}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </header>
  );
}
