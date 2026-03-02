// ============================================
// QUICK REFERENCE - COPY & PASTE READY
// ============================================

// ============================================
// 1️⃣ CLOUD FUNCTION (functions/index.js)
// ============================================

const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");

const db = getFirestore();

exports.trackProjectInteraction = onCall({ 
    region: "us-central1", 
    enforceAppCheck: false
}, async (request) => {
    // Validate authentication
    if (!request.auth) {
        throw new HttpsError("unauthenticated", "Login required.");
    }
    
    const { projectId, type } = request.data;
    
    // Validate inputs
    if (!projectId || !type) {
        throw new HttpsError("invalid-argument", "Missing projectId or type");
    }
    
    if (!['githubClick', 'download'].includes(type)) {
        throw new HttpsError("invalid-argument", "Invalid type. Must be 'githubClick' or 'download'");
    }
    
    // Determine which field to increment
    const incrementField = type === "githubClick" ? "githubClicks" : "downloadCount";
    
    try {
        const projectRef = db.collection("projects").doc(projectId);
        await projectRef.update({
            [incrementField]: FieldValue.increment(1)
        });
        
        return { success: true, field: incrementField };
    } catch (error) {
        console.error("trackProjectInteraction Error:", error);
        if (error instanceof HttpsError) throw error;
        throw new HttpsError("internal", error.message);
    }
});

// ============================================
// 2️⃣ FRONTEND - VIEW COUNT (React)
// ============================================

import { doc, getDoc, updateDoc, increment } from "firebase/firestore";
import { db } from "../firebase";

// Inside your ProjectDetails component
useEffect(() => {
  const handleViewCount = async () => {
    if (!id || !user || role === "admin") return;
    
    const sessionViewKey = `viewed_${id}`;
    
    if (!sessionStorage.getItem(sessionViewKey)) {
      sessionStorage.setItem(sessionViewKey, "true");
      
      try {
        const projectRef = doc(db, "projects", id);
        await updateDoc(projectRef, {
          views: increment(1)
        });
        
        setProject(prev => ({ ...prev, views: (prev.views || 0) + 1 }));
      } catch (error) {
        console.error("View increment error:", error);
      }
    }
  };
  
  if (!roleLoading) {
    handleViewCount();
  }
}, [id, user, role, roleLoading]);

// ============================================
// 3️⃣ FRONTEND - GITHUB CLICK (React)
// ============================================

import { httpsCallable } from "firebase/functions";
import { functions } from "../firebase";

const handleGitHubClick = async (e, githubUrl) => {
  e.preventDefault();
  
  if (!user || role === "admin") {
    window.open(githubUrl, "_blank", "noopener,noreferrer");
    return;
  }
  
  setGithubLoading(true);
  
  try {
    const trackInteractionFn = httpsCallable(functions, 'trackProjectInteraction');
    const result = await trackInteractionFn({ 
      projectId: id, 
      type: 'githubClick' 
    });
    
    if (result.data.success) {
      setProject(prev => ({ 
        ...prev, 
        githubClicks: (prev.githubClicks || 0) + 1 
      }));
    }
  } catch (error) {
    console.error("GitHub Click Tracking Error:", error);
  } finally {
    setGithubLoading(false);
    window.open(githubUrl, "_blank", "noopener,noreferrer");
  }
};

// ============================================
// 4️⃣ FRONTEND - DOWNLOAD CLICK (React)
// ============================================

import { httpsCallable } from "firebase/functions";
import { functions } from "../firebase";

const handleDownload = async () => {
  if (!user) {
    toast.error("Please login to download");
    navigate("/login");
    return;
  }
  
  if (role === "admin") {
    // Admin download logic without tracking
    return;
  }
  
  setDownloading(true);
  
  try {
    const trackInteractionFn = httpsCallable(functions, 'trackProjectInteraction');
    const result = await trackInteractionFn({ 
      projectId: id, 
      type: 'download' 
    });
    
    if (result.data.success) {
      setProject(prev => ({ 
        ...prev, 
        downloadCount: (prev.downloadCount || 0) + 1 
      }));
      
      // Your download logic here
      // e.g., generate signed URL, trigger download
    }
  } catch (error) {
    console.error("Download Tracking Error:", error);
    toast.error("Failed to track download");
  } finally {
    setDownloading(false);
  }
};

// ============================================
// 5️⃣ FIRESTORE SECURITY RULES
// ============================================

rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /projects/{projectId} {
      // Allow authenticated users to increment views only
      allow update: if request.auth != null 
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['views'])
        && request.resource.data.views == resource.data.views + 1;
      
      // Other rules...
    }
  }
}

// ============================================
// 6️⃣ DEPLOYMENT COMMANDS
// ============================================

// Deploy Cloud Function
firebase deploy --only functions:trackProjectInteraction

// Deploy Firestore Rules
firebase deploy --only firestore:rules

// Deploy Everything
firebase deploy

// ============================================
// 7️⃣ TESTING COMMANDS
// ============================================

// Test locally
npm run dev

// Test Cloud Functions locally
firebase emulators:start

// ============================================
// 8️⃣ FIRESTORE DOCUMENT STRUCTURE
// ============================================

{
  "title": "My Project",
  "description": "...",
  "category": "Web Development",
  "languages": ["JavaScript", "React"],
  
  // Analytics Fields
  "views": 0,              // Frontend increment (session-based)
  "githubClicks": 0,       // Cloud Function increment
  "downloadCount": 0,      // Cloud Function increment
  
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}

// ============================================
// ✅ CHECKLIST
// ============================================

/*
✅ Cloud Function uses onCall (not onRequest)
✅ Frontend uses httpsCallable() (not fetch)
✅ Views use sessionStorage (no duplicates)
✅ Views increment directly from frontend
✅ GitHub/Download use Cloud Function
✅ Admin actions are NOT counted
✅ Guest views are NOT counted
✅ Proper error handling everywhere
✅ Local state updates immediately
✅ No CORS issues (onCall handles it)
*/
