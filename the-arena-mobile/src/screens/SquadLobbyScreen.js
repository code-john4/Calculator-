import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  ScrollView,
} from "react-native";
import { useTheme } from "../context/ThemeContext";
import * as api from "../services/api";

export default function SquadLobbyScreen({ route, navigation }) {
  const { squadId } = route.params;
  const { theme } = useTheme();
  const [squad, setSquad] = useState(null);
  const [loading, setLoading] = useState(true);
  const [countdown, setCountdown] = useState({ hours: 0, minutes: 0, seconds: 0 });
  const intervalRef = useRef(null);
  const c = theme.colors;

  useEffect(() => {
    loadSquad();
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [squadId]);

  async function loadSquad() {
    try {
      const data = await api.fetchSquad(squadId);
      setSquad(data.squad);
      if (data.squad?.event_ends_at) {
        startCountdown(data.squad.event_ends_at);
      }
    } catch (err) {
      Alert.alert("Error", err.message);
    } finally {
      setLoading(false);
    }
  }

  function startCountdown(endsAt) {
    if (intervalRef.current) clearInterval(intervalRef.current);
    function tick() {
      const now = new Date();
      const end = new Date(endsAt);
      const diff = Math.max(0, Math.floor((end - now) / 1000));
      setCountdown({
        hours: Math.floor(diff / 3600),
        minutes: Math.floor((diff % 3600) / 60),
        seconds: diff % 60,
      });
    }
    tick();
    intervalRef.current = setInterval(tick, 1000);
  }

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: c.background }]}>
        <ActivityIndicator size="large" color={c.primary} />
      </View>
    );
  }

  if (!squad) {
    return (
      <View style={[styles.center, { backgroundColor: c.background }]}>
        <Text style={{ color: c.text, fontSize: 16 }}>Squad not found</Text>
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: c.background }]}>
      <Text style={[styles.squadName, { color: c.primary }]}>
        {theme.name === "terminal" ? `> ${squad.name}` : `\u26a1 ${squad.name}`}
      </Text>
      <Text style={[styles.meta, { color: c.textSecondary }]}>
        Hub: {squad.hub_name} {"\u2022"} Event: {squad.event_title}
      </Text>

      <View style={styles.row}>
        <View style={[styles.infoCard, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.cardTitle, { color: c.text }]}>
            {theme.name === "terminal" ? "> CHALLENGE" : "Active Project Goal"}
          </Text>
          <Text style={[styles.goal, { color: c.primary }]}>{squad.project_goal}</Text>
          <Text style={[styles.cardTitle, { color: c.text, marginTop: 12 }]}>
            {theme.name === "terminal" ? "> TIME_LEFT" : "Time Remaining"}
          </Text>
          <View style={styles.timerRow}>
            <View style={styles.timerUnit}>
              <Text style={[styles.timerNum, { color: c.primary }]}>{pad(countdown.hours)}</Text>
              <Text style={[styles.timerLabel, { color: c.textSecondary }]}>HRS</Text>
            </View>
            <Text style={[styles.timerSep, { color: c.primary }]}>:</Text>
            <View style={styles.timerUnit}>
              <Text style={[styles.timerNum, { color: c.primary }]}>{pad(countdown.minutes)}</Text>
              <Text style={[styles.timerLabel, { color: c.textSecondary }]}>MIN</Text>
            </View>
            <Text style={[styles.timerSep, { color: c.primary }]}>:</Text>
            <View style={styles.timerUnit}>
              <Text style={[styles.timerNum, { color: c.primary }]}>{pad(countdown.seconds)}</Text>
              <Text style={[styles.timerLabel, { color: c.textSecondary }]}>SEC</Text>
            </View>
          </View>
        </View>

        <View style={[styles.infoCard, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.cardTitle, { color: c.text }]}>
            {theme.name === "terminal" ? `> MEMBERS (${squad.members.length})` : `Squad Members (${squad.members.length})`}
          </Text>
          {squad.members.map((m) => (
            <Text key={m.id} style={[styles.member, { color: c.text }]}>
              {theme.name === "terminal" ? `  $ ${m.username}` : `\uD83D\uDC64 ${m.username}`}
            </Text>
          ))}
        </View>
      </View>

      {squad.project && (
        <View style={[styles.projectCard, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.cardTitle, { color: c.text }]}>Submitted Project</Text>
          <Text style={[styles.projectName, { color: c.primary }]}>{squad.project.name}</Text>
          <Text style={[styles.projectDesc, { color: c.textSecondary }]}>
            {squad.project.description}
          </Text>
          <Text style={[styles.votes, { color: c.text }]}>
            {theme.labels.vote_label}: {squad.project.votes}
          </Text>
        </View>
      )}

      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: c.primary }]}
          onPress={() => navigation.navigate("SubmitProject", { squadId: squad.id })}
        >
          <Text style={styles.actionBtnText}>
            {squad.project
              ? (theme.name === "terminal" ? "$ update-project" : "Update Project")
              : (theme.name === "terminal" ? "$ submit-project" : "Submit Project")}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.outlineBtn, { borderColor: c.primary }]}
          onPress={() => navigation.navigate("Leaderboard")}
        >
          <Text style={[styles.outlineBtnText, { color: c.primary }]}>
            {theme.name === "terminal" ? "$ leaderboard" : "View Leaderboard"}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  squadName: { fontSize: 24, fontWeight: "bold", marginBottom: 4 },
  meta: { fontSize: 13, marginBottom: 16 },
  row: { gap: 12, marginBottom: 16 },
  infoCard: { borderRadius: 12, padding: 16, borderWidth: 1 },
  cardTitle: { fontSize: 15, fontWeight: "bold", marginBottom: 8 },
  goal: { fontSize: 16, fontWeight: "600" },
  timerRow: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  timerUnit: { alignItems: "center" },
  timerNum: { fontSize: 36, fontWeight: "bold" },
  timerLabel: { fontSize: 10, marginTop: 2 },
  timerSep: { fontSize: 32, fontWeight: "bold", marginHorizontal: 6 },
  member: { fontSize: 15, paddingVertical: 4 },
  projectCard: { borderRadius: 12, padding: 16, borderWidth: 1, marginBottom: 16 },
  projectName: { fontSize: 18, fontWeight: "bold", marginBottom: 4 },
  projectDesc: { fontSize: 14, marginBottom: 6 },
  votes: { fontSize: 14, fontWeight: "600" },
  actions: { gap: 10, marginBottom: 32 },
  actionBtn: { borderRadius: 10, padding: 16, alignItems: "center" },
  actionBtnText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
  outlineBtn: { borderRadius: 10, padding: 16, alignItems: "center", borderWidth: 2 },
  outlineBtnText: { fontSize: 16, fontWeight: "bold" },
});
