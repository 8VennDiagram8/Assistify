import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

export const COUNTRY_CODES = [
  { code: '+1', flag: '🇺🇸', label: 'US / Canada' },
  { code: '+63', flag: '🇵🇭', label: 'Philippines' },
  { code: '+44', flag: '🇬🇧', label: 'United Kingdom' },
  { code: '+61', flag: '🇦🇺', label: 'Australia' },
  { code: '+65', flag: '🇸🇬', label: 'Singapore' },
  { code: '+64', flag: '🇳🇿', label: 'New Zealand' },
  { code: '+91', flag: '🇮🇳', label: 'India' },
  { code: '+81', flag: '🇯🇵', label: 'Japan' },
  { code: '+86', flag: '🇨🇳', label: 'China' },
  { code: '+971', flag: '🇦🇪', label: 'UAE' },
  { code: '+49', flag: '🇩🇪', label: 'Germany' },
  { code: '+33', flag: '🇫🇷', label: 'France' },
  { code: '+52', flag: '🇲🇽', label: 'Mexico' },
  { code: '+234', flag: '🇳🇬', label: 'Nigeria' },
  { code: '+254', flag: '🇰🇪', label: 'Kenya' },
  { code: '+27', flag: '🇿🇦', label: 'South Africa' },
];

export function splitPhone(value: string): { dial: string; number: string } {
  const trimmed = value.trim();
  const sorted = [...COUNTRY_CODES].sort((a, b) => b.code.length - a.code.length);
  const match = sorted.find((country) => trimmed.startsWith(country.code));
  if (match) {
    return { dial: match.code, number: trimmed.slice(match.code.length).trim() };
  }
  return { dial: '+1', number: trimmed.replace(/[^\d\s()-]/g, '').trim() };
}

interface PhoneInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hasError?: boolean;
}

export const PhoneInput: React.FC<PhoneInputProps> = ({
  id,
  value,
  onChange,
  placeholder = '912 345 6789',
  hasError,
}) => {
  const { dial, number } = splitPhone(value);
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const selected = COUNTRY_CODES.find((country) => country.code === dial) ?? COUNTRY_CODES[0];

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={wrapperRef}
      className={`relative flex items-stretch rounded-xl border bg-[#FAFBF9] transition focus-within:bg-white focus-within:ring-2 dark:bg-[#111B16] dark:focus-within:bg-[#18261F] ${
        hasError
          ? 'border-[#C0695B] focus-within:border-[#C0695B] focus-within:ring-[#C0695B]/15'
          : 'border-[#DCE3DC] focus-within:border-[#2F4F3E] focus-within:ring-[#2F4F3E]/15 dark:border-[#283D32]'
      }`}
    >
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-label="Country calling code"
        aria-expanded={open}
        className="flex shrink-0 items-center gap-1 rounded-l-xl border-r border-[#DCE3DC] bg-[#F4F6F4] px-2.5 py-2.5 text-xs font-bold text-[#1D2D24] focus:outline-none dark:border-[#283D32] dark:bg-[#21342A] dark:text-white"
      >
        <span>{selected.flag}</span>
        <span>{selected.code}</span>
        <ChevronDown className={`h-3 w-3 text-[#9BB7A6] transition ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      <input
        id={id}
        type="tel"
        value={number}
        onChange={(e) => onChange(`${dial}${e.target.value}`)}
        placeholder={placeholder}
        className="min-w-0 flex-1 rounded-r-xl bg-transparent px-3 py-2.5 text-sm text-[#1D2D24] placeholder:text-[#9AAEA1] focus:outline-none dark:text-white dark:placeholder:text-[#6F8778]"
      />

      {open && (
        <div className="absolute left-0 top-full z-40 mt-1 max-h-56 w-52 overflow-y-auto rounded-xl border border-[#DCE3DC] bg-white py-1 shadow-xl dark:border-[#283D32] dark:bg-[#18261F]">
          {COUNTRY_CODES.map((country) => (
            <button
              key={country.code}
              type="button"
              onClick={() => {
                onChange(`${country.code}${number}`);
                setOpen(false);
              }}
              className={`flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs transition ${
                country.code === dial
                  ? 'bg-[#E9EFEA] font-semibold text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]'
                  : 'text-[#4D6256] hover:bg-[#F4F6F4] dark:text-[#B4C7BC] dark:hover:bg-[#21342A]'
              }`}
            >
              <span className="text-sm">{country.flag}</span>
              <span className="font-bold">{country.code}</span>
              <span className="truncate text-[#9AAEA1] dark:text-[#7E9587]">{country.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
