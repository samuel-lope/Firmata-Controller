import { 
  PinMode, 
  SET_PIN_MODE, 
  DIGITAL_MESSAGE, 
  ANALOG_MESSAGE, 
  REPORT_ANALOG, 
  REPORT_DIGITAL 
} from '../types';

type DataCallback = (command: number, channel: number, value: number) => void;

export class FirmataService {
  private port: any | null = null;
  private reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  private writer: WritableStreamDefaultWriter<Uint8Array> | null = null;
  private isReading = false;
  private onDataCallback: DataCallback | null = null;

  // Buffer for parsing parsing
  private buffer: number[] = [];

  constructor() {
    if (!('serial' in navigator)) {
      console.error('Web Serial API not supported.');
    }
  }

  public setDataCallback(cb: DataCallback) {
    this.onDataCallback = cb;
  }

  public async connect(): Promise<boolean> {
    try {
      // @ts-ignore - Web Serial Types
      this.port = await navigator.serial.requestPort();
      if (!this.port) return false;

      await this.port.open({ baudRate: 57600 });
      
      if (this.port.readable && this.port.writable) {
        this.reader = this.port.readable.getReader();
        this.writer = this.port.writable.getWriter();
        this.startReading();
        return true;
      }
      return false;
    } catch (err) {
      console.error('Error connecting:', err);
      return false;
    }
  }

  public async disconnect() {
    this.isReading = false;
    if (this.reader) {
      await this.reader.cancel();
      this.reader.releaseLock();
    }
    if (this.writer) {
      this.writer.releaseLock();
    }
    if (this.port) {
      await this.port.close();
    }
    this.port = null;
  }

  private async startReading() {
    this.isReading = true;
    while (this.port && this.port.readable && this.isReading) {
      try {
        // @ts-ignore
        const { value, done } = await this.reader.read();
        if (done) break;
        if (value) {
          this.parseBuffer(value);
        }
      } catch (e) {
        console.error("Read error", e);
        break;
      }
    }
  }

  // Basic Firmata Parser
  private parseBuffer(chunk: Uint8Array) {
    for (let i = 0; i < chunk.length; i++) {
      const byte = chunk[i];
      
      // If it's a command byte (bit 7 set), clear buffer and start new command
      if (byte >= 128) { // 0x80
        this.buffer = [byte];
      } else {
        this.buffer.push(byte);
      }

      this.processBuffer();
    }
  }

  private processBuffer() {
    if (this.buffer.length === 0) return;
    
    const cmdByte = this.buffer[0];
    const cmd = cmdByte & 0xF0; // Top 4 bits
    const chan = cmdByte & 0x0F; // Bottom 4 bits

    // Check needed length based on command
    if (cmd === ANALOG_MESSAGE && this.buffer.length === 3) {
      // 0xE0 | channel, lsb, msb
      const lsb = this.buffer[1];
      const msb = this.buffer[2];
      const val = (msb << 7) | lsb;
      if (this.onDataCallback) this.onDataCallback(ANALOG_MESSAGE, chan, val);
      this.buffer = [];
    } 
    else if (cmd === DIGITAL_MESSAGE && this.buffer.length === 3) {
      // 0x90 | port, lsb, msb
      const lsb = this.buffer[1];
      const msb = this.buffer[2];
      const portVal = (msb << 7) | lsb;
      if (this.onDataCallback) this.onDataCallback(DIGITAL_MESSAGE, chan, portVal);
      this.buffer = [];
    }
    // Handle Sysex (Start 0xF0 ... End 0xF7) - simplified: just clear if we see end
    else if (cmdByte === 0xF7) {
       this.buffer = [];
    }
    // Max buffer safety
    else if (this.buffer.length > 1024) {
      this.buffer = [];
    }
  }

  private async send(bytes: number[]) {
    if (!this.writer) return;
    const data = new Uint8Array(bytes);
    await this.writer.write(data);
  }

  // --- Firmata API ---

  public setPinMode(pin: number, mode: PinMode) {
    this.send([SET_PIN_MODE, pin, mode]);
  }

  public digitalWrite(pin: number, value: number) {
    // Standard Firmata digitalWrite sends the whole PORT (8 pins)
    // For this app, we need to track port state externally or 
    // implement a robust port state manager. 
    // SIMPLIFICATION: We will toggle properly if we knew the port state.
    // However, without read-back or state tracking, this is tricky.
    // We will cheat slightly and assume we only toggle specific pins 
    // by using the "Digital Message" format but we have to send the whole 8-bit mask.
    // NOTE: This implementation requires the App to manage the 'Port' state integer.
    // See App.tsx for how we manage the port byte.
    
    // This function is actually hard to use directly without port state.
    // We will use sendDigitalPort directly from App.
  }

  public sendDigitalPort(portNumber: number, portValue: number) {
    const lsb = portValue & 0x7F;
    const msb = (portValue >> 7) & 0x7F;
    this.send([DIGITAL_MESSAGE | portNumber, lsb, msb]);
  }

  public analogWrite(pin: number, value: number) {
    // Standard Firmata Analog Write (PWM)
    // 0xE0 | pin (nibble), lsb, msb? No.
    // Extended Analog: 0xE0 | (pin & 0x0F), val & 0x7F, (val >> 7) & 0x7F
    // Note: Standard Firmata treats PWM pins as "analog channels" in the protocol 
    // message 0xE0, but the channel # corresponds to the PIN number for PWM usually.
    const lsb = value & 0x7F;
    const msb = (value >> 7) & 0x7F;
    this.send([ANALOG_MESSAGE | (pin & 0x0F), lsb, msb]);
  }

  public reportAnalog(pin: number, enable: boolean) {
    this.send([REPORT_ANALOG | pin, enable ? 1 : 0]);
  }

  public reportDigital(port: number, enable: boolean) {
    this.send([REPORT_DIGITAL | port, enable ? 1 : 0]);
  }
}