const { onDocumentCreated, onDocumentDeleted, onDocumentUpdated } = require("firebase-functions/v2/firestore");
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { onObjectFinalized } = require("firebase-functions/v2/storage");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const admin = require("firebase-admin");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { Resend } = require("resend");
const { defineSecret } = require("firebase-functions/params");
const sharp = require("sharp");
const path = require("path");
const os = require("os");
const fs = require("fs");

admin.initializeApp();
const db = getFirestore();

// --- CONFIGURATION ---
const APP_URL = process.env.APP_URL || "https://projectbro.online";
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "projectbro.web@gmail.com";
const emailApiKey = defineSecret("EMAIL_API_KEY");

/**
 * Helper to send email via Resend
 * Production-ready using Secret Manager
 */
async function sendEmail({ to, subject, html }) {
    // Correctly use Secret Manager value
    const resendClient = new Resend(emailApiKey.value());

    try {
        const { data, error } = await resendClient.emails.send({
            from: "ProjectBro <notifications@projectbro.online>",
            to: [to],
            subject,
            html,
        });

        if (error) {
            console.error("Resend Error:", error);
            return { success: false, error };
        }
        return { success: true, data };
    } catch (err) {
        console.error("Email Sending Failure:", err);
        return { success: false, error: err.message };
    }
}


/**
 * Helper: Verify Admin Access (Robust)
 * 1. Checks Custom Claims (Fastest)
 * 2. Fallback: Checks Firestore User Doc
 * 3. Auto-syncs claims if missing but valid in Firestore
 */
async function verifyAdmin(request) {
    if (!request.auth) {
        throw new HttpsError("unauthenticated", "User must be logged in.");
    }

    // 1. Fast Path: Check Custom Claims
    if (request.auth.token.admin === true) {
        return true;
    }

    // 2. Slow Path: Fallback to Firestore (Sync if needed)
    const uid = request.auth.uid;
    const userSnap = await db.collection("users").doc(uid).get();

    if (!userSnap.exists) {
        throw new HttpsError("permission-denied", "User profile not found.");
    }

    const userData = userSnap.data();
    if (userData.role === "admin") {
        // Auto-fix the missing claim for next time
        await admin.auth().setCustomUserClaims(uid, { admin: true });
        console.log(`Auto-synced 'admin' claim for user: ${uid}`);
        return true;
    }

    throw new HttpsError("permission-denied", "Admin access required.");
}


/**
 * Base Email Template
 */
const getBaseTemplate = (content, ctaLink, ctaText) => `
<!DOCTYPE html>
<html>
<head>
    <style>
        body { font-family: 'Inter', system-ui, sans-serif; background-color: #0a0a0a; color: #ffffff; margin: 0; padding: 0; }
        .container { max-width: 600px; margin: 40px auto; background-color: #131313; border: 1px solid #262626; border-radius: 24px; overflow: hidden; }
        .header { padding: 40px; text-align: center; background: linear-gradient(to bottom, #1a1033, #131313); }
        .content { padding: 40px; line-height: 1.6; color: #a1a1aa; }
        .footer { padding: 20px; text-align: center; color: #52525b; font-size: 12px; border-top: 1px solid #262626; }
        .button { display: inline-block; padding: 12px 24px; background: #8b5cf6; color: #ffffff; text-decoration: none; border-radius: 12px; font-weight: bold; margin-top: 20px; }
        h1 { color: #ffffff; margin-bottom: 24px; }
        .highlight { color: #8b5cf6; font-weight: bold; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <img src="https://projectbro.online/ProjectBroLogo.png" alt="ProjectBro Logo" width="150" style="margin-bottom: 20px;">
        </div>
        <div class="content">
            ${content}
            ${ctaLink ? `<a href="${ctaLink}" class="button">${ctaText}</a>` : ""}
        </div>
        <div class="footer">
            &copy; ${new Date().getFullYear()} ProjectBro. All rights reserved.
        </div>
    </div>
</body>
</html>
`;

// --- EMAIL TRIGGERS ---

