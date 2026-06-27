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
import * as Location from "expo-location";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import * as api from "../services/api";

export default function HubListScreen({ navigation }) {
  const { theme } = useTheme();
  const { user, updateUser } = useAuth();
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [checkedInHub, setCheckedInHub] = useState(null);
  const [squad, setSquad] = useState(null);
  const c = theme.colors;
  const labels = theme.labels;

  const loadData = useCallback(async () => {
    try {
      const meData = await api.fetchMe();
      if (meData.user) updateUser(meData.user);
      setCheckedInHub(meData.checked_in_hub);
      setSquad(meData.squad);

      let lat = meData.user?.latitude;
      let lon = meData.user?.longitude;

      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === "granted") {
          const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          lat = loc.coords.latitude;
          lon = loc.coords.longitude;
          await api.updateLocation(lat, lon);
        }
      } catch {
        // use stored location
      }

      const hubData = await api.fetchHubs(lat, lon);
      setHubs(hubData.hubs);
    } catch (err) {
      Alert.alert("Error", err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [updateUser]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", loadData);
    return unsubscribe;
  }, [navigation, loadData]);

  async function handleCheckin(hubId) {
    try {
      const data = await api.checkin(hubId);
      Alert.alert("Checked In", data.message);
      if (data.squad_formed) {
        Alert.alert("Squad Formed!", "A new squad has been created at this hub!");
      }
      loadData();
    } catch (err) {
      Alert.alert("Error", err.message);
    }
  }

  async function handleCheckout() {
    try {
      await api.checkout();
      setCheckedInHub(null);
      setSquad(null);
      loadData();
    } catch (err) {
      Alert.alert("Error", err.message);
    }
  }

  function renderHub({ item }) {
    const isHere = checkedInHub && checkedInHub.id === item.id;
    return (
      <View style={[styles.hubCard, { backgroundColor: c.card, borderColor: isHere ? c.primary : c.border }]}>
        <View style={styles.hubHeader}>
          <Text style={[styles.hubName, { color: c.text }]}>{item.name}</Text>
          <Text style={[styles.hubDistance, { color: c.primary }]}>{item.distance_km} km</Text>
        </View>
        <Text style={[styles.hubDesc, { color: c.textSecondary }]}>{item.description}</Text>
        <Text style={[styles.hubAddress, { color: c.textSecondary }]}>{item.address}</Text>
        <View style={styles.hubFooter}>
          <Text style={[styles.hubCount, { color: c.textSecondary }]}>
            {item.checked_in_count}/{item.capacity} {labels.checked_in}
          </Text>
          {isHere ? (
            <Text style={[styles.hereBadge, { color: c.success }]}>
              {theme.name === "terminal" ? "[CONNECTED]" : "\u2713 You are here"}
            </Text>
          ) : !checkedInHub ? (
            <TouchableOpacity
              style={[styles.checkinBtn, { backgroundColor: c.primary }]}
              onPress={() => handleCheckin(item.id)}
            >
              <Text style={styles.checkinBtnText}>{labels.check_in_button}</Text>
            </TouchableOpacity>
          ) : null}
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
      {checkedInHub && (
        <View style={[styles.banner, { backgroundColor: c.surface, borderColor: c.primary }]}>
          <Text style={[styles.bannerText, { color: c.text }]}>
            {theme.name === "terminal"
              ? `> STATUS: CHECKED_IN @ ${checkedInHub.name}`
              : `\uD83D\uDCCD Checked in at ${checkedInHub.name}`}
          </Text>
          <View style={styles.bannerButtons}>
            {squad && (
              <TouchableOpacity
                style={[styles.squadBtn, { backgroundColor: c.primary }]}
                onPress={() => navigation.navigate("SquadLobby", { squadId: squad.id })}
              >
                <Text style={styles.checkinBtnText}>
                  {theme.name === "terminal" ? "$ squad" : "Go to Squad"}
                </Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[styles.checkoutBtn, { borderColor: c.primary }]}
              onPress={handleCheckout}
            >
              <Text style={[styles.checkoutBtnText, { color: c.primary }]}>
                {labels.checkout_button}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <Text style={[styles.header, { color: c.primary }]}>{labels.hub_header}</Text>

      <FlatList
        data={hubs}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderHub}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); loadData(); }}
            tintColor={c.primary}
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: { fontSize: 20, fontWeight: "bold", paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  list: { padding: 16, paddingTop: 0 },
  hubCard: { borderRadius: 12, padding: 16, marginBottom: 12, borderWidth: 1 },
  hubHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  hubName: { fontSize: 18, fontWeight: "bold", flex: 1 },
  hubDistance: { fontSize: 14, fontWeight: "bold", marginLeft: 8 },
  hubDesc: { fontSize: 13, marginBottom: 4 },
  hubAddress: { fontSize: 12, marginBottom: 8 },
  hubFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  hubCount: { fontSize: 12 },
  hereBadge: { fontSize: 13, fontWeight: "bold" },
  checkinBtn: { borderRadius: 8, paddingHorizontal: 16, paddingVertical: 8 },
  checkinBtnText: { color: "#fff", fontWeight: "bold", fontSize: 14 },
  banner: { marginHorizontal: 16, marginTop: 12, padding: 14, borderRadius: 10, borderWidth: 1 },
  bannerText: { fontSize: 14, fontWeight: "600", marginBottom: 8 },
  bannerButtons: { flexDirection: "row", gap: 8 },
  squadBtn: { borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8 },
  checkoutBtn: { borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1 },
  checkoutBtnText: { fontWeight: "bold", fontSize: 14 },
});
