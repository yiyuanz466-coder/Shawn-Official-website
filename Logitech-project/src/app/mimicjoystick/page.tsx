"use client";
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import TopNav from '../../components/TopNav';
import Sidebar from '../../components/Sidebar';
import SettingsPanel from '../../components/SettingsPanel';
import JoystickKeyboard from '../../components/JoystickKeyboard';
import KeyboardHint from '../../components/KeyboardHint';
import { useKeyboardAxis } from '../../components/useKeyboardInput';
import { ICONS } from '../../constants';
import { HelpCircle } from 'lucide-react';

// Mimic Joystick: the analog travel of W/A/S/D is converted into a gamepad stick vector.
// Without the analog keyboard, holding a key ramps its travel from 0 to 100%.

type Curve = 'Linear' | 'Smooth' | 'Aggressive';

const DEFAULT_CONFIG = {
  stick: 'Left',
  curve: 'Linear' as Curve,
  deadzone: 10,   // % of travel ignored around neutral
  rampMs: 400,    // time for a held key to reach full travel
  invertY: false,
};

const applyCurve = (v: number, curve: Curve) => {
  if (curve === 'Smooth') return v * v;
  if (curve === 'Aggressive') return Math.sqrt(v);
  return v;
};

// Travel (0-100 per direction) -> stick axis (-1..1) with deadzone and response curve
const toAxis = (neg: number, pos: number, deadzone: number, curve: Curve) => {
  const raw = (pos - neg) / 100;
  const mag = Math.abs(raw);
  const dz = deadzone / 100;
  if (mag <= dz) return 0;
  return Math.sign(raw) * applyCurve((mag - dz) / (1 - dz), curve);
};

const StickView = ({ x, y }: { x: number; y: number }) => {
  const radius = 80;
  const rawMag = Math.sqrt(x * x + y * y);
  const mag = Math.min(1, rawMag);
  const scale = rawMag > 1 ? 1 / rawMag : 1;
  return (
    <div className="relative w-full flex flex-col items-center mb-10 p-10 bg-[#1e1e20] border border-white/5 shadow-inner rounded-[16px]">
      <div className="flex items-center space-x-2 absolute top-8 left-10">
        <span className="text-[14px] font-black text-white uppercase tracking-tight">Stick Output</span>
        <HelpCircle size={16} className="text-gray-500" />
      </div>
      <div className="w-48 h-48 rounded-full border-4 border-[#2a2a2a] bg-black/40 flex items-center justify-center overflow-hidden mt-8 relative scale-110">
        <div className="absolute inset-0 flex items-center justify-center opacity-10">
          <div className="w-full h-[1px] bg-white" />
          <div className="h-full w-[1px] bg-white absolute" />
        </div>
        <div className="absolute w-[50%] h-[50%] border border-white/5 rounded-full" />
        <div
          className="absolute w-8 h-8 bg-[#00a3ff] rounded-full shadow-[0_0_25px_#00a3ff] border-2 border-white/30"
          style={{ transform: `translate(${x * scale * radius}px, ${y * scale * radius}px)`, opacity: mag > 0 ? 1 : 0.4 }}
        />
        <div className="w-1.5 h-1.5 bg-gray-600 rounded-full" />
      </div>
      <div className="flex space-x-8 mt-10 text-[12px] font-black tabular-nums">
        <span className="text-gray-500">X <span className="text-white">{x.toFixed(2)}</span></span>
        <span className="text-gray-500">Y <span className="text-white">{y.toFixed(2)}</span></span>
        <span className="text-gray-500">MAG <span className="text-[#00a3ff]">{Math.round(mag * 100)}%</span></span>
      </div>
    </div>
  );
};

