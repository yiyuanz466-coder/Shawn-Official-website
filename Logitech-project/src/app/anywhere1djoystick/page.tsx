"use client";
import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import TopNav from '../../components/TopNav';
import Sidebar from '../../components/Sidebar';
import SettingsPanel from '../../components/SettingsPanel';
import JoystickKeyboard from '../../components/JoystickKeyboard';
import KeyboardHint from '../../components/KeyboardHint';
import { useKeyboardAxis, useHoldProgress, useKeyPress } from '../../components/useKeyboardInput';
import { ICONS } from '../../constants';
import { CheckCircle2, HelpCircle } from 'lucide-react';

const AVAILABLE_KEYS = ['NONE', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z', '1', '2', '3', '4', '5', 'SPACE', 'ENTER', 'TAB'];
const MODIFIER_KEYS = ['NONE', 'SHIFT', 'CTRL', 'ALT', 'WIN'];
const FIXED_ANGLES = [-25, -15, -10, 0, 10, 15, 25];

const AXIS_KEYS = {
  vert: { pos: ['KeyW', 'ArrowUp'], neg: ['KeyS', 'ArrowDown'], posLabel: ['W', '↑'], negLabel: ['S', '↓'] },
  horiz: { pos: ['KeyD', 'ArrowRight'], neg: ['KeyA', 'ArrowLeft'], posLabel: ['D', '→'], negLabel: ['A', '←'] },
};
const CONFIRM_KEYS = ['Enter', 'NumpadEnter', 'Space'];

enum SetupStep {
  ORIENTATION,
  STATUS,
  CALIBRATION,
  CONFIG
}

// --- 1D JOYSTICK SPECIFIC GAUGE ---
const GaugeVisualization = ({ current, mode, f1, f2, b1, b2, rapidSens }: { current: number, mode: string, f1: number, f2: number, b1: number, b2: number, rapidSens?: number }) => {
  const width = 360; const height = 200; const centerX = width / 2; const centerY = 160; const radius = 120; 
  const labelRadius = 155; 
  const VISUAL_SWEEP_DEGREE = 75; const SCALE_FACTOR = VISUAL_SWEEP_DEGREE / 25; 
  
  const getCoord = (deg: number, r: number = radius) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return { x: centerX + Math.cos(rad) * r, y: centerY + Math.sin(rad) * r };
  };
  
  const currentDeg = current / 4; 
  const visualDeg = currentDeg * SCALE_FACTOR; 
  const indicatorPos = getCoord(visualDeg);
  
  let indicatorColor = "#FFFFFF"; 
  if (mode === 'Single') {
      if (currentDeg >= f1) indicatorColor = "#00a3ff";
      else if (currentDeg <= -b1) indicatorColor = "#FFB800";
  } else if (mode === 'Multi') {
      if (currentDeg >= f2) indicatorColor = "#a855f7";
      else if (currentDeg >= f1) indicatorColor = "#00a3ff";
      else if (currentDeg <= -b2) indicatorColor = "#FE5000";
      else if (currentDeg <= -b1) indicatorColor = "#FFB800";
  } else if (mode === 'Rapid') {
      if (currentDeg > 0) indicatorColor = "#00a3ff";
      else if (currentDeg < 0) indicatorColor = "#FFB800";
  }
  
  const bgStart = getCoord(-VISUAL_SWEEP_DEGREE); 
  const bgEnd = getCoord(VISUAL_SWEEP_DEGREE);
  const bgPath = `M ${bgStart.x} ${bgStart.y} A ${radius} ${radius} 0 0 1 ${bgEnd.x} ${bgEnd.y}`;
  
  return (
    <div className="relative w-full flex flex-col items-center mb-10 py-16 bg-[#0a0a0a] rounded-[28px] border border-white/5 shadow-inner overflow-visible">
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
        {/* Background Arc */}
        <path d={bgPath} fill="none" stroke="#1a1a1a" strokeWidth="32" strokeLinecap="round" />
        
        {/* Active Colored Arc (Removed transition-all so it perfectly snaps to the mouse) */}
        <path 
          d={`M ${getCoord(0).x} ${getCoord(0).y} A ${radius} ${radius} 0 0 ${visualDeg >= 0 ? 1 : 0} ${indicatorPos.x} ${indicatorPos.y}`} 
          fill="none" 
          stroke={indicatorColor} 
          strokeWidth="16" 
          strokeLinecap="round" 
        />
        
        {/* Angle Labels */}
        {FIXED_ANGLES.map(deg => {
            const vDeg = deg * SCALE_FACTOR; const lPos = getCoord(vDeg, labelRadius);
            const isMatch = Math.abs(currentDeg - deg) < 1;
            return (
                <text key={deg} x={lPos.x} y={lPos.y} textAnchor="middle" alignmentBaseline="middle" className={`text-[10px] font-black transition-colors duration-300 ${isMatch ? 'fill-white' : 'fill-gray-700'}`}>{deg}°</text>
            )
        })}
        
        {/* Indicator Dot (Now uses rotation around the center point so it can NEVER leave the curve) */}
        <g style={{ transform: `rotate(${visualDeg}deg)`, transformOrigin: `${centerX}px ${centerY}px` }}>
          <circle 
            cx={getCoord(0).x} 
            cy={getCoord(0).y} 
            r="10" 
            fill={indicatorColor} 
            className="shadow-[0_0_15px_rgba(255,255,255,0.2)] transition-colors duration-150" 
          />
        </g>
      </svg>
    </div>
  );
};

