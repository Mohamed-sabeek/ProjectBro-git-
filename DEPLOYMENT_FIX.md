# 🔥 DEPLOYMENT FIX - RESOLVE CORS & PERMISSION ERRORS

## 🚨 Problem Summary

1. **View Count Error**: Firestore rules blocked `views` field updates
2. **CORS Error**: Cloud Function deployed as HTTP (onRequest) instead of Callable (onCall)

---

## ✅ FIXES APPLIED

### 1️⃣ Firestore Rules Updated
- Added rule to allow `views` increment (+1 only)
- Added rule to allow `githubClicks` increment (+1 only)
- Added rule to allow `downloadCount` increment (+1 only)
- Each field can ONLY be incremented by exactly 1
- Only authenticated users can increment
- Admins can update any field

### 2️⃣ Cloud Function Verified
- Function already uses `onCall` (correct)
- Function has `enforceAppCheck: false` (correct)
- Frontend uses `httpsCallable()` (correct)

---

## 🚀 DEPLOYMENT STEPS

### Step 1: Delete Old Function (If Exists as HTTP)
```bash
firebase functions:delete trackProjectInteraction
```
**Confirm**: Type `y` when prompted

### Step 2: Deploy Firestore Rules
```bash
firebase deploy --only firestore:rules
```

### Step 3: Deploy Cloud Function
```bash
firebase deploy --only functions:trackProjectInteraction
```

### Step 4: Verify Deployment
```bash
firebase functions:list
```
**Expected Output**:
```
✔ trackProjectInteraction(us-central1) [callable]
```
**Important**: Must show `[callable]` NOT `[http]`

---

## 🧪 TESTING AFTER DEPLOYMENT

### Test 1: View Count
1. Login as normal user (not admin)
2. Open any project page
3. Check browser console - should see no errors
4. Refresh page - view count should NOT increment again
5. Close browser, reopen - view count should increment

### Test 2: GitHub Click
1. Login as normal user
2. Click "Get from GitHub" button
3. Check browser console - should see no CORS errors
4. Verify `githubClicks` incremented in Firestore

### Test 3: Download
1. Login as normal user
2. Click download button
3. Check browser console - should see no errors
4. Verify `downloadCount` incremented in Firestore

---

## 🔍 TROUBLESHOOTING

### Issue: Still Getting CORS Error
**Cause**: Old HTTP function still deployed
**Fix**:
```bash
# Force delete
firebase functions:delete trackProjectInteraction --force

# Redeploy
firebase deploy --only functions:trackProjectInteraction
```

### Issue: Permission Denied on Views
**Cause**: Firestore rules not deployed
**Fix**:
```bash
firebase deploy --only firestore:rules
```

### Issue: Function Not Found
**Cause**: Function not deployed to correct region
**Fix**: Verify region in firebase.js matches functions/index.js
```javascript
// firebase.js
export const functions = getFunctions(app, "us-central1");

// functions/index.js
exports.trackProjectInteraction = onCall({ 
    region: "us-central1",  // Must match
    enforceAppCheck: false
}, async (request) => { ... });
```

---

## 📊 VERIFY IN FIREBASE CONSOLE

### 1. Check Function Type
1. Go to Firebase Console → Functions
2. Find `trackProjectInteraction`
3. Should show "Callable" (not "HTTP")

### 2. Check Firestore Rules
1. Go to Firebase Console → Firestore → Rules
2. Verify rules contain:
```javascript
allow update: if isAdmin() || (
  isLoggedIn()
  && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['views'])
  && request.resource.data.views == resource.data.get('views', 0) + 1
)
```

---

## ✅ SUCCESS CHECKLIST

- [ ] Old HTTP function deleted
- [ ] Firestore rules deployed
- [ ] Cloud Function deployed as Callable
- [ ] View count increments without errors
- [ ] GitHub clicks work without CORS errors
- [ ] Downloads work without errors
- [ ] Admin can still edit projects
- [ ] Guests cannot increment counts

---

## 🎯 FINAL VERIFICATION COMMAND

Run this to check everything:
```bash
# Check function type
firebase functions:list | grep trackProjectInteraction

# Check rules deployed
firebase firestore:rules:list

# Check function logs
firebase functions:log --only trackProjectInteraction
```

---

**Status**: Ready to Deploy  
**Estimated Time**: 5 minutes  
**Risk Level**: Low (only fixes, no breaking changes)
