"use client";
import React from 'react';
import { ICONS } from '../constants';
import { asset, PORTFOLIO_URL } from '../lib/paths';

interface TopNavProps {
  currentView: string;
  onViewChange: (view: string) => void;
  onGoHome: () => void;
}

const TopNav: React.FC<TopNavProps> = ({ currentView, onViewChange, onGoHome }) => {
  return (
    <div className="h-16 border-b border-[#111] bg-black flex items-center justify-between px-10 select-none shrink-0">
      <div className="flex items-center space-x-10">
        <div 
          className="cursor-pointer hover:opacity-80 transition-opacity"
          onClick={onGoHome}
        >
          {/* Ensure GRGB.png is inside your public/ folder */}
          <img src={asset("/GRGB.png")} alt="G Logo" className="w-[52px] h-[52px] object-contain" />
        </div>
        
        <nav className="flex space-x-10 text-base font-black">
          <button 
            onClick={() => onViewChange('devices')}
            className={`transition-colors relative pb-4 mt-4 ${currentView === 'devices' ? 'text-[#00a3ff]' : 'text-white hover:text-gray-300'}`}
          >
            Prototypes
            {currentView === 'devices' && <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#00a3ff]" />}
          </button>
          <button className="text-white hover:text-gray-300 pb-4 mt-4">Community</button>
          <button className="text-white hover:text-gray-300 pb-4 mt-4">Profiles</button>
        </nav>
      </div>

      <div className="flex items-center space-x-8 text-xs text-gray-400 font-black uppercase tracking-widest">
        {/* 回到 Shawn 的個人作品集 */}
        <a
          href={PORTFOLIO_URL}
          className="flex items-center bg-[#111] rounded-lg px-4 py-2 space-x-2 hover:bg-[#1a1a1a] border border-white/5 text-white normal-case tracking-normal transition-colors"
        >
          <ICONS.Back size={16} strokeWidth={3} />
          <span className="text-sm font-black">Back to Portfolio</span>
        </a>

        <div className="flex items-center bg-[#111] rounded-lg px-4 py-2 space-x-3 cursor-pointer hover:bg-[#1a1a1a] border border-white/5">
           <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="text-white">
             <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
             <path d="M3 9h18"/>
           </svg>
           <span className="text-sm text-white font-black capitalize">POLAR: HSINCHU</span>
           <ICONS.ChevronDown size={16} className="text-gray-400" />
        </div>

        <div className="flex items-center space-x-6">
          <div className="w-9 h-9 rounded-full border border-gray-700 flex items-center justify-center cursor-pointer hover:bg-gray-800 transition-colors">
            <ICONS.User size={20} className="text-gray-400" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default TopNav;