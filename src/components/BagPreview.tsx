'use client';

import { useId } from 'react';
import Image from 'next/image';
import type { ConfiguredBag, ConfiguratorCatalog, BagPart } from '@/lib/configurator';

export function FabricDefinitions({ id, texture }: { id: string; texture: ConfiguratorCatalog['materials'][number]['texture'] }) {
  return <defs>
    <pattern id={`${id}-weave`} width={texture === 'woven' ? 9 : texture === 'velvet' ? 8 : 5} height={texture === 'woven' ? 9 : texture === 'velvet' ? 8 : 5} patternUnits="userSpaceOnUse" patternTransform={texture === 'woven' ? 'rotate(35)' : 'rotate(12)'}>
      {texture === 'leather' ? <><path d="M0 1l2 1 1 2M4 0l-1 2 2 1M0 4l2-1" fill="none" stroke="white" strokeOpacity=".32" strokeWidth=".8" /><path d="M1 0l1 2M3 4l2 1" stroke="black" strokeOpacity=".2" strokeWidth=".55" /></> : texture === 'velvet' ? <><path d="M1 0v8M5 0v8" stroke="white" strokeOpacity=".16" strokeWidth="2.2" /><path d="M3 0v8M7 0v8" stroke="black" strokeOpacity=".09" strokeWidth="1.1" /></> : texture === 'woven' ? <><path d="M0 0H9M0 4.5H9" stroke="white" strokeOpacity=".42" strokeWidth="1.7" /><path d="M0 0V9M4.5 0V9" stroke="black" strokeOpacity=".24" strokeWidth="1.5" /></> : <><path d="M0 0H5M0 2.5H5" stroke="white" strokeOpacity=".24" strokeWidth=".8" /><path d="M0 0V5M2.5 0V5" stroke="black" strokeOpacity=".13" strokeWidth=".7" /></>}
    </pattern>
    <linearGradient id={`${id}-light`} x1="0" y1="0" x2={texture === 'velvet' ? '.7' : '1'} y2="1">
      <stop stopColor="white" stopOpacity={texture === 'velvet' ? '.38' : texture === 'leather' ? '.3' : '.18'} />
      <stop offset={texture === 'leather' ? '.23' : '.38'} stopColor="white" stopOpacity={texture === 'leather' ? '.13' : '.02'} />
      <stop offset="1" stopColor="black" stopOpacity={texture === 'velvet' ? '.3' : texture === 'leather' ? '.2' : '.16'} />
    </linearGradient>
    <linearGradient id={`${id}-gold`}><stop stopColor="#9f7843" /><stop offset=".45" stopColor="#e9d5a0" /><stop offset="1" stopColor="#a17a44" /></linearGradient>
  </defs>;
}

export function MaterialSwatch({ color, texture, className = '' }: { color: string; texture: ConfiguratorCatalog['materials'][number]['texture']; className?: string }) {
  const source = `/images/configurator/material-${texture}-v2.webp`;
  return <span className={`relative block overflow-hidden isolate ${className}`} style={{ backgroundColor: color }} aria-hidden="true">
    <Image src={source} alt="" unoptimized width={960} height={480} sizes="(max-width: 640px) 50vw, 320px"
      className="h-full w-full object-cover" style={{ mixBlendMode: 'luminosity' }} />
  </span>;
}

