import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api } from '../services/api';
import type {
  ActualizarHogarPayload,
  CrearMiembroPayload,
  Hogar,
  MiembroHogar,
} from '../types/api';

interface HogarContextValue {
  hogar: Hogar | null;
  miembros: MiembroHogar[];
  codigoInvitacion: string | null;
  miembroActivo: MiembroHogar | null;
  seleccionarMiembroActivo: (id: string) => void;
  loading: boolean;
  error: string | null;
  refreshHogar: () => Promise<void>;
  saveHogar: (payload: ActualizarHogarPayload) => Promise<Hogar>;
  crearMiembro: (payload: CrearMiembroPayload) => Promise<MiembroHogar>;
  actualizarMiembro: (
    id: string,
    payload: Partial<CrearMiembroPayload>,
  ) => Promise<MiembroHogar>;
  eliminarMiembro: (id: string) => Promise<void>;
  regenerarEnlaceFamiliar: () => Promise<string>;
}

const MIEMBRO_STORAGE_KEY = 'resuelve-miembro-activo-id';
const HogarContext = createContext<HogarContextValue | undefined>(undefined);

export function HogarProvider({ children }: { children: ReactNode }) {
  const [hogar, setHogar] = useState<Hogar | null>(null);
  const [miembros, setMiembros] = useState<MiembroHogar[]>([]);
  const [codigoInvitacion, setCodigoInvitacion] = useState<string | null>(null);
  const [miembroActivoId, setMiembroActivoId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(MIEMBRO_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const seleccionarMiembroActivo = useCallback((id: string) => {
    setMiembroActivoId(id);
    try {
      localStorage.setItem(MIEMBRO_STORAGE_KEY, id);
    } catch {
      // ignorar
    }
  }, []);

  const refreshHogar = useCallback(async () => {
    try {
      setError(null);
      const [hogarData, familiaData] = await Promise.all([
        api.getHogar(),
        api.getFamilia(),
      ]);
      setHogar(hogarData);
      setMiembros(familiaData.miembros);
      setCodigoInvitacion(familiaData.codigoInvitacion);

      if (familiaData.miembros.length > 0) {
        setMiembroActivoId((prev) => {
          if (prev && familiaData.miembros.some((m) => m.id === prev)) {
            return prev;
          }
          const principal =
            familiaData.miembros.find((m) => m.rol === 'PRINCIPAL') ??
            familiaData.miembros[0];
          try {
            localStorage.setItem(MIEMBRO_STORAGE_KEY, principal.id);
          } catch {
            // ignorar
          }
          return principal.id;
        });
      }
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

  const miembroActivo = useMemo(() => {
    if (miembros.length === 0) return null;
    return (
      miembros.find((m) => m.id === miembroActivoId) ??
      miembros.find((m) => m.rol === 'PRINCIPAL') ??
      miembros[0]
    );
  }, [miembros, miembroActivoId]);

  const saveHogar = useCallback(async (payload: ActualizarHogarPayload) => {
    const updated = await api.updateHogar(payload);
    setHogar(updated);
    return updated;
  }, []);

  const crearMiembro = useCallback(async (payload: CrearMiembroPayload) => {
    const nuevo = await api.crearMiembro(payload);
    setMiembros((prev) => [...prev, nuevo]);
    return nuevo;
  }, []);

  const actualizarMiembro = useCallback(
    async (id: string, payload: Partial<CrearMiembroPayload>) => {
      const actualizado = await api.actualizarMiembro(id, payload);
      setMiembros((prev) =>
        prev.map((m) => (m.id === id ? actualizado : m)),
      );
      return actualizado;
    },
    [],
  );

  const eliminarMiembro = useCallback(async (id: string) => {
    await api.eliminarMiembro(id);
    setMiembros((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const regenerarEnlaceFamiliar = useCallback(async () => {
    const res = await api.regenerarEnlaceFamiliar();
    setCodigoInvitacion(res.codigoInvitacion);
    return res.codigoInvitacion;
  }, []);

  return (
    <HogarContext.Provider
      value={{
        hogar,
        miembros,
        codigoInvitacion,
        miembroActivo,
        seleccionarMiembroActivo,
        loading,
        error,
        refreshHogar,
        saveHogar,
        crearMiembro,
        actualizarMiembro,
        eliminarMiembro,
        regenerarEnlaceFamiliar,
      }}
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