// 1. On New Project Submission (Notify Admin)
exports.onSubmissionCreated = onDocumentCreated(
    {
        document: "projectSubmissions/{submissionId}",
        region: "us-central1",
        secrets: [emailApiKey],
    },
    async (event) => {
        const snap = event.data;
        if (!snap) return;
        const data = snap.data();

        const html = getBaseTemplate(`
            <h1>New Project Submission! 🚀</h1>
            <p>A new project has been submitted and is awaiting review.</p>
            <p><span class="highlight">Project:</span> ${data.title}</p>
            <p><span class="highlight">Author:</span> ${data.submittedByName} (${data.submittedByEmail})</p>
            <p><span class="highlight">GitHub:</span> <a href="${data.githubUrl}" style="color: #8b5cf6;">${data.githubUrl}</a></p>
            <p><span class="highlight">Time:</span> ${new Date().toLocaleString()}</p>
        `, `${APP_URL}/admin/submissions/${snap.id}`, "Review Project");

        await sendEmail({
            to: ADMIN_EMAIL,
            subject: `New Project Submission – ${data.title}`,
            html
        });
    }
);

// 2. On Status Update (Approve / Reject / Publish)
exports.onSubmissionUpdated = onDocumentUpdated(
    {
        document: "projectSubmissions/{submissionId}",
        region: "us-central1",
        secrets: [emailApiKey],
    },
    async (event) => {
        const before = event.data.before.data();
        const after = event.data.after.data();

        // 🟢 TRIGGER: pendng -> approved
        if (before.status === "pending" && after.status === "approved") {
            const html = getBaseTemplate(`
                <h1>Congratulations! 🎉</h1>
                <p>Your project <span class="highlight">${after.title}</span> has been approved by the ProjectBro team.</p>
                <p>It will soon be reviewed for final publication to the public gallery. This usually takes 24-48 hours.</p>
            `, `${APP_URL}/dashboard/submissions/${event.params.submissionId}`, "View Submission Status");

            await sendEmail({
                to: after.submittedByEmail,
                subject: "Your Project Has Been Approved!",
                html
            });
        }

        // 🔴 TRIGGER: -> rejected
        if (before.status !== "rejected" && after.status === "rejected") {
            const html = getBaseTemplate(`
                <h1>Project Review Update</h1>
                <p>We've reviewed your project <span class="highlight">${after.title}</span>.</p>
                <p>Unfortunately, it has been rejected for the following reason:</p>
                <p style="background: #1a1a1a; padding: 15px; border-radius: 8px; color: #ef4444; border: 1px solid #450a0a;">
                    ${after.rejectionReason || "No specific reason provided."}
                </p>
                <p>You can update your submission and we'll be happy to review it again.</p>
            `, `${APP_URL}/dashboard/submissions/${event.params.submissionId}`, "Update Submission");

            await sendEmail({
                to: after.submittedByEmail,
                subject: "Update on your Project Submission",
                html
            });
        }

        // 🟣 TRIGGER: Published (status is approved AND isPublished changed false -> true)
        if (after.status === "approved" && !before.isPublished && after.isPublished) {
            const html = getBaseTemplate(`
                <h1>Your Project is Now Live! 🌎</h1>
                <p>Great news! Your project <span class="highlight">${after.title}</span> is now published and visible to everyone on ProjectBro.</p>
                <p>Check it out on the public gallery and share it with your network!</p>
            `, `${APP_URL}/project/${event.params.submissionId}`, "View Live Project");

            await sendEmail({
                to: after.submittedByEmail,
                subject: "Your Project is Now Live on ProjectBro!",
                html
            });
        }
    }
);

// --- STORAGE TRIGGERS ---

/**
 * 🖼️ Image Optimization Trigger
 * Automatically converts screenshots to WebP and resizes to max 1920px width.
 * Reduces storage and bandwidth costs significantly.
 */
