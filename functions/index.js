const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");

initializeApp();
const db = getFirestore();
const REGION = "europe-west3";

function requireAdmin(request) {
  if (!request.auth || request.auth.token.admin !== true) {
    throw new HttpsError("permission-denied", "Nur admin1 darf diese Aktion ausführen.");
  }
}

exports.listPlayers = onCall({ region: REGION }, async (request) => {
  requireAdmin(request);
  const snap = await db.collection("users").orderBy("createdAt", "desc").limit(200).get();
  return {
    players: snap.docs.map((d) => {
      const v = d.data();
      return {
        uid: d.id,
        username: v.username || "Unbekannt",
        banned: v.banned === true,
        reason: v.reason || "",
        createdAt: v.createdAt && v.createdAt.toMillis ? v.createdAt.toMillis() : null
      };
    })
  };
});

exports.setPlayerBan = onCall({ region: REGION }, async (request) => {
  requireAdmin(request);
  const { uid, reason } = request.data || {};
  if (typeof uid !== "string" || !uid || uid === request.auth.uid) {
    throw new HttpsError("invalid-argument", "Ungültiger Spieler.");
  }
  if (typeof reason !== "string" || !reason.trim() || reason.trim().length > 300) {
    throw new HttpsError("invalid-argument", "Bitte einen Banngrund mit maximal 300 Zeichen angeben.");
  }
  const ref = db.collection("users").doc(uid);
  const snap = await ref.get();
  if (!snap.exists) throw new HttpsError("not-found", "Spieler nicht gefunden.");
  const username = String(snap.get("username") || "");
  if (username.toLowerCase() === "admin1") {
    throw new HttpsError("permission-denied", "Das geschützte Admin-Konto kann nicht gebannt werden.");
  }
  await ref.set({
    banned: true,
    reason: reason.trim(),
    bannedAt: FieldValue.serverTimestamp(),
    bannedBy: request.auth.uid
  }, { merge: true });
  return { success: true };
});

exports.unbanPlayer = onCall({ region: REGION }, async (request) => {
  requireAdmin(request);
  const { uid } = request.data || {};
  if (typeof uid !== "string" || !uid || uid === request.auth.uid) {
    throw new HttpsError("invalid-argument", "Ungültiger Spieler.");
  }
  const ref = db.collection("users").doc(uid);
  const snap = await ref.get();
  if (!snap.exists) throw new HttpsError("not-found", "Spieler nicht gefunden.");
  if (String(snap.get("username") || "").toLowerCase() === "admin1") {
    throw new HttpsError("permission-denied", "Das Admin-Konto ist geschützt.");
  }
  await ref.set({
    banned: false,
    reason: "",
    unbannedAt: FieldValue.serverTimestamp(),
    unbannedBy: request.auth.uid
  }, { merge: true });
  return { success: true };
});