export function BagPreview({ bag, label, className = '' }: { bag: ConfiguredBag; label: string; className?: string }) {
  const id = useId().replace(/:/g, '');
  const color = (p: BagPart) => bag.colors[p]?.hex ?? bag.colors.body?.hex ?? '#c8b69c';
  const shape = bag.shape;
  const style = bag.selection.designId;
  const body = style === 'comfort' ? 'M104 180Q104 156 128 156H272Q296 156 296 180V342Q296 365 272 365H128Q104 365 104 342Z' : shape === 'ring' ? 'M110 182Q110 150 144 144H256Q290 150 290 182L302 332Q300 360 270 364H130Q100 360 98 332Z' :
    shape === 'dome' ? 'M102 242Q102 135 200 134Q298 135 298 242V341Q298 365 274 365H126Q102 365 102 341Z' :
    shape === 'round' ? 'M302 266A102 102 0 1 1 98 266A102 102 0 1 1 302 266Z' :
    shape === 'sling' ? 'M72 221Q200 186 328 221L279 323Q265 348 200 352Q135 348 121 323Z' :
    shape === 'crescent' ? 'M80 218Q200 284 320 218Q317 359 200 367Q83 359 80 218Z' :
    shape === 'shopper' ? 'M94 190Q200 220 306 190L292 346Q290 366 268 366H132Q110 366 108 346Z' :
    shape === 'ruffled' ? 'M90 230L106 204L123 221L141 202L161 220L180 201L200 220L221 202L241 221L261 203L280 221L298 205L312 234L290 338Q287 362 263 362H139Q113 362 110 338Z' :
    'M86 226Q86 206 107 206H293Q314 206 314 226V335Q314 359 290 359H110Q86 359 86 335Z';
  const bottom = shape === 'round' ? 'M109 307Q200 373 291 307Q269 366 200 368Q131 366 109 307Z' :
    shape === 'sling' ? 'M121 323Q200 349 279 323Q265 348 200 352Q135 348 121 323Z' :
    shape === 'crescent' ? 'M94 308Q200 368 306 308Q282 364 200 367Q118 364 94 308Z' :
    shape === 'ring' || shape === 'dome' ? 'M102 319Q200 330 298 319V342Q298 365 274 365H126Q102 365 102 342Z' :
    shape === 'shopper' ? 'M107 322H293L292 346Q290 366 268 366H132Q110 366 108 346Z' :
    shape === 'ruffled' ? 'M108 323Q200 340 292 323L290 338Q287 362 263 362H139Q113 362 110 338Z' : 'M86 322H314V335Q314 359 290 359H110Q86 359 86 335Z';
  const textilePath = (d: string, part: BagPart) => <g><path d={d} fill={color(part)} stroke="#302a25" strokeOpacity=".22" strokeWidth="1.5" style={{ transition: 'fill 250ms ease' }} /><path d={d} fill={`url(#${id}-${part}-weave)`} /><path d={d} fill={`url(#${id}-${part}-light)`} /></g>;
  return <svg role="img" aria-label={label} viewBox="0 0 400 440" className={className}>
    <title>{label}</title>
    <FabricDefinitions id={id} texture={bag.texture} />
    {bag.parts.map(part => <FabricDefinitions key={part} id={`${id}-${part}`} texture={bag.materials?.[part]?.texture ?? bag.texture} />)}
    <defs>{bag.selection.hardware === 'silver' && <linearGradient id={`${id}-silver`}><stop stopColor="#747a80" /><stop offset=".45" stopColor="#edf0f3" /><stop offset="1" stopColor="#858c93" /></linearGradient>}<clipPath id={`${id}-body`}><path d={body} /></clipPath><radialGradient id={`${id}-shadow`}><stop stopOpacity=".18" /><stop offset="1" stopOpacity="0" /></radialGradient></defs>
    <ellipse cx="200" cy="390" rx="140" ry="20" fill={`url(#${id}-shadow)`} />
    {bag.parts.includes('strap') && <>
      <path d={shape === 'ring' || shape === 'dome' ? 'M120 232Q48 73 156 76M280 232Q352 73 244 76' : 'M102 249Q18 66 200 60Q382 66 298 249'} fill="none" stroke="#28231e" strokeOpacity=".22" strokeWidth="14" />
      <path d={shape === 'ring' || shape === 'dome' ? 'M120 232Q48 73 156 76M280 232Q352 73 244 76' : 'M102 249Q18 66 200 60Q382 66 298 249'} fill="none" stroke={color('strap')} strokeWidth="11" style={{ transition: 'stroke 250ms ease' }} />
      <path d="M100 231l9 21M300 231l-9 21" stroke={`url(#${id}-${bag.selection.hardware === 'silver' ? 'silver' : 'gold'})`} strokeWidth="9" strokeLinecap="round" />
    </>}
    {bag.parts.includes('handles') && <>
      <path d={shape === 'ring' || shape === 'dome' ? 'M171 151V113Q200 80 229 113V151' : 'M144 225V150Q200 58 256 150V225'} stroke="#302a25" strokeOpacity=".22" strokeWidth="19" fill="none" />
      <path d={shape === 'ring' || shape === 'dome' ? 'M171 151V113Q200 80 229 113V151' : 'M144 225V150Q200 58 256 150V225'} stroke={color('handles')} strokeWidth="15" fill="none" style={{ transition: 'stroke 250ms ease' }} />
    </>}
    {bag.parts.includes('strap') && <path d={shape === 'ring' || shape === 'dome' ? 'M120 232Q48 73 156 76M280 232Q352 73 244 76' : 'M102 249Q18 66 200 60Q382 66 298 249'} fill="none" stroke={`url(#${id}-strap-weave)`} strokeWidth="11" />}
    {bag.parts.includes('handles') && <path d={shape === 'ring' || shape === 'dome' ? 'M171 151V113Q200 80 229 113V151' : 'M144 225V150Q200 58 256 150V225'} fill="none" stroke={`url(#${id}-handles-weave)`} strokeWidth="15" />}
    {textilePath(body, 'body')}
    <g clipPath={`url(#${id}-body)`}>{bag.parts.includes('bottom') && textilePath(bottom, 'bottom')}
      {shape === 'ring' && style === 'lux' && textilePath('M110 155H290L282 218L200 270L118 218Z', 'body')}
      {shape === 'ring' && style !== 'lux' && textilePath('M110 177Q200 126 290 177L281 256Q200 302 119 256Z', 'body')}
      {shape === 'flap' && textilePath('M86 209H314V258Q200 324 86 258Z', 'body')}
      {(shape === 'dome' || shape === 'round') && <path d={shape === 'dome' && style === 'comfort' ? 'M119 190H281' : shape === 'dome' ? 'M119 247Q118 154 200 151Q282 154 281 247' : 'M112 265A88 88 0 0 1 288 265'} fill="none" stroke={`url(#${id}-${bag.selection.hardware === 'silver' ? 'silver' : 'gold'})`} strokeWidth="3" />}
      <path d={body} fill="none" stroke="white" strokeOpacity=".3" strokeWidth="10" strokeDasharray="1 6" />
      {(bag.selection.pocket || style === 'classic' || style === 'comfort' || style === 'lux') && <g><path d={style === 'comfort' ? 'M142 267H258V337H142Z' : 'M151 285H249V328Q200 348 151 328Z'} fill="black" fillOpacity=".07" stroke="white" strokeOpacity=".35" strokeDasharray="3 3" /><path d="M154 287H246" stroke={`url(#${id}-${bag.selection.hardware === 'silver' ? 'silver' : 'gold'})`} strokeWidth="2" /></g>}
    </g>
    {shape === 'ring' && style === 'lux' && <rect x="192" y="260" width="16" height="12" rx="2" fill={`url(#${id}-${bag.selection.hardware === 'silver' ? 'silver' : 'gold'})`} />}
    {shape === 'ring' && style !== 'lux' && <circle cx="200" cy="263" r="17" fill="none" stroke={`url(#${id}-${bag.selection.hardware === 'silver' ? 'silver' : 'gold'})`} strokeWidth="5" />}
    {shape === 'flap' && <rect x="191" y="270" width="18" height="14" rx="3" fill={`url(#${id}-${bag.selection.hardware === 'silver' ? 'silver' : 'gold'})`} />}
    {shape === 'ruffled' && <path d="M120 231l8 36M158 229l6 37M201 229v38M243 229l-6 37M281 231l-8 36" stroke="black" strokeOpacity=".12" strokeWidth="5" fill="none" />}
    <rect x="179" y={shape === 'ring' ? 323 : 308} width="42" height="15" rx="2" fill="#e6d5b0" />
    <text x="200" y={shape === 'ring' ? 333 : 318} textAnchor="middle" fill="#5b4830" fontSize="7" letterSpacing="1">TAWIOS</text>
  </svg>;
}
