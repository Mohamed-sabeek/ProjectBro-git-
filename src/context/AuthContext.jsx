import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../firebase";
import { debugLog, errorLog } from "../utils/logger";

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [role, setRole] = useState(null);
    const [loading, setLoading] = useState(true);
    const [verificationRequired, setVerificationRequired] = useState(false);

    const refreshUser = async () => {
        if (!auth.currentUser) return;
        try {
            debugLog("Refreshing user state...");
            await auth.currentUser.reload();
            const refreshedUser = auth.currentUser;
            setUser({ ...refreshedUser }); // Trigger state update with spread

            // Re-evaluate verification requirement
            if (role === 'admin' && !refreshedUser.emailVerified) {
                setVerificationRequired(true);
            } else {
                setVerificationRequired(false);
            }
            debugLog(`User refreshed. emailVerified: ${refreshedUser.emailVerified}`);
        } catch (error) {
            errorLog("Error refreshing user:", error);
        }
    };

    useEffect(() => {
        debugLog("AuthProvider - Setting up onAuthStateChanged listener");
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
            debugLog("onAuthStateChanged event triggered.");

            if (firebaseUser) {
                setUser(firebaseUser);

                // Fetch/Check Role
                let currentRole = sessionStorage.getItem(`role_${firebaseUser.uid}`);

                if (!currentRole) {
                    try {
                        const docRef = doc(db, "users", firebaseUser.uid);
                        const docSnap = await getDoc(docRef);
                        if (docSnap.exists()) {
                            currentRole = docSnap.data().role;
                            setRole(currentRole);
                            sessionStorage.setItem(`role_${firebaseUser.uid}`, currentRole);
                        } else {
                            debugLog("User document missing. Setting default role: user");
                            currentRole = 'user';
                            setRole('user');
                            sessionStorage.setItem(`role_${firebaseUser.uid}`, 'user');
                        }
                    } catch (error) {
                        errorLog("Error fetching role in AuthContext:", error);
                        setRole('user'); // Fallback to prevent hang
                    }
                } else {
                    setRole(currentRole);
                }

                // Logic: Admin must be verified. Regular users (for now) don't have this wall.
                if (currentRole === 'admin' && !firebaseUser.emailVerified) {
                    debugLog("Admin detected but email is NOT verified. Setting verificationRequired: true");
                    setVerificationRequired(true);
                } else {
                    setVerificationRequired(false);
                }
            } else {
                debugLog("User is logged out.");
                setUser(null);
                setRole(null);
                setVerificationRequired(false);
                // Clear all cached roles on logout
                Object.keys(sessionStorage)
                    .filter(key => key.startsWith("role_"))
                    .forEach(key => sessionStorage.removeItem(key));
            }

            setLoading(false);
            debugLog("Auth initialization complete. loading=false");
        });

        return () => unsubscribe();
    }, []);

    return (
        <AuthContext.Provider value={{ user, role, loading, verificationRequired, refreshUser }}>
            {children}
        </AuthContext.Provider>
    );
};
