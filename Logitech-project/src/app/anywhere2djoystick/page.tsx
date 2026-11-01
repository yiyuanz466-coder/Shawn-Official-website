"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import TopNav from '../../components/TopNav';
import Sidebar from '../../components/Sidebar';
import SettingsPanel from '../../components/SettingsPanel';
import JoystickKeyboard from '../../components/JoystickKeyboard';
import KeyboardHint from '../../components/KeyboardHint';
import { useKeyboardAxis } from '../../components/useKeyboardInput';
import { ICONS } from '../../constants';
import { Target, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, HelpCircle } from 'lucide-react';

export default function Anywhere2DJoystickPage() {
  const router = useRouter();
  
  const [activeTab, setActiveTab] = useState('assignments');
  const [isDirty, setIsDirty] = useState(false);
  
  // 2D Joystick specific state
  const [config, setConfig] = useState({
    mode: 'Default',
    actuationPoint: 1.2,
    rapidTrigger: 0.2
  });

  // Simulation states
  const [simX, setSimX] = useState(0); 
  const [simY, setSimY] = useState(0); 
  const [activeVisualKeys, setActiveVisualKeys] = useState<string[]>([]);

  const updateConfig = (updates: Partial<typeof config>) => {
    setConfig(prev => ({ ...prev, ...updates }));
    setIsDirty(true);
  };

  // Keyboard input (replaces the analog hardware): WASD / arrow keys push the stick
  const heldX = useKeyboardAxis(simX, setSimX, { pos: ['KeyD', 'ArrowRight'], neg: ['KeyA', 'ArrowLeft'], min: -25, max: 25, speed: 60, center: 0 });
  const heldY = useKeyboardAxis(simY, setSimY, { pos: ['KeyS', 'ArrowDown'], neg: ['KeyW', 'ArrowUp'], min: -25, max: 25, speed: 60, center: 0 });
  const isHeld = (held: ReadonlySet<string>, ...codes: string[]) => codes.some(c => held.has(c));

  // Logic processing for 2D Joystick movements
  useEffect(() => {
    const threshold = (config.actuationPoint / 4.0) * 25;
    const absX = Math.abs(simX);
    const absY = Math.abs(simY);
    const mag = Math.sqrt(simX * simX + simY * simY);
    let triggered: string[] = [];

    if (config.mode === 'Mimic Joystick Omnidirection') {
        if (mag > threshold) {
            const angle = Math.atan2(simY, simX) * (180 / Math.PI);
            if (angle > -135 && angle < -45) triggered = ['W'];
            else if (angle > 45 && angle < 135) triggered = ['S'];
            else if (Math.abs(angle) > 135) triggered = ['A'];
            else if (Math.abs(angle) < 45) triggered = ['D'];
        }
    } else {
        if (Math.max(absX, absY) > threshold) {
            if (absY > absX) triggered = simY < 0 ? ['W'] : ['S'];
            else triggered = simX < 0 ? ['A'] : ['D'];
        }
    }
    setActiveVisualKeys(triggered);
  }, [simX, simY, config]);

  // 2D Visualization Component (W/A/S/D mapping)
  const Joystick2DVisualization = ({ x, y, mode }: { x: number, y: number, mode: string }) => {
    const getVal = (val: number) => Math.min(100, Math.round((Math.abs(val) / 25) * 100));
    const vals = {
        W: y < 0 ? getVal(y) : 0,
        S: y > 0 ? getVal(y) : 0,
        A: x < 0 ? getVal(x) : 0,
        D: x > 0 ? getVal(x) : 0
    };

    const isPWM = mode === 'Mimic Joystick Pwm';
    const isOmni = mode === 'Mimic Joystick Omnidirection';
    const threshold = (config.actuationPoint / 4.0) * 25;
    
    const active = {
        W: vals.W > (threshold / 25 * 100),
        S: vals.S > (threshold / 25 * 100),
        A: vals.A > (threshold / 25 * 100),
        D: vals.D > (threshold / 25 * 100)
    };

    const KeyButton = ({ icon: Icon, value, isActive }: any) => (
        <div className="flex flex-col items-center">
            <div className={`w-14 h-14 rounded-xl border-2 flex items-center justify-center transition-all duration-150 relative overflow-hidden ${isActive ? 'bg-[#00a3ff]/20 border-[#00a3ff] text-white shadow-[0_0_20px_#00a3ff66]' : 'bg-transparent border-[#2a2a2a] text-[#444]'}`}>
                {isPWM && value > 0 ? (
                    <span className="text-[12px] font-black text-[#00a3ff] z-10">{value}%</span>
                ) : (
                    <Icon size={24} className="z-10" />
                )}
                {isActive && isPWM && (
                  <div className="absolute inset-0 bg-[#00a3ff]/10 animate-pulse" />
                )}
            </div>
        </div>
    );

    const getOmniPos = () => {
        const mag = Math.sqrt(x*x + y*y);
        const radius = 80;
        if (mag < 1) return { tx: 0, ty: 0, opacity: 0.4 };
        return {
            tx: (x / mag) * radius,
            ty: (y / mag) * radius,
            opacity: 1
        };
    };
    const omniPos = getOmniPos();

    const getPwmPos = () => {
        const radius = 80;
        const scale = radius / 25;
        let tx = x * scale;
        let ty = y * scale;
        const dist = Math.sqrt(tx * tx + ty * ty);
        if (dist > radius) {
            tx = (tx / dist) * radius;
            ty = (ty / dist) * radius;
        }
        return { tx, ty, opacity: Math.sqrt(x*x + y*y) < 1 ? 0.4 : 1 };
    };
    const pwmPos = getPwmPos();
    const pwmPct = Math.min(100, Math.round((Math.sqrt(x*x + y*y) / 25) * 100));

    return (
      <div className="relative w-full flex flex-col items-start mb-10 p-10 bg-[#1e1e20] border border-white/5 shadow-inner transition-all duration-500 rounded-[16px]">
        <div className="flex items-center space-x-2 mb-8 absolute top-8 left-10">
            <span className="text-[14px] font-black text-white uppercase tracking-tight">Position</span>
            <HelpCircle size={16} className="text-gray-500" />
        </div>
        
        <div className="w-full flex justify-center py-4 scale-110 mt-10 transition-all">
            {isOmni ? (
                <div className="relative w-48 h-48 rounded-full border-4 border-[#2a2a2a] bg-black/40 flex items-center justify-center overflow-hidden">
                    <div className="absolute inset-0 flex items-center justify-center opacity-10">
                        <div className="w-full h-[1px] bg-white" />
                        <div className="h-full w-[1px] bg-white absolute" />
                    </div>
                    <div className="absolute w-[80%] h-[80%] border border-white/5 rounded-full" />
                    <div
                        className="absolute w-8 h-8 bg-[#00a3ff] rounded-full shadow-[0_0_25px_#00a3ff] border-2 border-white/30 transition-all duration-150 ease-out"
                        style={{
                            transform: `translate(${omniPos.tx}px, ${omniPos.ty}px)`,
                            opacity: omniPos.opacity
                        }}
                    />
                    <div className="w-1.5 h-1.5 bg-gray-600 rounded-full" />
                </div>
            ) : isPWM ? (
                <div className="relative w-48 h-48 rounded-full border-4 border-[#2a2a2a] bg-black/40 flex items-center justify-center overflow-hidden">
                    <div className="absolute inset-0 flex items-center justify-center opacity-10">
                        <div className="w-full h-[1px] bg-white" />
                        <div className="h-full w-[1px] bg-white absolute" />
                    </div>
                    <div className="absolute w-[50%] h-[50%] border border-white/5 rounded-full" />
                    <div className="absolute w-[80%] h-[80%] border border-white/5 rounded-full" />
                    <div
                        className="absolute w-8 h-8 bg-[#00a3ff] rounded-full shadow-[0_0_25px_#00a3ff] border-2 border-white/30 transition-all duration-150 ease-out"
                        style={{
                            transform: `translate(${pwmPos.tx}px, ${pwmPos.ty}px)`,
                            opacity: pwmPos.opacity
                        }}
                    />
                    <div className="w-1.5 h-1.5 bg-gray-600 rounded-full" />
                </div>
            ) : (
                <div className="grid grid-cols-3 grid-rows-3 gap-2 items-center justify-items-center relative">
                    <div className="col-start-2">
                        <KeyButton icon={ChevronUp} value={vals.W} isActive={active.W} />
                    </div>
                    <div className="row-start-2 col-start-1">
                        <KeyButton icon={ChevronLeft} value={vals.A} isActive={active.A} />
                    </div>
                    <div className="row-start-2 col-start-2">
                        <div className="w-14 h-14 rounded-xl border-2 border-[#2a2a2a] flex items-center justify-center bg-transparent text-[#444] relative overflow-hidden">
                            <Target size={24} className="z-10" />
                        </div>
                    </div>
                    <div className="row-start-2 col-start-3">
                        <KeyButton icon={ChevronRight} value={vals.D} isActive={active.D} />
                    </div>
                    <div className="row-start-3 col-start-2">
                        <KeyButton icon={ChevronDown} value={vals.S} isActive={active.S} />
                    </div>
                </div>
            )}
        </div>
      </div>
    );
  };

  const numTicksActuation = 40;
  const numTicksRapid = 20;

  return (
    <div className="flex flex-col h-screen bg-black overflow-hidden select-none">
      <TopNav currentView="device_detail" onViewChange={() => {}} onGoHome={() => router.push('/')} />
      
      <div className="flex flex-1 h-full bg-black overflow-hidden relative">
        <div className="flex h-full border-r border-white/5">
          <Sidebar deviceType="mouse" activeTab={activeTab} onTabChange={setActiveTab} />
          
          <div className="flex flex-col w-[380px] bg-black">
            <div className="flex items-center space-x-6 px-12 py-10 bg-black">
               <button onClick={() => router.push('/')} className="text-white active:scale-75 transition-all">
                 <ICONS.Back size={28} strokeWidth={3} />
               </button>
               <h1 className="text-2xl font-black uppercase tracking-tighter text-white truncate drop-shadow-sm">2D Joystick</h1>
            </div>
            
            <div className="flex-1 bg-[#1a1a1b] rounded-tl-[12px] overflow-y-auto relative shadow-2xl">
              <SettingsPanel title="2D Joystick Settings" onReset={() => {
                 setConfig({ mode: 'Default', actuationPoint: 1.2, rapidTrigger: 0.2 });
                 setIsDirty(false);
              }}>
                  <div className="mb-10">
                      <label className="text-[12px] font-black text-gray-500 block mb-3 uppercase tracking-[0.3em]">2D Joystick Mode</label>
                      <select 
                        value={config.mode} 
                        onChange={(e) => updateConfig({ mode: e.target.value })} 
                        className="w-full bg-[#0a0a0a] p-5 rounded-xl text-[14px] text-white font-black border-2 border-[#1a1a1a] outline-none shadow-sm focus:border-[#00a3ff] transition-all"
                      >
                          <option value="Default">Digital</option>
                          <option value="Mimic Joystick Pwm">Analog Speed Control</option>
                          <option value="Mimic Joystick Omnidirection">Analog Omnidirection</option>
                      </select>
                  </div>

                  <Joystick2DVisualization x={simX} y={simY} mode={config.mode} />

                  {config.mode === 'Default' && (
                      <>
                          <div className="mb-10">
                              <div className="flex items-end justify-between mb-4">
                                  <label className="text-[12px] font-black text-white block uppercase tracking-[0.3em]">Actuation Point</label>
                                  <span className="text-[16px] font-black text-white">{config.actuationPoint.toFixed(1)} mm</span>
                              </div>
                              <div className="relative group select-none">
                                  <div className="relative h-[2px] w-full bg-[#333] flex items-center">
                                      <div className="absolute w-4 h-4 bg-white rounded-full shadow-[0_0_10px_#00a3ff] z-20 cursor-ew-resize border border-gray-400" style={{ left: `calc(${((config.actuationPoint - 0.1) / (4.0 - 0.1)) * 100}% - 8px)` }} />
                                  </div>
                                  <div className="flex justify-between w-full mt-4 h-[10px] px-0.5 pointer-events-none">
                                      {[...Array(numTicksActuation)].map((_, i) => <div key={i} className={`w-[1.5px] h-full ${i === numTicksActuation - 1 ? 'bg-[#00a3ff]' : 'bg-[#444]'}`} />)}
                                  </div>
                                  <div className="flex justify-between mt-2 text-[10px] font-black text-gray-500 uppercase tracking-widest px-0.5"><span>0.1mm</span><span>4.0mm</span></div>
                                  <input type="range" min="0.1" max="4.0" step="0.1" value={config.actuationPoint} onChange={(e) => updateConfig({ actuationPoint: parseFloat(e.target.value) })} className="absolute -top-2 inset-x-0 h-10 opacity-0 cursor-ew-resize z-30" />
                              </div>
                          </div>

                          <div className="mb-14">
                              <div className="flex items-end justify-between mb-4">
                                  <label className="text-[12px] font-black text-white block uppercase tracking-[0.3em]">Rapid Trigger</label>
                                  <span className="text-[16px] font-black text-white">{config.rapidTrigger.toFixed(1)} mm</span>
                              </div>
                              <div className="relative group select-none">
                                  <div className="relative h-[2px] w-full bg-[#333] flex items-center">
                                      <div className="absolute w-4 h-4 bg-white rounded-full shadow-[0_0_10px_#00a3ff] z-20 cursor-ew-resize border border-gray-400" style={{ left: `calc(${((config.rapidTrigger - 0.1) / (2.0 - 0.1)) * 100}% - 8px)` }} />
                                  </div>
                                  <div className="flex justify-between w-full mt-4 h-[10px] px-0.5 pointer-events-none">
                                      {[...Array(numTicksRapid)].map((_, i) => <div key={i} className={`w-[1.5px] h-full ${i === numTicksRapid - 1 ? 'bg-[#00a3ff]' : 'bg-[#444]'}`} />)}
                                  </div>
                                  <div className="flex justify-between mt-2 text-[10px] font-black text-gray-500 uppercase tracking-widest px-0.5"><span>0.1mm</span><span>2.0mm</span></div>
                                  <input type="range" min="0.1" max="2.0" step="0.1" value={config.rapidTrigger} onChange={(e) => updateConfig({ rapidTrigger: parseFloat(e.target.value) })} className="absolute -top-2 inset-x-0 h-10 opacity-0 cursor-ew-resize z-30" />
                              </div>
                          </div>
                      </>
                  )}

                  <div className="mt-10 flex space-x-4"> 
                      <button onClick={() => setIsDirty(false)} className={`flex-1 py-5 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all ${isDirty ? 'bg-[#00a3ff] text-white shadow-xl' : 'bg-[#1a1a1a] text-gray-700'}`}>Save Profile</button>
                  </div>
              </SettingsPanel>
            </div>
          </div>
        </div>
        
        {/* Right Pane (Visualizer & Output Viewer) */}
        <div className="flex-1 relative flex flex-col bg-black overflow-hidden">
             <div className="flex-1 flex flex-col items-center justify-start pt-[156px] w-full px-12 overflow-y-auto">
                 
                 <div className="mb-20 scale-110">
                   <JoystickKeyboard
                     activeKeys={activeVisualKeys}
                   />
                 </div>
                 <div className="mb-12">
                   <KeyboardHint bindings={[
                     { keys: ['W', '↑'], label: 'Up', active: isHeld(heldY, 'KeyW', 'ArrowUp') },
                     { keys: ['A', '←'], label: 'Left', active: isHeld(heldX, 'KeyA', 'ArrowLeft') },
                     { keys: ['S', '↓'], label: 'Down', active: isHeld(heldY, 'KeyS', 'ArrowDown') },
                     { keys: ['D', '→'], label: 'Right', active: isHeld(heldX, 'KeyD', 'ArrowRight') },
                   ]} />
                 </div>
                 
                 <div className="w-[540px] flex flex-col items-center bg-[#0a0a0a] p-12 rounded-[24px] border-2 border-white/5 shadow-2xl ring-1 ring-white/5 mb-12">
                    <div className="flex justify-between w-full text-[10px] font-black text-gray-700 uppercase tracking-[0.5em] mb-10">
                       <span>W-NORTH</span><span>SENS-MATRIX</span><span>D-EAST</span>
                    </div>
                    
                    <div className={`w-full h-64 bg-[#050505] relative flex items-center justify-center border-2 border-white/5 shadow-inner overflow-hidden group ${config.mode === 'Mimic Joystick Omnidirection' ? 'rounded-full' : 'rounded-[24px]'}`}>
                       <div className="absolute inset-0 grid grid-cols-2 pointer-events-none opacity-20"><div className="border-r border-white/10"/><div className="border-l border-white/10"/></div>
                       <div className="absolute inset-0 grid grid-rows-2 pointer-events-none opacity-20"><div className="border-b border-white/10"/><div className="border-t border-white/10"/></div>
                       
                       <div className="absolute inset-0 pointer-events-none">
                          {activeVisualKeys.includes('W') && <div className="absolute inset-x-0 top-0 h-1/2 bg-[#00a3ff]/20 animate-pulse" />}
                          {activeVisualKeys.includes('S') && <div className="absolute inset-x-0 bottom-0 h-1/2 bg-[#00a3ff]/20 animate-pulse" />}
                          {activeVisualKeys.includes('A') && <div className="absolute inset-y-0 left-0 w-1/2 bg-[#00a3ff]/20 animate-pulse" />}
                          {activeVisualKeys.includes('D') && <div className="absolute inset-y-0 right-0 w-1/2 bg-[#00a3ff]/20 animate-pulse" />}
                       </div>

                       <div 
                         className="w-14 h-14 bg-[#00a3ff] rounded-full shadow-[0_0_40px_rgba(0,163,255,0.7)] z-20 transition-transform duration-75 flex items-center justify-center border-2 border-white/30"
                         style={{ transform: `translate(${simX * 4}px, ${simY * 4}px)` }}
                       >
                          {config.mode === 'Mimic Joystick Pwm' && (
                              <span className="text-[10px] font-black text-white">
                                  {Math.round((Math.sqrt(simX*simX + simY*simY) / 25) * 100)}%
                              </span>
                          )}
                          <div className="w-4 h-4 border-2 border-white/20 rounded-full" />
                       </div>

                       <div className="absolute inset-0 z-30 cursor-move" onMouseMove={(e) => {
                           if (e.buttons === 1) {
                               const rect = e.currentTarget.getBoundingClientRect();
                               const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 50;
                               const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 50;
                               setSimX(Math.max(-25, Math.min(25, nx)));
                               setSimY(Math.max(-25, Math.min(25, ny)));
                           }
                       }} onMouseUp={() => { setSimX(0); setSimY(0); }} />
                    </div>
                    
                    <p className="mt-10 text-[11px] font-black text-gray-700 uppercase tracking-[0.4em] animate-pulse">Live Vector Output</p>
                 </div>
                 
             </div>
        </div>
        
      </div>
    </div>
  );
}