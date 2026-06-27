import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useTheme } from "../context/ThemeContext";
import * as api from "../services/api";

export default function ThemeAdminScreen() {
  const { theme, refreshTheme } = useTheme();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const c = theme.colors;

  const loadEvents = useCallback(async () => {
    try {
      const data = await api.fetchEvents();
      setEvents(data.events);
    } catch (err) {
      Alert.alert("Error", err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadEvents(); }, [loadEvents]);

  async function handleActivate(eventId) {
    try {
      const data = await api.activateEvent(eventId);
      Alert.alert("Theme Changed", data.message);
      await refreshTheme();
      loadEvents();
    } catch (err) {
      Alert.alert("Error", err.message);
    }
  }

  function renderEvent({ item }) {
    return (
      <View style={[styles.card, {
        backgroundColor: c.surface,
        borderColor: item.is_active ? c.primary : c.border,
      }]}>
        <Text style={[styles.title, { color: c.text }]}>{item.title}</Text>
        <Text style={[styles.desc, { color: c.textSecondary }]}>{item.description}</Text>
        <View style={styles.row}>
          <View style={[styles.badge, { backgroundColor: item.theme === "terminal" ? "#00ff41" : "#ff4500" }]}>
            <Text style={styles.badgeText}>
              {theme.name === "terminal"
                ? `[${item.theme.toUpperCase()}]`
                : `${item.theme.charAt(0).toUpperCase() + item.theme.slice(1)} Mode`}
            </Text>
          </View>
          {item.is_active && (
            <Text style={[styles.active, { color: c.success }]}>
              {theme.name === "terminal" ? "[ACTIVE]" : "\u2713 Active"}
            </Text>
          )}
        </View>
        <TouchableOpacity
          style={[styles.button, {
            backgroundColor: item.is_active ? c.surface : c.primary,
            borderColor: c.primary,
            borderWidth: item.is_active ? 1 : 0,
          }]}
          onPress={() => !item.is_active && handleActivate(item.id)}
          disabled={item.is_active}
        >
          <Text style={[styles.buttonText, { color: item.is_active ? c.primary : "#fff" }]}>
            {item.is_active
              ? (theme.name === "terminal" ? "[CURRENT]" : "Current")
              : (theme.name === "terminal" ? "$ activate" : "Activate")}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: c.background }]}>
        <ActivityIndicator size="large" color={c.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <Text style={[styles.header, { color: c.primary }]}>
        {theme.name === "terminal" ? "> THEME_CONTROL" : "Theme Control Panel"}
      </Text>
      <Text style={[styles.subheader, { color: c.textSecondary }]}>
        {theme.name === "terminal"
          ? "// Select the active event to switch the global theme."
          : "Select an event to activate its theme across the entire app."}
      </Text>
      <FlatList
        data={events}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderEvent}
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: { fontSize: 22, fontWeight: "bold", paddingHorizontal: 16, paddingTop: 16 },
  subheader: { fontSize: 13, paddingHorizontal: 16, paddingBottom: 8, marginTop: 4 },
  list: { padding: 16, paddingTop: 8 },
  card: { borderRadius: 12, padding: 16, marginBottom: 12, borderWidth: 1 },
  title: { fontSize: 18, fontWeight: "bold", marginBottom: 4 },
  desc: { fontSize: 13, marginBottom: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 },
  badge: { borderRadius: 4, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { color: "#fff", fontSize: 12, fontWeight: "bold" },
  active: { fontSize: 13, fontWeight: "bold" },
  button: { borderRadius: 8, padding: 12, alignItems: "center" },
  buttonText: { fontSize: 15, fontWeight: "bold" },
});
