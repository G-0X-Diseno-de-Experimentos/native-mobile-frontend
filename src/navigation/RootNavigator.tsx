import React from 'react';
import {ActivityIndicator, View} from 'react-native';
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {
  BarChart3,
  Boxes,
  ClipboardList,
  Home,
  MessageSquareWarning,
  UserRound,
  Users,
} from 'lucide-react-native';
import {useAuth} from '@/auth/AuthProvider';
import {
  ProfileCompletionScreen,
  RecoverPasswordScreen,
  SignInScreen,
  SignUpOneScreen,
  SignUpTwoScreen,
  WelcomeScreen,
} from '@/screens/auth/AuthScreens';
import {
  BatchDetailScreen,
  BatchFormScreen,
  BatchListScreen,
} from '@/screens/batches/BatchScreens';
import {
  BusinessmanHomeScreen,
  BusinessmanStatsScreen,
  SupplierHomeScreen,
} from '@/screens/home/HomeScreens';
import {
  ObservationDetailScreen,
  ObservationFormScreen,
  ObservationListScreen,
} from '@/screens/observations/ObservationScreens';
import {
  EditProfileScreen,
  PlansScreen,
  ProfileScreen,
  SettingsScreen,
} from '@/screens/profile/ProfileScreens';
import {
  RequestDetailScreen,
  RequestFormScreen,
  RequestListScreen,
} from '@/screens/requests/RequestScreens';
import {
  SupplierDetailScreen,
  SupplierDirectoryScreen,
} from '@/screens/suppliers/SupplierScreens';
import {useAppTheme} from '@/theme/ThemeProvider';
import type {
  AppStackParamList,
  AuthStackParamList,
  BusinessmanTabsParamList,
  SupplierTabsParamList,
} from './types';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const AppStack = createNativeStackNavigator<AppStackParamList>();
const SupplierTabs = createBottomTabNavigator<SupplierTabsParamList>();
const BusinessmanTabs =
  createBottomTabNavigator<BusinessmanTabsParamList>();

export function RootNavigator() {
  const {session, booting, onboardingRequired} = useAuth();
  const {colors, isDark} = useAppTheme();
  const navigationTheme = {
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
      primary: colors.accent,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
      notification: colors.danger,
    },
  };
  if (booting) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.background,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }
  return (
    <NavigationContainer theme={navigationTheme}>
      {!session ? (
        <AuthNavigator />
      ) : onboardingRequired ? (
        <ProfileCompletionScreen />
      ) : (
        <AuthenticatedNavigator />
      )}
    </NavigationContainer>
  );
}

function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{headerShown: false}}>
      <AuthStack.Screen name="Welcome" component={WelcomeScreen} />
      <AuthStack.Screen name="SignIn" component={SignInScreen} />
      <AuthStack.Screen name="SignUpOne" component={SignUpOneScreen} />
      <AuthStack.Screen name="SignUpTwo" component={SignUpTwoScreen} />
      <AuthStack.Screen
        name="RecoverPassword"
        component={RecoverPasswordScreen}
      />
    </AuthStack.Navigator>
  );
}

function AuthenticatedNavigator() {
  const {session} = useAuth();
  return (
    <AppStack.Navigator screenOptions={{headerShown: false}}>
      <AppStack.Screen
        name="Tabs"
        component={
          session?.role === 'SUPPLIER'
            ? SupplierTabNavigator
            : BusinessmanTabNavigator
        }
      />
      <AppStack.Screen name="BatchDetail" component={BatchDetailScreen} />
      <AppStack.Screen name="BatchForm" component={BatchFormScreen} />
      <AppStack.Screen name="RequestList" component={RequestListScreen} />
      <AppStack.Screen name="RequestDetail" component={RequestDetailScreen} />
      <AppStack.Screen name="RequestForm" component={RequestFormScreen} />
      <AppStack.Screen
        name="ObservationList"
        component={ObservationListScreen}
      />
      <AppStack.Screen
        name="ObservationDetail"
        component={ObservationDetailScreen}
      />
      <AppStack.Screen
        name="ObservationForm"
        component={ObservationFormScreen}
      />
      <AppStack.Screen
        name="SupplierDetail"
        component={SupplierDetailScreen}
      />
      <AppStack.Screen name="EditProfile" component={EditProfileScreen} />
      <AppStack.Screen name="Settings" component={SettingsScreen} />
      <AppStack.Screen name="Plans" component={PlansScreen} />
    </AppStack.Navigator>
  );
}

function SupplierTabNavigator() {
  return (
    <SupplierTabs.Navigator screenOptions={tabOptions}>
      <SupplierTabs.Screen
        name="SupplierHome"
        component={SupplierHomeScreen}
        options={{title: 'Inicio', tabBarIcon: icon(Home)}}
      />
      <SupplierTabs.Screen
        name="SupplierBatches"
        component={BatchListScreen}
        options={{title: 'Lotes', tabBarIcon: icon(Boxes)}}
      />
      <SupplierTabs.Screen
        name="SupplierRequests"
        component={RequestListScreen}
        options={{title: 'Solicitudes', tabBarIcon: icon(ClipboardList)}}
      />
      <SupplierTabs.Screen
        name="SupplierObservations"
        component={ObservationListScreen}
        options={{
          title: 'Observaciones',
          tabBarIcon: icon(MessageSquareWarning),
        }}
      />
      <SupplierTabs.Screen
        name="SupplierProfile"
        component={ProfileScreen}
        options={{title: 'Perfil', tabBarIcon: icon(UserRound)}}
      />
    </SupplierTabs.Navigator>
  );
}

function BusinessmanTabNavigator() {
  return (
    <BusinessmanTabs.Navigator screenOptions={tabOptions}>
      <BusinessmanTabs.Screen
        name="BusinessmanHome"
        component={BusinessmanHomeScreen}
        options={{title: 'Inicio', tabBarIcon: icon(Home)}}
      />
      <BusinessmanTabs.Screen
        name="BusinessmanBatches"
        component={BatchListScreen}
        options={{title: 'Lotes', tabBarIcon: icon(Boxes)}}
      />
      <BusinessmanTabs.Screen
        name="BusinessmanSuppliers"
        component={SupplierDirectoryScreen}
        options={{title: 'Distrib.', tabBarIcon: icon(Users)}}
      />
      <BusinessmanTabs.Screen
        name="BusinessmanStats"
        component={BusinessmanStatsScreen}
        options={{title: 'Stats', tabBarIcon: icon(BarChart3)}}
      />
      <BusinessmanTabs.Screen
        name="BusinessmanProfile"
        component={ProfileScreen}
        options={{title: 'Perfil', tabBarIcon: icon(UserRound)}}
      />
    </BusinessmanTabs.Navigator>
  );
}

const tabOptions = {
  headerShown: false,
  tabBarHideOnKeyboard: true,
  tabBarLabelStyle: {fontSize: 10},
  tabBarStyle: {height: 64, paddingBottom: 8, paddingTop: 6},
};

function icon(Icon: typeof Home) {
  return ({color, size}: {color: string; size: number}) => (
    <Icon color={color} size={size} strokeWidth={1.7} />
  );
}
