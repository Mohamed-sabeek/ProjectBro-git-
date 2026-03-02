const admin = require('firebase-admin');

admin.initializeApp({
    projectId: 'projectpro-4eaab'
});

const db = admin.firestore();

async function fixStats() {
    try {
        const projectsSnap = await db.collection('projects').get();
        const trueCount = projectsSnap.size;
        console.log(`Found ${trueCount} projects.`);

        const globalRef = db.collection('stats').doc('global');
        await globalRef.set({
            totalProjects: trueCount,
            lastSyncedAt: admin.firestore.FieldValue.serverTimestamp()
        }, { merge: true });

        console.log('Success!');
        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
}

fixStats();
