/* ============================================================
   Auth Context — Firebase Google Authentication & Portal RBAC
   Uses Firebase Auth (signInWithPopup) + Firestore admins/{uid}
   lookup with bootstrap owner email verification.
   ============================================================ */

import { createContext, useState, useCallback, useEffect } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from '../services/firebase';
import { resolveFirebasePortalUser } from '../services/firestoreService';
import { clearAuthToken } from '../services/authToken';
import { clearAttendanceCache } from '../services/attendanceCache';
import { clearLastRoute } from '../utils/sessionRouting';

export const AuthContext = createContext(null);

function normalizePortalUser(rawUser) {
  if (!rawUser || typeof rawUser !== 'object') return null;
  const role = typeof rawUser.role === 'string' ? rawUser.role.trim().toLowerCase() : '';
  return {
    ...rawUser,
    role,
    roles: Array.isArray(rawUser.roles) ? rawUser.roles : [],
    homeroomClasses: [],
    teachingAssignments: [],
  };
}

export function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser || null);
      if (!fbUser) {
        setUser(null);
        setAuthReady(true);
        setIsLoading(false);
        return;
      }

      try {
        const portalUser = await resolveFirebasePortalUser(fbUser);
        setUser(normalizePortalUser(portalUser));
      } catch {
        setUser(null);
      } finally {
        setAuthReady(true);
        setIsLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const refreshSession = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) {
      setUser(null);
      return null;
    }
    try {
      const portalUser = await resolveFirebasePortalUser(current);
      const normalized = normalizePortalUser(portalUser);
      setUser(normalized);
      return normalized;
    } catch {
      return null;
    }
  }, []);

  const loginWithGoogle = useCallback(async () => {
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      const fbUser = credential.user;
      setFirebaseUser(fbUser);
      const portalUser = await resolveFirebasePortalUser(fbUser);
      if (!portalUser) {
        setUser(null);
        return {
          success: false,
          unauthorized: true,
          email: fbUser.email || '',
          error:
            'Akun Google ini belum terdaftar sebagai pengelola Portal Control Unit. Hubungi Admin utama sekolah.',
        };
      }
      const normalized = normalizePortalUser(portalUser);
      setUser(normalized);
      return { success: true, user: normalized };
    } catch (err) {
      const code = err?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return { success: false, error: 'Login Google dibatalkan.' };
      }
      if (code === 'auth/popup-blocked') {
        return {
          success: false,
          error: 'Browser memblokir jendela popup login Google. Izinkan popup lalu coba lagi.',
        };
      }
      if (code === 'auth/unauthorized-domain') {
        const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';
        return {
          success: false,
          error: `Domain "${currentHost}" belum terdaftar di Authorized domains Firebase Auth (proyek optimal-concept-56t0w). Tambahkan nama domain tersebut lalu coba lagi.`,
        };
      }
      return { success: false, error: err?.message || 'Gagal masuk dengan akun Google.' };
    }
  }, []);

  const login = useCallback(async () => {
    return loginWithGoogle();
  }, [loginWithGoogle]);

  const logout = useCallback(async () => {
    clearAuthToken();
    clearAttendanceCache();
    clearLastRoute();
    setUser(null);
    setFirebaseUser(null);
    try {
      await signOut(auth);
    } catch {
      /* ignore sign-out error */
    }
  }, []);

  const hasRole = useCallback(
    (allowedRoles) => {
      if (!user || !Array.isArray(allowedRoles) || allowedRoles.length === 0) return false;
      return allowedRoles.includes(user.role);
    },
    [user]
  );

  const capabilities = {
    canAccessAdmin: user?.role === 'admin',
    canManageUsers: user?.role === 'admin',
    canSuperviseClasses: user?.role === 'admin',
    canInputPiket: user?.role === 'admin' || user?.role === 'staff',
    canTeachSubjects: false,
    canInputMapel: false,
    canInputGrades: false,
    canMonitorSchool: user?.role === 'admin' || user?.role === 'staff',
    canMonitorHomeroom: false,
    canMonitorOwnChild: false,
    canSubmitPublicNews: user?.role === 'admin' || user?.role === 'staff',
    canPublishInternalNews: user?.role === 'admin' || user?.role === 'staff',
    canModeratePortalNews: user?.role === 'admin' || user?.role === 'staff',
    isWakasekKesiswaan: false,
    isWakasekKurikulum: false,
  };

  const hasCapability = useCallback(
    (required) => {
      if (!user) return false;
      if (Array.isArray(required)) {
        return required.some((cap) => Boolean(capabilities[cap]));
      }
      return Boolean(capabilities[required]);
    },
    [user, capabilities]
  );

  const value = {
    user,
    firebaseUser,
    authReady,
    isAuthenticated: Boolean(user),
    isLoading,
    login,
    loginWithGoogle,
    logout,
    refreshSession,
    hasRole,
    hasFunctionalRole: () => user?.role === 'admin',
    hasCapability,
    capabilities,
    functionalRoles: [],
    isPiket: false,
    isHomeroomTeacher: false,
    homeroomClasses: [],
    teachingAssignments: [],
    isGuardian: false,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
