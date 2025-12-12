import React, { useState, useEffect, useRef, useCallback } from 'react';
import { FirmataService } from './services/FirmataService';
import Panel from './components/Panel';
import ToggleSwitch from './components/ToggleSwitch';
import Knob from './components/Knob';
import Gauge from './components/Gauge';
import Chart from './components/Chart';
import { 
  PinConfig, 
  PinMode, 
  ANALOG_MESSAGE, 
  DIGITAL_MESSAGE 
} from './types';

// Icons
const IconCpu = () => <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" /></svg>;
const IconActivity = () => <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>;
const IconSettings = () => <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>;
const IconEye = () => <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>;

// Default Pin Configuration for an Arduino Uno-like board
const INITIAL_PINS: PinConfig[] = [
  // Digital
  { id: 2, label: 'D2', mode: PinMode.INPUT, value: 0, isAnalogCapable: false, isPwmCapable: false },
  { id: 3, label: 'D3', mode: PinMode.PWM, value: 0, isAnalogCapable: false, isPwmCapable: true },
  { id: 4, label: 'D4', mode: PinMode.OUTPUT, value: 0, isAnalogCapable: false, isPwmCapable: false },
  { id: 5, label: 'D5', mode: PinMode.PWM, value: 0, isAnalogCapable: false, isPwmCapable: true },
  { id: 6, label: 'D6', mode: PinMode.PWM, value: 0, isAnalogCapable: false, isPwmCapable: true },
  { id: 7, label: 'D7', mode: PinMode.INPUT, value: 0, isAnalogCapable: false, isPwmCapable: false },
  { id: 8, label: 'D8', mode: PinMode.OUTPUT, value: 0, isAnalogCapable: false, isPwmCapable: false },
  // Analog (Mapped to 14-19 for ID usually, but we treat them as A0-A5 for Analog Channel)
  { id: 14, label: 'A0', mode: PinMode.ANALOG, value: 0, analogChannel: 0, isAnalogCapable: true, isPwmCapable: false },
  { id: 15, label: 'A1', mode: PinMode.ANALOG, value: 0, analogChannel: 1, isAnalogCapable: true, isPwmCapable: false },
  { id: 16, label: 'A2', mode: PinMode.ANALOG, value: 0, analogChannel: 2, isAnalogCapable: true, isPwmCapable: false },
  { id: 17, label: 'A3', mode: PinMode.ANALOG, value: 0, analogChannel: 3, isAnalogCapable: true, isPwmCapable: false },
];

