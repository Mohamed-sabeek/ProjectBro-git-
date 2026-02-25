const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { onDocumentCreated, onDocumentDeleted } = require("firebase-functions/v2/firestore");
const admin = require("firebase-admin");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");

admin.initializeApp();
const db = getFirestore();

// --- STATS AGGREGATION TRIGGERS ---

const statsRef = db.collection("stats").doc("global");

// 1. Projects Count
exports.onProjectCreated = onDocumentCreated(
    {
        document: "projects/{projectId}",
        region: "us-central1",
    },
    async (event) => {
        try {
            await statsRef.set({
                totalProjects: FieldValue.increment(1)
            }, { merge: true });
            // Log success internally if needed, but keeping it clean for production
            // console.log("Stats: Incremented totalProjects");
        } catch (error) {
            console.error("Error updating project stats:", error);
        }
    });

exports.onProjectDeleted = onDocumentDeleted(
    {
        document: "projects/{projectId}",
        region: "us-central1",
    },
    async (event) => {
        try {
            const deletedData = event.data?.data();
            const views = (deletedData && typeof deletedData.views === 'number') ? deletedData.views : 0;

            await statsRef.set({
                totalProjects: FieldValue.increment(-1),
                totalViews: FieldValue.increment(-views)
            }, { merge: true });
        } catch (error) {
            console.error("Error updating project stats on deletion:", error);
        }
    });

// 2. Users Count (Only role == 'user')
exports.onUserCreated = onDocumentCreated(
    {
        document: "users/{userId}",
        region: "us-central1",
    },
    async (event) => {

        const userData = event.data.data();
        if (userData && userData.role === 'user') {
            try {
                await statsRef.set({
                    totalUsers: FieldValue.increment(1)
                }, { merge: true });
                // console.log("Stats: Incremented totalUsers");
            } catch (error) {
                console.error("Error updating user stats:", error);
            }
        }
    });

exports.onUserDeleted = onDocumentDeleted(
    {
        document: "users/{userId}",
        region: "us-central1",
    },
    async (event) => {
        try {
            const userData = event.data?.data();

            if (userData && userData.role === "user") {
                await statsRef.set(
                    {
                        totalUsers: FieldValue.increment(-1),
                    },
                    { merge: true }
                );
            }
        } catch (error) {
            console.error("Error updating user deletion stats:", error);
        }
    }
);


// --- CALLABLE FUNCTIONS ---

