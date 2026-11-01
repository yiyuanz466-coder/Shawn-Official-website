"use client";
import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import TopNav from '../../components/TopNav';
import Sidebar from '../../components/Sidebar';
import SettingsPanel from '../../components/SettingsPanel';
import JoystickKeyboard from '../../components/JoystickKeyboard';
import KeyboardHint from '../../components/KeyboardHint';
import { useKeyboardAxis, useHeldKeys, useKeyPress } from '../../components/useKeyboardInput';
import { ICONS } from '../../constants';
import { RotateCcw, RotateCw, HelpCircle, CheckCircle2 } from 'lucide-react';

const AVAILABLE_KEYS = ['NONE', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z', '1', '2', '3', '4', '5', 'SPACE', 'ENTER', 'TAB'];
const MODIFIER_KEYS = ['NONE', 'SHIFT', 'CTRL', 'ALT', 'WIN'];
const SYSTEM_ACTIONS = ['Volume Up', 'Volume Down', 'Scroll Up', 'Scroll Down'];

enum SetupStep {
  SCANNING,
  CONFIG
}

// Internal gauge component specifically for Rotary modules
const CircularGauge = ({ current, title }: { current: number, title: string }) => {
  const radius = 100; const labelRadius = 135; const centerX = 160; const centerY = 160;
  const snappedAngle = (Math.round(current / 30) * 30) % 360;
  const displayValue = snappedAngle === 360 ? 0 : snappedAngle;
  
  const getCoord = (deg: number, r: number) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return { x: centerX + Math.cos(rad) * r, y: centerY + Math.sin(rad) * r };
  };
  
  const markers = []; for(let i=0; i<360; i+=30) markers.push(i);
  
  return (
      <div className="relative w-full flex flex-col items-center mb-6 py-10 bg-[#0a0a0a] rounded-[20px] border border-white/5 shadow-inner overflow-visible">
          <svg width="340" height="340" viewBox="0 0 320 320" className="overflow-visible scale-90">
              <circle cx={centerX} cy={centerY} r={radius} fill="none" stroke="#1a1a1a" strokeWidth="16" />
              {markers.map(deg => {
                  const pos = getCoord(deg, radius); 
                  const labelPos = getCoord(deg, labelRadius);
                  const isHighlighted = displayValue === deg;
                  return (
                      <g key={deg}>
                          <circle cx={pos.x} cy={pos.y} r="4" fill={isHighlighted ? "#00a3ff" : "#2a2a2a"} className="transition-all duration-300" />
                          <text x={labelPos.x} y={labelPos.y} textAnchor="middle" alignmentBaseline="middle" className={`text-[11px] font-black transition-colors duration-300 ${isHighlighted ? 'fill-[#00a3ff]' : 'fill-gray-600'}`}>{deg}°</text>
                      </g>
                  )
              })}
              <line x1={centerX} y1={centerY} x2={getCoord(displayValue, radius).x} y2={getCoord(displayValue, radius).y} stroke="#00a3ff" strokeWidth="6" strokeLinecap="round" className="transition-all duration-150 shadow-[0_0_20px_#00a3ff]" />
              <circle cx={centerX} cy={centerY} r={12} fill="#0a0a0a" stroke="#00a3ff" strokeWidth="4" />
          </svg>
          <div className="mt-8 text-center">
              <div className="text-5xl font-black text-white tracking-tighter drop-shadow-2xl">{displayValue}°</div>
              <div className="text-[10px] font-black text-gray-700 uppercase tracking-[0.4em] mt-3">{title} Position</div>
          </div>
      </div>
  );
}

