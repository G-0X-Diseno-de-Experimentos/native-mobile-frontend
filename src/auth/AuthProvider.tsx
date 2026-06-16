import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {authApi, profilesApi} from '@/api';
import {normalizeApiError, setAuthToken} from '@/api/client';
import {
  clearSession,
  loadRegistrationDraft,
  loadSession,
  saveRegistrationDraft,
  saveSession,
} from '@/lib/storage';
import type {
  AuthenticatedUser,
  Profile,
  ProfileSetupInput,
  RegistrationInput,
} from '@/types/models';
import {useAppTheme} from '@/theme/ThemeProvider';

interface AuthContextValue {
  session: AuthenticatedUser | null;
  profile: Profile | null;
  booting: boolean;
  onboardingRequired: boolean;
  pendingDraft: Partial<RegistrationInput> | null;
  signIn: (email: string, password: string, remember: boolean) => Promise<void>;
  register: (input: RegistrationInput) => Promise<void>;
  completeProfile: (input: ProfileSetupInput) => Promise<void>;
  refreshProfile: () => Promise<Profile | null>;
  updateProfile: (profile: Profile) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function isProfileComplete(profile: Profile | null) {
  if (!profile) {
    return false;
  }
  const roleProfile =
    profile.userRole === 'BUSINESSMAN'
      ? profile.businessman
      : profile.userRole === 'SUPPLIER'
        ? profile.supplier
        : null;
  if (!roleProfile) {
    return false;
  }
  const roleDetail =
    profile.userRole === 'BUSINESSMAN'
      ? profile.businessman?.businessType
      : profile.supplier?.specialization;
  return Boolean(
    roleProfile.companyName &&
      roleProfile.ruc &&
      roleDetail &&
      profile.country &&
      profile.city &&
      profile.address &&
      profile.phone,
  );
}

export function AuthProvider({children}: React.PropsWithChildren) {
  const [session, setSession] = useState<AuthenticatedUser | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [booting, setBooting] = useState(true);
  const [onboardingRequired, setOnboardingRequired] = useState(false);
  const [pendingDraft, setPendingDraft] =
    useState<Partial<RegistrationInput> | null>(null);
  const {setRole} = useAppTheme();

  const fetchProfile = useCallback(
    async (activeSession: AuthenticatedUser) => {
      try {
        const nextProfile = await profilesApi.get(activeSession.id);
        setProfile(nextProfile);
        setOnboardingRequired(!isProfileComplete(nextProfile));
        return nextProfile;
      } catch (error) {
        const failure = normalizeApiError(error);
        if (failure.status === 404) {
          setProfile(null);
          setOnboardingRequired(true);
          return null;
        }
        throw error;
      }
    },
    [],
  );

  useEffect(() => {
    Promise.all([loadSession(), loadRegistrationDraft()])
      .then(async ([savedSession, draft]) => {
        setPendingDraft(draft);
        if (savedSession) {
          setAuthToken(savedSession.token);
          setSession(savedSession);
          setRole(savedSession.role);
          await fetchProfile(savedSession);
        }
      })
      .catch(() => {
        setAuthToken(null);
      })
      .finally(() => setBooting(false));
  }, [fetchProfile, setRole]);

  const activateSession = useCallback(
    async (next: AuthenticatedUser, remember: boolean) => {
      setAuthToken(next.token);
      setSession(next);
      setRole(next.role);
      if (remember) {
        await saveSession(next);
      } else {
        await clearSession();
      }
      await fetchProfile(next);
    },
    [fetchProfile, setRole],
  );

  const signIn = useCallback(
    async (email: string, password: string, remember: boolean) => {
      const authenticated = await authApi.signIn(email, password);
      await activateSession(authenticated, remember);
    },
    [activateSession],
  );

  const upsertProfile = useCallback(
    async (userId: number, input: ProfileSetupInput) => {
      if (input.role === 'BUSINESSMAN') {
        try {
          await profilesApi.getBusinessman(userId);
          await profilesApi.updateBusinessman(userId, {
            userId,
            companyName: input.companyName,
            ruc: input.ruc,
            businessType: input.businessType || null,
            description: input.description || null,
            website: input.website || null,
            logoUrl: null,
            name: input.name,
            email: input.email,
            country: input.country,
            city: input.city,
            address: input.address,
            phone: input.phone,
          });
        } catch (error) {
          if (normalizeApiError(error).status !== 404) {
            throw error;
          }
          await profilesApi.createBusinessman(userId, input);
        }
      } else if (input.role === 'SUPPLIER') {
        try {
          await profilesApi.getSupplier(userId);
          await profilesApi.updateSupplier(userId, {
            userId,
            companyName: input.companyName,
            ruc: input.ruc,
            specialization: input.specialization || null,
            description: input.description || null,
            certifications: input.certifications || null,
            logoUrl: null,
            name: input.name,
            email: input.email,
            country: input.country,
            city: input.city,
            address: input.address,
            phone: input.phone,
          });
        } catch (error) {
          if (normalizeApiError(error).status !== 404) {
            throw error;
          }
          await profilesApi.createSupplier(userId, input);
        }
      }
    },
    [],
  );

  const register = useCallback(
    async (input: RegistrationInput) => {
      setPendingDraft(input);
      await saveRegistrationDraft(input);
      const user = await authApi.signUp({
        name: input.name,
        email: input.email,
        password: input.password,
        country: input.country,
        city: input.city,
        address: input.address,
        phone: input.phone,
        role: input.role,
      });
      const authenticated = await authApi.signIn(input.email, input.password);
      setAuthToken(authenticated.token);
      setSession(authenticated);
      setRole(authenticated.role);
      await saveSession(authenticated);
      try {
        await upsertProfile(user.id, input);
        await fetchProfile(authenticated);
        setPendingDraft(null);
        await saveRegistrationDraft(null);
      } catch {
        setOnboardingRequired(true);
      }
    },
    [fetchProfile, setRole, upsertProfile],
  );

  const completeProfile = useCallback(
    async (input: ProfileSetupInput) => {
      if (!session) {
        throw new Error('No existe una sesión activa.');
      }
      await upsertProfile(session.id, input);
      await fetchProfile(session);
      setPendingDraft(null);
      await saveRegistrationDraft(null);
    },
    [fetchProfile, session, upsertProfile],
  );

  const refreshProfile = useCallback(async () => {
    if (!session) {
      return null;
    }
    return fetchProfile(session);
  }, [fetchProfile, session]);

  const signOut = useCallback(async () => {
    setAuthToken(null);
    setSession(null);
    setProfile(null);
    setOnboardingRequired(false);
    setRole('PENDING');
    await clearSession();
  }, [setRole]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      profile,
      booting,
      onboardingRequired,
      pendingDraft,
      signIn,
      register,
      completeProfile,
      refreshProfile,
      updateProfile: setProfile,
      signOut,
    }),
    [
      booting,
      completeProfile,
      onboardingRequired,
      pendingDraft,
      profile,
      refreshProfile,
      register,
      session,
      signIn,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return value;
}
