import React from 'react';
import { asset } from '../lib/paths';

interface JoystickKeyboardProps {
  highlightKey?: string; 
  activeKeys?: string[];
  orientation?: 'vert' | 'horiz';
  onKeyClick?: (key: string) => void;
  joystickValues?: { W: number; A: number; S: number; D: number };
}

// 精準設定每一個按鍵在圖片上的位置與大小 (百分比)
// 以符合 Asuka.png (標準 75% / TKL 佈局) 的視覺比例
const KEY_POSITIONS: Record<string, { top: string, left: string, width: string, height: string }> = {
  // 第 1 排 (數字鍵)
  '~': { top: '28%', left: '4.6%', width: '5%', height: '11%' },
  '1': { top: '28%', left: '10.16%', width: '5%', height: '11%' },
  '2': { top: '28%', left: '15.73%', width: '5%', height: '11%' },
  '3': { top: '28%', left: '21.29%', width: '5%', height: '11%' },
  '4': { top: '28%', left: '26.86%', width: '5%', height: '11%' },
  '5': { top: '28%', left: '32.42%', width: '5%', height: '11%' },
  '6': { top: '28%', left: '37.99%', width: '5%', height: '11%' },
  '7': { top: '28%', left: '43.55%', width: '5%', height: '11%' },

  // 第 2 排 (QWERTY)
  'TAB': { top: '39.5%', left: '4.7%', width: '7.5%', height: '11%' },
  'Q': { top: '39.5%', left: '13%', width: '5%', height: '11%' },
  'W': { top: '39.5%', left: '18.58%', width: '5%', height: '11%' },
  'E': { top: '39.5%', left: '24.17%', width: '5%', height: '11%' },
  'R': { top: '39.5%', left: '29.75%', width: '5%', height: '11%' },
  'T': { top: '39.5%', left: '35.33%', width: '5%', height: '11%' },
  'Y': { top: '39.5%', left: '40.92%', width: '5%', height: '11%' },
  'U': { top: '39.5%', left: '46.5%', width: '5%', height: '11%' },

  // 第 3 排 (ASDFGH)
  'CAPS': { top: '51.8%', left: '4.6%', width: '8.6%', height: '11%' },
  'A': { top: '51.8%', left: '14.3%', width: '5%', height: '11%' },
  'S': { top: '51.8%', left: '19.92%', width: '5%', height: '11%' },
  'D': { top: '51.8%', left: '25.53%', width: '5%', height: '11%' },
  'F': { top: '51.8%', left: '31.15%', width: '5%', height: '11%' },
  'G': { top: '51.8%', left: '36.77%', width: '5%', height: '11%' },
  'H': { top: '51.8%', left: '42.38%', width: '5%', height: '11%' },
  'J': { top: '51.8%', left: '48%', width: '5%', height: '11%' },

  // 第 4 排 (ZXCVBN)
  'SHIFT': { top: '63.2%', left: '4.6%', width: '11.7%', height: '11%' },
  'Z': { top: '63.2%', left: '17.2%', width: '5%', height: '11%' },
  'X': { top: '63.2%', left: '22.7%', width: '5%', height: '11%' },
  'C': { top: '63.2%', left: '28.33%', width: '5%', height: '11%' },
  'V': { top: '63.2%', left: '33.9%', width: '5%', height: '11%' },
  'B': { top: '63.2%', left: '39.5%', width: '5%', height: '11%' },
  'N': { top: '63.2%', left: '45.12%', width: '5%', height: '11%' },
  'M': { top: '63.2%', left: '50.7%', width: '5%', height: '11%' },

  // 第 5 排 (空白鍵等)
  'CTRL': { top: '76%', left: '4.6%', width: '6.3%', height: '11%' },
  'WIN': { top: '76%', left: '11.5%', width: '6.3%', height: '11%' },
  'ALT': { top: '76%', left: '18.6%', width: '6.3%', height: '11%' },
  'SPACE': { top: '76%', left: '25%', width: '35.0%', height: '11%' }
};

const JoystickKeyboard: React.FC<JoystickKeyboardProps> = ({ 
  highlightKey, 
  activeKeys = [], 
  orientation = 'vert', // 保留參數，未來如果圖片要隨著翻轉可直接運用
  onKeyClick,
  joystickValues
}) => {
  const renderKey = (key: string, pos: { top: string, left: string, width: string, height: string }) => {
    const isHighlighted = highlightKey === key;
    const isActive = activeKeys.includes(key);
    const pressure = joystickValues ? (joystickValues as any)[key] : null;

    return (
      <div
        key={key}
        onClick={() => onKeyClick?.(key)}
        style={{
          top: pos.top,
          left: pos.left,
          width: pos.width,
          height: pos.height,
        }}
        className={`
          absolute flex flex-col items-center justify-center
          rounded-md border-2 
          transition-all duration-150 cursor-pointer overflow-hidden
          ${isActive 
            ? 'border-[#00a3ff] bg-[#00a3ff]/40 shadow-[0_0_20px_rgba(0,163,255,0.8)] z-10 backdrop-blur-[1px]' 
            : isHighlighted 
              ? 'border-[#00a3ff] bg-[#00a3ff]/10 shadow-[0_0_10px_rgba(0,163,255,0.4)] z-10 ring-2 ring-[#00a3ff]/20' 
              : 'border-transparent hover:border-white/20 hover:bg-white/5'
          }
        `}
      >
        {/* 當觸發深淺壓力值時，顯示百分比數值在按鍵上 */}
        {pressure > 0 && (
          <span className="text-[12px] font-black text-white drop-shadow-[0_0_4px_rgba(0,0,0,1)] animate-in fade-in zoom-in duration-300">
            {pressure}%
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="relative inline-block rounded-[24px] shadow-2xl overflow-hidden border-2 border-white/5 bg-black">
      {/* 底圖渲染 */}
      <img 
        src={asset("/Asuka.png")} 
        alt="Asuka Keyboard" 
        className="block w-[800px] h-auto object-cover opacity-90"
      />
      
      {/* 動態渲染覆蓋在圖片上的感應按鍵 */}
      {Object.entries(KEY_POSITIONS).map(([key, pos]) => renderKey(key, pos))}
    </div>
  );
};

export default JoystickKeyboard;