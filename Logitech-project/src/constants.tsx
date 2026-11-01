import React from 'react';
import { 
  MousePointer2, Keyboard, Camera, Mic2, Settings, User, LayoutGrid, 
  Zap, Crosshair, ArrowLeft, Lock, ChevronDown, Info, Maximize2, 
  MoreHorizontal, Plus, Search, RotateCcw, Copy, Trash2, Pen
} from 'lucide-react';

export const ICONS = {
  Mouse: MousePointer2,
  Keyboard: Keyboard,
  Camera: Camera,
  Mic: Mic2,
  Settings: Settings,
  User: User,
  Dashboard: LayoutGrid,
  Lightsync: Zap,
  Assignments: (props: any) => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
      <path d="M3 9h18"/>
      <path d="M9 21V9"/>
    </svg>
  ),
  Sensitivity: Crosshair,
  Back: ArrowLeft,
  Lock: Lock,
  ChevronDown: ChevronDown,
  Info: Info,
  Maximize: Maximize2,
  More: MoreHorizontal,
  Plus: Plus,
  Search: Search,
  Reset: RotateCcw,
  Copy: Copy,
  Delete: Trash2,
  Edit: Pen
};