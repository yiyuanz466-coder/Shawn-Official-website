
import React from 'react';
import { ICONS } from '../constants';

interface SettingsPanelProps {
  title: string;
  children: React.ReactNode;
  onReset?: () => void;
}

const SettingsPanel: React.FC<SettingsPanelProps> = ({ title, children, onReset }) => {
  return (
    <div className="w-full flex flex-col p-6 pt-10 transition-all text-white">
      {/* Title + Lock */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold tracking-tight">{title}</h2>
        <div className="p-1 rounded hover:bg-white/5 cursor-pointer">
          <ICONS.Lock size={16} className="text-gray-400" />
        </div>
      </div>

      {/* Action Bar (Search + Plus) */}
      <div className="flex items-center space-x-4 mb-8">
        <button className="text-gray-400 hover:text-white transition-colors">
          <ICONS.Search size={18} />
        </button>
        <button className="text-gray-400 hover:text-white transition-colors">
          <ICONS.Plus size={20} />
        </button>
      </div>

      {/* Divider */}
      <div className="h-[1px] bg-white/5 mb-8" />

      {/* Main Content (Children like Setup Steps or Config) */}
      <div className="flex-1">
        {children}
      </div>

      {onReset && (
        <button 
          onClick={onReset}
          className="mt-12 py-3 border border-[#333] rounded-xl text-xs font-bold uppercase tracking-widest hover:bg-[#222] transition-all"
        >
          Reset to default
        </button>
      )}
    </div>
  );
};

export default SettingsPanel;