exports.onScreenshotUploaded = onObjectFinalized(
    {
        region: "us-central1",
    },
    async (event) => {
        const object = event.data;
        const filePath = object.name; // Use 'name' for the full path
        const contentType = object.contentType;

        // Exit if this is not a screenshot or if it's already processed
        if (!filePath.startsWith("project-screenshots/") || !contentType.startsWith("image/") || object.metadata?.processed === "true") {
            // console.log("Skipping optimization: Not a screenshot or already processed.");
            return;
        }

        const bucket = admin.storage().bucket(object.bucket);
        const fileName = path.basename(filePath);
        const tempFilePath = path.join(os.tmpdir(), fileName);
        const outputFileName = fileName.split(".")[0] + ".webp";
        const tempOutputPath = path.join(os.tmpdir(), outputFileName);

        try {
            // 1. Download file from bucket
            await bucket.file(filePath).download({ destination: tempFilePath });
            // console.log("Image downloaded locally to", tempFilePath);

            // 2. Optimize image using sharp
            await sharp(tempFilePath)
                .resize({ width: 1920, withoutEnlargement: true })
                .webp({ quality: 80 })
                .toFile(tempOutputPath);
            // console.log("Image optimized and saved to", tempOutputPath);

            // 3. Upload optimized image back to the same path (or slightly modified)
            await bucket.upload(tempOutputPath, {
                destination: filePath,
                contentType: "image/webp",
                metadata: {
                    metadata: {
                        processed: "true",
                        originalName: fileName
                    }
                }
            });
            // console.log("Optimized image uploaded back to storage.");

        } catch (error) {
            console.error("Error during image optimization:", error);
        } finally {
            // 4. Cleanup temp files
            if (fs.existsSync(tempFilePath)) fs.unlinkSync(tempFilePath);
            if (fs.existsSync(tempOutputPath)) fs.unlinkSync(tempOutputPath);
        }
    }
);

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
        const userId = event.params.userId;
        const userData = event.data.data();

        // --- 🔐 Security Sync: Assign Custom Claims based on Role ---
        if (userData && userData.role === 'admin') {
            await admin.auth().setCustomUserClaims(userId, { admin: true });
        } else {
            // Explicitly clear for others
            await admin.auth().setCustomUserClaims(userId, { admin: false });
        }

        if (userData && userData.role === 'user') {
            try {
                await statsRef.set({
                    totalUsers: FieldValue.increment(1)
                }, { merge: true });
            } catch (error) {
                console.error("Error updating user stats:", error);
            }
        }
    });