exports.secureDownload = onCall(
    {
        enforceAppCheck: true,
        region: "us-central1"
    },
    async (request) => {
        // 1. Authentication Check
        if (!request.auth) {
            throw new HttpsError(
                "unauthenticated",
                "The function must be called while authenticated."
            );
        }

        // 🔐 Enforce Email Verification (Backend Protection)
        if (!request.auth.token.email_verified) {
            throw new HttpsError(
                "permission-denied",
                "Please verify your email before downloading."
            );
        }

        const uid = request.auth.uid;
        const projectId = request.data.projectId;

        if (!projectId) {
            throw new HttpsError(
                "invalid-argument",
                "The function must be called with one argument 'projectId'."
            );
        }

        // 2. References
        const projectRef = db.collection("projects").doc(projectId);
        const userRef = db.collection("users").doc(uid);
        const downloadRecordRef = userRef.collection("downloads").doc(projectId); // Strict path: users/{uid}/downloads/{projectId}
        const rateLimitRef = userRef.collection("rateLimits").doc("downloads"); // Rate limit tracking doc

        // SCALE: Daily Stats to avoid Hot Document
        const today = new Date().toISOString().split("T")[0];
        const dailyStatsRef = db.collection("stats").doc("downloads").collection("daily").doc(today);

        // 3. Admin Check (Bypass Analytics)
        const userSnap = await userRef.get();
        const role = userSnap.exists ? userSnap.data().role : "undefined";
        const isAdmin = role === "admin";

        // Sanitize log for production
        // console.log(`SecureDownload Request - Project: ${projectId}`);

        // If Admin, bypass everything and return URL immediately
        if (isAdmin) {
            // console.log("Admin download - bypassing limits and stats.");
            const projectDoc = await projectRef.get();
            if (!projectDoc.exists) {
                throw new HttpsError("not-found", "Project not found");
            }

            // Generate Signed URL
            const filePath = projectDoc.data().filePath;

            if (!filePath) {
                throw new HttpsError("not-found", "File path not found.");
            }

            const bucket = admin.storage().bucket();
            const file = bucket.file(filePath);

            const [signedUrl] = await file.getSignedUrl({
                action: "read",
                expires: Date.now() + 1000 * 60 * 5 // 5 minutes
            });

            return {
                success: true,
                incremented: false,
                projectTitle: projectDoc.data().title,
                url: signedUrl
            };
        }

        try {
            const result = await db.runTransaction(async (transaction) => {
                // 3. Reads (Must come before writes)

                // A. Rate Limit Check
                const rateLimitDoc = await transaction.get(rateLimitRef);
                const now = Date.now();
                let requestTimestamps = [];

                if (rateLimitDoc.exists) {
                    const data = rateLimitDoc.data();
                    // Filter out timestamps older than 1 minute
                    requestTimestamps = (data.timestamps || []).filter(t => now - t < 60000);
                }

                if (requestTimestamps.length >= 5) {
                    throw new HttpsError("resource-exhausted", "Rate limit exceeded. Max 5 downloads per minute.");
                }

                // B. Check if project exists
                const projectDoc = await transaction.get(projectRef);
                if (!projectDoc.exists) {
                    throw new HttpsError("not-found", "Project not found");
                }

                // C. Duplicate Check (24 Hours)
                const downloadRecordDoc = await transaction.get(downloadRecordRef);
                let shouldIncrement = true;

                if (downloadRecordDoc.exists) {
                    const lastDownloadAt = downloadRecordDoc.data().downloadedAt.toMillis();
                    // If downloaded within last 24 hours (24 * 60 * 60 * 1000 = 86400000 ms)
                    if (now - lastDownloadAt < 86400000) {
                        shouldIncrement = false;
                        // console.log(`Download within 24h - skipping increment for project ${projectId}`);
                    }
                } else {
                    // console.log(`First time download (or >24h) - will increment for project ${projectId}`);
                }

                // 4. Writes

                // A. Update Rate Limit
                requestTimestamps.push(now);
                transaction.set(rateLimitRef, { timestamps: requestTimestamps }, { merge: true });

                // B. Record Download

                if (downloadRecordDoc.exists) {
                    // If exists: Use increment()
                    transaction.update(downloadRecordRef, {
                        downloadCount: FieldValue.increment(1),
                        lastDownloadedAt: FieldValue.serverTimestamp(),
                        downloadedAt: FieldValue.serverTimestamp(), // Update for compatibility
                        title: projectDoc.data().title || "Untitled"
                    });
                } else {
                    // If NEW: Set initial values
                    transaction.set(downloadRecordRef, {
                        projectId: projectId,
                        title: projectDoc.data().title || "Untitled",
                        downloadCount: 1,
                        lastDownloadedAt: FieldValue.serverTimestamp(),
                        downloadedAt: FieldValue.serverTimestamp()
                    });
                }

                // C. Increment Counts (Only if allowed)
                if (shouldIncrement) {
                    transaction.update(projectRef, {
                        downloadCount: FieldValue.increment(1),
                        [`downloadedBy.${uid}`]: true
                    });

                    // SCALE: Update Daily Stats instead of Global
                    transaction.set(dailyStatsRef, {
                        totalDownloads: FieldValue.increment(1),
                        date: today
                    }, { merge: true });

                }

                // GENERATE SIGNED URL
                const filePath = projectDoc.data().filePath;

                if (!filePath) {
                    throw new HttpsError("not-found", "File path not found for this project.");
                }

                const bucket = admin.storage().bucket();
                const file = bucket.file(filePath);

                const [signedUrl] = await file.getSignedUrl({
                    action: "read",
                    expires: Date.now() + 1000 * 60 * 5 // 5 minutes
                });

                return {
                    success: true,
                    incremented: shouldIncrement,
                    projectTitle: projectDoc.data().title,
                    url: signedUrl // Return signed URL
                };
            });

            if (result.incremented) {
                await statsRef.set({
                    totalDownloads: FieldValue.increment(1)
                }, { merge: true });
            }

            return result;

        } catch (error) {
            console.error("Transaction failure:", error.message || "Unknown error");
            if (error instanceof HttpsError) {
                throw error; // Re-throw HttpsErrors as is
            }
            throw new HttpsError("internal", "Transaction failed: " + error.message);
        }
    });

