import React, { useEffect } from 'react';
import { AuthProvider } from './src/context/AuthContext';
import { TasksProvider } from './src/context/TasksContext';
import { PackingProvider } from './src/context/PackingContext';
import RootNavigator from './src/navigation/RootNavigator';
import { configureNotificationHandler } from './src/services/notificationService';

export default function App() {
  useEffect(() => {
    configureNotificationHandler();
  }, []);

  return (
    <AuthProvider>
      <TasksProvider>
        <PackingProvider>
          <RootNavigator />
        </PackingProvider>
      </TasksProvider>
    </AuthProvider>
  );
}
