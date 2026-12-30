import { Mic } from 'lucide-react';

interface BrandMarkProps {
  compact?: boolean;
}

export function BrandMark({ compact = false }: BrandMarkProps) {
  return (
    <div className="flex items-center gap-2.5 shrink-0 select-none">
      <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 via-purple-500 to-blue-600 flex items-center justify-center shrink-0">
        <Mic className="w-4 h-4 text-white" strokeWidth={2.2} />
      </div>
      {!compact && (
        <span className="text-base font-semibold tracking-tight text-white whitespace-nowrap shrink-0">
          VoiceSpend AI
        </span>
      )}
    </div>
  );
}
