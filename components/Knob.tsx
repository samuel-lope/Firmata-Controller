import React, { useState, useEffect, useRef } from 'react';

interface KnobProps {
  label: string;
  value: number; // 0-255
  onChange: (val: number) => void;
  disabled?: boolean;
}

const Knob: React.FC<KnobProps> = ({ label, value, onChange, disabled }) => {
  const [isDragging, setIsDragging] = useState(false);
  const startY = useRef<number>(0);
  const startVal = useRef<number>(0);

  // SVG Config
  const size = 64;
  const strokeWidth = 6;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  
  // Progress calculation
  // We want a gap at the bottom. Let's use 270 degrees (3/4 circle)
  // 270 deg = 0.75 * circumference
  const maxDash = circumference * 0.75; 
  const progress = (value / 255);
  const strokeDashoffset = maxDash - (progress * maxDash);

  const rotationOffset = 135; // Start from bottom left

  const handleMouseDown = (e: React.MouseEvent) => {
    if (disabled) return;
    setIsDragging(true);
    startY.current = e.clientY;
    startVal.current = value;
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      const deltaY = startY.current - e.clientY;
      let newVal = startVal.current + deltaY * 2;
      newVal = Math.max(0, Math.min(255, newVal));
      onChange(Math.floor(newVal));
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, onChange]);

  return (
    <div className="flex flex-col items-center m-2 group">
      <div 
        className={`relative cursor-ns-resize transition-opacity ${disabled ? 'opacity-40' : 'opacity-100 hover:scale-105'}`}
        onMouseDown={handleMouseDown}
      >
        <svg width={size} height={size} className="transform rotate-90">
          {/* Background Track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="#27272a"
            strokeWidth={strokeWidth}
            strokeDasharray={maxDash + " " + circumference}
            strokeLinecap="round"
            transform={`rotate(${rotationOffset} ${size/2} ${size/2})`}
          />
          {/* Progress Arc */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="#8b5cf6" // Violet Accent
            strokeWidth={strokeWidth}
            strokeDasharray={maxDash + " " + circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            transform={`rotate(${rotationOffset} ${size/2} ${size/2})`}
            className="transition-all duration-75 ease-out drop-shadow-[0_0_4px_rgba(139,92,246,0.6)]"
          />
        </svg>

        {/* Center Value or Icon */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
             <div className="w-10 h-10 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center shadow-lg">
                <div className={`w-1 h-3 rounded-full bg-gray-400 transform transition-transform duration-75`} style={{ transform: `rotate(${(progress * 270) - 135}deg)` }} />
             </div>
        </div>
      </div>
      
      {/* Label and Value */}
      <div className="mt-2 text-center">
        <div className="text-[10px] text-gray-500 font-bold uppercase tracking-wider mb-1">{label}</div>
        <div className="text-xs font-mono text-cyber-accent bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800">
          {Math.floor(value)}
        </div>
      </div>
    </div>
  );
};

export default Knob;