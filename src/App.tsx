import React, { useState } from 'react';
import { Droplet, Loader2 } from 'lucide-react';
import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider, useAuth } from './context/AuthContext';
import { GlucoProvider, useGluco } from './context/GlucoContext';
import { AiAssistantScreen } from './screens/AiAssistantScreen';
import { BluetoothDevicesScreen } from './screens/BluetoothDevicesScreen';
import { DietNutritionScreen } from './screens/DietNutritionScreen';
import { DoctorDashboardScreen } from './screens/DoctorDashboardScreen';
import { GlucoseTrackingScreen } from './screens/GlucoseTrackingScreen';
import { InsulinMedicationsScreen } from './screens/InsulinMedicationsScreen';
import { LoginScreen } from './screens/LoginScreen';
import { PatientHomeScreen } from './screens/PatientHomeScreen';

const GlucoAppRouter: React.FC = () => {
  const { activeScreen } = useGluco();
  const [doctorLinkModalOpen, setDoctorLinkModalOpen] = useState(false);

  return (
    <AppShell onOpenDoctorLinkModal={() => setDoctorLinkModalOpen(true)}>
      {activeScreen === 'home' && <PatientHomeScreen />}
      {activeScreen === 'glucose' && <GlucoseTrackingScreen />}
      {activeScreen === 'meds' && <InsulinMedicationsScreen />}
      {activeScreen === 'nutrition' && <DietNutritionScreen />}
      {activeScreen === 'devices' && <BluetoothDevicesScreen />}
      {activeScreen === 'ai' && <AiAssistantScreen />}
      {activeScreen === 'doctor' && (
        <DoctorDashboardScreen
          linkModalOpen={doctorLinkModalOpen}
          onCloseLinkModal={() => setDoctorLinkModalOpen(false)}
        />
      )}
    </AppShell>
  );
};

const AuthGate: React.FC = () => {
  const { authReady, user, profile } = useAuth();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-surface text-on-surface flex flex-col items-center justify-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-primary text-on-primary flex items-center justify-center">
          <Droplet className="w-6 h-6 fill-current" />
        </div>
        <div className="inline-flex items-center gap-2 text-sm font-semibold text-on-surface-variant">
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
          <span>جاري تجهيز حسابك...</span>
        </div>
      </div>
    );
  }

  if (!user || !profile) {
    return <LoginScreen />;
  }

  return (
    <GlucoProvider key={user.uid}>
      <GlucoAppRouter />
    </GlucoProvider>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AuthGate />
      </AuthProvider>
    </ErrorBoundary>
  );
}
