
import React from 'react';
import { ICONS } from '../constants';

interface SidebarProps {
  deviceType: string;
  activeTab: string;
  onTabChange: (tab: any) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ deviceType, activeTab, onTabChange }) => {
  const tabs = [
    { id: 'lightsync', icon: (props: any) => (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
        <circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>
      </svg>
    ), label: 'Brightness' },
    { id: 'plus', icon: ICONS.Plus, label: 'Add' },
    { id: 'sensitivity', icon: (props: any) => (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
        <path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 18H3"/><path d="M12 12v6"/>
      </svg>
    ), label: 'Game Mode' },
    { id: 'assignments', icon: (props: any) => (
      <div {...props} className="relative">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="4" y="4" width="16" height="16" rx="4" />
          <path d="M12 8v8M8 12h8" />
        </svg>
      </div>
    ), label: 'Lightsync' }
  ];

  return (
    <div className="w-[64px] bg-black flex flex-col items-center py-6 h-full transition-all border-r border-white/5">
      {/* Top Section Icons */}
      <div className="flex flex-col items-center space-y-6 w-full">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id || (activeTab === 'assignments' && tab.id === 'assignments');
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`w-12 h-12 rounded-lg flex items-center justify-center transition-all duration-200 ${
                isActive 
                  ? 'bg-[#00a3ff] text-white shadow-lg' 
                  : 'text-gray-500 hover:text-white'
              }`}
              title={tab.label}
            >
              <Icon size={24} />
            </button>
          );
        })}
      </div>
      
      {/* Bottom Section: Settings pinned to absolute bottom */}
      <div className="mt-auto mb-4 w-full flex justify-center">
        <button className="w-11 h-11 flex items-center justify-center text-gray-500 hover:text-white transition-all border border-white/10 rounded-lg hover:bg-white/5 shadow-sm active:scale-95">
          <ICONS.Settings size={22} />
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
