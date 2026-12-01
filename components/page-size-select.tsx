'use client';

import { useEffect, useRef, useState } from 'react';
import { Text, useUiText } from './language';

export default function PageSizeSelect({ value, onChange }: {
  value: number;
  onChange: (value: number) => void;
}) {
  const t = useUiText();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function closeOutside(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [open]);

  return <div className="flex items-center gap-2.5 text-[12px] text-slate-500">
    <span aria-hidden="true" className="h-3.5 w-px bg-slate-200" />
    <span className="font-medium"><Text>per halaman</Text></span>
    <div ref={rootRef} className="relative" onKeyDown={(event) => {
      if (event.key === 'Escape') { setOpen(false); buttonRef.current?.focus(); }
    }}>
      <button ref={buttonRef} type="button" aria-label={t("Jumlah baris per halaman")} aria-expanded={open} aria-haspopup="listbox" onClick={() => setOpen(!open)} className={`flex h-8 min-w-[68px] cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 text-[12px] font-semibold text-slate-700 transition-colors sm:h-9 ${open ? 'border-slate-300 bg-[#D9E2EC]' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-[#D9E2EC]'}`}>
        {value}<svg aria-hidden="true" viewBox="0 0 24 24" className={`h-3.5 w-3.5 fill-none stroke-current stroke-2 transition-transform ${open ? 'rotate-180' : ''}`} strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      {open && <div role="listbox" aria-label={t("Jumlah baris per halaman")} className="absolute bottom-full left-0 z-30 mb-1.5 w-24 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
        {[10, 20, 50, 100, 150].map((size) => <button key={size} type="button" role="option" aria-selected={value === size} onClick={() => { onChange(size); setOpen(false); buttonRef.current?.focus(); }} className={`flex w-full cursor-pointer items-center border-b border-slate-100 px-3.5 py-2 text-left text-[12px] transition-colors last:border-b-0 ${value === size ? 'bg-[#D9E2EC] font-bold text-slate-900' : 'bg-white font-medium text-slate-700 hover:bg-[#D9E2EC] active:bg-[#D9E2EC]'}`}>{size}</button>)}
      </div>}
    </div>
  </div>;
}
