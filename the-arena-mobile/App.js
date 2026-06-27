import React from "react";
import { StatusBar } from "expo-status-bar";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { ThemeProvider, useTheme } from "./src/context/ThemeContext";
import { AuthProvider, useAuth } from "./src/context/AuthContext";

import LoginScreen from "./src/screens/LoginScreen";
import RegisterScreen from "./src/screens/RegisterScreen";
import HubListScreen from "./src/screens/HubListScreen";
import SquadLobbyScreen from "./src/screens/SquadLobbyScreen";
import SubmitProjectScreen from "./src/screens/SubmitProjectScreen";
import LeaderboardScreen from "./src/screens/LeaderboardScreen";
import ThemeAdminScreen from "./src/screens/ThemeAdminScreen";

const Stack = createNativeStackNavigator();

function AuthStack() {
  const { theme } = useTheme();
  const c = theme.colors;
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: c.navBackground },
        headerTintColor: c.navText,
        headerTitleStyle: { fontWeight: "bold" },
        contentStyle: { backgroundColor: c.background },
      }}
    >
      <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Register" component={RegisterScreen} options={{ headerShown: false }} />
    </Stack.Navigator>
  );
}

function MainStack() {
  const { theme } = useTheme();
  const c = theme.colors;
  const isTerminal = theme.name === "terminal";
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: c.navBackground },
        headerTintColor: c.primary,
        headerTitleStyle: { fontWeight: "bold" },
        contentStyle: { backgroundColor: c.background },
      }}
    >
      <Stack.Screen
        name="Hubs"
        component={HubListScreen}
        options={{
          title: isTerminal ? ">_ THE ARENA" : "\u26a1 THE ARENA",
        }}
      />
      <Stack.Screen
        name="SquadLobby"
        component={SquadLobbyScreen}
        options={{ title: isTerminal ? "> SQUAD" : "Squad Lobby" }}
      />
      <Stack.Screen
        name="SubmitProject"
        component={SubmitProjectScreen}
        options={{ title: isTerminal ? "> SUBMIT" : "Submit Project" }}
      />
      <Stack.Screen
        name="Leaderboard"
        component={LeaderboardScreen}
        options={{ title: isTerminal ? "> LEADERBOARD" : "Leaderboard" }}
      />
      <Stack.Screen
        name="ThemeAdmin"
        component={ThemeAdminScreen}
        options={{ title: isTerminal ? "> THEMES" : "Themes" }}
      />
    </Stack.Navigator>
  );
}

function RootNavigator() {
  const { token } = useAuth();
  return token ? <MainStack /> : <AuthStack />;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <NavigationContainer>
          <RootNavigator />
          <StatusBar style="light" />
        </NavigationContainer>
      </AuthProvider>
    </ThemeProvider>
  );
}
