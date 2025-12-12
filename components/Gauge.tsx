import React from 'react';

interface GaugeProps {
  label: string;
  value: number; // 0 - 1023
  min?: number;
  max?: number;
}

const Gauge: React.FC<GaugeProps> = ({ label, value, min = 0, max = 1023 }) => {
  // SVG Config
  const size = 100;
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  
  // Semi-circle gauge (180 degrees)
  // 180 deg = 0.5 * circumference
  const maxDash = circumference * 0.5;
  
  const percentage = (value - min) / (max - min);
  const strokeDashoffset = maxDash - (percentage * maxDash);
  
  // Rotation to position the semi-circle correctly (start at 9 o'clock, end at 3 o'clock)
  const rotationOffset = 135; // For a 270 degree gauge, but let's stick to 180 for standard look? 
  // Let's do a 240 degree gauge (start -210)
  
  // Re-calc for 240 degree gauge looks cooler
  const arcLength = circumference * (240 / 360); 
  const currentArc = arcLength * percentage;
  const dashArray = `${arcLength} ${circumference}`;
  const dashOffset = arcLength - currentArc;

  return (
    <div className="flex flex-col items-center m-2 relative">
      <div className="relative w-28 h-28 flex items-center justify-center">
        <svg width="100%" height="100%" viewBox="0 0 100 100" className="transform rotate-150">
           <defs>
            <linearGradient id={`grad-${label}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#06b6d4" />
              <stop offset="100%" stopColor="#ec4899" />
            </linearGradient>
          </defs>

          {/* Background Track */}
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="#27272a"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={dashArray}
          />
          
          {/* Value Arc */}
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke={`url(#grad-${label})`}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={dashArray}
            strokeDashoffset={dashOffset}
            className="transition-all duration-300 ease-out drop-shadow-[0_0_8px_rgba(6,182,212,0.5)]"
          />
        </svg>

        {/* Inner Content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center mt-4">
             <span className="text-2xl font-mono font-bold text-white tracking-tighter drop-shadow-md">
                 {Math.round(value)}
             </span>
             <span className="text-[9px] text-gray-500 uppercase font-bold tracking-widest">{label}</span>
        </div>
      </div>
    </div>
  );
};

export default Gauge;