// --- 1D JOYSTICK MIMIC MODE VISUALIZATION ---
const Mimic1DVisualization = ({ current, orientation }: { current: number, orientation: 'vert' | 'horiz' }) => {
  const radius = 80;
  const currentDeg = current / 4; // -25 to 25
  const mag = Math.abs(currentDeg) / 25;
  
  let tx = 0, ty = 0;
  if (orientation === 'vert') {
      ty = -(currentDeg / 25) * radius;
  } else {
      tx = (currentDeg / 25) * radius;
  }

  return (
    <div className="relative w-full flex flex-col items-center mb-10 p-10 bg-[#1e1e20] border border-white/5 shadow-inner rounded-[16px] transition-all duration-500">
      <div className="flex items-center space-x-2 mb-8 absolute top-8 left-10">
          <span className="text-[14px] font-black text-white uppercase tracking-tight">Joystick View</span>
          <HelpCircle size={16} className="text-gray-500" />
      </div>
      
      <div className="w-48 h-48 rounded-full border-4 border-[#2a2a2a] bg-black/40 flex items-center justify-center overflow-hidden mt-8 relative scale-110">
          <div className="absolute inset-0 flex items-center justify-center opacity-10">
              {orientation === 'horiz' && <div className="w-full h-[1px] bg-white" />}
              {orientation === 'vert' && <div className="h-full w-[1px] bg-white absolute" />}
          </div>
          
          <div 
              className="absolute w-8 h-8 bg-[#00a3ff] rounded-full shadow-[0_0_25px_#00a3ff] border-2 border-white/30 transition-all duration-150 ease-out"
              style={{ 
                  transform: `translate(${tx}px, ${ty}px)`,
                  opacity: mag > 0.1 ? 1 : 0.4
              }}
          />
          <div className="w-1.5 h-1.5 bg-gray-600 rounded-full" />
      </div>
    </div>
  );
};