exports.incrementView = onCall(
    {
        enforceAppCheck: true,
        region: "us-central1"
    },
    async (request) => {
        // 1. Authentication Check
        if (!request.auth) {
            throw new HttpsError(
                "unauthenticated",
                "The function must be called while authenticated."
            );
        }

        const uid = request.auth.uid;
        const projectId = request.data.projectId;

        if (!projectId) {
            throw new HttpsError(
                "invalid-argument",
                "The function must be called with one argument 'projectId'."
            );
        }

        const projectRef = db.collection("projects").doc(projectId);
        const userRef = db.collection("users").doc(uid);
        const viewRecordRef = userRef.collection("views").doc(projectId);

        // 2. Admin Check (Bypass Analytics)
        const userSnap = await userRef.get();
        if (userSnap.exists && userSnap.data().role === "admin") {
            return { success: true, incremented: false, message: "Admin view ignored" };
        }

        try {
            const result = await db.runTransaction(async (transaction) => {
                // A. Check if project exists
                const projectDoc = await transaction.get(projectRef);
                if (!projectDoc.exists) {
                    throw new HttpsError("not-found", "Project not found");
                }

                // B. Check if already viewed
                const viewDoc = await transaction.get(viewRecordRef);
                if (viewDoc.exists) {
                    return { message: "Already viewed", incremented: false };
                }

                // C. Writes
                transaction.update(projectRef, {
                    views: FieldValue.increment(1)
                });

                transaction.set(viewRecordRef, {
                    projectId: projectId,
                    viewedAt: FieldValue.serverTimestamp(),
                    title: projectDoc.data().title || "Untitled"
                });

                // SCALE: Update Daily Stats for Lifetime View Tracking
                const today = new Date().toISOString().split("T")[0];
                const dailyStatsRef = db.collection("stats").doc("views").collection("daily").doc(today);

                transaction.set(dailyStatsRef, {
                    totalViews: FieldValue.increment(1),
                    date: today
                }, { merge: true });

                // D. Update Global Stats atomically
                transaction.set(statsRef, {
                    totalViews: FieldValue.increment(1)
                }, { merge: true });

                return { success: true, incremented: true };
            });

            return result;
        } catch (error) {
            console.error("View Transaction failure:", error.message || "Unknown error");
            if (error instanceof HttpsError) {
                throw error;
            }
            throw new HttpsError("internal", "Transaction failed: " + error.message);
        }
    });

exports.deleteProject = onCall(
    {
        enforceAppCheck: true,
        region: "us-central1"
    },
    async (request) => {
        // 1. Auth & Admin Check
        if (!request.auth) {
            throw new HttpsError("unauthenticated", "User must be logged in.");
        }

        const uid = request.auth.uid;
        const userSnap = await db.collection("users").doc(uid).get();
        if (!userSnap.exists || userSnap.data().role !== "admin") {
            throw new HttpsError("permission-denied", "Only admins can delete projects.");
        }

        const projectId = request.data.projectId;
        if (!projectId) {
            throw new HttpsError("invalid-argument", "Project ID is required.");
        }

        const projectRef = db.collection("projects").doc(projectId);

        try {
            // 2. Fetch Project Data for File Paths
            const projectDoc = await projectRef.get();
            if (!projectDoc.exists) {
                throw new HttpsError("not-found", "Project not found.");
            }

            const projectData = projectDoc.data();
            const bucket = admin.storage().bucket();

            // 3. Delete ZIP File
            if (projectData.filePath) {
                try {
                    await bucket.file(projectData.filePath).delete();
                    // console.log(`Deleted ZIP: ${projectData.filePath}`);
                } catch (err) {
                    console.warn(`Failed to delete ZIP:`, err.message);
                }
            }

            // 4. Delete Screenshots
            if (projectData.screenshotPaths && Array.isArray(projectData.screenshotPaths)) {
                await Promise.all(projectData.screenshotPaths.map(async (path) => {
                    try {
                        await bucket.file(path).delete();
                        // console.log(`Deleted Screenshot: ${path}`);
                    } catch (err) {
                        console.warn(`Failed to delete screenshot:`, err.message);
                    }
                }));
            }

            // 5. Delete Firestore Document
            await projectRef.delete();

            return { success: true, message: "Project and files deleted successfully." };

        } catch (error) {
            console.error("Delete Project Error:", error.message || "Unknown error");
            if (error instanceof HttpsError) {
                throw error;
            }
            throw new HttpsError("internal", "Failed to delete project: " + error.message);
        }
    });

exports.listUnverifiedUsers = onCall(
    {
        enforceAppCheck: true,
        region: "us-central1"
    },
    async (request) => {
        // 1. Mandatory Auth Check
        if (!request.auth) {
            throw new HttpsError("unauthenticated", "Authentication required.");
        }

        // 2. Mandatory Admin Role Check (Firestore based)
        const callerUid = request.auth.uid;
        const callerSnap = await db.collection("users").doc(callerUid).get();
        if (!callerSnap.exists || callerSnap.data().role !== "admin") {
            throw new HttpsError("permission-denied", "Only admins can access this data.");
        }

        try {
            // 3. Fetch up to 1000 users (Standard Firebase Auth limit per request)
            const listUsersResult = await admin.auth().listUsers(1000);

            // 4. Filter for unverified emails
            const unverifiedUsers = listUsersResult.users
                .filter(user => !user.emailVerified)
                .map(user => ({
                    uid: user.uid,
                    email: user.email,
                    creationTime: user.metadata.creationTime
                }));

            // 5. Return sanitized data
            return {
                totalUnverified: unverifiedUsers.length,
                users: unverifiedUsers
            };

        } catch (error) {
            console.error("List Unverified Users Error:", error);
            throw new HttpsError("internal", "Failed to fetch user list: " + error.message);
        }
    }
);

// ... End of Functions ...
