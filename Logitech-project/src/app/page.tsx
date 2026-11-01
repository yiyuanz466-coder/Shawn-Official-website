"use client";

import { useState } from "react";
import TopNav from "../components/TopNav";
import ProjectCard from "../components/ProjectCard";
import { ICONS } from "../constants";

const PROJECTS = [
  { 
    id: '1', 
    name: 'Anywhere 1D Joystick', 
    link: 'anywhere1djoystick', 
    active: true, 
    type: 'keyboard' as const,
    image: '/D1joystick.png'
  },
  { 
    id: '2', 
    name: 'Anywhere Barrel', 
    link: 'anywherebarrel', 
    active: true, 
    type: 'keyboard' as const,
    image: '/Barrel.png'
  },
  { 
    id: '3', 
    name: 'Anywhere 2D Joystick', 
    link: 'anywhere2djoystick', 
    active: true, 
    type: 'keyboard' as const,
    image: '/D2joystick.png'
  },
  { 
    id: '4', 
    name: 'Anywhere Knob', 
    link: 'anywhereknob', 
    active: true, 
    type: 'keyboard' as const,
    image: '/Knob.png'
  },
  { 
    id: '5', 
    name: 'Anywhere Pedal', 
    link: 'anywherepedal', 
    active: true, 
    type: 'keyboard' as const,
    image: '/Padel1.png'
  },
  { 
    id: '6', 
    name: 'mimic joystick', 
    link: 'mimicjoystick', 
    active: true, 
    type: 'keyboard' as const,
    image: '/Padel1.png'
  },
  // { 
  //   id: '6', 
  //   name: 'ASUKA Monitor', 
  //   link: 'asukamon', 
  //   active: true, 
  //   type: 'monitor' as const,
  // },
];

export default function Home() {
  const [layoutMode, setLayoutMode] = useState<'grid' | 'list'>('grid');

  return (
    <div className="flex flex-col h-screen bg-black overflow-hidden select-none">
      <TopNav 
        currentView="devices" 
        onViewChange={() => {}} 
        onGoHome={() => {}} 
      />
      
      <main className="flex-1 flex flex-col overflow-y-auto">
        <div className="p-4 md:p-6 xl:p-8 max-w-[1920px] mx-auto w-full transition-all duration-500">
          
          <div className="flex justify-end mb-20 space-x-8">
            <button onClick={() => setLayoutMode('grid')} className={`p-3 rounded-2xl transition-all ${layoutMode === 'grid' ? 'bg-[#00a3ff]' : 'bg-[#111]'}`}>
                <ICONS.Dashboard size={20} />
            </button>
            <button onClick={() => setLayoutMode('list')} className={`p-3 rounded-2xl transition-all ${layoutMode === 'list' ? 'bg-[#00a3ff]' : 'bg-[#111]'}`}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/></svg>
            </button>
          </div>
          
          <div className={`grid gap-8 md:gap-10 xl:gap-16 transition-all items-stretch ${layoutMode === 'grid' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' : 'grid-cols-1 lg:grid-cols-2'}`}>
            {PROJECTS.map(project => (
              <ProjectCard 
                key={project.id} 
                project={project as any} 
                layout={layoutMode} 
              />
            ))}
          </div>

        </div>
      </main>
    </div>
  );
}