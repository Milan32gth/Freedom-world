// Run from the functions directory after npm install.
// Use a service-account key stored only on your trusted computer, never in GitHub.
const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.applicationDefault() });
const db = admin.firestore();
const auth = admin.auth();

async function main() {
  const uid = process.env.ADMIN_UID;
  if (!uid) throw new Error("Set ADMIN_UID to the Firebase Auth UID of admin1.");
  const user = await auth.getUser(uid);
  const expectedEmail = "admin1@players.freedom-world-677d3.firebaseapp.com";
  if (user.email !== expectedEmail) throw new Error("UID is not the reserved admin1 account.");

  await auth.setCustomUserClaims(uid, { ...(user.customClaims || {}), admin: true });
  await db.collection("users").doc(uid).set({
    username: "admin1", banned: false, reason: "",
    createdAt: admin.firestore.FieldValue.serverTimestamp()
  }, { merge: true });
  await db.collection("usernames").doc("admin1").set({ uid, username: "admin1" });
  console.log("Admin claim granted. Sign out and sign in again to refresh the ID token.");
}
main().catch((error) => { console.error(error); process.exitCode = 1; });