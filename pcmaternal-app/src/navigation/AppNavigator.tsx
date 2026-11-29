import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ToastBanner } from '../components/ToastBanner';
import { useAppState } from '../context/AppStateContext';
import { AuthScreen } from '../screens/auth/AuthScreen';
import { PatientRegisterScreen } from '../screens/auth/PatientRegisterScreen';
import { CheckInQueueScreen } from '../screens/clinician/CheckInQueueScreen';
import { ClinicSetupScreen } from '../screens/clinician/ClinicSetupScreen';
import { PatientChartScreen } from '../screens/clinician/PatientChartScreen';
import { FullCheckInScreen } from '../screens/patient/FullCheckInScreen';
import { PatientHomeScreen } from '../screens/patient/PatientHomeScreen';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

export const AppNavigator: React.FC = () => {
  const { toastMessage } = useAppState();

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Auth"
        screenOptions={{
          headerShown: false,
          animation: 'fade',
        }}
      >
        <Stack.Screen name="Auth" component={AuthScreen} />
        <Stack.Screen name="PatientRegister" component={PatientRegisterScreen} />
        <Stack.Screen name="PatientHome" component={PatientHomeScreen} />
        <Stack.Screen name="FullCheckIn" component={FullCheckInScreen} />
        <Stack.Screen name="CheckInQueue" component={CheckInQueueScreen} />
        <Stack.Screen name="PatientChart" component={PatientChartScreen} />
        <Stack.Screen name="ClinicSetup" component={ClinicSetupScreen} />
      </Stack.Navigator>
      <ToastBanner message={toastMessage} />
    </NavigationContainer>
  );
};