export default function App() {
  const [isConnected, setIsConnected] = useState(false);
  const [pins, setPins] = useState<PinConfig[]>(INITIAL_PINS);
  const [chartData, setChartData] = useState<number[]>(new Array(50).fill(0));
  
  // Ref for the service to persist across renders
  const firmataRef = useRef<FirmataService>(new FirmataService());

  // Buffer used for chart to avoid updating state too often
  const chartBufferRef = useRef<number[]>(new Array(50).fill(0));
  
  // Track digital port states locally (Port 0: D0-D7, Port 1: D8-D13)
  const port0State = useRef<number>(0);
  const port1State = useRef<number>(0);

  // --- Firmata Callbacks ---
  const handleData = useCallback((command: number, channel: number, value: number) => {
    if (command === ANALOG_MESSAGE) {
      // Find pin with this analog channel
      setPins(prev => prev.map(p => {
        if (p.analogChannel === channel) {
          // If it's A0, update chart
          if (channel === 0) {
            chartBufferRef.current.push(value);
            if (chartBufferRef.current.length > 50) chartBufferRef.current.shift();
            // We defer chart state update to an interval/effect to save renders
          }
          return { ...p, value };
        }
        return p;
      }));
    } 
    else if (command === DIGITAL_MESSAGE) {
      // Channel here is Port Number (0, 1, etc.)
      // Value is the 8-bit mask
      setPins(prev => prev.map(p => {
        // Map pin ID to port
        const pPort = Math.floor(p.id / 8);
        const pBit = p.id % 8;
        
        if (pPort === channel && p.mode === PinMode.INPUT) {
          const newVal = (value >> pBit) & 0x01;
          return { ...p, value: newVal };
        }
        return p;
      }));
    }
  }, []);

  // --- Effects ---

  // Register callback
  useEffect(() => {
    firmataRef.current.setDataCallback(handleData);
  }, [handleData]);

  // Chart Animation Loop (30fps)
  useEffect(() => {
    const interval = setInterval(() => {
      setChartData([...chartBufferRef.current]);
    }, 33);
    return () => clearInterval(interval);
  }, []);

  // --- Actions ---

  const toggleConnection = async () => {
    if (isConnected) {
      await firmataRef.current.disconnect();
      setIsConnected(false);
    } else {
      const success = await firmataRef.current.connect();
      if (success) {
        setIsConnected(true);
        // Initialize Config
        pins.forEach(p => {
            firmataRef.current.setPinMode(p.id, p.mode);
            if (p.mode === PinMode.ANALOG && p.analogChannel !== undefined) {
              firmataRef.current.reportAnalog(p.analogChannel, true);
            }
        });
        // Enable Digital Reporting for Port 0 and 1
        firmataRef.current.reportDigital(0, true);
        firmataRef.current.reportDigital(1, true);
      }
    }
  };

  const updatePinMode = (id: number, newMode: PinMode) => {
    setPins(prev => prev.map(p => p.id === id ? { ...p, mode: newMode, value: 0 } : p));
    if (isConnected) {
        firmataRef.current.setPinMode(id, newMode);
        // If switching to Analog, enable reporting
        const p = pins.find(pin => pin.id === id);
        if (p && newMode === PinMode.ANALOG && p.analogChannel !== undefined) {
            firmataRef.current.reportAnalog(p.analogChannel, true);
        }
    }
  };

  const handleDigitalWrite = (pinId: number) => {
    const pin = pins.find(p => p.id === pinId);
    if (!pin) return;

    const newValue = pin.value === 0 ? 1 : 0;
    
    // Update State
    setPins(prev => prev.map(p => p.id === pinId ? { ...p, value: newValue } : p));

    if (isConnected) {
      // Calculate Port Logic
      const port = Math.floor(pinId / 8);
      const bit = pinId % 8;
      
      if (port === 0) {
        if (newValue) port0State.current |= (1 << bit);
        else port0State.current &= ~(1 << bit);
        firmataRef.current.sendDigitalPort(0, port0State.current);
      } else if (port === 1) {
        if (newValue) port1State.current |= (1 << bit);
        else port1State.current &= ~(1 << bit);
        firmataRef.current.sendDigitalPort(1, port1State.current);
      }
    }
  };

  const handlePwmWrite = (pinId: number, val: number) => {
    setPins(prev => prev.map(p => p.id === pinId ? { ...p, value: val } : p));
    if (isConnected) {
      firmataRef.current.analogWrite(pinId, val);
    }
  };

  return (
    <div className="min-h-screen p-4 md:p-8 flex flex-col gap-6 font-sans">
      
      {/* Navbar / Header */}
      <header className="flex flex-col md:flex-row justify-between items-center gap-4 bg-cyber-panel backdrop-blur-md border border-cyber-border p-4 rounded-2xl shadow-xl">
        <div className="flex items-center gap-4">
            <div className={`w-3 h-3 rounded-full shadow-[0_0_10px] animate-pulse ${isConnected ? 'bg-cyber-success shadow-cyber-success' : 'bg-cyber-danger shadow-cyber-danger'}`}></div>
            <div>
              <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white flex items-center gap-2">
                FIRMATA <span className="text-cyber-primary font-mono font-light opacity-80">CONTROLLER</span>
              </h1>
              <div className="text-xs text-gray-500 font-mono tracking-widest uppercase">
                {isConnected ? 'Serial Link Active' : 'Disconnected'}
              </div>
            </div>
        </div>
        
        <button 
          onClick={toggleConnection}
          className={`relative px-8 py-2.5 rounded-lg font-mono font-bold text-sm tracking-wider uppercase transition-all duration-300 overflow-hidden group
            ${isConnected 
                ? 'bg-red-500/10 text-red-400 border border-red-500/30 hover:bg-red-500/20' 
                : 'bg-cyber-primary/10 text-cyan-400 border border-cyan-500/30 hover:bg-cyan-500/20 hover:shadow-[0_0_20px_rgba(6,182,212,0.3)]'}`
          }
        >
          <span className="relative z-10">{isConnected ? "Disconnect" : "Initialize Link"}</span>
        </button>
      </header>

      <div className="flex flex-col xl:flex-row gap-6 flex-1">
        
        {/* Left Column: Configuration */}
        <div className="w-full xl:w-80 flex-shrink-0">
          <Panel title="IO Settings" icon={<IconSettings />} className="h-full max-h-[800px]">
            <div className="space-y-2 overflow-y-auto pr-2 custom-scrollbar max-h-[600px]">
              {pins.map(pin => (
                <div key={pin.id} className="group flex items-center justify-between bg-zinc-900/50 p-3 rounded-lg border border-white/5 hover:border-cyber-primary/30 transition-colors">
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-gray-300 w-6">{pin.label}</span>
                    <div className={`w-1.5 h-1.5 rounded-full ${pin.mode === PinMode.INPUT || pin.mode === PinMode.ANALOG ? 'bg-blue-500' : 'bg-purple-500'}`}></div>
                  </div>
                  <select 
                    className="bg-black/40 text-gray-400 text-xs rounded border border-white/10 px-2 py-1 outline-none focus:border-cyber-primary focus:text-white transition-colors cursor-pointer"
                    value={pin.mode}
                    onChange={(e) => updatePinMode(pin.id, Number(e.target.value))}
                  >
                    <option value={PinMode.INPUT}>INPUT</option>
                    <option value={PinMode.OUTPUT}>OUTPUT</option>
                    {pin.isPwmCapable && <option value={PinMode.PWM}>PWM</option>}
                    {pin.isAnalogCapable && <option value={PinMode.ANALOG}>ANALOG</option>}
                  </select>
                </div>
              ))}
            </div>
          </Panel>
        </div>

        {/* Center/Right: Dashboard */}
        <div className="flex-1 flex flex-col gap-6">
            
          {/* Top Section: Outputs */}
          <Panel title="Control Deck" icon={<IconCpu />}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                
                {/* Digital Switches Container */}
                <div className="bg-zinc-900/30 rounded-xl p-4 border border-white/5">
                    <h3 className="text-xs font-mono uppercase text-gray-500 mb-4 tracking-widest">Digital Out</h3>
                    <div className="flex flex-wrap gap-4 justify-start">
                        {pins.filter(p => p.mode === PinMode.OUTPUT).length === 0 && <div className="text-sm text-gray-600 italic">No output pins configured</div>}
                        {pins.filter(p => p.mode === PinMode.OUTPUT).map(pin => (
                            <ToggleSwitch 
                                key={pin.id} 
                                label={pin.label} 
                                isOn={pin.value === 1} 
                                onToggle={() => handleDigitalWrite(pin.id)}
                                disabled={!isConnected} 
                            />
                        ))}
                    </div>
                </div>

                {/* PWM Knobs Container */}
                <div className="bg-zinc-900/30 rounded-xl p-4 border border-white/5">
                    <h3 className="text-xs font-mono uppercase text-gray-500 mb-4 tracking-widest">PWM Modulation</h3>
                    <div className="flex flex-wrap gap-4 justify-start">
                        {pins.filter(p => p.mode === PinMode.PWM).length === 0 && <div className="text-sm text-gray-600 italic">No PWM pins configured</div>}
                        {pins.filter(p => p.mode === PinMode.PWM).map(pin => (
                            <Knob 
                                key={pin.id} 
                                label={pin.label} 
                                value={pin.value} 
                                onChange={(val) => handlePwmWrite(pin.id, val)}
                                disabled={!isConnected}
                            />
                        ))}
                    </div>
                </div>
            </div>
          </Panel>

          {/* Middle Section: Visualization */}
          <div className="flex flex-col lg:flex-row gap-6">
            <div className="flex-1 min-w-[300px]">
                <Panel title="Analog Telemetry" icon={<IconActivity />}>
                    <div className="flex flex-wrap justify-around items-center gap-4 min-h-[150px]">
                        {pins.filter(p => p.mode === PinMode.ANALOG).length === 0 && <div className="text-sm text-gray-600 italic">No Analog pins configured</div>}
                        {pins.filter(p => p.mode === PinMode.ANALOG).map(pin => (
                            <Gauge key={pin.id} label={pin.label} value={pin.value} />
                        ))}
                    </div>
                </Panel>
            </div>

            <div className="flex-[1.5]">
                <Panel title="Live Signal (A0)" icon={<IconActivity />} className="h-full min-h-[250px]">
                    <Chart data={chartData} label="A0 - OSCILLOSCOPE" />
                </Panel>
            </div>
          </div>

          {/* Bottom: Inputs */}
          <Panel title="Digital Status" icon={<IconEye />}>
              <div className="flex flex-wrap gap-4">
                {pins.filter(p => p.mode === PinMode.INPUT).length === 0 && <div className="text-sm text-gray-600 italic">No Input pins configured</div>}
                {pins.filter(p => p.mode === PinMode.INPUT).map(pin => (
                    <div key={pin.id} className="flex items-center gap-3 bg-zinc-900 px-4 py-2 rounded-lg border border-white/5">
                        <span className="font-mono text-sm text-gray-400 font-bold">{pin.label}</span>
                        <div className={`w-2 h-2 rounded-full transition-all duration-300 ${pin.value ? 'bg-cyber-success shadow-[0_0_8px_#10b981]' : 'bg-gray-700'}`}></div>
                        <span className={`text-xs font-mono ${pin.value ? 'text-white' : 'text-gray-600'}`}>
                            {pin.value ? 'HIGH' : 'LOW'}
                        </span>
                    </div>
                ))}
              </div>
          </Panel>

        </div>
      </div>
    </div>
  );
}