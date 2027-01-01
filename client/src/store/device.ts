import { create } from 'zustand';

import { DEVICE_SETTING_DEFAULTS } from '../constants/settings';

import type { DeviceSettings } from '../types/settings';

interface DeviceState extends DeviceSettings {
  setDeviceSetting: <K extends keyof DeviceSettings>(key: K, value: DeviceSettings[K]) => void;
}

const PREFIX = 'typurr:';

function readDeviceSettings(): DeviceSettings {
  try {
    const motion = localStorage.getItem(`${PREFIX}reduceMotion`);
    return {
      reduceMotion: motion === 'on' || motion === 'off' ? motion : 'device',
      sound: localStorage.getItem(`${PREFIX}sound`) !== 'false',
    };
  } catch {
    return DEVICE_SETTING_DEFAULTS;
  }
}

function writeDeviceSetting(key: keyof DeviceSettings, value: DeviceSettings[keyof DeviceSettings]): void {
  try {
    if (value === DEVICE_SETTING_DEFAULTS[key]) localStorage.removeItem(PREFIX + key);
    else localStorage.setItem(PREFIX + key, String(value));
  } catch {
    return;
  }
}

export const useDevice = create<DeviceState>((set) => ({
  ...readDeviceSettings(),
  setDeviceSetting: (key, value) => {
    set({ [key]: value });
    writeDeviceSetting(key, value);
  },
}));

window.addEventListener('storage', () => useDevice.setState(readDeviceSettings()));