export default function Anywhere1DJoystickPage() {
  const router = useRouter();
  
  const [activeTab, setActiveTab] = useState('assignments');
  const [setupStep, setSetupStep] = useState<SetupStep>(SetupStep.ORIENTATION);
  const [orientation, setOrientation] = useState<'vert' | 'horiz'>('vert');
  const [calibrationProgress, setCalibrationProgress] = useState<{fwd: number, bwd: number}>({fwd: 0, bwd: 0});
  const [configMode, setConfigMode] = useState<'Single' | 'Multi' | 'Rapid' | 'Mimic'>('Single');
  
  // 1D Joystick Trigger Settings
  const [fwdT1Angle, setFwdT1Angle] = useState(10);
  const [fwdT1Keys, setFwdT1Keys] = useState(['A']);
  const [fwdT1Mod, setFwdT1Mod] = useState('NONE');
  const [fwdT2Angle, setFwdT2Angle] = useState(25);
  const [fwdT2Keys, setFwdT2Keys] = useState(['NONE']);
  const [fwdT2Mod, setFwdT2Mod] = useState('NONE');

  const [bwdT1Angle, setBwdT1Angle] = useState(10);
  const [bwdT1Keys, setBwdT1Keys] = useState(['B']);
  const [bwdT1Mod, setBwdT1Mod] = useState('NONE');
  const [bwdT2Angle, setBwdT2Angle] = useState(25);
  const [bwdT2Keys, setBwdT2Keys] = useState(['NONE']);
  const [bwdT2Mod, setBwdT2Mod] = useState('NONE');

  const [rapidSensitivity, setRapidSensitivity] = useState(10);
  const lastTriggerDegRef = useRef(0);
  const pulseTimeoutRef = useRef<number | null>(null);

  const [simPos, setSimPos] = useState(0); 
  const [activeVisualKeys, setActiveVisualKeys] = useState<string[]>([]);

  const labels = {
    pos: orientation === 'vert' ? 'Forward' : 'Right',
    neg: orientation === 'vert' ? 'Backward' : 'Left'
  };

  // --- Keyboard input (replaces the analog hardware) ---
  const axisKeys = AXIS_KEYS[orientation];
  const isCalibrating = setupStep === SetupStep.CALIBRATION;
  const heldAxis = useKeyboardAxis(simPos, setSimPos, {
    pos: axisKeys.pos, neg: axisKeys.neg, min: -100, max: 100, speed: 250, center: 0,
    enabled: setupStep === SetupStep.CONFIG,
  });
  const calibFwdHeld = useHoldProgress(axisKeys.pos, update => setCalibrationProgress(p => ({ ...p, fwd: update(p.fwd) })), isCalibrating && calibrationProgress.fwd < 100);
  const calibBwdHeld = useHoldProgress(axisKeys.neg, update => setCalibrationProgress(p => ({ ...p, bwd: update(p.bwd) })), isCalibrating && calibrationProgress.fwd >= 100 && calibrationProgress.bwd < 100);
  useKeyPress(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'], code => {
    setOrientation(code === 'ArrowUp' || code === 'ArrowDown' ? 'vert' : 'horiz');
  }, setupStep === SetupStep.ORIENTATION);
  useKeyPress(CONFIRM_KEYS, () => {
    if (setupStep === SetupStep.ORIENTATION) setSetupStep(SetupStep.STATUS);
    else if (setupStep === SetupStep.STATUS) setSetupStep(SetupStep.CALIBRATION);
    else if (isCalibrating && calibrationProgress.fwd >= 100 && calibrationProgress.bwd >= 100) setSetupStep(SetupStep.CONFIG);
  }, setupStep !== SetupStep.CONFIG);

  const keyHints = (() => {
    switch (setupStep) {
      case SetupStep.ORIENTATION:
        return [{ keys: ['↑', '↓'], label: 'Fwd / Bwd', active: orientation === 'vert' }, { keys: ['←', '→'], label: 'Left / Right', active: orientation === 'horiz' }, { keys: ['Enter'], label: 'Confirm' }];
      case SetupStep.STATUS:
        return [{ keys: ['Enter'], label: 'Begin Calibration' }];
      case SetupStep.CALIBRATION:
        return [
          { keys: axisKeys.posLabel, label: `Hold ${labels.pos}`, active: calibFwdHeld },
          { keys: axisKeys.negLabel, label: `Hold ${labels.neg}`, active: calibBwdHeld },
          { keys: ['Enter'], label: 'Complete' },
        ];
      default:
        return [
          { keys: axisKeys.posLabel, label: labels.pos, active: axisKeys.pos.some(k => heldAxis.has(k)) },
          { keys: axisKeys.negLabel, label: labels.neg, active: axisKeys.neg.some(k => heldAxis.has(k)) },
        ];
    }
  })();

  useEffect(() => {
    if (setupStep !== SetupStep.CONFIG) return;

    const currentDeg = simPos / 4; 
    const getActionKeys = (mainKey: string, modKey: string) => {
      const keys: string[] = [];
      if (mainKey !== 'NONE') keys.push(mainKey);
      if (modKey !== 'NONE') keys.push(modKey);
      return keys;
    };

    if (configMode === 'Rapid') {
      const delta = currentDeg - lastTriggerDegRef.current;
      if (delta >= rapidSensitivity) {
          const keys = [...getActionKeys(fwdT1Keys[0], fwdT1Mod)];
          setActiveVisualKeys(keys);
          lastTriggerDegRef.current = currentDeg; 
          if (pulseTimeoutRef.current) window.clearTimeout(pulseTimeoutRef.current);
          pulseTimeoutRef.current = window.setTimeout(() => setActiveVisualKeys([]), 200);
      } else if (delta <= -rapidSensitivity) {
          const keys = [...getActionKeys(bwdT1Keys[0], bwdT1Mod)];
          setActiveVisualKeys(keys);
          lastTriggerDegRef.current = currentDeg; 
          if (pulseTimeoutRef.current) window.clearTimeout(pulseTimeoutRef.current);
          pulseTimeoutRef.current = window.setTimeout(() => setActiveVisualKeys([]), 200);
      }
    } else if (configMode === 'Mimic') {
        const keys: string[] = [];
        if (currentDeg >= 10) keys.push(...getActionKeys(fwdT1Keys[0], fwdT1Mod));
        else if (currentDeg <= -10) keys.push(...getActionKeys(bwdT1Keys[0], bwdT1Mod));
        setActiveVisualKeys(keys);
    } else {
      const keys: string[] = [];
      if (currentDeg >= fwdT1Angle) {
        keys.push(...getActionKeys(fwdT1Keys[0], fwdT1Mod));
        if (configMode === 'Multi' && currentDeg >= fwdT2Angle) {
          keys.push(...getActionKeys(fwdT2Keys[0], fwdT2Mod));
        }
      } else if (currentDeg <= -bwdT1Angle) {
        keys.push(...getActionKeys(bwdT1Keys[0], bwdT1Mod));
        if (configMode === 'Multi' && currentDeg <= -bwdT2Angle) {
          keys.push(...getActionKeys(bwdT2Keys[0], bwdT2Mod));
        }
      }
      setActiveVisualKeys(keys);
    }
  }, [simPos, fwdT1Angle, fwdT1Keys, fwdT1Mod, fwdT2Angle, fwdT2Keys, fwdT2Mod, bwdT1Angle, bwdT1Keys, bwdT1Mod, bwdT2Angle, bwdT2Keys, bwdT2Mod, setupStep, orientation, configMode, rapidSensitivity]);

  const renderActionInputs = (title: string, key: string, setKey: (k: string[]) => void, mod: string, setMod: (m: string) => void) => (
    <div className="space-y-2">
      <span className="text-[11px] font-black text-gray-600 uppercase tracking-[0.3em]">{title}</span>
      <div className="flex space-x-2">
        <select value={key} onChange={(e) => setKey([e.target.value])} className="flex-1 bg-[#050505] p-3 rounded-xl border-2 border-[#1a1a1a] font-bold text-sm text-[#00a3ff] outline-none">{AVAILABLE_KEYS.map(k => <option key={k} value={k}>{k}</option>)}</select>
        <select value={mod} onChange={(e) => setMod(e.target.value)} className="w-28 bg-[#050505] p-3 rounded-xl border-2 border-[#1a1a1a] font-bold text-[10px] text-white outline-none">{MODIFIER_KEYS.map(m => <option key={m} value={m}>{m}</option>)}</select>
      </div>
    </div>
  );

  const renderAngleSelector = (value: number, onChange: (v: number) => void, angles: number[]) => (
    <div className="flex items-center bg-[#050505] rounded-lg p-1 border border-white/10">
      {angles.map((angle) => (
        <button
          key={angle}
          onClick={() => onChange(angle)}
          className={`flex-1 py-1.5 px-3 text-[10px] font-black rounded-md transition-all ${Math.abs(value) === Math.abs(angle) ? 'bg-[#00a3ff] text-white shadow-lg' : 'text-gray-500 hover:text-gray-300'}`}
        >
          {angle > 0 ? `${angle}°` : `${angle}°`}
        </button>
      ))}
    </div>
  );

  const renderMultiTriggerInputs = (triggerIdx: number, angle: number, setAngle: (a: number) => void, key: string, setKey: (k: string[]) => void, mod: string, setMod: (m: string) => void, minAngle: number, labelPrefix: string) => {
      const availableAngles = [10, 15, 25];
      const filteredAngles = triggerIdx === 2 ? availableAngles.filter(a => a >= minAngle) : availableAngles;

      return (
          <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">{labelPrefix} Trigger {triggerIdx === 1 ? 'One' : 'Two'}</span>
                  <div className="flex items-center space-x-2">
                      <span className="text-[10px] font-black text-gray-400 uppercase">Threshold</span>
                      <select 
                          value={angle} 
                          onChange={(e) => setAngle(parseInt(e.target.value))} 
                          className="bg-[#050505] border border-white/10 rounded px-2 py-1 text-[10px] font-black text-[#00a3ff] outline-none"
                      >
                          {filteredAngles.map(a => <option key={a} value={a}>{a}°</option>)}
                      </select>
                  </div>
              </div>
              <div className="flex space-x-2">
                  <select value={key} onChange={(e) => setKey([e.target.value])} className="flex-1 bg-[#050505] p-3 rounded-xl border-2 border-[#1a1a1a] font-bold text-sm text-[#00a3ff] outline-none">{AVAILABLE_KEYS.map(k => <option key={k} value={k}>{k}</option>)}</select>
                  <select value={mod} onChange={(e) => setMod(e.target.value)} className="w-28 bg-[#050505] p-3 rounded-xl border-2 border-[#1a1a1a] font-bold text-[10px] text-white outline-none">{MODIFIER_KEYS.map(m => <option key={m} value={m}>{m}</option>)}</select>
              </div>
          </div>
      );
  };

  const renderSetupFlow = () => {
    switch (setupStep) {
      case SetupStep.ORIENTATION:
        return (
          <SettingsPanel title="1D Joystick Setting">
            <p className="text-gray-400 text-xs mb-10 uppercase tracking-[0.2em] font-black">Step 1: Orientation</p>
            <div className="space-y-4">
              <div onClick={() => setOrientation('vert')} className={`p-8 rounded-xl border-2 transition-all cursor-pointer flex items-center space-x-6 ${orientation === 'vert' ? 'border-[#00a3ff] bg-[#00a3ff]/10' : 'border-[#222] bg-[#0a0a0a]'}`}>
                <div><div className="text-xl font-black text-white uppercase tracking-tighter">Forward / Backward</div></div>
              </div>
              <div onClick={() => setOrientation('horiz')} className={`p-8 rounded-xl border-2 transition-all cursor-pointer flex items-center space-x-6 ${orientation === 'horiz' ? 'border-[#00a3ff] bg-[#00a3ff]/10' : 'border-[#222] bg-[#0a0a0a]'}`}>
                <div><div className="text-xl font-black text-white uppercase tracking-tighter">Left / Right</div></div>
              </div>
            </div>
            <button onClick={() => setSetupStep(SetupStep.STATUS)} className="w-full mt-12 py-6 bg-[#00a3ff] rounded-xl font-black uppercase tracking-[0.2em] shadow-2xl transition-all text-[11px] text-white">Confirm orientation</button>
          </SettingsPanel>
        );
      case SetupStep.STATUS:
        return (
          <SettingsPanel title="1D Joystick Setting">
            <div className="flex flex-col items-center justify-center h-80 bg-[#0a0a0a] rounded-[16px] mb-10 p-10 text-center">
              <div className="text-[#00a3ff] font-black text-2xl mb-4 flex items-center space-x-4 uppercase tracking-tighter"><span>Module Active</span></div>
            </div>
            <button onClick={() => setSetupStep(SetupStep.CALIBRATION)} className="w-full py-6 bg-[#00a3ff] text-white rounded-xl font-black uppercase tracking-[0.2em] transition-all text-[11px]">Begin Calibration</button>
          </SettingsPanel>
        );
      case SetupStep.CALIBRATION:
        return (
          <SettingsPanel title="1D Joystick Setting">
            <div className="space-y-12 min-h-[200px] flex flex-col justify-center">
              {calibrationProgress.fwd < 100 ? (
                <div className="space-y-4 animate-in fade-in slide-in-from-right duration-500">
                  <div className="flex justify-between items-center">
                    <label className="text-sm font-black text-gray-500 tracking-wide">Step 1: Push {labels.pos} and Hold</label>
                    <span className="text-sm font-black text-[#00a3ff]">{calibrationProgress.fwd}%</span>
                  </div>
                  <div className="h-6 bg-[#050505] rounded-full relative overflow-hidden border border-white/5 shadow-inner">
                    <div className="h-full bg-[#00a3ff] transition-all duration-300 shadow-[0_0_15px_rgba(0,163,255,0.5)]" style={{width: `${calibrationProgress.fwd}%`}} />
                    <input type="range" className="absolute inset-0 opacity-0 cursor-pointer" value={calibrationProgress.fwd} onChange={(e) => setCalibrationProgress(p => ({...p, fwd: parseInt(e.target.value)}))} />
                  </div>
                </div>
              ) : (
                <div className="space-y-4 animate-in fade-in slide-in-from-right duration-500">
                  <div className="flex items-center space-x-2 text-[#00a3ff] mb-2">
                    <CheckCircle2 size={16} />
                    <span className="text-sm font-black tracking-wide">{labels.pos} Calibrated</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <label className="text-sm font-black text-gray-500 tracking-wide">Step 2: Push {labels.neg} and Hold</label>
                    <span className="text-sm font-black text-[#00a3ff]">{calibrationProgress.bwd}%</span>
                  </div>
                  <div className="h-6 bg-[#050505] rounded-full relative overflow-hidden border border-white/5 shadow-inner">
                    <div className="h-full bg-[#00a3ff] transition-all duration-300 shadow-[0_0_15px_rgba(0,163,255,0.5)]" style={{width: `${calibrationProgress.bwd}%`}} />
                    <input type="range" className="absolute inset-0 opacity-0 cursor-pointer" value={calibrationProgress.bwd} onChange={(e) => setCalibrationProgress(p => ({...p, bwd: parseInt(e.target.value)}))} />
                  </div>
                </div>
              )}
            </div>
            <button disabled={calibrationProgress.fwd < 100 || calibrationProgress.bwd < 100} onClick={() => setSetupStep(SetupStep.CONFIG)} className={`w-full mt-16 py-6 rounded-xl font-black uppercase tracking-[0.2em] transition-all text-[11px] ${calibrationProgress.fwd === 100 && calibrationProgress.bwd === 100 ? 'bg-[#00a3ff] text-white shadow-[0_0_20px_#00a3ff66]' : 'bg-[#222] text-gray-500 opacity-50 cursor-not-allowed'}`}>Complete Setup</button>
          </SettingsPanel>
        );
      case SetupStep.CONFIG:
        return (
          <SettingsPanel title="1D Joystick Setting" onReset={() => {}}>
            <div className="mb-10"> 
              <label className="text-[12px] font-black text-gray-500 block mb-4 uppercase tracking-[0.3em]">1D Joystick Mode</label>
              <select value={configMode} onChange={(e) => { setConfigMode(e.target.value as any); lastTriggerDegRef.current = simPos / 4; }} className="w-full bg-[#0a0a0a] p-5 rounded-xl text-[14px] text-white font-black border-2 border-[#1a1a1a] outline-none transition-all">
                <option value="Single">Single-Action</option>
                <option value="Multi">Multi-Action</option>
                <option value="Rapid">Rapid-Action</option>
                <option value="Mimic">Analog Speed Control</option>
              </select>
            </div>
            
            {/* --- VISUALIZATIONS RENDERED HERE --- */}
            {configMode === 'Mimic' ? (
                <Mimic1DVisualization current={simPos} orientation={orientation} />
            ) : (
                <GaugeVisualization current={simPos} mode={configMode} f1={fwdT1Angle} f2={fwdT2Angle} b1={bwdT1Angle} b2={bwdT2Angle} rapidSens={rapidSensitivity} />
            )}

            <div className="space-y-4">
                {configMode === 'Single' && (
                  <div className="space-y-4">
                    <div className="bg-[#0a0a0a] border-2 border-white/5 p-6 rounded-[16px] space-y-5">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-black text-white uppercase tracking-widest">{labels.pos} Zone</span>
                        {renderAngleSelector(fwdT1Angle, setFwdT1Angle, [10, 15, 25])}
                      </div>
                      {renderActionInputs("Trigger Action", fwdT1Keys[0], setFwdT1Keys, fwdT1Mod, setFwdT1Mod)}
                    </div>
                    <div className="bg-[#0a0a0a] border-2 border-white/5 p-6 rounded-[16px] space-y-5">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-black text-white uppercase tracking-widest">{labels.neg} Zone</span>
                        {renderAngleSelector(bwdT1Angle, setBwdT1Angle, [10, 15, 25])}
                      </div>
                      {renderActionInputs("Trigger Action", bwdT1Keys[0], setBwdT1Keys, bwdT1Mod, setBwdT1Mod)}
                    </div>
                  </div>
                )}

                {configMode === 'Multi' && (
                    <>
                      <div className="bg-[#0a0a0a] border-2 border-white/5 p-6 rounded-[16px] space-y-6">
                        <span className="text-sm font-black text-white uppercase tracking-widest">{labels.pos} Zones</span>
                        <div className="space-y-6 divide-y divide-white/5">
                            {renderMultiTriggerInputs(1, fwdT1Angle, (a) => {
                                setFwdT1Angle(a);
                                if (a > fwdT2Angle) setFwdT2Angle(a);
                            }, fwdT1Keys[0], setFwdT1Keys, fwdT1Mod, setFwdT1Mod, 10, "First")}
                            {renderMultiTriggerInputs(2, fwdT2Angle, setFwdT2Angle, fwdT2Keys[0], setFwdT2Keys, fwdT2Mod, setFwdT2Mod, fwdT1Angle, "Second")}
                        </div>
                      </div>
                      <div className="bg-[#0a0a0a] border-2 border-white/5 p-6 rounded-[16px] space-y-6">
                        <span className="text-sm font-black text-white uppercase tracking-widest">{labels.neg} Zones</span>
                        <div className="space-y-6 divide-y divide-white/5">
                            {renderMultiTriggerInputs(1, bwdT1Angle, (a) => {
                                setBwdT1Angle(a);
                                if (a > bwdT2Angle) setBwdT2Angle(a);
                            }, bwdT1Keys[0], setBwdT1Keys, bwdT1Mod, setBwdT1Mod, 10, "First")}
                            {renderMultiTriggerInputs(2, bwdT2Angle, setBwdT2Angle, bwdT2Keys[0], setBwdT2Keys, bwdT2Mod, setBwdT2Mod, bwdT1Angle, "Second")}
                        </div>
                      </div>
                    </>
                )}

                {configMode === 'Rapid' && (
                  <div className="space-y-4">
                    <div className="bg-[#0a0a0a] border-2 border-white/5 p-6 rounded-[16px] space-y-5">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-black text-white uppercase tracking-widest">Rapid Sensitivity</span>
                        {renderAngleSelector(rapidSensitivity, setRapidSensitivity, [10, 15, 25])}
                      </div>
                      <p className="text-[9px] text-gray-500 font-bold uppercase tracking-wider">Triggers action every time travel distance exceeds threshold.</p>
                    </div>
                    <div className="bg-[#0a0a0a] border-2 border-white/5 p-6 rounded-[16px] space-y-5">
                      <span className="text-sm font-black text-white uppercase tracking-widest">{labels.pos} Action</span>
                      {renderActionInputs("Step Forward", fwdT1Keys[0], setFwdT1Keys, fwdT1Mod, setFwdT1Mod)}
                    </div>
                    <div className="bg-[#0a0a0a] border-2 border-white/5 p-6 rounded-[16px] space-y-5">
                      <span className="text-sm font-black text-white uppercase tracking-widest">{labels.neg} Action</span>
                      {renderActionInputs("Step Backward", bwdT1Keys[0], setBwdT1Keys, bwdT1Mod, setBwdT1Mod)}
                    </div>
                  </div>
                )}

                {configMode === 'Mimic' && (
                  <div className="space-y-4">
                    <div className="bg-[#0a0a0a] border-2 border-white/5 p-6 rounded-[16px] space-y-5">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-black text-white uppercase tracking-widest">{labels.pos} Zone</span>
                        {renderAngleSelector(fwdT1Angle, setFwdT1Angle, [10, 15, 25])}
                      </div>
                      {renderActionInputs("Trigger Action", fwdT1Keys[0], setFwdT1Keys, fwdT1Mod, setFwdT1Mod)}
                    </div>
                    <div className="bg-[#0a0a0a] border-2 border-white/5 p-6 rounded-[16px] space-y-5">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-black text-white uppercase tracking-widest">{labels.neg} Zone</span>
                        {renderAngleSelector(bwdT1Angle, setBwdT1Angle, [10, 15, 25])}
                      </div>
                      {renderActionInputs("Trigger Action", bwdT1Keys[0], setBwdT1Keys, bwdT1Mod, setBwdT1Mod)}
                    </div>
                  </div>
                )}
            </div>
            <div className="mt-10 flex space-x-4"> 
               <button className="flex-1 py-5 border-2 border-[#1a1a1a] rounded-xl text-[10px] font-black uppercase tracking-[0.2em] text-gray-500 hover:bg-[#111] transition-all">Reset</button>
               <button className={`flex-1 py-5 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all bg-[#00a3ff] text-white shadow-xl`}>Save Profile</button>
            </div>
          </SettingsPanel>
        );
    }
  };

  return (
    <div className="flex flex-col h-screen bg-black overflow-hidden select-none">
      <TopNav currentView="device_detail" onViewChange={() => {}} onGoHome={() => router.push('/')} />
      <div className="flex flex-1 h-full bg-black overflow-hidden relative">
        <div className="flex h-full border-r border-white/5">
          <Sidebar deviceType="keyboard" activeTab={activeTab} onTabChange={setActiveTab} />
          <div className="flex flex-col w-[380px] bg-black">
            <div className="flex items-center space-x-6 px-12 py-10 bg-black"><button onClick={() => router.push('/')} className="text-white active:scale-75 transition-all"><ICONS.Back size={28} strokeWidth={3} /></button><h1 className="text-2xl font-black uppercase tracking-tighter text-white truncate drop-shadow-sm">1D Joystick</h1></div>
            <div className="flex-1 bg-[#1a1a1b] rounded-tl-[12px] overflow-y-auto relative shadow-2xl">{renderSetupFlow()}</div>
          </div>
        </div>
        <div className="flex-1 relative flex flex-col bg-black overflow-hidden">
             <div className="flex-1 flex flex-col items-center justify-start pt-[156px] w-full px-12 overflow-y-auto">
                 <div className="mb-20 scale-110">
                   <JoystickKeyboard 
                    activeKeys={activeVisualKeys} 
                    orientation={orientation} 
                    highlightKey={setupStep === SetupStep.STATUS ? 'SPACE' : undefined} 
                   />
                 </div>
                 <div className="mb-12">
                   <KeyboardHint bindings={keyHints} />
                 </div>
                 {setupStep === SetupStep.CONFIG && (
                   <div className="w-[540px] flex flex-col items-center bg-[#0a0a0a] p-12 rounded-[24px] border-2 border-white/5 shadow-2xl ring-1 ring-white/5 mb-12">
                      <div className="flex justify-between w-full text-[10px] font-black text-gray-700 uppercase tracking-[0.5em] mb-10">
                        <span>{labels.neg}</span><span>Neutral Zone</span><span>{labels.pos}</span>
                      </div>
                      
                      <div className="w-full h-16 bg-[#050505] rounded-full relative flex items-center px-10 border-2 border-white/5 shadow-inner">
                         <div className="flex-1 h-1.5 bg-[#151515] relative rounded-full">
                           <div className="absolute top-1/2 -translate-y-1/2 h-12 w-3 bg-[#00a3ff] shadow-[0_0_35px_#00a3ff] transition-all duration-100 rounded-full" style={{ left: `${50 + (simPos/2)}%` }} />
                         </div>
                         <input type="range" min="-100" max="100" step="1" value={simPos} onChange={(e) => setSimPos(parseInt(e.target.value))} className="absolute inset-0 opacity-0 cursor-ew-resize" />
                      </div>
                      <p className="mt-10 text-[11px] font-black text-gray-700 uppercase tracking-[0.4em] animate-pulse">Live Vector Output</p>
                   </div>
                 )}
             </div>
        </div>
      </div>
    </div>
  );
};