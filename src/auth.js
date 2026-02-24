import { signInWithPopup } from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db, googleProvider } from "./firebase";
import toast from "react-hot-toast";

/**
 * Ensures a user document exists in Firestore after login.
 * If the doc doesn't exist, it creates one with basic profile data.
 * @param {import("firebase/auth").User} user - The Firebase user object.
 */
export const createUserIfNotExists = async (user) => {
    if (!user) return;

    try {
        const userRef = doc(db, "users", user.uid);
        const userSnap = await getDoc(userRef);

        if (!userSnap.exists()) {
            // 📝 Create user document if it doesn't already exist
            await setDoc(userRef, {
                uid: user.uid,
                name: user.displayName || "Anonymous",
                email: user.email,
                photo: user.photoURL || "",
                provider: "google",
                role: "user", // Default role
                createdAt: serverTimestamp(),
            });
            console.log("New user document created in Firestore for UID:", user.uid);
        }
    } catch (error) {
        console.error("Error checking/creating user document:", error);
        throw error; // Re-throw to handle in the calling function if needed
    }
};

/**
 * Handles "Continue with Google" sign-in flow.
 * Uses popup and forces account selection.
 * @returns {Promise<import("firebase/auth").User|null>}
 */
export const signInWithGoogle = async () => {
    try {
        // 🚀 Start Google Sign-In Popup
        const result = await signInWithPopup(auth, googleProvider);
        const user = result.user;

        // 🔄 Sync user data with Firestore
        await createUserIfNotExists(user);

        toast.success(`Welcome, ${user.displayName || "User"}!`);
        return user;
    } catch (error) {
        console.error("Google Sign-In Error:", error.code, error.message);

        // 🛑 Handle specific Firebase Auth errors
        switch (error.code) {
            case "auth/account-exists-with-different-credential":
                toast.error("An account already exists with this email using a different login method.");
                break;
            case "auth/popup-closed-by-user":
                toast.error("Login cancelled. Popup closed.");
                break;
            case "auth/cancelled-popup-request":
                // Ignore this as it's usually developer-triggered or a duplicate click
                break;
            case "auth/network-request-failed":
                toast.error("Network error. Please check your connection.");
                break;
            default:
                toast.error("Failed to sign in with Google. Please try again.");
        }
        return null;
    }
};