exports.onUserUpdated = onDocumentUpdated(
    {
        document: "users/{userId}",
        region: "us-central1",
    },
    async (event) => {
        const userId = event.params.userId;
        const before = event.data.before.data();
        const after = event.data.after.data();

        // --- 🔐 Security Sync: Update Custom Claims if role changes ---
        if (before.role !== after.role) {
            const isAdmin = after.role === 'admin';
            await admin.auth().setCustomUserClaims(userId, { admin: isAdmin });
            console.log(`Custom Claim 'admin' sync: ${isAdmin} for ${userId}`);
        }
    }
);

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

        // 3. Admin Check (Robust Fallback)
        let isAdmin = request.auth.token.admin === true;
        if (!isAdmin) {
            const userSnap = await db.collection("users").doc(uid).get();
            if (userSnap.exists && userSnap.data().role === "admin") {
                isAdmin = true;
                // Background sync for next time
                admin.auth().setCustomUserClaims(uid, { admin: true }).catch(console.error);
                console.log(`Synced admin claim during secureDownload for ${uid}`);
            }
        }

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
            const data = projectDoc.data();
            let filePath = data.zipPath || data.filePath;

            // --- LEGACY FALLBACK for Admin ---
            if (!filePath && (data.zipUrl || data.zipURL || data.fileURL)) {
                const rawUrl = data.zipUrl || data.zipURL || data.fileURL;
                try {
                    const decodedUrl = decodeURIComponent(rawUrl);
                    const pathMatch = decodedUrl.match(/\/o\/(.+?)\?/);
                    if (pathMatch && pathMatch[1]) filePath = pathMatch[1];
                } catch (e) {
                    console.error("Admin Legacy Path Extraction Failed:", e);
                }
            }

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
                const data = projectDoc.data();
                let filePath = data.zipPath || data.filePath;

                // --- LEGACY FALLBACK: Extract path from URL ---
                if (!filePath && (data.zipUrl || data.zipURL || data.fileURL)) {
                    const rawUrl = data.zipUrl || data.zipURL || data.fileURL;
                    try {
                        // Firebase Storage URLs follow the pattern: 
                        // https://firebasestorage.googleapis.com/v0/b/{bucket}/o/{path}?alt=media&token={token}
                        const decodedUrl = decodeURIComponent(rawUrl);
                        const pathMatch = decodedUrl.match(/\/o\/(.+?)\?/);
                        if (pathMatch && pathMatch[1]) {
                            filePath = pathMatch[1];
                            // console.log(`Extracted legacy path: ${filePath}`);
                        }
                    } catch (e) {
                        console.error("Legacy Path Extraction Failed:", e);
                    }
                }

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

        // 2. Admin Check (Robust Fallback)
        let isAdmin = request.auth.token.admin === true;
        if (!isAdmin) {
            const userSnap = await db.collection("users").doc(uid).get();
            if (userSnap.exists && userSnap.data().role === "admin") {
                isAdmin = true;
                // Background sync
                admin.auth().setCustomUserClaims(uid, { admin: true }).catch(console.error);
            }
        }

        if (isAdmin) {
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
        // 1. Auth & Admin Check (Robust)
        await verifyAdmin(request);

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

            // 3. Delete Project Folders (Robust approach)
            // This will delete everything in project-files/{id}/ and project-screenshots/{id}/
            const folders = [
                `project-files/${projectId}/`,
                `project-screenshots/${projectId}/`
            ];

            await Promise.all(folders.map(async (prefix) => {
                try {
                    await bucket.deleteFiles({ prefix });
                    // console.log(`Deleted folder prefix: ${prefix}`);
                } catch (err) {
                    console.warn(`Failed to delete folder prefix ${prefix}:`, err.message);
                }
            }));

            // 4. Legacy Individual File Deletion (Fallback for flat structure)
            if (projectData.filePath && !projectData.filePath.includes(`/${projectId}/`)) {
                try {
                    await bucket.file(projectData.filePath).delete();
                } catch (err) {
                    console.warn(`Failed to delete legacy ZIP:`, err.message);
                }
            }

            if (projectData.screenshotPaths && Array.isArray(projectData.screenshotPaths)) {
                await Promise.all(projectData.screenshotPaths.map(async (path) => {
                    if (path && !path.includes(`/${projectId}/`)) {
                        try {
                            await bucket.file(path).delete();
                        } catch (err) {
                            console.warn(`Failed to delete legacy screenshot:`, err.message);
                        }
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
        // 2. Mandatory Admin Role Check (Robust)
        await verifyAdmin(request);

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

exports.deleteSubmissionFiles = onCall(
    {
        enforceAppCheck: true,
        region: "us-central1"
    },
    async (request) => {
        // 🔐 Admin Check (Robust)
        await verifyAdmin(request);

        const submissionId = request.data.submissionId;
        if (!submissionId) {
            throw new HttpsError("invalid-argument", "Submission ID is required.");
        }

        try {
            const bucket = admin.storage().bucket();
            const folders = [
                `project-files/${submissionId}/`,
                `project-screenshots/${submissionId}/`
            ];

            await Promise.all(folders.map(async (prefix) => {
                try {
                    await bucket.deleteFiles({ prefix });
                } catch (err) {
                    console.warn(`Failed to delete folder prefix ${prefix}:`, err.message);
                }
            }));

            return { success: true, message: "Submission files deleted successfully." };
        } catch (error) {
            console.error("Delete Submission Files Error:", error);
            throw new HttpsError("internal", "Failed to delete files: " + error.message);
        }
    }
);

exports.rejectSubmission = onCall(
    {
        enforceAppCheck: true,
        region: "us-central1"
    },
    async (request) => {
        // 1. Auth & Admin Check (Robust)
        await verifyAdmin(request);

        const { submissionId, rejectionReason } = request.data;
        if (!submissionId || !rejectionReason) {
            throw new HttpsError("invalid-argument", "Submission ID and rejection reason are required.");
        }

        try {
            // 2. Fetch Submission and Verify Status
            const submissionRef = db.collection("projectSubmissions").doc(submissionId);
            const submissionSnap = await submissionRef.get();

            if (!submissionSnap.exists) {
                throw new HttpsError("not-found", "Submission not found.");
            }

            const submissionData = submissionSnap.data();

            // 🔐 CRITICAL SAFETY CHECK: Only pending can be rejected
            if (submissionData.status !== "pending") {
                throw new HttpsError(
                    "failed-precondition",
                    `Cannot reject a submission with status: ${submissionData.status}. Only "pending" submissions can be rejected.`
                );
            }

            // 3. Delete Storage Folders
            const bucket = admin.storage().bucket();
            const folders = [
                `project-files/${submissionId}/`,
                `project-screenshots/${submissionId}/`
            ];

            await Promise.all(folders.map(async (prefix) => {
                try {
                    await bucket.deleteFiles({ prefix });
                } catch (err) {
                    console.warn(`Folder deletion warning for ${prefix}:`, err.message);
                }
            }));

            // 4. Update Firestore Document
            await submissionRef.update({
                status: "rejected",
                rejectionReason: rejectionReason.trim(),
                rejectedAt: admin.firestore.FieldValue.serverTimestamp(),
                updatedAt: admin.firestore.FieldValue.serverTimestamp(),
                filesDeleted: true // Flag for visibility
            });

            return { success: true, message: "Submission rejected and files deleted successfully." };
        } catch (error) {
            console.error("Reject Submission Error:", error);
            throw new HttpsError("internal", "Failed to reject submission: " + error.message);
        }
    }
);

exports.publishProject = onCall(
    {
        enforceAppCheck: true,
        region: "us-central1"
    },
    async (request) => {
        // 1. Auth & Admin Check (Robust)
        await verifyAdmin(request);

        const { submissionId, projectData } = request.data;
        if (!submissionId || !projectData) {
            throw new HttpsError("invalid-argument", "Submission ID and project data are required.");
        }

        const submissionRef = db.collection("projectSubmissions").doc(submissionId);
        const projectRef = db.collection("projects").doc(submissionId); // Use same ID for consistency

        try {
            await db.runTransaction(async (transaction) => {
                const submissionSnap = await transaction.get(submissionRef);

                if (!submissionSnap.exists) {
                    throw new HttpsError("not-found", "Submission not found.");
                }

                const submission = submissionSnap.data();

                // 🔐 Safety Check: Only approved can be published
                if (submission.status !== "approved") {
                    throw new HttpsError(
                        "failed-precondition",
                        `Cannot publish submission with status: ${submission.status}. Only "approved" submissions can be published.`
                    );
                }

                // 🔐 Idempotency Check: Already published?
                if (submission.isPublished === true) {
                    throw new HttpsError("already-exists", "This project is already published.");
                }

                // 1. Create Project Document
                transaction.set(projectRef, {
                    ...projectData,
                    createdAt: admin.firestore.FieldValue.serverTimestamp(),
                    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
                    isPublished: true,
                    submissionId: submissionId
                });

                // 2. Update Submission Status
                transaction.update(submissionRef, {
                    status: "published",
                    isPublished: true,
                    projectId: submissionId,
                    publishedAt: admin.firestore.FieldValue.serverTimestamp(),
                    updatedAt: admin.firestore.FieldValue.serverTimestamp()
                });
            });

            return { success: true, message: "Project published atomically." };
        } catch (error) {
            console.error("Publish Project Error:", error);
            if (error instanceof HttpsError) throw error;
            throw new HttpsError("internal", "Failed to publish project: " + error.message);
        }
    }
);

/**
 * 🧹 Maintenance: Orphan File Cleanup
 * Runs weekly to delete storage folders without Firestore documents.
 * 24-hour grace period to avoid race conditions during uploads.
 */
exports.cleanupOrphanFiles = onSchedule(
    {
        schedule: "every sunday 00:00",
        region: "us-central1"
    },
    async (event) => {
        const bucket = admin.storage().bucket();
        const prefixes = ["project-files/", "project-screenshots/"];
        const now = Date.now();
        const twentyFourHoursAgo = now - 24 * 60 * 60 * 1000;

        let totalOrphanBytes = 0;
        let totalOrphanFiles = 0;

        for (const prefix of prefixes) {
            // List top-level "folders" (prefixes)
            const [, , apiResponse] = await bucket.getFiles({
                prefix: prefix,
                delimiter: "/"
            });

            const folderPrefixes = apiResponse.prefixes || [];

            for (const fullPrefix of folderPrefixes) {
                // fullPrefix like "project-files/submissionId/"
                const submissionId = fullPrefix.split("/")[1];
                if (!submissionId) continue;

                // Check Firestore for owner document
                const subSnap = await db.collection("projectSubmissions").doc(submissionId).get();
                const projSnap = await db.collection("projects").doc(submissionId).get();

                if (!subSnap.exists && !projSnap.exists) {
                    // Potential orphan. Verify age of files in this prefix.
                    const [files] = await bucket.getFiles({ prefix: fullPrefix });

                    // If empty or all files are older than 24h, delete.
                    const isOldEnough = files.length === 0 || files.every(f => {
                        return new Date(f.metadata.timeCreated).getTime() < twentyFourHoursAgo;
                    });

                    if (isOldEnough) {
                        // Calculate metrics before deletion
                        files.forEach(f => {
                            totalOrphanBytes += parseInt(f.metadata.size || 0);
                            totalOrphanFiles++;
                        });

                        console.log(`Deleting orphan storage folder: ${fullPrefix}`);
                        await bucket.deleteFiles({ prefix: fullPrefix });
                    }
                }
            }
        }

        // --- 📊 Storage Insights Logging ---
        console.info("Storage Cleanup Summary:", {
            totalOrphanFiles,
            totalOrphanMB: (totalOrphanBytes / (1024 * 1024)).toFixed(2),
            timestamp: new Date().toISOString()
        });
    }
);

/**
 * 🔒 Abuse Protection: Secure Project Submission
 * Replaces direct frontend writes to enforce rate limiting (3/hr).
 */
exports.submitProject = onCall(
    {
        enforceAppCheck: true,
        region: "us-central1"
    },
    async (request) => {
        if (!request.auth) {
            throw new HttpsError("unauthenticated", "Login required.");
        }

        const uid = request.auth.uid;
        const { submissionId, submissionData } = request.data;

        if (!submissionId || !submissionData) {
            throw new HttpsError("invalid-argument", "Submission ID and data are required.");
        }

        const userRef = db.collection("users").doc(uid);
        const rateLimitRef = userRef.collection("rateLimits").doc("submissions");
        const submissionRef = db.collection("projectSubmissions").doc(submissionId);

        try {
            await db.runTransaction(async (transaction) => {
                const now = Date.now();
                const oneHourAgo = now - 3600000; // 1 hour

                const rateLimitSnap = await transaction.get(rateLimitRef);
                let timestamps = [];

                if (rateLimitSnap.exists) {
                    timestamps = (rateLimitSnap.data().timestamps || []).filter(t => t > oneHourAgo);
                }

                // Enforce limit: 3 per hour
                if (timestamps.length >= 3) {
                    throw new HttpsError("resource-exhausted", "Too many submissions. Please wait an hour.");
                }

                // 🔐 Idempotency Check
                const existingSnap = await transaction.get(submissionRef);
                if (existingSnap.exists) {
                    throw new HttpsError("already-exists", "Submission already processed.");
                }

                // 1. Update Rate Limit
                timestamps.push(now);
                transaction.set(rateLimitRef, { timestamps }, { merge: true });

                // 2. Create Submission Document
                transaction.set(submissionRef, {
                    ...submissionData,
                    submittedBy: uid, // Force correct UID
                    createdAt: admin.firestore.FieldValue.serverTimestamp(),
                    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
                    status: "pending"
                });
            });

            return { success: true, submissionId };
        } catch (error) {
            console.error("Submit Project Error:", error);
            if (error instanceof HttpsError) throw error;
            throw new HttpsError("internal", "Submission failed: " + error.message);
        }
    }
);

// ... End of Functions ...
