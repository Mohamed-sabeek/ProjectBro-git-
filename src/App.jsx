import { Routes, Route } from 'react-router-dom';
import { Suspense, lazy } from 'react';
import { Toaster } from 'react-hot-toast';
import Footer from './components/Footer';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import ScrollToTop from './components/ScrollToTop';

// Lazy Load Pages
const Home = lazy(() => import('./pages/Home'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const ProjectDetails = lazy(() => import('./pages/ProjectDetails'));
const DownloadHistory = lazy(() => import('./pages/DownloadHistory'));
const Favorites = lazy(() => import('./pages/Favorites'));
const About = lazy(() => import('./pages/About'));
const Privacy = lazy(() => import('./pages/Privacy'));
const FAQ = lazy(() => import('./pages/FAQ'));
const NotFound = lazy(() => import('./pages/NotFound'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const Upload = lazy(() => import('./pages/Upload'));
const SubmissionsHistory = lazy(() => import('./pages/SubmissionsHistory'));
const ProjectsHistory = lazy(() => import('./pages/ProjectsHistory'));
const SubmissionsPage = lazy(() => import('./pages/SubmissionsPage'));
const AdminProjectDetail = lazy(() => import("./pages/AdminProjectDetail"));
const UserProjectDetail = lazy(() => import("./pages/UserProjectDetail"));
const Contact = lazy(() => import("./pages/Contact"));
const AdminMessages = lazy(() => import("./pages/AdminMessages"));
const AdminProjectEdit = lazy(() => import("./pages/AdminProjectEdit"));

function App() {
  return (
    <div className="min-h-screen font-sans bg-[#0a0a0a] text-white">
      <Toaster position="top-center" toastOptions={{
        style: {
          background: '#1a1033',
          color: '#fff',
          border: '1px solid rgba(139, 92, 246, 0.2)',
        },
      }} />
      <ScrollToTop />
      <Navbar />
      <Suspense fallback={
        <div className="flex justify-center items-center min-h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
        </div>
      }>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/faq" element={<FAQ />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } />
          <Route path="/dashboard/submissions" element={
            <ProtectedRoute>
              <SubmissionsPage />
            </ProtectedRoute>
          } />
          <Route path="/dashboard/submissions/:id" element={
            <ProtectedRoute>
              <UserProjectDetail />
            </ProtectedRoute>
          } />

          <Route path="/project/:id" element={<ProjectDetails />} />
          <Route path="/download-history" element={
            <ProtectedRoute>
              <DownloadHistory />
            </ProtectedRoute>
          } />
          <Route path="/favorites" element={
            <ProtectedRoute>
              <Favorites />
            </ProtectedRoute>
          } />
          <Route path="/upload" element={
            <ProtectedRoute>
              <Upload />
            </ProtectedRoute>
          } />
          <Route path="/admin/submissions-history" element={
            <ProtectedRoute adminOnly={true}>
              <SubmissionsHistory />
            </ProtectedRoute>
          } />
          <Route path="/admin/submissions/:id" element={
            <ProtectedRoute adminOnly={true}>
              <AdminProjectDetail />
            </ProtectedRoute>
          } />
          <Route path="/admin/projects-history" element={
            <ProtectedRoute adminOnly={true}>
              <ProjectsHistory />
            </ProtectedRoute>
          } />
          <Route path="/admin/projects/edit/:id" element={
            <ProtectedRoute adminOnly={true}>
              <AdminProjectEdit />
            </ProtectedRoute>
          } />
          <Route path="/admin/messages" element={
            <ProtectedRoute adminOnly={true}>
              <AdminMessages />
            </ProtectedRoute>
          } />
          <Route path="/404" element={<NotFound />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <Footer />
    </div>
  );
}

export default App;
