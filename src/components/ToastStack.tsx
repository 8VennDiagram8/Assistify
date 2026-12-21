import React from 'react';
import { CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import { useCrm } from '../context/CrmContext';

export const ToastStack: React.FC = () => {
  const { toasts } = useCrm();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium shadow-lg backdrop-blur-md ${
            t.tone === 'warning'
              ? 'border-amber-200 bg-amber-50 text-amber-900'
              : t.tone === 'info'
                ? 'border-[#C7D3C9] bg-white text-[#1D2D24]'
                : 'border-[#2F4F3E]/20 bg-[#233B2E] text-white'
          }`}
        >
          {t.tone === 'warning' ? (
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
          ) : t.tone === 'info' ? (
            <Info className="h-4 w-4 shrink-0 text-[#2F4F3E]" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#C8A96A]" />
          )}
          <span>{t.text}</span>
        </div>
      ))}
    </div>
  );
};
