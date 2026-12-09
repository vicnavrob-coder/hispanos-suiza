"use client";
import {
  createContext, useContext, useState, useEffect, useCallback, type ReactNode,
} from "react";
import {
  getUser, saveUser, clearUser, register, login, loginWithGoogle,
  decodeGoogleJwt, type AuthUser,
} from "@/lib/auth";

type Resultado = { ok: boolean; error?: string; sinCuentaLocal?: boolean };

type AuthContextType = {
  user: AuthUser | null;
  loading: boolean;
  showModal: boolean;
  openModal: (onSuccess?: () => void) => void;
  closeModal: () => void;
  logout: () => void;
  registerUser: (email: string, password: string, nombre: string, pais?: string) => Resultado;
  loginUser: (email: string, password: string) => Resultado;
  loginUserWithGoogle: (credential: string) => Resultado;
  enviarCodigo: (email: string) => Promise<{ ok: boolean; registrado?: boolean; error?: string }>;
  verificarCodigo: (email: string, codigo: string) => Promise<Resultado>;
};

const AuthContext = createContext<AuthContextType | null>(null);

/** Abre (o renueva) la sesión en el servidor: cookie de 1 año que no depende del localStorage. */
function abrirSesionServidor(datos: Record<string, unknown>) {
  return fetch("/api/auth/sesion", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(datos),
  }).catch(() => null);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [pendingCallback, setPendingCallback] = useState<(() => void) | null>(null);

  useEffect(() => {
    const local = getUser();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Client-only auth state
    setUser(local);
    setLoading(false);

    // Sincronizar con la sesión del servidor:
    // - si el servidor recuerda a la persona y el navegador no (Safari borró los datos, otro navegador…) → recuperar
    // - si el navegador la tiene y el servidor no (cuentas anteriores a la sesión en servidor) → migrar
    let cancelado = false;
    fetch("/api/auth/sesion", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { user: (AuthUser & { provider?: "email" | "google" }) | null }) => {
        if (cancelado) return;
        if (d.user) {
          if (!local || local.email !== d.user.email) {
            const recuperado: AuthUser = {
              email: d.user.email,
              nombre: d.user.nombre || local?.nombre || "",
              pais: d.user.pais || local?.pais || "",
              createdAt: local?.createdAt ?? "",
              provider: d.user.provider,
              picture: d.user.picture,
            };
            saveUser(recuperado);
            setUser(recuperado);
          }
        } else if (local) {
          void abrirSesionServidor({ ...local, contarAcceso: true });
        }
      })
      .catch(() => {});
    return () => { cancelado = true; };
  }, []);

  const terminarAcceso = useCallback(() => {
    setUser(getUser());
    setShowModal(false);
    pendingCallback?.();
    setPendingCallback(null);
  }, [pendingCallback]);

  const openModal = useCallback((onSuccess?: () => void) => {
    setPendingCallback(onSuccess ? () => onSuccess : null);
    setShowModal(true);
  }, []);

  const closeModal = useCallback(() => {
    setShowModal(false);
    setPendingCallback(null);
  }, []);

  const logout = useCallback(() => {
    clearUser();
    setUser(null);
    fetch("/api/auth/sesion", { method: "DELETE" }).catch(() => {});
  }, []);

  const registerUser = useCallback(
    (email: string, password: string, nombre: string, pais = "") => {
      const result = register(email, password, nombre, pais);
      if (result.ok) {
        void abrirSesionServidor({ email, nombre, pais, provider: "email" });
        terminarAcceso();
        // Capturar en users.json y newsletter (fire-and-forget, no bloquea la UX)
        fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, nombre, pais, provider: "email" }),
        }).catch(() => {});
      }
      return result;
    },
    [terminarAcceso]
  );

  const loginUser = useCallback(
    (email: string, password: string): Resultado => {
      const result = login(email, password);
      if (result.ok) {
        const u = getUser();
        if (u) void abrirSesionServidor({ ...u, contarAcceso: true });
        terminarAcceso();
        return result;
      }
      // La cuenta no está en ESTE navegador (se registró en otro dispositivo o se borraron los datos)
      if (result.error?.startsWith("No encontramos")) return { ...result, sinCuentaLocal: true };
      return result;
    },
    [terminarAcceso]
  );

  const loginUserWithGoogle = useCallback(
    (credential: string) => {
      const profile = decodeGoogleJwt(credential);
      if (!profile) return { ok: false, error: "No se pudo procesar la cuenta de Google." };
      const result = loginWithGoogle(profile);
      if (result.ok) {
        void abrirSesionServidor({ provider: "google", credential, email: profile.email, nombre: profile.name, contarAcceso: true });
        terminarAcceso();
        fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: profile.email, nombre: profile.name, pais: "", provider: "google" }),
        }).catch(() => {});
      }
      return result;
    },
    [terminarAcceso]
  );

  const enviarCodigo = useCallback(async (email: string) => {
    try {
      const r = await fetch("/api/auth/codigo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const d = await r.json();
      if (!r.ok) return { ok: false, error: d.error ?? "No se ha podido enviar el código." };
      return { ok: true, registrado: d.registrado !== false };
    } catch {
      return { ok: false, error: "Sin conexión. Inténtalo de nuevo." };
    }
  }, []);

  const verificarCodigo = useCallback(
    async (email: string, codigo: string): Promise<Resultado> => {
      try {
        const r = await fetch("/api/auth/codigo", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, codigo }),
        });
        const d = await r.json();
        if (!r.ok || !d.user) return { ok: false, error: d.error ?? "Código incorrecto." };
        saveUser({ email: d.user.email, nombre: d.user.nombre, pais: d.user.pais, createdAt: "", provider: d.user.provider });
        terminarAcceso();
        return { ok: true };
      } catch {
        return { ok: false, error: "Sin conexión. Inténtalo de nuevo." };
      }
    },
    [terminarAcceso]
  );

  return (
    <AuthContext.Provider
      value={{
        user, loading, showModal,
        openModal, closeModal, logout,
        registerUser, loginUser, loginUserWithGoogle,
        enviarCodigo, verificarCodigo,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
