import i18n from 'i18next';
import {initReactI18next} from 'react-i18next';
import {findBestLanguageTag} from 'react-native-localize';

const resources = {
  es: {
    translation: {
      common: {
        retry: 'Reintentar',
        save: 'Guardar',
        cancel: 'Cancelar',
        delete: 'Eliminar',
        edit: 'Editar',
        loading: 'Cargando…',
        empty: 'No hay información disponible.',
      },
      tabs: {
        home: 'Inicio',
        batches: 'Lotes',
        requests: 'Solicitudes',
        observations: 'Observaciones',
        suppliers: 'Distrib.',
        stats: 'Stats',
        profile: 'Perfil',
      },
    },
  },
  en: {
    translation: {
      common: {
        retry: 'Retry',
        save: 'Save',
        cancel: 'Cancel',
        delete: 'Delete',
        edit: 'Edit',
        loading: 'Loading…',
        empty: 'No information available.',
      },
      tabs: {
        home: 'Home',
        batches: 'Batches',
        requests: 'Requests',
        observations: 'Observations',
        suppliers: 'Suppliers',
        stats: 'Stats',
        profile: 'Profile',
      },
    },
  },
};

const deviceLanguage = findBestLanguageTag(['es', 'en'])?.languageTag || 'es';

void i18n.use(initReactI18next).init({
  resources,
  lng: deviceLanguage,
  fallbackLng: 'es',
  interpolation: {escapeValue: false},
});

export default i18n;
