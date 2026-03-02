const { onDocumentCreated, onDocumentDeleted, onDocumentUpdated } = require("firebase-functions/v2/firestore");
const { onCall, onRequest, HttpsError } = require("firebase-functions/v2/https");
const { onObjectFinalized } = require("firebase-functions/v2/storage");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const admin = require("firebase-admin");
const { getFirestore, FieldValue, writeBatch, getDocs, collection } = require("firebase-admin/firestore");
const { Resend } = require("resend");
const { defineSecret } = require("firebase-functions/params");
const sharp = require("sharp");
const path = require("path");
const os = require("os");
const fs = require("fs");
const cors = require("cors");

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
 */
async function verifyAdmin(request) {
    if (!request.auth) {
        throw new HttpsError("unauthenticated", "User must be logged in.");
    }

    const uid = request.auth.uid;
    const userSnap = await db.collection("users").doc(uid).get();

    if (!userSnap.exists) {
        throw new HttpsError("permission-denied", "User profile not found.");
    }

    if (userSnap.data().role !== "admin") {
        throw new HttpsError("permission-denied", "Admin access required.");
    }

    return true;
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

exports.onSubmissionUpdated = onDocumentUpdated(
    {
        document: "projectSubmissions/{submissionId}",
        region: "us-central1",
        secrets: [emailApiKey],
    },
    async (event) => {
        const before = event.data.before.data();
        const after = event.data.after.data();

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

        if (before.status === "approved" && after.status === "published") {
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

exports.onScreenshotUploaded = onObjectFinalized(
    { region: "us-central1" },
    async (event) => {
        const object = event.data;
        const filePath = object.name;
        const contentType = object.contentType;

        if (!filePath.startsWith("project-screenshots/") || !contentType.startsWith("image/") || object.metadata?.processed === "true") {
            return;
        }

        const bucket = admin.storage().bucket(object.bucket);
        const fileName = path.basename(filePath);
        const tempFilePath = path.join(os.tmpdir(), fileName);
        const outputFileName = fileName.split(".")[0] + ".webp";
        const tempOutputPath = path.join(os.tmpdir(), outputFileName);

        try {
            await bucket.file(filePath).download({ destination: tempFilePath });
            await sharp(tempFilePath)
                .resize({ width: 1920, withoutEnlargement: true })
                .webp({ quality: 80 })
                .toFile(tempOutputPath);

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
        } catch (error) {
            console.error("Error during image optimization:", error);
        } finally {
            if (fs.existsSync(tempFilePath)) fs.unlinkSync(tempFilePath);
            if (fs.existsSync(tempOutputPath)) fs.unlinkSync(tempOutputPath);
        }
    }
);

// --- CALLABLE FUNCTIONS ---


exports.trackProjectInteraction = onCall({ 
    region: "us-central1", 
    enforceAppCheck: false
}, async (request) => {
    if (!request.auth) throw new HttpsError("unauthenticated", "Login required.");
    
    const { projectId, type } = request.data;
    const userId = request.auth.uid;
    
    if (!projectId || !type) throw new HttpsError("invalid-argument", "Missing projectId or type");
    if (!['githubClick', 'download'].includes(type)) throw new HttpsError("invalid-argument", "Invalid type. Must be 'githubClick' or 'download'");
    
    const projectRef = db.collection("projects").doc(projectId);
    const globalStatsRef = db.collection("stats").doc("global");
    
    try {
        if (type === "githubClick") {
            const clickUserRef = projectRef.collection("githubClickUsers").doc(userId);
            const clickUserSnap = await clickUserRef.get();
            
            if (clickUserSnap.exists) {
                return { alreadyCounted: true };
            }
            
            await clickUserRef.set({
                clickedAt: FieldValue.serverTimestamp()
            });
            
            await projectRef.update({
                githubClicks: FieldValue.increment(1)
            });
            
            await globalStatsRef.update({
                totalDownloads: FieldValue.increment(1)
            });
            
            return { success: true };
        }
        
        if (type === "download") {
            await projectRef.update({
                downloadCount: FieldValue.increment(1)
            });
            
            return { success: true };
        }
    } catch (error) {
        console.error("trackProjectInteraction Error:", error);
        if (error instanceof HttpsError) throw error;
        throw new HttpsError("internal", error.message);
    }
});

exports.deleteProject = onCall(
    { region: "us-central1", enforceAppCheck: false },
    async (request) => {
        await verifyAdmin(request);
        const projectId = request.data.projectId;
        if (!projectId) throw new HttpsError("invalid-argument", "Missing projectId");

        const projectRef = db.collection("projects").doc(projectId);
        try {
            const projectDoc = await projectRef.get();
            if (!projectDoc.exists) throw new HttpsError("not-found", "Not found");
            
            const bucket = admin.storage().bucket();
            const projectData = projectDoc.data();
            
            // Delete screenshots using stored paths
            const screenshotPaths = projectData.screenshotPaths || [];
            console.log(`Deleting ${screenshotPaths.length} screenshots for project ${projectId}`);
            
            if (screenshotPaths.length > 0) {
                const deleteResults = await Promise.allSettled(screenshotPaths.map(async (path) => {
                    try {
                        await bucket.file(path).delete();
                        console.log(`Deleted screenshot: ${path}`);
                        return { success: true, path };
                    } catch (err) {
                        console.error(`Failed to delete screenshot: ${path}`, err.message);
                        return { success: false, path, error: err.message };
                    }
                }));
                
                const successCount = deleteResults.filter(r => r.status === 'fulfilled' && r.value.success).length;
                console.log(`Successfully deleted ${successCount}/${screenshotPaths.length} screenshots`);
            }
            
            await projectRef.delete();
            console.log(`Project ${projectId} deleted from Firestore`);
            return { success: true };
        } catch (error) {
            console.error(`Error deleting project ${projectId}:`, error);
            throw new HttpsError("internal", error.message);
        }
    }
);

exports.resetAllAnalytics = onCall({ region: "us-central1" }, async (request) => {
    await verifyAdmin(request);
    const batch = writeBatch(db);
    const projectsSnap = await getDocs(collection(db, "projects"));
    projectsSnap.forEach(docSnap => {
        batch.update(docSnap.ref, {
            githubClicks: 0,
            views: 0,
            downloadCount: 0
        });
    });
    const globalRef = db.collection("stats").doc("global");
    batch.set(globalRef, {
        totalViews: 0,
        totalGithubClicks: 0,
        totalDownloads: 0
    }, { merge: true });
    await batch.commit();
    return { success: true };
});

exports.listUnverifiedUsers = onCall(
    { region: "us-central1", enforceAppCheck: false },
    async (request) => {
        await verifyAdmin(request);
        try {
            const listUsersResult = await admin.auth().listUsers(1000);
            const users = listUsersResult.users.filter(u => !u.emailVerified).map(u => ({ uid: u.uid, email: u.email, creationTime: u.metadata.creationTime }));
            return { totalUnverified: users.length, users };
        } catch (error) {
            throw new HttpsError("internal", error.message);
        }
    }
);

exports.rejectSubmission = onCall(
    { region: "us-central1", enforceAppCheck: false },
    async (request) => {
        await verifyAdmin(request);
        const { submissionId, rejectionReason } = request.data;
        const subRef = db.collection("projectSubmissions").doc(submissionId);
        const snap = await subRef.get();
        if (!snap.exists) throw new HttpsError("not-found", "Not found");
        if (snap.data().status !== "pending") throw new HttpsError("failed-precondition", "Not pending");

        await admin.storage().bucket().deleteFiles({ prefix: `project-files/${submissionId}/` });
        await admin.storage().bucket().deleteFiles({ prefix: `project-screenshots/${submissionId}/` });
        await subRef.update({
            status: "rejected", rejectionReason: rejectionReason.trim(),
            rejectedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(), filesDeleted: true
        });
        return { success: true };
    }
);

exports.publishProject = onCall(
    { region: "us-central1", enforceAppCheck: false },
    async (request) => {
        await verifyAdmin(request);
        const { submissionId } = request.data;
        const subRef = db.collection("projectSubmissions").doc(submissionId);
        const snap = await subRef.get();
        if (!snap.exists) throw new HttpsError("not-found", "Not found");
        if (snap.data().status !== "approved") throw new HttpsError("failed-precondition", "Must be approved first");

        await subRef.update({ 
            status: "published",
            isPublished: true, 
            publishedAt: FieldValue.serverTimestamp(), 
            updatedAt: FieldValue.serverTimestamp() 
        });
        return { success: true };
    }
);

exports.submitProject = onCall(
    { region: "us-central1", enforceAppCheck: false },
    async (request) => {
        if (!request.auth) throw new HttpsError("unauthenticated", "Login required.");
        const { submissionId, submissionData } = request.data;
        const uid = request.auth.uid;
        const limitRef = db.collection("users").doc(uid).collection("rateLimits").doc("submissions");
        const subRef = db.collection("projectSubmissions").doc(submissionId);

        try {
            await db.runTransaction(async (transaction) => {
                const now = Date.now();
                const snap = await transaction.get(limitRef);
                const timestamps = (snap.exists ? (snap.data().timestamps || []) : []).filter(t => t > now - 3600000);
                if (timestamps.length >= 3) throw new HttpsError("resource-exhausted", "Too many submissions (3/hr)");

                const existing = await transaction.get(subRef);
                if (existing.exists) throw new HttpsError("already-exists", "Already exists");

                timestamps.push(now);
                transaction.set(limitRef, { timestamps }, { merge: true });
                transaction.set(subRef, { ...submissionData, submittedBy: uid, status: "pending", createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
            });
            return { success: true, submissionId };
        } catch (error) {
            if (error instanceof HttpsError) throw error;
            throw new HttpsError("internal", error.message);
        }
    }
);

// --- UNIFIED ANALYTICS TRIGGERS ---

const globalStatsRef = db.collection("stats").doc("global");

exports.onProjectCreated = onDocumentCreated("projects/{projectId}", async (event) => {
    try {
        await globalStatsRef.set({ totalProjects: FieldValue.increment(1) }, { merge: true });
    } catch (e) {
        console.error("Error incrementing totalProjects:", e);
    }
});

exports.onProjectUpdated = onDocumentUpdated("projects/{projectId}", async (event) => {
    const before = event.data.before.data();
    const after = event.data.after.data();
    const today = new Date().toISOString().split("T")[0];

    const fields = [
        { key: "views", global: "totalViews", dailyColl: "views", dailyKey: "count" },
        { key: "githubClicks", global: "totalGithubClicks", dailyColl: "githubClicks", dailyKey: "count" },
        { key: "downloadCount", global: "totalDownloads", dailyColl: "downloads", dailyKey: "count" }
    ];

    for (const f of fields) {
        const diff = (after[f.key] || 0) - (before[f.key] || 0);
        if (diff > 0) {
            const update = { [f.global]: FieldValue.increment(diff) };
            await globalStatsRef.set(update, { merge: true });

            await db.collection("stats").doc(f.dailyColl).collection("daily").doc(today).set({
                [f.dailyKey]: FieldValue.increment(diff), date: today
            }, { merge: true });
        }
    }
});

exports.onProjectDeleted = onDocumentDeleted("projects/{projectId}", async (event) => {
    const data = event.data.data();
    if (!data) return;
    try {
        const decrement = { totalProjects: FieldValue.increment(-1) };
        if (data.views) decrement.totalViews = FieldValue.increment(-data.views);
        if (data.githubClicks) decrement.totalGithubClicks = FieldValue.increment(-data.githubClicks);
        if (data.downloadCount) decrement.totalDownloads = FieldValue.increment(-data.downloadCount);
        await globalStatsRef.set(decrement, { merge: true });
    } catch (e) { console.error(e); }
});

exports.onUserCreated = onDocumentCreated("users/{userId}", async (event) => {
    const { userId } = event.params;
    const data = event.data.data();
    if (data.role === 'admin') await admin.auth().setCustomUserClaims(userId, { admin: true });
    if (data.role === 'user') await globalStatsRef.set({ totalUsers: FieldValue.increment(1) }, { merge: true });
});

exports.onUserDeleted = onDocumentDeleted("users/{userId}", async (event) => {
    const data = event.data.data();
    if (data && data.role === "user") await globalStatsRef.set({ totalUsers: FieldValue.increment(-1) }, { merge: true });
});

exports.cleanupOrphanFiles = onSchedule({ schedule: "every sunday 00:00", region: "us-central1" }, async (event) => {
    const bucket = admin.storage().bucket();
    const prefixes = ["project-files/", "project-screenshots/"];
    const limit = Date.now() - 86400000;
    for (const prefix of prefixes) {
        const [, , resp] = await bucket.getFiles({ prefix, delimiter: "/" });
        for (const fPrefix of (resp.prefixes || [])) {
            const id = fPrefix.split("/")[1];
            if (!id) continue;
            const [s, p] = await Promise.all([db.collection("projectSubmissions").doc(id).get(), db.collection("projects").doc(id).get()]);
            if (!s.exists && !p.exists) {
                const [files] = await bucket.getFiles({ prefix: fPrefix });
                if (files.every(f => new Date(f.metadata.timeCreated).getTime() < limit)) await bucket.deleteFiles({ prefix: fPrefix });
            }
        }
    }
});
