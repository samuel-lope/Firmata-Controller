import React from 'react';

interface ToggleSwitchProps {
  label: string;
  isOn: boolean;
  onToggle: () => void;
  disabled?: boolean;
}

const ToggleSwitch: React.FC<ToggleSwitchProps> = ({ label, isOn, onToggle, disabled }) => {
  return (
    <div className="flex flex-col items-center justify-center m-2 group">
      <button 
        className={`relative w-14 h-24 rounded-full transition-all duration-300 ease-in-out border-2 
          ${disabled ? 'opacity-40 cursor-not-allowed border-gray-700' : 'cursor-pointer hover:scale-105'}
          ${isOn 
            ? 'bg-cyber-success/20 border-cyber-success shadow-[0_0_15px_rgba(16,185,129,0.4)]' 
            : 'bg-zinc-900 border-zinc-700 shadow-inner'}
        `}
        onClick={!disabled ? onToggle : undefined}
      >
        {/* The Track Background */}
        <div className="absolute inset-0 rounded-full flex flex-col justify-between items-center py-2 pointer-events-none">
             <div className={`w-1 h-1 rounded-full transition-colors ${isOn ? 'bg-white' : 'bg-gray-600'}`}></div>
             <div className={`w-1 h-1 rounded-full transition-colors ${!isOn ? 'bg-white' : 'bg-gray-600'}`}></div>
        </div>

        {/* The Thumb */}
        <div className={`absolute left-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-white shadow-md transition-all duration-300 cubic-bezier(0.4, 0.0, 0.2, 1)
          ${isOn ? 'top-2' : 'top-[calc(100%-3rem)]'}
        `}>
           {/* Thumb Indent */}
           <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-1 rounded-full bg-gray-300"></div>
        </div>
      </button>

      {/* Label */}
      <div className="mt-3 flex items-center gap-2">
        <span className={`text-xs font-mono font-bold tracking-wide transition-colors ${isOn ? 'text-cyber-success' : 'text-gray-500'}`}>
            {label}
        </span>
      </div>
    </div>
  );
};

export default ToggleSwitch;