export default function MimicJoystickPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('assignments');
  const [isDirty, setIsDirty] = useState(false);
  const [config, setConfig] = useState(DEFAULT_CONFIG);

  // Simulated key travel, 0-100 per direction
  const [travel, setTravel] = useState({ W: 0, A: 0, S: 0, D: 0 });
  const speed = 100000 / config.rampMs;
  const axisOpts = (codes: string[]) => ({ pos: codes, neg: [], min: 0, max: 100, speed, center: 0 });
  const heldW = useKeyboardAxis(travel.W, v => setTravel(t => ({ ...t, W: v })), axisOpts(['KeyW', 'ArrowUp']));
  const heldA = useKeyboardAxis(travel.A, v => setTravel(t => ({ ...t, A: v })), axisOpts(['KeyA', 'ArrowLeft']));
  const heldS = useKeyboardAxis(travel.S, v => setTravel(t => ({ ...t, S: v })), axisOpts(['KeyS', 'ArrowDown']));
  const heldD = useKeyboardAxis(travel.D, v => setTravel(t => ({ ...t, D: v })), axisOpts(['KeyD', 'ArrowRight']));

  const updateConfig = (updates: Partial<typeof config>) => {
    setConfig(prev => ({ ...prev, ...updates }));
    setIsDirty(true);
  };

  const stickX = toAxis(travel.A, travel.D, config.deadzone, config.curve);
  const stickYRaw = toAxis(travel.W, travel.S, config.deadzone, config.curve);
  const stickY = config.invertY ? -stickYRaw : stickYRaw;
  const activeKeys = (Object.keys(travel) as (keyof typeof travel)[]).filter(k => travel[k] > config.deadzone);

  const renderSlider = (label: string, value: number, unit: string, min: number, max: number, step: number, onChange: (v: number) => void) => (
    <div className="mb-10">
      <div className="flex items-end justify-between mb-4">
        <label className="text-[12px] font-black text-white block uppercase tracking-[0.3em]">{label}</label>
        <span className="text-[16px] font-black text-white">{value} {unit}</span>
      </div>
      <div className="relative select-none">
        <div className="relative h-[2px] w-full bg-[#333] flex items-center">
          <div className="absolute w-4 h-4 bg-white rounded-full shadow-[0_0_10px_#00a3ff] z-20 border border-gray-400" style={{ left: `calc(${((value - min) / (max - min)) * 100}% - 8px)` }} />
        </div>
        <div className="flex justify-between mt-4 text-[10px] font-black text-gray-500 uppercase tracking-widest"><span>{min}{unit}</span><span>{max}{unit}</span></div>
        <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(parseInt(e.target.value))} className="absolute -top-2 inset-x-0 h-10 opacity-0 cursor-ew-resize z-30" />
      </div>
    </div>
  );

  return (
    <div className="flex flex-col h-screen bg-black overflow-hidden select-none">
      <TopNav currentView="device_detail" onViewChange={() => {}} onGoHome={() => router.push('/')} />
      <div className="flex flex-1 h-full bg-black overflow-hidden relative">
        <div className="flex h-full border-r border-white/5">
          <Sidebar deviceType="keyboard" activeTab={activeTab} onTabChange={setActiveTab} />
          <div className="flex flex-col w-[380px] bg-black">
            <div className="flex items-center space-x-6 px-12 py-10 bg-black">
              <button onClick={() => router.push('/')} className="text-white active:scale-75 transition-all"><ICONS.Back size={28} strokeWidth={3} /></button>
              <h1 className="text-2xl font-black uppercase tracking-tighter text-white truncate drop-shadow-sm">Mimic Joystick</h1>
            </div>
            <div className="flex-1 bg-[#1a1a1b] rounded-tl-[12px] overflow-y-auto relative shadow-2xl">
              <SettingsPanel title="Mimic Joystick Settings" onReset={() => { setConfig(DEFAULT_CONFIG); setIsDirty(false); }}>
                <div className="mb-10">
                  <label className="text-[12px] font-black text-gray-500 block mb-3 uppercase tracking-[0.3em]">Output Stick</label>
                  <select value={config.stick} onChange={e => updateConfig({ stick: e.target.value })} className="w-full bg-[#0a0a0a] p-5 rounded-xl text-[14px] text-white font-black border-2 border-[#1a1a1a] outline-none focus:border-[#00a3ff] transition-all">
                    <option value="Left">Left Stick</option>
                    <option value="Right">Right Stick</option>
                  </select>
                </div>

                <StickView x={stickX} y={stickY} />

                <div className="mb-10">
                  <label className="text-[12px] font-black text-gray-500 block mb-3 uppercase tracking-[0.3em]">Response Curve</label>
                  <div className="flex items-center bg-[#050505] rounded-lg p-1 border border-white/10">
                    {(['Linear', 'Smooth', 'Aggressive'] as Curve[]).map(c => (
                      <button key={c} onClick={() => updateConfig({ curve: c })} className={`flex-1 py-2 text-[10px] font-black uppercase rounded-md transition-all ${config.curve === c ? 'bg-[#00a3ff] text-white shadow-lg' : 'text-gray-500 hover:text-gray-300'}`}>{c}</button>
                    ))}
                  </div>
                </div>

                {renderSlider('Deadzone', config.deadzone, '%', 0, 30, 1, v => updateConfig({ deadzone: v }))}
                {renderSlider('Ramp Time', config.rampMs, 'ms', 100, 1000, 50, v => updateConfig({ rampMs: v }))}

                <label className="flex items-center justify-between mb-10 cursor-pointer">
                  <span className="text-[12px] font-black text-white uppercase tracking-[0.3em]">Invert Y Axis</span>
                  <input type="checkbox" checked={config.invertY} onChange={e => updateConfig({ invertY: e.target.checked })} className="w-5 h-5 accent-[#00a3ff]" />
                </label>

                <div className="mt-10 flex space-x-4">
                  <button onClick={() => setIsDirty(false)} className={`flex-1 py-5 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all ${isDirty ? 'bg-[#00a3ff] text-white shadow-xl' : 'bg-[#1a1a1a] text-gray-700'}`}>Save Profile</button>
                </div>
              </SettingsPanel>
            </div>
          </div>
        </div>

        <div className="flex-1 relative flex flex-col bg-black overflow-hidden">
          <div className="flex-1 flex flex-col items-center justify-start pt-[156px] w-full px-12 overflow-y-auto">
            <div className="mb-20 scale-110">
              <JoystickKeyboard activeKeys={activeKeys} joystickValues={travel} />
            </div>
            <div className="mb-12">
              <KeyboardHint bindings={[
                { keys: ['W', '↑'], label: 'Up', active: heldW.size > 0 },
                { keys: ['A', '←'], label: 'Left', active: heldA.size > 0 },
                { keys: ['S', '↓'], label: 'Down', active: heldS.size > 0 },
                { keys: ['D', '→'], label: 'Right', active: heldD.size > 0 },
              ]} />
            </div>
            <div className="w-[540px] flex flex-col items-center bg-[#0a0a0a] p-12 rounded-[24px] border-2 border-white/5 shadow-2xl ring-1 ring-white/5 mb-12">
              <div className="flex justify-between w-full text-[10px] font-black text-gray-700 uppercase tracking-[0.5em] mb-8">
                <span>Key Travel</span><span>{config.stick} Stick</span>
              </div>
              <div className="w-full grid grid-cols-4 gap-4">
                {(Object.keys(travel) as (keyof typeof travel)[]).map(k => (
                  <div key={k} className="flex flex-col items-center">
                    <div className="w-full h-32 bg-[#050505] rounded-xl border-2 border-white/5 relative overflow-hidden">
                      <div className="absolute inset-x-0 border-t border-dashed border-white/20" style={{ bottom: `${config.deadzone}%` }} />
                      <div className="absolute inset-x-0 bottom-0 bg-[#00a3ff] shadow-[0_0_20px_#00a3ff]" style={{ height: `${travel[k]}%` }} />
                    </div>
                    <span className="mt-3 text-[12px] font-black text-white">{k}</span>
                    <span className="text-[10px] font-black text-gray-500 tabular-nums">{travel[k]}%</span>
                  </div>
                ))}
              </div>
              <p className="mt-10 text-[11px] font-black text-gray-700 uppercase tracking-[0.4em] animate-pulse">Live Vector Output</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
