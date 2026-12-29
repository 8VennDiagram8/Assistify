import React from 'react';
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

  return (
    <div
      className={`flex items-stretch rounded-xl border bg-[#FAFBF9] transition focus-within:bg-white focus-within:ring-2 dark:bg-[#111B16] dark:focus-within:bg-[#18261F] ${
        hasError
          ? 'border-[#C0695B] focus-within:border-[#C0695B] focus-within:ring-[#C0695B]/15'
          : 'border-[#DCE3DC] focus-within:border-[#2F4F3E] focus-within:ring-[#2F4F3E]/15 dark:border-[#283D32]'
      }`}
    >
      <div className="relative shrink-0 border-r border-[#DCE3DC] dark:border-[#283D32]">
        <select
          aria-label="Country calling code"
          value={dial}
          onChange={(e) => onChange(`${e.target.value}${number}`)}
          className="h-full appearance-none rounded-l-xl bg-[#F4F6F4] py-2.5 pl-3 pr-7 text-xs font-bold text-[#1D2D24] focus:outline-none dark:bg-[#21342A] dark:text-white"
        >
          {COUNTRY_CODES.map((country) => (
            <option key={country.code} value={country.code}>
              {country.flag} {country.code} · {country.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-1.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9BB7A6]" aria-hidden="true" />
      </div>
      <input
        id={id}
        type="tel"
        value={number}
        onChange={(e) => onChange(`${dial}${e.target.value}`)}
        placeholder={placeholder}
        className="min-w-0 flex-1 rounded-r-xl bg-transparent px-3 py-2.5 text-sm text-[#1D2D24] placeholder:text-[#9AAEA1] focus:outline-none dark:text-white dark:placeholder:text-[#6F8778]"
      />
    </div>
  );
};
