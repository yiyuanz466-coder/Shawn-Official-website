"use client";
import React from 'react';
import Link from 'next/link';
import { asset } from '../lib/paths';
import { ICONS } from '../constants'; // Using the constants file we created

interface ProjectProps {
  id: string;
  name: string;
  link: string;
  image?: string;
  active: boolean;
  type: 'keyboard' | 'mouse' | 'monitor';
}

interface ProjectCardProps {
  project: ProjectProps;
  layout?: 'grid' | 'list';
}

const ProjectCard: React.FC<ProjectCardProps> = ({ project, layout = 'grid' }) => {
  // Select an icon based on project type
  const TypeIcon = project.type === 'monitor' ? ICONS.Dashboard : ICONS.Keyboard;

  if (layout === 'list') {
    return (
      <Link href={`/${project.link}`} className="block">
        <div className="bg-[#1c1c1c] rounded-[20px] p-6 relative flex items-center cursor-pointer group hover:bg-[#252525] transition-all border-4 border-transparent hover:border-[#333] shadow-lg overflow-hidden">
          
          <div className="w-40 h-40 flex items-center justify-center p-3">
            {project.image ? (
                <img 
                  src={asset(project.image)} 
                  alt={project.name} 
                  className="max-w-full max-h-full object-contain transition-transform duration-500 group-hover:scale-105"
                />
            ) : (
                <TypeIcon size={64} className="text-[#333] transition-transform duration-500 group-hover:scale-110 group-hover:text-[#555]" />
            )}
          </div>
          
          <div className="flex-1 flex flex-col ml-6">
            <h3 className="text-white font-black text-lg md:text-xl uppercase tracking-tighter">
              {project.name}
            </h3>
            {project.active ? (
              <div className="flex items-center mt-2.5 space-x-4">
                <span className="text-base text-[#00a3ff] font-black drop-shadow-[0_0_8px_rgba(0,163,255,0.4)]"></span>
                <div className="flex items-center space-x-2.5 opacity-60">
                   <TypeIcon size={0} />
                   <span className="text-xs font-black uppercase"></span>
                </div>
              </div>
            ) : (
              <div className="flex items-center mt-2.5 space-x-2.5 text-gray-500">
                <span className="text-base font-black uppercase"></span>
                <ICONS.Info size={18} />
              </div>
            )}
          </div>

          <div className="flex space-x-3 pr-4">
             <div className="bg-[#111] p-2.5 rounded-lg group-hover:bg-[#00a3ff] transition-colors shadow-lg border-2 border-white/5">
               <ICONS.Settings size={40} className="text-white" />
             </div>
          </div>

        </div>
      </Link>
    );
  }

  return (
    <Link href={`/${project.link}`} className="block h-full">
      <div className="bg-[#1c1c1c] rounded-[24px] p-6 md:p-8 relative flex flex-col h-full cursor-pointer group hover:bg-[#252525] transition-all border-2 border-transparent hover:border-[#333] shadow-2xl">
        <div className="flex flex-col mb-4 min-h-20 md:min-h-24">
          <h3 className="text-white font-black text-lg md:text-xl xl:text-2xl uppercase leading-tight max-w-[95%] tracking-tighter">
            {project.name}
          </h3>
            {project.active ? (
            <div className="flex items-center mt-4 space-x-4">
              <span className="text-lg text-[#00a3ff] font-black drop-shadow-[0_0_8px_rgba(0,163,255,0.4)]"></span>
              <div className="flex items-center space-x-2.5 opacity-70">
                 <TypeIcon size={0} />
                 <span className="text-sm font-black uppercase"></span>
              </div>
            </div>
          ) : (
            <div className="flex items-center mt-4 space-x-2.5 text-gray-500">
              <span className="text-lg font-black uppercase tracking-tight"></span>
              <ICONS.Info size={10} />
            </div>
          )}
        </div>

        <div className="h-45 sm:h-50 md:h-55 flex items-end justify-center pb-2 pt-4">
          {project.image ? (
              <img
                src={asset(project.image)}
                alt={project.name}
                className="max-h-full max-w-full object-contain object-bottom transition-transform duration-500 group-hover:scale-105"
              />
          ) : (
              <TypeIcon size={80} className="text-[#1f1f1f] transition-transform duration-500 group-hover:scale-110 group-hover:text-[#333]" />
          )}
        </div>

        <div className="mt-auto pt-4 flex justify-end">
           <div className="bg-[#111] p-3 rounded-lg group-hover:bg-[#00a3ff] group-hover:shadow-[0_0_20px_rgba(0,163,255,0.5)] transition-all duration-300 shadow-2xl border-2 border-white/5">
             <ICONS.Settings size={28} className="text-white" />
           </div>
        </div>
      </div>
    </Link>
  );
};

export default ProjectCard;