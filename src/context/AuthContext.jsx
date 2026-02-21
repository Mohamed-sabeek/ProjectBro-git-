import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../firebase";

const AuthContext = createContext();

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [role, setRole] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
            if (firebaseUser) {
                setUser(firebaseUser);

                // Check sessionStorage cache first to avoid unnecessary Firestore reads
                const cachedRole = sessionStorage.getItem(`role_${firebaseUser.uid}`);

                if (cachedRole) {
                    setRole(cachedRole);
                } else {
                    try {
                        const docRef = doc(db, "users", firebaseUser.uid);
                        const docSnap = await getDoc(docRef);

                        if (docSnap.exists()) {
                            const userRole = docSnap.data().role;
                            setRole(userRole);
                            sessionStorage.setItem(`role_${firebaseUser.uid}`, userRole);
                        }
                    } catch (error) {
                        if (import.meta.env.DEV) {
                            console.error("Error fetching user profile:", error);
                        }
                    }
                }
            } else {
                setUser(null);
                setRole(null);
                // Clear all cached roles on logout
                Object.keys(sessionStorage)
                    .filter(key => key.startsWith("role_"))
                    .forEach(key => sessionStorage.removeItem(key));
            }

            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    return (
        <AuthContext.Provider value={{ user, role, loading }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}
