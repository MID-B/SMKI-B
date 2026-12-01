'use client';

import { useUiText } from '@/components/language';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

export default function FilterSelect({ value, onChange, options, label, className = '', wrapperClassName = '', placement = 'bottom' }: {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: ReactNode }[];
  label: string;
  className?: string;
  wrapperClassName?: string;
  placement?: 'top' | 'bottom';
}) {
  const t = useUiText();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const items = menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="option"]');
    const index = Math.max(0, options.findIndex((option) => option.value === value));
    items?.[index]?.focus({ preventScroll: true });
    function outside(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
    // Focus the current option when opening; option labels may be recreated on render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return <div ref={rootRef} className={`relative min-w-0 ${wrapperClassName}`} onBlur={(event) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
  }} onKeyDown={(event) => {
    if (event.key === 'Escape') { event.preventDefault(); setOpen(false); buttonRef.current?.focus(); }
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      if (!open) { setOpen(true); return; }
      const items = Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? []);
      const current = items.findIndex((item) => item === document.activeElement);
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (current + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items[next]?.focus();
    }
  }}>
    <button ref={buttonRef} type="button" aria-label={t(label)} aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)} className={`flex cursor-pointer items-center justify-between gap-2 outline-none transition-colors hover:bg-[#D9E2EC] focus-visible:ring-2 focus-visible:ring-slate-300 ${className}`} style={open ? { backgroundColor: '#D9E2EC', borderColor: '#cbd5e1' } : undefined}>
      <span className="min-w-0 truncate">{options.find((option) => option.value === value)?.label ?? value}</span>
      <svg aria-hidden="true" viewBox="0 0 24 24" className={`h-3.5 w-3.5 shrink-0 fill-none stroke-current stroke-2 transition-transform ${open ? 'rotate-180' : ''}`} strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
    </button>
    {open && <div ref={menuRef} id={id} role="listbox" aria-label={t(label)} className={`absolute left-0 z-50 max-h-64 min-w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg ${placement === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5'}`}>
      {options.map((option) => <button key={option.value} type="button" role="option" aria-selected={value === option.value} onClick={() => { onChange(option.value); setOpen(false); buttonRef.current?.focus(); }} className={`block w-full cursor-pointer whitespace-nowrap border-b border-slate-100 px-3.5 py-2 text-left text-inherit outline-none transition-colors last:border-b-0 hover:bg-[#D9E2EC] focus:bg-[#D9E2EC] active:bg-[#D9E2EC] ${value === option.value ? 'bg-[#D9E2EC] font-bold text-slate-900' : 'font-medium text-slate-700'}`}>{option.label}</button>)}
    </div>}
  </div>;
}
