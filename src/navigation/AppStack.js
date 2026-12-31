import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import DashboardScreen from '../screens/DashboardScreen';
import TimelineScreen from '../screens/TimelineScreen';
import AddTaskScreen from '../screens/AddTaskScreen';
import PackingScreen from '../screens/PackingScreen';
import BoxLabelsScreen from '../screens/BoxLabelsScreen';
import AddressChangeScreen from '../screens/AddressChangeScreen';
import UtilitiesScreen from '../screens/UtilitiesScreen';
import MovingDayScreen from '../screens/MovingDayScreen';
import HouseholdScreen from '../screens/HouseholdScreen';
import RemindersScreen from '../screens/RemindersScreen';
import ReportsScreen from '../screens/ReportsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import theme from '../theme/theme';

const Stack = createNativeStackNavigator();
const { colors, typography } = theme;

export default function AppStack() {
  return (
    <Stack.Navigator
      initialRouteName="Dashboard"
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.primaryDark,
        headerTitleStyle: {
          ...typography.title,
          color: colors.textPrimary,
        },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.background },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Timeline"
        component={TimelineScreen}
        options={{ title: 'Moving Timeline' }}
      />
      <Stack.Screen
        name="AddTask"
        component={AddTaskScreen}
        options={{ title: 'Add Moving Task' }}
      />
      <Stack.Screen
        name="Packing"
        component={PackingScreen}
        options={{ title: 'Packing Inventory' }}
      />
      <Stack.Screen
        name="BoxLabels"
        component={BoxLabelsScreen}
        options={{ title: 'Box Labels' }}
      />
      <Stack.Screen
        name="AddressChange"
        component={AddressChangeScreen}
        options={{ title: 'Address Changes' }}
      />
      <Stack.Screen
        name="Utilities"
        component={UtilitiesScreen}
        options={{ title: 'Utility Transfers' }}
      />
      <Stack.Screen
        name="MovingDay"
        component={MovingDayScreen}
        options={{ title: 'Moving Day' }}
      />
      <Stack.Screen
        name="Household"
        component={HouseholdScreen}
        options={{ title: 'Family & Helpers' }}
      />
      <Stack.Screen
        name="Reminders"
        component={RemindersScreen}
        options={{ title: 'Reminders & Alerts' }}
      />
      <Stack.Screen
        name="Reports"
        component={ReportsScreen}
        options={{ title: 'Relocation Report' }}
      />
      <Stack.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ title: 'Account Profile' }}
      />
    </Stack.Navigator>
  );
}
