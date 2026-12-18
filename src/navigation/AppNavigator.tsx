import React from 'react';
import { Text, Platform } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import HomeScreen from '../screens/HomeScreen';
import AddMedicationScreen from '../screens/AddMedicationScreen';
import ReminderSetupScreen from '../screens/ReminderSetupScreen';
import HistoryScreen from '../screens/HistoryScreen';
import AccountScreen from '../screens/AccountScreen';

const Tab   = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function HomeTabs() {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused }) => {
          const icons: Record<string, string> = {
            Home: '💊', Add: '➕', History: '📋', Account: '👤',
          };
          return (
            <Text style={{ fontSize: 22, opacity: focused ? 1 : 0.4 }}>
              {icons[route.name]}
            </Text>
          );
        },
        tabBarLabel: ({ focused, color }) => (
          <Text style={{ fontSize: 11, color, fontWeight: focused ? '700' : '400', marginBottom: 4 }}>
            {route.name}
          </Text>
        ),
        tabBarActiveTintColor:   '#2563EB',
        tabBarInactiveTintColor: '#94A3B8',
        tabBarStyle: {
          height:          60 + (insets.bottom ?? 0),
          paddingTop:      8,
          paddingBottom:   insets.bottom > 0 ? insets.bottom : (Platform.OS === 'android' ? 8 : 16),
          backgroundColor: '#FFFFFF',
          borderTopWidth:  0.5,
          borderTopColor:  '#E2E8F0',
          elevation:       12,
          shadowColor:     '#1E3A8A',
          shadowOpacity:   0.08,
          shadowOffset:    { width: 0, height: -4 },
          shadowRadius:    12,
        },
      })}
    >
      <Tab.Screen name="Home"    component={HomeScreen} />
      <Tab.Screen name="Add"     component={AddMedicationScreen} />
      <Tab.Screen name="History" component={HistoryScreen} />
      <Tab.Screen name="Account" component={AccountScreen} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Main" component={HomeTabs} />
        <Stack.Screen
          name="ReminderSetup"
          component={ReminderSetupScreen}
          options={{
            headerShown:      true,
            title:            'Set Reminder',
            headerStyle:      { backgroundColor: '#2563EB' },
            headerTintColor:  '#FFFFFF',
            headerTitleStyle: { fontWeight: '700', fontSize: 18 },
          }}
        />
                <Stack.Screen
          name="EditMedication"
          component={AddMedicationScreen}
          options={{
            headerShown:      true,
            title:            'Edit Medication',
            headerStyle:      { backgroundColor: '#2563EB' },
            headerTintColor:  '#FFFFFF',
            headerTitleStyle: { fontWeight: '700', fontSize: 18 },
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}