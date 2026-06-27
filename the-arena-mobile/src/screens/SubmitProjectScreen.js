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
  Image,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { useTheme } from "../context/ThemeContext";
import * as api from "../services/api";

export default function SubmitProjectScreen({ route, navigation }) {
  const { squadId } = route.params;
  const { theme } = useTheme();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [link, setLink] = useState("");
  const [asset, setAsset] = useState(null);
  const [loading, setLoading] = useState(false);
  const c = theme.colors;

  async function pickImage() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission Required", "Camera roll access is needed to upload assets.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.8,
      allowsEditing: true,
    });
    if (!result.canceled && result.assets?.[0]) {
      setAsset(result.assets[0]);
    }
  }

  async function handleSubmit() {
    if (!name.trim()) {
      Alert.alert("Error", "Project name is required");
      return;
    }
    setLoading(true);
    try {
      await api.submitProject(squadId, {
        name: name.trim(),
        description: description.trim(),
        link: link.trim(),
        asset,
      });
      Alert.alert("Success", "Project submitted!", [
        { text: "OK", onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      Alert.alert("Error", err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: c.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[styles.header, { color: c.primary }]}>
          {theme.name === "terminal" ? "> SUBMIT_PROJECT" : "Submit Project"}
        </Text>

        <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.label, { color: c.text }]}>Project Name *</Text>
          <TextInput
            style={[styles.input, { backgroundColor: c.card, color: c.text, borderColor: c.border }]}
            value={name}
            onChangeText={setName}
            placeholder="Enter project name"
            placeholderTextColor={c.textSecondary}
          />

          <Text style={[styles.label, { color: c.text }]}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea, { backgroundColor: c.card, color: c.text, borderColor: c.border }]}
            value={description}
            onChangeText={setDescription}
            placeholder="Describe your project"
            placeholderTextColor={c.textSecondary}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />

          <Text style={[styles.label, { color: c.text }]}>Project URL</Text>
          <TextInput
            style={[styles.input, { backgroundColor: c.card, color: c.text, borderColor: c.border }]}
            value={link}
            onChangeText={setLink}
            placeholder="https://github.com/..."
            placeholderTextColor={c.textSecondary}
            keyboardType="url"
            autoCapitalize="none"
          />

          <Text style={[styles.label, { color: c.text }]}>Upload Asset</Text>
          <TouchableOpacity
            style={[styles.uploadBtn, { borderColor: c.primary }]}
            onPress={pickImage}
          >
            <Text style={[styles.uploadBtnText, { color: c.primary }]}>
              {asset ? "Change Image" : "Choose from Camera Roll"}
            </Text>
          </TouchableOpacity>
          {asset && (
            <Image source={{ uri: asset.uri }} style={styles.preview} resizeMode="cover" />
          )}

          <TouchableOpacity
            style={[styles.submitBtn, { backgroundColor: c.primary }]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.submitBtnText}>
                {theme.name === "terminal" ? "$ submit" : "Submit Project"}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16 },
  header: { fontSize: 22, fontWeight: "bold", marginBottom: 16 },
  card: { borderRadius: 12, padding: 20, borderWidth: 1 },
  label: { fontSize: 14, fontWeight: "600", marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 16,
  },
  textArea: { height: 100, paddingTop: 12 },
  uploadBtn: { borderWidth: 2, borderRadius: 8, borderStyle: "dashed", padding: 16, alignItems: "center", marginBottom: 12 },
  uploadBtnText: { fontWeight: "bold", fontSize: 14 },
  preview: { width: "100%", height: 200, borderRadius: 8, marginBottom: 16 },
  submitBtn: { borderRadius: 10, padding: 16, alignItems: "center", marginTop: 8 },
  submitBtnText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
});
