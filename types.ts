export enum PinMode {
  INPUT = 0x00,
  OUTPUT = 0x01,
  ANALOG = 0x02,
  PWM = 0x03,
  SERVO = 0x04,
  UNKNOWN = 0x99
}

export interface PinConfig {
  id: number; // The physical pin number (e.g., 13, or 14 for A0)
  label: string;
  mode: PinMode;
  value: number; // 0-1 for Digital, 0-255 for PWM, 0-1023 for Analog
  analogChannel?: number; // Only for analog pins (A0 = 0, A1 = 1...)
  isAnalogCapable: boolean;
  isPwmCapable: boolean;
}

export interface SerialState {
  isConnected: boolean;
  portName: string;
}

// Firmata Constants
export const START_SYSEX = 0xF0;
export const END_SYSEX = 0xF7;
export const DIGITAL_MESSAGE = 0x90; // send data for a digital port
export const ANALOG_MESSAGE = 0xE0; // send data for an analog pin (or PWM)
export const REPORT_ANALOG = 0xC0; // enable analog input by pin #
export const REPORT_DIGITAL = 0xD0; // enable digital input by port pair
export const SET_PIN_MODE = 0xF4; // set a pin to INPUT/OUTPUT/PWM/etc
export const REPORT_VERSION = 0xF9; // report protocol version
export const SYSTEM_RESET = 0xFF; // reset from MIDI
