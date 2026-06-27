/**
 * API service for The Arena backend.
 * All endpoints return JSON via the Flask /api prefix.
 */

import { Platform } from "react-native";

const API_BASE = Platform.select({
  android: "http://10.0.2.2:5000/api",
  ios: "http://localhost:5000/api",
  default: "http://localhost:5000/api", // web
});

let _token = null;

export function setToken(token) {
  _token = token;
}

export function getToken() {
  return _token;
}

export function clearToken() {
  _token = null;
}

async function apiFetch(path, options = {}) {
  const headers = {
    ...(options.headers || {}),
  };
  if (_token) {
    headers["Authorization"] = `Bearer ${_token}`;
  }
  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data;
}

// ── Auth ────────────────────────────────────────────────────────────

export async function register(username, password) {
  return apiFetch("/auth/register", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
}

export async function login(username, password) {
  return apiFetch("/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
}

// ── Theme ───────────────────────────────────────────────────────────

export async function fetchTheme() {
  return apiFetch("/theme");
}

// ── User ────────────────────────────────────────────────────────────

export async function fetchMe() {
  return apiFetch("/me");
}

export async function updateLocation(latitude, longitude) {
  return apiFetch("/location", {
    method: "POST",
    body: JSON.stringify({ latitude, longitude }),
  });
}

// ── Hubs ────────────────────────────────────────────────────────────

export async function fetchHubs(latitude, longitude) {
  const params = new URLSearchParams();
  if (latitude != null) params.append("latitude", latitude);
  if (longitude != null) params.append("longitude", longitude);
  const qs = params.toString();
  return apiFetch(`/hubs${qs ? `?${qs}` : ""}`);
}

export async function checkin(hubId) {
  return apiFetch(`/hubs/${hubId}/checkin`, { method: "POST" });
}

export async function checkout() {
  return apiFetch("/checkout", { method: "POST" });
}

// ── Squad ───────────────────────────────────────────────────────────

export async function fetchMySquad() {
  return apiFetch("/squad/me");
}

export async function fetchSquad(squadId) {
  return apiFetch(`/squad/${squadId}`);
}

// ── Project ─────────────────────────────────────────────────────────

export async function submitProject(squadId, { name, description, link, asset }) {
  const formData = new FormData();
  formData.append("name", name);
  if (description) formData.append("description", description);
  if (link) formData.append("link", link);
  if (asset) {
    formData.append("asset", {
      uri: asset.uri,
      name: asset.fileName || "upload.jpg",
      type: asset.mimeType || "image/jpeg",
    });
  }
  return apiFetch(`/squad/${squadId}/project`, {
    method: "POST",
    body: formData,
  });
}

// ── Leaderboard & Voting ────────────────────────────────────────────

export async function fetchLeaderboard() {
  return apiFetch("/leaderboard");
}

export async function voteForProject(projectId) {
  return apiFetch(`/vote/${projectId}`, { method: "POST" });
}

// ── Events ──────────────────────────────────────────────────────────

export async function fetchEvents() {
  return apiFetch("/events");
}

export async function activateEvent(eventId) {
  return apiFetch(`/events/${eventId}/activate`, { method: "POST" });
}
