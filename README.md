# ProjectBro 🚀

ProjectBro is a secure, production-ready SaaS platform built for sharing and downloading project source code. It features a modern React frontend with a robust Firebase backend, focused on security, scalability, and ease of use.

---

## ✨ Features

- **User Authentication**: Secure login and registration with email verification.
- **Secure Downloads**: Project files are protected and served via temporary signed URLs (5-minute expiry).
- **Project Exploration**: Browse, filter, and search through verified projects across various categories and languages.
- **Project Details**: Deep dive into project descriptions, screenshots, and live code snippets.
- **Personalized Experience**: Star projects for quick access and track your recently viewed history.
- **Admin Dashboard**: Comprehensive management interface with real-time analytics for projects, users, views, and downloads.
- **Performance Optimized**: Leverages Firestore aggregated stats for O(1) reads and cursor-based pagination for large datasets.
- **Responsive Design**: Fully optimized for mobile, tablet, and desktop viewing.

---

## 🛠 Tech Stack

### Frontend
- **Framework**: React 18+
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Routing**: React Router 6
- **Analytics**: Google Analytics for Firebase
- **Monitoring**: Sentry (Error tracking & Session Replay)

### Backend (Firebase)
- **Database**: Firestore (NoSQL)
- **Authentication**: Firebase Auth
- **Serverless**: Cloud Functions (Node.js)
- **Storage**: Firebase Storage
- **Security**: App Check (reCAPTCHA v3)

---

## 🔐 Security Highlights

- **Signed URL Flow**: Project ZIPs are restricted from public access; downloads are generated on-demand via Cloud Functions.
- **Role-Based Access Control (RBAC)**: Strict separation between standard users and administrators.
- **Rate Limiting**: Intelligent backend throttling on sensitive actions like project downloads.
- **Environment Safety**: Zero hardcoded secrets; fully managed via environment variables.
- **Content Security**: Type and size validation on all file uploads through Firebase Security Rules.

---

## 🧪 Local Development

### Prerequisites
- Node.js (v18+)
- Firebase CLI (`npm install -g firebase-tools`)

### Setup
1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd ProjectBro
   ```

2. **Install dependencies**:
   ```bash
   npm install
   cd functions && npm install && cd ..
   ```

3. **Configure environment variables**:
   Create a `.env` file in the root directory and add your Firebase and Sentry configuration:
   ```env
   VITE_FIREBASE_API_KEY=your_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   VITE_SENTRY_DSN=your_sentry_dsn
   VITE_RECAPTCHA_SITE_KEY=your_recaptcha_key
   ```

4. **Run the development server**:
   ```bash
   npm run dev
   ```

---

## 📦 Production & Deployment

### Build Instructions
To create a production-optimized build:
```bash
npm run build
```
The output will be generated in the `dist/` folder.

### Deployment Instructions
1. **Login to Firebase**:
   ```bash
   firebase login
   ```

2. **Deploy Cloud Functions**:
   ```bash
   firebase deploy --only functions
   ```

3. **Deploy Hosting & Rules**:
   ```bash
   firebase deploy --only hosting,firestore,storage
   ```

---

## 📁 Project Structure

```text
/src
  /components  - Reusable UI elements and layouts
  /context     - Global state (Authentication, etc.)
  /hooks       - Custom React hooks
  /pages       - Main application routes/views
/functions     - Serverless backend logic (Node.js)
/public        - Static assets (logos, icons)
/dist          - Generated production build
```

---

## 📋 Status & Versioning

- **Current Version**: v1.0 (Production Baseline)
- **Status**: Stable & Active

---

## 👤 Author

**Mohamed Sabeek
Founder & Developer – ProjectBro**
(Contact via private repository issues/support)