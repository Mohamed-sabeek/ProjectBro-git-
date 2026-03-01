const admin = require("firebase-admin");
const path = require("path");

/**
 * 🔐 ADMIN BOOTSTRAP SCRIPT
 * 
 * This script allows you to manually promote a user to Admin by setting
 * Firebase Custom Claims. This is tamper-proof and verified on the backend.
 * 
 * INSTRUCTIONS:
 * 1. Go to Firebase Console -> Project Settings -> Service Accounts.
 * 2. Click "Generate new private key" and download the JSON.
 * 3. Rename the file to 'serviceAccountKey.json' and place it in the 'scripts/' folder.
 * 4. Run: node scripts/set-admin.js YOUR_USER_UID
 */

const serviceAccountPath = path.join(__dirname, "serviceAccountKey.json");

try {
    const serviceAccount = require(serviceAccountPath);
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
} catch (e) {
    console.error("\n❌ ERROR: 'serviceAccountKey.json' not found in scripts/ folder.");
    console.log("Please download your Service Account Key from Firebase Console.");
    console.log("Path expected:", serviceAccountPath);
    process.exit(1);
}

const uid = process.argv[2];

if (!uid) {
    console.error("\n❌ ERROR: Please provide a User UID as an argument.");
    console.log("Usage: node scripts/set-admin.js <USER_UID>");
    process.exit(1);
}

console.log(`\n⏳ Setting admin claim for UID: ${uid}...`);

admin.auth().setCustomUserClaims(uid, { admin: true })
    .then(() => {
        console.log(`\n✅ SUCCESS! Custom Claim 'admin: true' has been set for: ${uid}`);
        console.log("---------------------------------------------------------");
        console.log("💡 IMPORTANT: The user MUST log out and log back in (or");
        console.log("   forcibly refresh their ID token) for the change to take effect.");
        console.log("---------------------------------------------------------");
        process.exit(0);
    })
    .catch((error) => {
        console.error("\n❌ ERROR setting custom claims:", error);
        process.exit(1);
    });
