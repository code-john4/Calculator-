import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import * as api from "../services/api";

export default function RegisterScreen({ navigation }) {
  const { theme } = useTheme();
  const { signIn } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const c = theme.colors;

  async function handleRegister() {
    if (!username.trim() || !password) {
      Alert.alert("Error", "Username and password are required");
      return;
    }
    setLoading(true);
    try {
      const data = await api.register(username.trim(), password);
      signIn(data.token, data.user);
    } catch (err) {
      Alert.alert("Registration Failed", err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: c.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Text style={[styles.logo, { color: c.primary }]}>
        {theme.name === "terminal" ? ">_ JOIN ARENA" : "\u26a1 JOIN THE ARENA"}
      </Text>
      <Text style={[styles.subtitle, { color: c.textSecondary }]}>
        Create your account
      </Text>

      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Text style={[styles.label, { color: c.text }]}>Username</Text>
        <TextInput
          style={[styles.input, { backgroundColor: c.card, color: c.text, borderColor: c.border }]}
          value={username}
          onChangeText={setUsername}
          placeholder="Choose a username"
          placeholderTextColor={c.textSecondary}
          autoCapitalize="none"
        />
        <Text style={[styles.label, { color: c.text }]}>Password</Text>
        <TextInput
          style={[styles.input, { backgroundColor: c.card, color: c.text, borderColor: c.border }]}
          value={password}
          onChangeText={setPassword}
          placeholder="Create a password"
          placeholderTextColor={c.textSecondary}
          secureTextEntry
        />
        <TouchableOpacity
          style={[styles.button, { backgroundColor: c.primary }]}
          onPress={handleRegister}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Create Account</Text>
          )}
        </TouchableOpacity>
      </View>

      <TouchableOpacity onPress={() => navigation.navigate("Login")}>
        <Text style={[styles.link, { color: c.primary }]}>
          Already have an account? Sign In
        </Text>
      </TouchableOpacity>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 24 },
  logo: { fontSize: 32, fontWeight: "bold", textAlign: "center", marginBottom: 8 },
  subtitle: { fontSize: 16, textAlign: "center", marginBottom: 32 },
  card: { borderRadius: 12, padding: 20, borderWidth: 1, marginBottom: 20 },
  label: { fontSize: 14, fontWeight: "600", marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 16,
  },
  button: { borderRadius: 8, padding: 14, alignItems: "center", marginTop: 4 },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
  link: { textAlign: "center", fontSize: 14, marginTop: 8 },
});
