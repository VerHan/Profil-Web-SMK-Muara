/* ============================================================
   Auth Context — Manajemen State Autentikasi
   
   Menyimpan token sesi dan profil user murni di memori React/JS
   (tidak menyimpan token JWT atau kredensial di localStorage).
   ============================================================ */

import { createContext, useState, useCallback, useEffect, useRef } from 'react';
import { loginUser as apiLogin, logoutUser as apiLogout, getCurrentUser } from '../services/api';
import { setAuthToken, clearAuthToken } from '../services/authToken';
import { clearLastRoute } from '../utils/sessionRouting';

const LEGACY_STORAGE_KEY = 'sia_smk_mu4ra_auth';

export const AuthContext = createContext(null);

function normalizeClientUser(rawUser) {
  if (!rawUser || typeof rawUser !== 'object') return null;
  const role = typeof rawUser.role === 'string' ? rawUser.role.trim().toLowerCase() : '';
  const roles = Array.isArray(rawUser.roles)
    ? rawUser.roles.map(r => String(r).trim().toLowerCase()).filter(Boolean)
    : [];
  const homeroomClasses = Array.isArray(rawUser.homeroomClasses) ? rawUser.homeroomClasses : [];
  const teachingAssignments = Array.isArray(rawUser.teachingAssignments)
    ? rawUser.teachingAssignments.map(item => ({
        ...item,
        kelasName: item.kelasName || item.className || '',
        className: item.className || item.kelasName || '',
      }))
    : [];
  return { ...rawUser, role, roles, homeroomClasses, teachingAssignments };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const authGenRef = useRef(0);

  const refreshSession = useCallback(async () => {
    const reqGen = authGenRef.current;
    try {
      const res = await getCurrentUser();
      if (authGenRef.current === reqGen) {
        if (res?.success && res.user) {
          if (res.token) setAuthToken(res.token);
          const normalized = normalizeClientUser(res.user);
          setUser(normalized);
          return normalized;
        }
        clearAuthToken();
        setUser(null);
      }
    } catch {
      /* ignore transient network error during background refresh */
    }
    return null;
  }, []);

  useEffect(() => {
    /* Bersihkan penyimpanan token lama di localStorage jika masih tersisa */
    try {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      /* Abaikan jika storage tidak tersedia */
    }

    let cancelled = false;
    const initGen = authGenRef.current;

    async function restoreSessionFromServer() {
      try {
        /* Memulihkan sesi dari HttpOnly cookie (jika PWA baru dibuka kembali) atau Bearer memori */
        const res = await getCurrentUser();
        if (!cancelled && authGenRef.current === initGen) {
          if (res?.success && res.user) {
            if (res.token) {
              setAuthToken(res.token);
            }
            setUser(normalizeClientUser(res.user));
          } else {
            clearAuthToken();
            setUser(null);
          }
        }
      } catch {
        if (!cancelled && authGenRef.current === initGen) {
          clearAuthToken();
          setUser(null);
        }
      } finally {
        if (!cancelled && authGenRef.current === initGen) {
          setIsLoading(false);
        }
      }
    }

    restoreSessionFromServer();

    const handleExpired = () => {
      authGenRef.current += 1;
      clearAuthToken();
      setUser(null);
      setIsLoading(false);
    };
    const handleRolesUpdated = () => {
      refreshSession();
    };
    window.addEventListener('sia-auth-expired', handleExpired);
    window.addEventListener('sia-user-roles-updated', handleRolesUpdated);
    return () => {
      cancelled = true;
      window.removeEventListener('sia-auth-expired', handleExpired);
      window.removeEventListener('sia-user-roles-updated', handleRolesUpdated);
    };
  }, [refreshSession]);

  const login = useCallback(async (username, password, rememberMe = true) => {
    authGenRef.current += 1;
    try {
      const result = await apiLogin(username, password, rememberMe);
      if (result.success && result.user) {
        const normalized = normalizeClientUser(result.user);
        if (result.token) {
          setAuthToken(result.token);
        }
        setUser(normalized);
        setIsLoading(false);
        return { success: true, user: normalized };
      }
      clearAuthToken();
      return { success: false, error: result.error || 'Username atau password salah.' };
    } catch {
      clearAuthToken();
      return { success: false, error: 'Terjadi kesalahan jaringan. Coba lagi.' };
    }
  }, []);

  const logout = useCallback(async () => {
    authGenRef.current += 1;
    clearAuthToken();
    setUser(null);
    clearLastRoute();
    try {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      /* Abaikan */
    }
    await apiLogout();
  }, []);

  const hasRole = useCallback((allowedRoles) => {
    if (!user || !Array.isArray(allowedRoles) || allowedRoles.length === 0) return false;
    return allowedRoles.includes(user.role);
  }, [user]);

  const functionalRoles = Array.isArray(user?.roles) ? user.roles : [];
  const homeroomClasses = Array.isArray(user?.homeroomClasses) ? user.homeroomClasses : [];
  const teachingAssignments = Array.isArray(user?.teachingAssignments) ? user.teachingAssignments : [];

  const hasFunctionalRole = useCallback((roleKey) => {
    if (!user) return false;
    if (user.role === 'admin') return true;
    if (Array.isArray(roleKey)) {
      return roleKey.some(k => functionalRoles.includes(k) || (k === 'kepsek' && user.role === 'kepsek'));
    }
    return functionalRoles.includes(roleKey) || (roleKey === 'kepsek' && user.role === 'kepsek');
  }, [user, functionalRoles]);

  const hasKepsekRole = user?.role === 'kepsek' || functionalRoles.includes('kepsek');
  const hasWakasekKesiswaanRole = functionalRoles.includes('wakasek_kesiswaan');
  const hasWakasekKurikulumRole = functionalRoles.includes('wakasek_kurikulum');
  const hasWakasekRole = hasWakasekKesiswaanRole || hasWakasekKurikulumRole;
  const hasPiketRole = functionalRoles.includes('guru_piket') || (user?.role === 'guru' && Boolean(user?.isPiket));
  const hasWaliRole = functionalRoles.includes('wali_kelas');
  const hasMapelRole = functionalRoles.includes('guru_mapel') || (user?.role === 'guru' && functionalRoles.length === 0);
  const isSchoolEducator = user?.role === 'admin' || user?.role === 'staff' || user?.role === 'kepsek' || user?.role === 'guru';

  const capabilities = user?.capabilities || {
    canAccessAdmin: user?.role === 'admin',
    canManageUsers: user?.role === 'admin',
    canSuperviseClasses: user?.role === 'admin' || hasKepsekRole,
    canInputPiket: user?.role === 'admin' || user?.role === 'staff' || hasPiketRole,
    canTeachSubjects: user?.role === 'admin' || hasMapelRole,
    canInputMapel: user?.role === 'admin' || hasMapelRole,
    canInputGrades: user?.role === 'admin' || hasMapelRole,
    canMonitorSchool: user?.role === 'admin' || user?.role === 'staff' || hasKepsekRole || hasWakasekRole,
    canMonitorHomeroom: user?.role === 'admin' || user?.role === 'staff' || hasKepsekRole || (hasWaliRole && homeroomClasses.length > 0),
    canMonitorOwnChild: user?.role === 'wali_murid' && Boolean(user?.studentId),
    canSubmitPublicNews: isSchoolEducator,
    canPublishInternalNews: user?.role === 'admin' || user?.role === 'staff' || hasKepsekRole || hasWakasekRole,
    canModeratePortalNews: user?.role === 'admin' || user?.role === 'staff',
    isWakasekKesiswaan: hasWakasekKesiswaanRole,
    isWakasekKurikulum: hasWakasekKurikulumRole,
  };

  const hasCapability = useCallback((required) => {
    if (!user) return false;
    if (Array.isArray(required)) {
      return required.some(cap => Boolean(capabilities[cap]));
    }
    return Boolean(capabilities[required]);
  }, [user, capabilities]);

  const isPiket = Boolean(capabilities.canInputPiket) && user?.role !== 'admin';
  const isHomeroomTeacher = hasWaliRole && homeroomClasses.length > 0;
  const isGuardian = user?.role === 'wali_murid';

  const value = {
    user,
    isAuthenticated: !!user,
    isLoading,
    login,
    logout,
    refreshSession,
    hasRole,
    hasFunctionalRole,
    hasCapability,
    capabilities,
    functionalRoles,
    isPiket,
    isHomeroomTeacher,
    homeroomClasses,
    teachingAssignments,
    isGuardian,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
