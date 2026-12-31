import React, { useState } from 'react';
import WelcomeScreen from './src/screens/WelcomeScreen';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState('Welcome');

  if (currentScreen === 'Login') {
    return (
      <LoginScreen
        onBackPress={() => setCurrentScreen('Welcome')}
        onRegisterPress={() => setCurrentScreen('Register')}
      />
    );
  }

  if (currentScreen === 'Register') {
    return (
      <RegisterScreen
        onBackPress={() => setCurrentScreen('Welcome')}
        onLoginPress={() => setCurrentScreen('Login')}
      />
    );
  }

  return (
    <WelcomeScreen
      onLoginPress={() => setCurrentScreen('Login')}
      onRegisterPress={() => setCurrentScreen('Register')}
    />
  );
}
