import React from 'react';

interface PanelProps {
  title: string;
  children: React.ReactNode;
  className?: string;
  icon?: React.ReactNode;
}

const Panel: React.FC<PanelProps> = ({ title, children, className = '', icon }) => {
  return (
    <div className={`relative flex flex-col bg-cyber-panel backdrop-blur-md rounded-2xl border border-cyber-border shadow-2xl overflow-hidden ${className}`}>
      {/* Header */}
      <div className="px-4 py-3 border-b border-cyber-border flex items-center justify-between bg-white/5">
        <div className="flex items-center gap-2 text-cyber-primary">
          {icon}
          <span className="font-mono text-sm font-bold tracking-wider uppercase text-gray-200">{title}</span>
        </div>
        <div className="flex gap-1">
            <div className="w-1.5 h-1.5 rounded-full bg-cyber-border"></div>
            <div className="w-1.5 h-1.5 rounded-full bg-cyber-border"></div>
        </div>
      </div>
      
      {/* Content Area */}
      <div className="p-4 flex-1">
        {children}
      </div>
    </div>
  );
};

export default Panel;