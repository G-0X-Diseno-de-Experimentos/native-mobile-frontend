import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Keychain from 'react-native-keychain';
import type {AuthenticatedUser, RegistrationInput} from '@/types/models';

const SESSION_SERVICE = 'com.textilflow.mobile.session';
const REGISTRATION_DRAFT_KEY = 'textilflow.registration-draft';
const UI_SETTINGS_KEY = 'textilflow.ui-settings';

export async function saveSession(session: AuthenticatedUser) {
  await Keychain.setGenericPassword('textilflow', JSON.stringify(session), {
    service: SESSION_SERVICE,
  });
}

export async function loadSession(): Promise<AuthenticatedUser | null> {
  const credentials = await Keychain.getGenericPassword({
    service: SESSION_SERVICE,
  });
  if (!credentials) {
    return null;
  }
  try {
    return JSON.parse(credentials.password) as AuthenticatedUser;
  } catch {
    await clearSession();
    return null;
  }
}

export function clearSession() {
  return Keychain.resetGenericPassword({service: SESSION_SERVICE});
}

export async function saveRegistrationDraft(
  draft: Partial<RegistrationInput> | null,
) {
  if (!draft) {
    await AsyncStorage.removeItem(REGISTRATION_DRAFT_KEY);
    return;
  }
  await AsyncStorage.setItem(REGISTRATION_DRAFT_KEY, JSON.stringify(draft));
}

export async function loadRegistrationDraft() {
  const value = await AsyncStorage.getItem(REGISTRATION_DRAFT_KEY);
  return value ? (JSON.parse(value) as Partial<RegistrationInput>) : null;
}

export async function saveUiSettings(settings: object) {
  await AsyncStorage.setItem(UI_SETTINGS_KEY, JSON.stringify(settings));
}

export async function loadUiSettings<T>() {
  const value = await AsyncStorage.getItem(UI_SETTINGS_KEY);
  return value ? (JSON.parse(value) as T) : null;
}
