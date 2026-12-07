// One-time trusted setup. Run locally with a Firebase service-account credential.
// Never commit service-account JSON or passwords to GitHub.
const admin = require("firebase-admin");

admin.initializeApp({ credential: admin.credential.applicationDefault() });
const db = admin.firestore();
const auth = admin.auth();

async function main() {
  const uid = process.env.ADMIN_UID;
  if (!uid) throw new Error("Set ADMIN_UID to the UID of the admin1 Auth user.");
  const user = await auth.getUser(uid);
  const expectedEmail = "admin1@players.freedom-world-677d3.firebaseapp.com";
  if (user.email !== expectedEmail) {
    throw new Error("UID does not belong to the reserved admin1 account.");
  }

  await auth.setCustomUserClaims(uid, { ...(user.customClaims || {}), admin: true });
  await db.collection("users").doc(uid).set({
    username: "admin1",
    banned: false,
    reason: "",
    createdAt: admin.firestore.FieldValue.serverTimestamp()
  }, { merge: true });
  await db.collection("usernames").doc("admin1").set({
    uid,
    username: "admin1"
  });
  console.log("Admin claim granted to admin1. Sign out and sign in again to refresh the token.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});