/**
 * Academic Assistant — Shared API client
 */
const API = "http://localhost:3001/api";

export async function healthCheck() {
  const r = await fetch(`${API}/health`);
  return r.json();
}

export async function publishAnnouncement(content, category, targetGroup, senderIndex = 1) {
  const r = await fetch(`${API}/announcement`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content, category, targetGroup, senderIndex }),
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`);
  return data;
}

export async function listAnnouncements(group = "") {
  const url = group ? `${API}/announcements?group=${encodeURIComponent(group)}` : `${API}/announcements`;
  const r = await fetch(url);
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`);
  return data;
}

export async function acknowledgeAnnouncement(id, signature, studentAddress) {
  const r = await fetch(`${API}/acknowledge/${id}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ signature, studentAddress }),
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`);
  return data;
}

export async function verifyAnnouncement(id, content) {
  const r = await fetch(`${API}/verify/${id}?content=${encodeURIComponent(content)}`);
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`);
  return data;
}

export async function registerDocument(fileBase64, filename, targetGroup, senderIndex = 1) {
  const r = await fetch(`${API}/document`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fileBase64, filename, targetGroup, senderIndex }),
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`);
  return data;
}

export async function chatQuery(question) {
  const r = await fetch(`${API}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`);
  return data;
}

export function formatTimestamp(ts) {
  return new Date(ts * 1000).toLocaleString("fr-FR", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

export function byteLength(str) {
  return new TextEncoder().encode(str).length;
}
