"use client";
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import TopNav from '../../components/TopNav';
import Sidebar from '../../components/Sidebar';
import SettingsPanel from '../../components/SettingsPanel';
import JoystickKeyboard from '../../components/JoystickKeyboard';
import KeyboardHint from '../../components/KeyboardHint';
import { useKeyboardAxis, useHoldProgress, useKeyPress } from '../../components/useKeyboardInput';
import { ICONS } from '../../constants';
import { CheckCircle2 } from 'lucide-react';

const AVAILABLE_KEYS = ['NONE', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z', '1', '2', '3', '4', '5', 'SPACE', 'ENTER', 'TAB'];
const MODIFIER_KEYS = ['NONE', 'SHIFT', 'CTRL', 'ALT', 'WIN'];
const PEDAL_ANGLES = [0, 10, 15, 25];

enum SetupStep {
  STATUS,
  CALIBRATION,
  CONFIG
}

// --- PEDAL GAUGE (vertical bar, 0° at bottom to 25° at top) ---
const PedalGauge = ({ current, mode, f1, f2 }: { current: number, mode: string, f1: number, f2: number }) => {
  const width = 360;
  const height = 220;
  const barCenterX = width / 2;
  const barWidth = 40;
  const barLeft = barCenterX - barWidth / 2;
  const barBottom = 195;
  const barTop = 30;
  const barHeight = barBottom - barTop;

  const currentDeg = current / 4; // 0 to 25
  const degToY = (deg: number) => barBottom - (deg / 25) * barHeight;
  const currentY = degToY(Math.min(currentDeg, 25));
  const fillHeight = barBottom - currentY;

  let indicatorColor = "#FFFFFF";
  if (mode === 'Single') {
    if (currentDeg >= f1) indicatorColor = "#00a3ff";
  } else if (mode === 'Multi') {
    if (currentDeg >= f2) indicatorColor = "#a855f7";
    else if (currentDeg >= f1) indicatorColor = "#00a3ff";
  } else if (mode === 'Mimic') {
    if (currentDeg > 0) indicatorColor = "#00a3ff";
  }

  return (
    <div className="relative w-full flex flex-col items-center mb-10 py-8 bg-[#0a0a0a] rounded-[28px] border border-white/5 shadow-inner overflow-visible">
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
        {/* Background track */}
        <rect x={barLeft} y={barTop} width={barWidth} height={barHeight} fill="#1a1a1a" rx="8" />

        {/* Fill indicator */}
        {fillHeight > 0 && (
          <rect
            x={barLeft}
            y={currentY}
            width={barWidth}
            height={fillHeight}
            fill={indicatorColor}
            rx="6"
            style={{ transition: 'fill 0.15s ease' }}
          />
        )}

        {/* Trigger angle lines at 0°, 10°, 15°, 25° */}
        {PEDAL_ANGLES.map(deg => {
          const tickY = degToY(deg);
          return (
            <g key={deg}>
              <line
                x1={barLeft - 8}
                y1={tickY}
                x2={barLeft + barWidth + 8}
                y2={tickY}
                stroke="#444444"
                strokeWidth="1.5"
              />
              <text
                x={barLeft - 14}
                y={tickY}
                textAnchor="end"
                dominantBaseline="middle"
                fill="#666666"
                fontSize="10"
                fontWeight="bold"
              >
                {deg}°
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

// --- PEDAL ANALOG VISUALIZATION (vertical bar, 0-100% with color zones + live readout) ---
const PedalAnalogVisualization = ({ current }: { current: number }) => {
  const width = 360;
  const height = 220;
  const barCenterX = width / 2;
  const barWidth = 40;
  const barLeft = barCenterX - barWidth / 2;
  const barBottom = 195;
  const barTop = 30;
  const barHeight = barBottom - barTop;

  const pct = current; // 0 to 100
  const currentY = barBottom - (pct / 100) * barHeight;
  const fillHeight = Math.max(0, barBottom - currentY);

  const pctToY = (p: number) => barBottom - (p / 100) * barHeight;

  const pctMarks = [0, 25, 50, 75, 100];
  const fillColor = "#00a3ff";

  return (
    <div className="relative w-full flex flex-col items-center mb-10 py-8 bg-[#0a0a0a] rounded-[28px] border border-white/5 shadow-inner overflow-visible">
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
        {/* Background track */}
        <rect x={barLeft} y={barTop} width={barWidth} height={barHeight} fill="#1a1a1a" rx="8" />

        {/* Single-color fill — entire bar changes color at 25% and 75% */}
        {fillHeight > 0 && (
          <rect
            x={barLeft}
            y={currentY}
            width={barWidth}
            height={fillHeight}
            fill={fillColor}
            rx="6"
            style={{ transition: 'fill 0.2s ease' }}
          />
        )}

        {/* Percentage marks */}
        {pctMarks.map(p => {
          const tickY = pctToY(p);
          return (
            <g key={p}>
              <line x1={barLeft - 8} y1={tickY} x2={barLeft + barWidth + 8} y2={tickY} stroke="#444444" strokeWidth="1.5" />
              <text x={barLeft - 14} y={tickY} textAnchor="end" dominantBaseline="middle" fill="#666666" fontSize="10" fontWeight="bold">{p}%</text>
            </g>
          );
        })}
      </svg>

      {/* Live percentage readout */}
      <div className="flex items-baseline space-x-1 transition-colors duration-300" style={{ marginTop: '-4px' }}>
        <span className="text-3xl font-black tabular-nums transition-colors duration-300" style={{ color: fillColor }}>
          {Math.round(pct)}
        </span>
        <span className="text-sm font-black text-gray-500">%</span>
      </div>
    </div>
  );
};

export default function AnywherePedalPage() {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState('assignments');
  const [setupStep, setSetupStep] = useState<SetupStep>(SetupStep.STATUS);
  const [calibrationProgress, setCalibrationProgress] = useState(0);
  const [configMode, setConfigMode] = useState<'Single' | 'Multi' | 'Mimic'>('Single');

  // Forward triggers only
  const [fwdT1Angle, setFwdT1Angle] = useState(10);
  const [fwdT1Keys, setFwdT1Keys] = useState(['A']);
  const [fwdT1Mod, setFwdT1Mod] = useState('NONE');
  const [fwdT2Angle, setFwdT2Angle] = useState(25);
  const [fwdT2Keys, setFwdT2Keys] = useState(['NONE']);
  const [fwdT2Mod, setFwdT2Mod] = useState('NONE');

  const [simPos, setSimPos] = useState(0); // 0 to 100 (0 = neutral, 100 = full forward)
  const [activeVisualKeys, setActiveVisualKeys] = useState<string[]>([]);

  // Keyboard input (replaces the analog hardware): hold W / ↑ to press the pedal
  const PEDAL_KEYS = ['KeyW', 'ArrowUp'];
  const heldPedal = useKeyboardAxis(simPos, setSimPos, { pos: PEDAL_KEYS, neg: [], min: 0, max: 100, speed: 200, center: 0, enabled: setupStep === SetupStep.CONFIG });
  const calibHeld = useHoldProgress(PEDAL_KEYS, setCalibrationProgress, setupStep === SetupStep.CALIBRATION && calibrationProgress < 100);
  useKeyPress(['Enter', 'NumpadEnter', 'Space'], () => {
    if (setupStep === SetupStep.STATUS) setSetupStep(SetupStep.CALIBRATION);
    else if (setupStep === SetupStep.CALIBRATION && calibrationProgress >= 100) setSetupStep(SetupStep.CONFIG);
  }, setupStep !== SetupStep.CONFIG);
  const keyHints = setupStep === SetupStep.STATUS
    ? [{ keys: ['Enter'], label: 'Begin Calibration' }]
    : setupStep === SetupStep.CALIBRATION
      ? [{ keys: ['W', '↑'], label: 'Hold Forward', active: calibHeld }, { keys: ['Enter'], label: 'Complete' }]
      : [{ keys: ['W', '↑'], label: 'Press Pedal', active: PEDAL_KEYS.some(k => heldPedal.has(k)) }];

  useEffect(() => {
    if (setupStep !== SetupStep.CONFIG) return;

    const currentDeg = simPos / 4; // 0 to 25
    const getActionKeys = (mainKey: string, modKey: string) => {
      const keys: string[] = [];
      if (mainKey !== 'NONE') keys.push(mainKey);
      if (modKey !== 'NONE') keys.push(modKey);
      return keys;
    };

    if (configMode === 'Mimic') {
      const keys: string[] = [];
      if (currentDeg >= 10) keys.push(...getActionKeys(fwdT1Keys[0], fwdT1Mod));
      setActiveVisualKeys(keys);
    } else {
      const keys: string[] = [];
      if (currentDeg >= fwdT1Angle) {
        keys.push(...getActionKeys(fwdT1Keys[0], fwdT1Mod));
        if (configMode === 'Multi' && currentDeg >= fwdT2Angle) {
          keys.push(...getActionKeys(fwdT2Keys[0], fwdT2Mod));
        }
      }
      setActiveVisualKeys(keys);
    }
  }, [simPos, fwdT1Angle, fwdT1Keys, fwdT1Mod, fwdT2Angle, fwdT2Keys, fwdT2Mod, setupStep, configMode]);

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
          className={`flex-1 py-1.5 px-3 text-[10px] font-black rounded-md transition-all ${value === angle ? 'bg-[#00a3ff] text-white shadow-lg' : 'text-gray-500 hover:text-gray-300'}`}
        >
          {angle}°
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
      case SetupStep.STATUS:
        return (
          <SettingsPanel title="Pedal Setting">
            <div className="flex flex-col items-center justify-center h-80 bg-[#0a0a0a] rounded-[16px] mb-10 p-10 text-center">
              <div className="text-[#00a3ff] font-black text-2xl mb-4 flex items-center space-x-4 uppercase tracking-tighter">
                <span>Module Active</span>
              </div>
            </div>
            <button onClick={() => setSetupStep(SetupStep.CALIBRATION)} className="w-full py-6 bg-[#00a3ff] text-white rounded-xl font-black uppercase tracking-[0.2em] transition-all text-[11px]">Begin Calibration</button>
          </SettingsPanel>
        );

      case SetupStep.CALIBRATION:
        return (
          <SettingsPanel title="Pedal Setting">
            <div className="space-y-12 min-h-[200px] flex flex-col justify-center">
              {calibrationProgress < 100 ? (
                <div className="space-y-4 animate-in fade-in slide-in-from-right duration-500">
                  <div className="flex justify-between items-center">
                    <label className="text-sm font-black text-gray-500 tracking-wide">Push Forward and Hold</label>
                    <span className="text-sm font-black text-[#00a3ff]">{calibrationProgress}%</span>
                  </div>
                  <div className="h-6 bg-[#050505] rounded-full relative overflow-hidden border border-white/5 shadow-inner">
                    <div className="h-full bg-[#00a3ff] transition-all duration-300 shadow-[0_0_15px_rgba(0,163,255,0.5)]" style={{ width: `${calibrationProgress}%` }} />
                    <input type="range" className="absolute inset-0 opacity-0 cursor-pointer" value={calibrationProgress} onChange={(e) => setCalibrationProgress(parseInt(e.target.value))} />
                  </div>
                </div>
              ) : (
                <div className="space-y-4 animate-in fade-in slide-in-from-right duration-500">
                  <div className="flex items-center space-x-2 text-[#00a3ff]">
                    <CheckCircle2 size={16} />
                    <span className="text-sm font-black tracking-wide">Forward Calibrated</span>
                  </div>
                </div>
              )}
            </div>
            <button
              disabled={calibrationProgress < 100}
              onClick={() => setSetupStep(SetupStep.CONFIG)}
              className={`w-full mt-16 py-6 rounded-xl font-black uppercase tracking-[0.2em] transition-all text-[11px] ${calibrationProgress === 100 ? 'bg-[#00a3ff] text-white shadow-[0_0_20px_#00a3ff66]' : 'bg-[#222] text-gray-500 opacity-50 cursor-not-allowed'}`}
            >
              Complete Setup
            </button>
          </SettingsPanel>
        );

      case SetupStep.CONFIG:
        return (
          <SettingsPanel title="Pedal Setting" onReset={() => {}}>
            <div className="mb-10">
              <label className="text-[12px] font-black text-gray-500 block mb-4 uppercase tracking-[0.3em]">Pedal Mode</label>
              <select
                value={configMode}
                onChange={(e) => setConfigMode(e.target.value as any)}
                className="w-full bg-[#0a0a0a] p-5 rounded-xl text-[14px] text-white font-black border-2 border-[#1a1a1a] outline-none transition-all"
              >
                <option value="Single">Single-Action</option>
                <option value="Multi">Multi-Action</option>
                <option value="Mimic">Analog Speed Control</option>
              </select>
            </div>

            {/* --- VISUALIZATIONS --- */}
            {configMode === 'Mimic' ? (
              <PedalAnalogVisualization current={simPos} />
            ) : (
              <PedalGauge current={simPos} mode={configMode} f1={fwdT1Angle} f2={fwdT2Angle} />
            )}

            <div className="space-y-4">
              {configMode === 'Single' && (
                <div className="space-y-4">
                  <div className="bg-[#0a0a0a] border-2 border-white/5 p-6 rounded-[16px] space-y-5">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-black text-white uppercase tracking-widest">Forward Zone</span>
                      {renderAngleSelector(fwdT1Angle, setFwdT1Angle, [10, 15, 25])}
                    </div>
                    {renderActionInputs("Trigger Action", fwdT1Keys[0], setFwdT1Keys, fwdT1Mod, setFwdT1Mod)}
                  </div>
                </div>
              )}

              {configMode === 'Multi' && (
                <div className="bg-[#0a0a0a] border-2 border-white/5 p-6 rounded-[16px] space-y-6">
                  <span className="text-sm font-black text-white uppercase tracking-widest">Forward Zones</span>
                  <div className="space-y-6 divide-y divide-white/5">
                    {renderMultiTriggerInputs(1, fwdT1Angle, (a) => {
                      setFwdT1Angle(a);
                      if (a > fwdT2Angle) setFwdT2Angle(a);
                    }, fwdT1Keys[0], setFwdT1Keys, fwdT1Mod, setFwdT1Mod, 10, "First")}
                    {renderMultiTriggerInputs(2, fwdT2Angle, setFwdT2Angle, fwdT2Keys[0], setFwdT2Keys, fwdT2Mod, setFwdT2Mod, fwdT1Angle, "Second")}
                  </div>
                </div>
              )}

              {configMode === 'Mimic' && (
                <div className="space-y-4">
                  <div className="bg-[#0a0a0a] border-2 border-white/5 p-6 rounded-[16px] space-y-5">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-black text-white uppercase tracking-widest">Forward Zone</span>
                      {renderAngleSelector(fwdT1Angle, setFwdT1Angle, [10, 15, 25])}
                    </div>
                    {renderActionInputs("Trigger Action", fwdT1Keys[0], setFwdT1Keys, fwdT1Mod, setFwdT1Mod)}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-10 flex space-x-4">
              <button className="flex-1 py-5 border-2 border-[#1a1a1a] rounded-xl text-[10px] font-black uppercase tracking-[0.2em] text-gray-500 hover:bg-[#111] transition-all">Reset</button>
              <button className="flex-1 py-5 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all bg-[#00a3ff] text-white shadow-xl">Save Profile</button>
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
            <div className="flex items-center space-x-6 px-12 py-10 bg-black">
              <button onClick={() => router.push('/')} className="text-white active:scale-75 transition-all"><ICONS.Back size={28} strokeWidth={3} /></button>
              <h1 className="text-2xl font-black uppercase tracking-tighter text-white truncate drop-shadow-sm">Pedal</h1>
            </div>
            <div className="flex-1 bg-[#1a1a1b] rounded-tl-[12px] overflow-y-auto relative shadow-2xl">{renderSetupFlow()}</div>
          </div>
        </div>
        <div className="flex-1 relative flex flex-col bg-black overflow-hidden">
          <div className="flex-1 flex flex-col items-center justify-start pt-[156px] w-full px-12 overflow-y-auto">
            <div className="mb-20 scale-110">
              <JoystickKeyboard
                activeKeys={activeVisualKeys}
                orientation="vert"
                highlightKey={setupStep === SetupStep.STATUS ? 'SPACE' : undefined}
              />
            </div>
            <div className="mb-12">
              <KeyboardHint bindings={keyHints} />
            </div>
            {setupStep === SetupStep.CONFIG && (
              <div className="w-[540px] flex flex-col items-center bg-[#0a0a0a] p-12 rounded-[24px] border-2 border-white/5 shadow-2xl ring-1 ring-white/5 mb-12">
                <div className="flex justify-between w-full text-[10px] font-black text-gray-700 uppercase tracking-[0.5em] mb-10">
                  <span>Neutral</span><span>Forward</span>
                </div>

                <div className="w-full h-16 bg-[#050505] rounded-full relative flex items-center px-10 border-2 border-white/5 shadow-inner">
                  <div className="flex-1 h-1.5 bg-[#151515] relative rounded-full">
                    <div
                      className="absolute top-1/2 -translate-y-1/2 h-12 w-3 bg-[#00a3ff] shadow-[0_0_35px_#00a3ff] transition-all duration-100 rounded-full"
                      style={{ left: `${simPos}%` }}
                    />
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={simPos}
                    onChange={(e) => setSimPos(parseInt(e.target.value))}
                    className="absolute inset-0 opacity-0 cursor-ew-resize"
                  />
                </div>
                <p className="mt-10 text-[11px] font-black text-gray-700 uppercase tracking-[0.4em] animate-pulse">Live Vector Output</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
