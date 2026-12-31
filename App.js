import React from 'react';
import { AuthProvider } from './src/context/AuthContext';
import { TasksProvider } from './src/context/TasksContext';
import { PackingProvider } from './src/context/PackingContext';
import RootNavigator from './src/navigation/RootNavigator';

export default function App() {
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