export default function AnywhereBarrelPage() {
  const router = useRouter();
  
  const [activeTab, setActiveTab] = useState('assignments');
  const [isDirty, setIsDirty] = useState(false);
  const [setupStep, setSetupStep] = useState<SetupStep>(SetupStep.SCANNING);
  const [scanDetected, setScanDetected] = useState(false);
  const [autoRepeat, setAutoRepeat] = useState(false);
  
  // Barrel configuration state
  const [config, setConfig] = useState({
    mode: 'Keyboard', 
    sensitivity: 30, 
    cwKey: 'A', 
    cwMod: 'NONE', 
    ccwKey: 'B', 
    ccwMod: 'NONE', 
    cwSys: 'Volume Up', 
    ccwSys: 'Volume Down', 
    activeBroadcasting: 'NONE'
  });

  // Simulation states
  const [simPos, setSimPos] = useState(0); 
  const [activeVisualKeys, setActiveVisualKeys] = useState<string[]>([]);

  // Refs for logic calculations
  const rotaryAnchorPosRef = useRef(0);
  const rotaryLastDirRef = useRef<'CW' | 'CCW' | null>(null);
  const rotaryLastStepRef = useRef(0);
  const pulseTimeoutRef = useRef<number | null>(null);

  const updateConfig = (updates: Partial<typeof config>) => {
    setConfig(prev => ({ ...prev, ...updates }));
    setIsDirty(true);
  };

  // Keyboard input (replaces the analog hardware): arrow keys rotate
  const ROTATE_CW = ['ArrowRight', 'KeyE'];
  const ROTATE_CCW = ['ArrowLeft', 'KeyQ'];
  const heldRotate = useKeyboardAxis(simPos, setSimPos, { pos: ROTATE_CW, neg: ROTATE_CCW, min: 0, max: 360, speed: 180, enabled: setupStep === SetupStep.CONFIG });
  const rotateHints = [
    { keys: ['←', 'Q'], label: 'Rotate CCW', active: ROTATE_CCW.some(k => heldRotate.has(k)) },
    { keys: ['→', 'E'], label: 'Rotate CW', active: ROTATE_CW.some(k => heldRotate.has(k)) },
  ];
  useKeyPress(['Enter', 'NumpadEnter', 'Space'], () => setSetupStep(SetupStep.CONFIG), setupStep === SetupStep.SCANNING && scanDetected);

  // Auto-scan to detect barrel at S
  useEffect(() => {
    if (setupStep !== SetupStep.SCANNING || scanDetected) return;
    const timer = setTimeout(() => {
      setScanDetected(true);
      setActiveVisualKeys(['S']);
    }, 1900);
    return () => clearTimeout(timer);
  }, [setupStep, scanDetected]);

  // Logic processing for Rotary movements
  useEffect(() => {
    if (config.mode === 'ToggleHold') {
      const delta = simPos - rotaryLastStepRef.current;
      if (delta !== 0) {
          const currentMoveDir = delta > 0 ? 'CW' : 'CCW';
          if (currentMoveDir !== rotaryLastDirRef.current) {
              rotaryAnchorPosRef.current = simPos;
              rotaryLastDirRef.current = currentMoveDir;
          }
          const displacement = Math.abs(simPos - rotaryAnchorPosRef.current);
          if (displacement >= config.sensitivity) {
              let nextBroadcasting = config.activeBroadcasting;
              if (currentMoveDir === 'CW') {
                  if (nextBroadcasting === 'CCW') nextBroadcasting = 'NONE';
                  else if (nextBroadcasting === 'NONE') nextBroadcasting = 'CW';
              } else {
                  if (nextBroadcasting === 'CW') nextBroadcasting = 'NONE';
                  else if (nextBroadcasting === 'NONE') nextBroadcasting = 'CCW';
              }
              updateConfig({ activeBroadcasting: nextBroadcasting });
              rotaryAnchorPosRef.current = simPos;
          }
          rotaryLastStepRef.current = simPos;
      }
      
      // Update visual keys based on hold state
      const keys: string[] = [];
      if (config.activeBroadcasting === 'CW') {
          if (config.cwKey !== 'NONE') keys.push(config.cwKey);
          if (config.cwMod !== 'NONE') keys.push(config.cwMod);
      } else if (config.activeBroadcasting === 'CCW') {
          if (config.ccwKey !== 'NONE') keys.push(config.ccwKey);
          if (config.ccwMod !== 'NONE') keys.push(config.ccwMod);
      }
      setActiveVisualKeys(keys);
      
    } else {
      // Standard Keyboard/System mode logic (Pulse)
      const currentStep = Math.floor(simPos / (config.sensitivity || 1));
      if (currentStep !== rotaryLastStepRef.current) {
          const isMovingForward = currentStep > rotaryLastStepRef.current;
          const keys: string[] = [];
          if (isMovingForward && config.mode === 'Keyboard') {
              if (config.cwKey !== 'NONE') keys.push(config.cwKey);
              if (config.cwMod !== 'NONE') keys.push(config.cwMod);
          } else if (!isMovingForward && config.mode === 'Keyboard') {
              if (config.ccwKey !== 'NONE') keys.push(config.ccwKey);
              if (config.ccwMod !== 'NONE') keys.push(config.ccwMod);
          }
          
          setActiveVisualKeys(keys);
          rotaryLastStepRef.current = currentStep;
          
          if (!autoRepeat) {
            if (pulseTimeoutRef.current) window.clearTimeout(pulseTimeoutRef.current);
            pulseTimeoutRef.current = window.setTimeout(() => setActiveVisualKeys([]), 150);
          }
      }
    }
  }, [simPos, config, autoRepeat]);

  const renderScanStep = () => (
    <SettingsPanel title="Barrel Settings">
      <p className="text-gray-400 text-xs mb-10 uppercase tracking-[0.2em] font-black">Scan and Detect</p>
      <div className="flex flex-col items-center justify-center bg-[#0a0a0a] rounded-[16px] mb-10 border border-white/5 p-12 space-y-8">
        <div className="relative w-28 h-28 flex items-center justify-center">
          <div className={`absolute inset-0 rounded-full border-4 border-[#1a1a1a] ${!scanDetected ? 'border-t-[#00a3ff] animate-spin' : 'border-[#00a3ff]'}`} />
          <div className="text-center z-10">
            {scanDetected && (
              <span className="text-[#00a3ff] text-2xl font-black">S</span>
            )}
          </div>
        </div>
        <div className="text-center space-y-3">
          {scanDetected ? (
            <>
              <div className="flex items-center space-x-2 text-[#00a3ff] justify-center">
                <CheckCircle2 size={14} />
                <span className="text-sm font-black tracking-wide">Barrel Detected</span>
              </div>
              <p className="text-[10px] text-gray-500 font-black uppercase tracking-widest">
                Detected at key <span className="text-[#00a3ff] text-sm">S</span>
              </p>
            </>
          ) : (
            <p className="text-[10px] text-gray-500 font-black uppercase tracking-[0.2em] animate-pulse">
              Scanning automatically where the barrel is...
            </p>
          )}
        </div>
      </div>
      <button disabled={!scanDetected} onClick={() => setSetupStep(SetupStep.CONFIG)} className={`w-full py-6 rounded-xl font-black uppercase tracking-[0.2em] transition-all text-[11px] ${scanDetected ? 'bg-[#00a3ff] text-white shadow-[0_0_20px_#00a3ff66]' : 'bg-[#222] text-gray-500 opacity-50 cursor-not-allowed'}`}>
        Continue
      </button>
    </SettingsPanel>
  );

  return (
    <div className="flex flex-col h-screen bg-black overflow-hidden select-none">
      <TopNav currentView="device_detail" onViewChange={() => {}} onGoHome={() => router.push('/')} />
      
      <div className="flex flex-1 h-full bg-black overflow-hidden relative">
        <div className="flex h-full border-r border-white/5">
          <Sidebar deviceType="keyboard" activeTab={activeTab} onTabChange={setActiveTab} />
          
          <div className="flex flex-col w-[380px] bg-black">
            <div className="flex items-center space-x-6 px-12 py-10 bg-black">
               <button onClick={() => router.push('/')} className="text-white active:scale-75 transition-all">
                 <ICONS.Back size={28} strokeWidth={3} />
               </button>
               <h1 className="text-2xl font-black uppercase tracking-tighter text-white truncate drop-shadow-sm">Barrel</h1>
            </div>
            
            <div className="flex-1 bg-[#1a1a1b] rounded-tl-[12px] overflow-y-auto relative shadow-2xl">
              {setupStep === SetupStep.SCANNING ? renderScanStep() : (
              <SettingsPanel title="Barrel Settings" onReset={() => {
                 setConfig({ mode: 'Keyboard', sensitivity: 30, cwKey: 'A', cwMod: 'NONE', ccwKey: 'B', ccwMod: 'NONE', cwSys: 'Volume Up', ccwSys: 'Volume Down', activeBroadcasting: 'NONE' });
                 setIsDirty(false);
              }}>
                  
                  <div className="mb-10">
                      <label className="text-[12px] font-black text-gray-500 block mb-3 uppercase tracking-[0.3em]">Barrel Mode</label>
                      <select value={config.mode} onChange={(e) => updateConfig({ mode: e.target.value, activeBroadcasting: 'NONE' })} className="w-full bg-[#0a0a0a] p-5 rounded-xl text-[14px] text-white font-black border-2 border-[#1a1a1a] outline-none shadow-sm focus:border-[#00a3ff] transition-all">
                          <option value="Keyboard">Key Mapping</option>
                          <option value="System">System Mode</option>
                      </select>
                  </div>
                  
                  <CircularGauge current={simPos} title="Barrel" />
                  
                  <div className="mb-14">
                      <div className="flex items-end justify-between mb-4">
                          <label className="text-[12px] font-black text-white block uppercase tracking-[0.3em]">Sensitivity / Deadzone</label>
                          <span className="text-[16px] font-black text-white">{config.sensitivity}°</span>
                      </div>
                      <div className="relative group select-none">
                        <div className="relative h-[2px] w-full bg-[#333] flex items-center">
                            <div className="absolute w-4 h-4 bg-white rounded-full shadow-[0_0_10px_rgba(255,255,255,0.4)] z-20 cursor-ew-resize border border-gray-400" style={{ left: `calc(${((config.sensitivity - 30) / (360 - 30)) * 100}% - 8px)` }} />
                        </div>
                        <div className="flex justify-between w-full mt-4 h-[10px] px-0.5 pointer-events-none">
                          {[...Array(25)].map((_, i) => <div key={i} className={`w-[1.5px] h-full ${i === 24 ? 'bg-[#00a3ff]' : 'bg-[#444]'}`} />)}
                        </div>
                        <div className="flex justify-between mt-2 text-[10px] font-black text-gray-500 uppercase tracking-widest px-0.5"><span>30°</span><span>360°</span></div>
                        <input type="range" min="30" max="360" step="30" value={config.sensitivity} onChange={(e) => updateConfig({ sensitivity: parseInt(e.target.value) })} className="absolute -top-2 inset-x-0 h-10 opacity-0 cursor-ew-resize z-30" />
                      </div>
                  </div>

                  <div className="space-y-4">
                      {/* Auto Repeat */}
                      <div className="bg-[#0a0a0a] border-2 border-white/5 p-6 rounded-[16px]">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <span className="text-sm font-black text-white uppercase tracking-widest">Auto Repeat</span>
                            <div className="group relative">
                              <HelpCircle size={14} className="text-gray-500 cursor-pointer" />
                              <div className="absolute left-0 bottom-6 bg-[#1a1a1a] text-white text-[9px] font-black uppercase tracking-wider px-3 py-2 rounded-lg border border-white/10 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity z-10 pointer-events-none">
                                Continuously send signals
                              </div>
                            </div>
                          </div>
                          <button
                            onClick={() => setAutoRepeat(v => !v)}
                            className={`w-12 h-6 rounded-full transition-all relative flex-shrink-0 ${autoRepeat ? 'bg-[#00a3ff]' : 'bg-[#333]'}`}
                          >
                            <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all duration-200 ${autoRepeat ? 'left-7' : 'left-1'}`} />
                          </button>
                        </div>
                      </div>

                      <div className="bg-[#0a0a0a] border-2 border-white/5 p-6 rounded-[16px] space-y-5">
                          <div className="flex items-center space-x-3"><RotateCw size={18} className="text-[#00a3ff]" /><span className="text-sm font-black text-white uppercase tracking-widest">Clockwise Action</span></div>
                          {config.mode === 'Keyboard' ? (
                              <div className="flex space-x-2">
                                  <select value={config.cwKey} onChange={(e) => updateConfig({ cwKey: e.target.value })} className="flex-1 bg-[#050505] p-3 rounded-xl border-2 border-[#1a1a1a] font-bold text-sm text-[#00a3ff] outline-none">{AVAILABLE_KEYS.map(k => <option key={k} value={k}>{k}</option>)}</select>
                                  <select value={config.cwMod} onChange={(e) => updateConfig({ cwMod: e.target.value })} className="w-28 bg-[#050505] p-3 rounded-xl border-2 border-[#1a1a1a] font-bold text-[10px] text-white outline-none">{MODIFIER_KEYS.map(m => <option key={m} value={m}>{m}</option>)}</select>
                              </div>
                          ) : (
                              <select value={config.cwSys} onChange={(e) => updateConfig({ cwSys: e.target.value })} className="w-full bg-[#050505] p-3 rounded-xl border-2 border-[#1a1a1a] font-bold text-sm text-[#00a3ff] outline-none">{SYSTEM_ACTIONS.map(a => <option key={a} value={a}>{a}</option>)}</select>
                          )}
                      </div>
                      <div className="bg-[#0a0a0a] border-2 border-white/5 p-6 rounded-[16px] space-y-5">
                          <div className="flex items-center space-x-3"><RotateCcw size={18} className="text-[#00a3ff]" /><span className="text-sm font-black text-white uppercase tracking-widest">Counter-Clockwise</span></div>
                          {config.mode === 'Keyboard' ? (
                              <div className="flex space-x-2">
                                  <select value={config.ccwKey} onChange={(e) => updateConfig({ ccwKey: e.target.value })} className="flex-1 bg-[#050505] p-3 rounded-xl border-2 border-[#1a1a1a] font-bold text-sm text-[#00a3ff] outline-none">{AVAILABLE_KEYS.map(k => <option key={k} value={k}>{k}</option>)}</select>
                                  <select value={config.ccwMod} onChange={(e) => updateConfig({ ccwMod: e.target.value })} className="w-28 bg-[#050505] p-3 rounded-xl border-2 border-[#1a1a1a] font-bold text-[10px] text-white outline-none">{MODIFIER_KEYS.map(m => <option key={m} value={m}>{m}</option>)}</select>
                              </div>
                          ) : (
                              <select value={config.ccwSys} onChange={(e) => updateConfig({ ccwSys: e.target.value })} className="w-full bg-[#050505] p-3 rounded-xl border-2 border-[#1a1a1a] font-bold text-sm text-[#00a3ff] outline-none">{SYSTEM_ACTIONS.map(a => <option key={a} value={a}>{a}</option>)}</select>
                          )}
                      </div>
                  </div>
                  
                  <div className="mt-10 flex space-x-4"> 
                      <button onClick={() => setIsDirty(false)} className={`flex-1 py-5 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all ${isDirty ? 'bg-[#00a3ff] text-white shadow-xl' : 'bg-[#1a1a1a] text-gray-700'}`}>Save Profile</button>
                  </div>
              </SettingsPanel>
              )}
            </div>
          </div>
        </div>

        {/* Right Pane (Visualizer & Output Viewer) */}
        <div className="flex-1 relative flex flex-col bg-black overflow-hidden">
             <div className="flex-1 flex flex-col items-center justify-start pt-[156px] w-full px-12 overflow-y-auto">
                 
                 <div className="mb-20 scale-110">
                   <JoystickKeyboard activeKeys={activeVisualKeys} />
                 </div>
                 <div className="mb-12">
                   <KeyboardHint bindings={setupStep === SetupStep.SCANNING ? [{ keys: ['Enter'], label: 'Continue', active: scanDetected }] : rotateHints} />
                 </div>
                 
                 <div className="w-[540px] flex flex-col items-center bg-[#0a0a0a] p-12 rounded-[24px] border-2 border-white/5 shadow-2xl ring-1 ring-white/5 mb-12">
                    <div className="flex justify-between w-full text-[10px] font-black text-gray-700 uppercase tracking-[0.5em] mb-10">
                      <span>0°</span><span>Rotary Position</span><span>360°</span>
                    </div>
                    
                    <div className="w-full h-16 bg-[#050505] rounded-full relative flex items-center px-10 border-2 border-white/5 shadow-inner">
                         <div className="flex-1 h-1.5 bg-[#151515] relative rounded-full">
                             <div className="absolute top-1/2 -translate-y-1/2 h-12 w-3 bg-[#00a3ff] shadow-[0_0_35px_#00a3ff] transition-all duration-100 rounded-full" style={{ left: `${(simPos/360)*100}%` }} />
                         </div>
                         <input type="range" min="0" max="360" step="1" value={simPos} onChange={(e) => setSimPos(parseInt(e.target.value))} className="absolute inset-0 opacity-0 cursor-ew-resize" />
                    </div>
                    
                    <p className="mt-10 text-[11px] font-black text-gray-700 uppercase tracking-[0.4em] animate-pulse">Live Vector Output</p>
                 </div>
                 
             </div>
        </div>
        
      </div>
    </div>
  );
}