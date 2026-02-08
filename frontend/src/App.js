import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { Toaster } from './components/ui/sonner';
import { Navbar } from './components/Navbar';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ProfilePage } from './pages/ProfilePage';
import { ArtistsPage } from './pages/ArtistsPage';
import { ArtistDetailPage } from './pages/ArtistDetailPage';
import { JobsPage } from './pages/JobsPage';
import { JobDetailPage } from './pages/JobDetailPage';
import { PostJobPage } from './pages/PostJobPage';
import { CreateTeamPage } from './pages/CreateTeamPage';
import { AIBriefPage } from './pages/AIBriefPage';
import { PortfolioScoringPage } from './pages/PortfolioScoringPage';
import { MessagingPage } from './pages/MessagingPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { SubscriptionPage } from './pages/SubscriptionPage';
import { ClientDashboard } from './pages/ClientDashboard';
import { NotificationsPage } from './pages/NotificationsPage';
import { MyApplicationsPage } from './pages/MyApplicationsPage';
import { SavedJobsPage } from './pages/SavedJobsPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import './App.css';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-background">
          <Navbar />
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/artists" element={<ArtistsPage />} />
            <Route path="/artists/:id" element={<ArtistDetailPage />} />
            <Route path="/jobs" element={<JobsPage />} />
            <Route path="/jobs/:id" element={<JobDetailPage />} />
            <Route path="/post-job" element={<PostJobPage />} />
            <Route path="/create-team" element={<CreateTeamPage />} />
            <Route path="/ai-brief" element={<AIBriefPage />} />
            <Route path="/score-portfolio" element={<PortfolioScoringPage />} />
            <Route path="/messages" element={<MessagingPage />} />
            <Route path="/leaderboard" element={<LeaderboardPage />} />
            <Route path="/subscription" element={<SubscriptionPage />} />
            <Route path="/client-dashboard" element={<ClientDashboard />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/my-applications" element={<MyApplicationsPage />} />
            <Route path="/saved-jobs" element={<SavedJobsPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          </Routes>
          <Toaster position="top-right" />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
