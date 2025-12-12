import React, { useRef, useEffect } from 'react';

interface ChartProps {
  data: number[]; // Array of values 0-1023
  color?: string;
  label?: string;
}

const Chart: React.FC<ChartProps> = ({ data, color = '#06b6d4', label = 'Signal' }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Clear with transparency
    ctx.clearRect(0, 0, width, height);

    // Subtle Grid
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for(let x=0; x<width; x+=30) { ctx.moveTo(x,0); ctx.lineTo(x, height); }
    for(let y=0; y<height; y+=30) { ctx.moveTo(0,y); ctx.lineTo(width, y); }
    ctx.stroke();

    // Waveform
    if (data.length > 1) {
      // Create Gradient
      const gradient = ctx.createLinearGradient(0, 0, 0, height);
      gradient.addColorStop(0, color); 
      gradient.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.beginPath();
      const step = width / (data.length - 1);
      
      data.forEach((val, i) => {
        // Map 0-1023 to height (with padding)
        const y = height - (val / 1024) * (height * 0.8) - (height * 0.1);
        const x = i * step;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });

      // Stroke Line
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.shadowBlur = 10;
      ctx.shadowColor = color;
      ctx.stroke();
      ctx.shadowBlur = 0; // reset

      // Fill Area
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fillStyle = gradient;
      ctx.globalAlpha = 0.2;
      ctx.fill();
      ctx.globalAlpha = 1.0;
    }
    
  }, [data, color]);

  return (
    <div className="relative w-full h-full bg-black/40 rounded-lg overflow-hidden border border-white/5">
      <div className="absolute top-2 left-3 flex items-center gap-2">
        <div className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse"></div>
        <span className="text-cyan-500 text-xs font-mono font-bold tracking-widest opacity-80">
            {label}
        </span>
      </div>
      <canvas ref={canvasRef} width={600} height={200} className="block w-full h-full" />
    </div>
  );
};

export default Chart;