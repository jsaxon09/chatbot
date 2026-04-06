import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";

export interface LoRA {
  name: string;
  weight: number;
}

export interface AppSettings {
  sdEndpoint: string;
  sdModel: string;
  loras: LoRA[];
  negativePrompt: string;
  intimateMode: boolean;
  explicitImages: boolean;
}

const DEFAULT_SETTINGS: AppSettings = {
  sdEndpoint: "",
  sdModel: "",
  loras: [],
  negativePrompt:
    "ugly, deformed, blurry, bad anatomy, watermark, text, logo, low quality, worst quality",
  intimateMode: false,
  explicitImages: false,
};

const STORAGE_KEY = "fantasy_settings";

interface SettingsContextType {
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
}

const SettingsContext = createContext<SettingsContextType | null>(null);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    const load = async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          setSettings({ ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AppSettings>) });
        }
      } catch {}
    };
    void load();
  }, []);

  const updateSettings = async (patch: Partial<AppSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {}
  };

  return (
    <SettingsContext.Provider value={{ settings, updateSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used inside SettingsProvider");
  return ctx;
}
