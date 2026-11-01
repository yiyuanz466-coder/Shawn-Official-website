"use client";
import React from 'react';
import { Keyboard } from 'lucide-react';

export interface KeyBinding {
  keys: string[];
  label: string;
  active?: boolean;
}

/** Small legend showing which physical keys drive the simulated device. */
export default function KeyboardHint({ bindings }: { bindings: KeyBinding[] }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 px-6 py-4 bg-[#0a0a0a] border border-white/5 rounded-2xl">
      <div className="flex items-center space-x-2 text-gray-500">
        <Keyboard size={14} />
        <span className="text-[10px] font-black uppercase tracking-[0.3em]">Keyboard</span>
      </div>
      {bindings.map(b => (
        <div key={b.label} className="flex items-center space-x-2">
          <div className="flex space-x-1">
            {b.keys.map(k => (
              <kbd
                key={k}
                className={`min-w-[24px] px-1.5 py-0.5 text-center text-[10px] font-black rounded-md border transition-colors ${b.active ? 'bg-[#00a3ff] border-[#00a3ff] text-white' : 'bg-[#151515] border-white/10 text-gray-300'}`}
              >
                {k}
              </kbd>
            ))}
          </div>
          <span className={`text-[10px] font-black uppercase tracking-widest ${b.active ? 'text-[#00a3ff]' : 'text-gray-500'}`}>{b.label}</span>
        </div>
      ))}
    </div>
  );
}
