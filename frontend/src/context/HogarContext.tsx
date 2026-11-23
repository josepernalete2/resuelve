import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { api } from '../services/api';
import type { ActualizarHogarPayload, Hogar } from '../types/api';

interface HogarContextValue {
  hogar: Hogar | null;
  loading: boolean;
  error: string | null;
  refreshHogar: () => Promise<void>;
  saveHogar: (payload: ActualizarHogarPayload) => Promise<Hogar>;
}

const HogarContext = createContext<HogarContextValue | undefined>(undefined);

export function HogarProvider({ children }: { children: ReactNode }) {
  const [hogar, setHogar] = useState<Hogar | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshHogar = useCallback(async () => {
    try {
      setError(null);
      const data = await api.getHogar();
      setHogar(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo cargar la configuración del hogar.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshHogar();
  }, [refreshHogar]);

  const saveHogar = useCallback(async (payload: ActualizarHogarPayload) => {
    const updated = await api.updateHogar(payload);
    setHogar(updated);
    return updated;
  }, []);

  return (
    <HogarContext.Provider
      value={{ hogar, loading, error, refreshHogar, saveHogar }}
    >
      {children}
    </HogarContext.Provider>
  );
}

export function useHogar(): HogarContextValue {
  const ctx = useContext(HogarContext);
  if (!ctx) {
    throw new Error('useHogar debe usarse dentro de HogarProvider.');
  }
  return ctx;
}
