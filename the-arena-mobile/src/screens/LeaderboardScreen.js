import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useTheme } from "../context/ThemeContext";
import * as api from "../services/api";

const BADGE_ICONS = {
  gold: { sports: "\uD83C\uDFC6", terminal: "[1ST]" },
  silver: { sports: "\uD83E\uDD48", terminal: "[2ND]" },
  bronze: { sports: "\uD83E\uDD49", terminal: "[3RD]" },
};

export default function LeaderboardScreen() {
  const { theme } = useTheme();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const c = theme.colors;
  const labels = theme.labels;

  const loadData = useCallback(async () => {
    try {
      const data = await api.fetchLeaderboard();
      setProjects(data.projects);
    } catch (err) {
      Alert.alert("Error", err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  async function handleVote(projectId) {
    try {
      await api.voteForProject(projectId);
      loadData();
    } catch (err) {
      Alert.alert("Vote", err.message);
    }
  }

  function renderProject({ item, index }) {
    const badgeConfig = item.badge && BADGE_ICONS[item.badge];
    const badgeText = badgeConfig
      ? (theme.name === "terminal" ? badgeConfig.terminal : badgeConfig.sports)
      : null;

    return (
      <View style={[styles.card, { backgroundColor: c.card, borderColor: item.badge === "gold" ? c.primary : c.border }]}>
        <View style={styles.cardRow}>
          {badgeText && (
            <Text style={[styles.badge, { color: c.primary }]}>{badgeText}</Text>
          )}
          <View style={styles.cardInfo}>
            <Text style={[styles.projectName, { color: c.text }]}>{item.name}</Text>
            <Text style={[styles.projectDesc, { color: c.textSecondary }]} numberOfLines={2}>
              {item.description}
            </Text>
            <Text style={[styles.squadLabel, { color: c.textSecondary }]}>
              Squad: {item.squad_name}
            </Text>
          </View>
          <View style={styles.voteCol}>
            <Text style={[styles.voteCount, { color: c.primary }]}>{item.votes}</Text>
            <Text style={[styles.voteLabel, { color: c.textSecondary }]}>{labels.vote_label}</Text>
            <TouchableOpacity
              style={[styles.voteBtn, { backgroundColor: c.primary }]}
              onPress={() => handleVote(item.id)}
            >
              <Text style={styles.voteBtnText}>{labels.vote_button}</Text>
            </TouchableOpacity>
          </View>
        </View>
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
      <Text style={[styles.header, { color: c.primary }]}>{labels.leaderboard_header}</Text>
      {projects.length === 0 ? (
        <Text style={[styles.empty, { color: c.textSecondary }]}>No projects submitted yet.</Text>
      ) : (
        <FlatList
          data={projects}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderProject}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); loadData(); }}
              tintColor={c.primary}
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: { fontSize: 22, fontWeight: "bold", paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  list: { padding: 16, paddingTop: 0 },
  empty: { textAlign: "center", marginTop: 40, fontSize: 16 },
  card: { borderRadius: 12, padding: 16, marginBottom: 12, borderWidth: 1 },
  cardRow: { flexDirection: "row", alignItems: "flex-start" },
  badge: { fontSize: 28, marginRight: 12, marginTop: 4 },
  cardInfo: { flex: 1 },
  projectName: { fontSize: 17, fontWeight: "bold", marginBottom: 4 },
  projectDesc: { fontSize: 13, marginBottom: 4 },
  squadLabel: { fontSize: 12 },
  voteCol: { alignItems: "center", marginLeft: 12, minWidth: 60 },
  voteCount: { fontSize: 24, fontWeight: "bold" },
  voteLabel: { fontSize: 11, marginBottom: 6 },
  voteBtn: { borderRadius: 6, paddingHorizontal: 12, paddingVertical: 6 },
  voteBtnText: { color: "#fff", fontWeight: "bold", fontSize: 13 },
});
