import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from './ui/button';
import { useAuth } from '../contexts/AuthContext';
import { LogOut, User, Briefcase, Users, Sparkles, Award, Menu, X, MessageCircle, Trophy, Crown, Bell, Bookmark } from 'lucide-react';
import { Badge } from './ui/badge';
import axios from 'axios';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from './ui/sheet';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

export function Navbar() {
  const { user, logout, getAuthHeader } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (user) {
      fetchUnreadCount();
      // Poll every 30 seconds
      const interval = setInterval(fetchUnreadCount, 30000);
      return () => clearInterval(interval);
    }
  }, [user]);

  const fetchUnreadCount = async () => {
    try {
      const response = await axios.get(`${API_URL}/notifications/unread/count`, {
        headers: getAuthHeader()
      });
      setUnreadCount(response.data.unread_count);
    } catch (error) {
      console.error('Failed to fetch notification count');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
    setMobileOpen(false);
  };

  const closeMobile = () => setMobileOpen(false);

  return (
    <nav className="sticky top-0 z-50 border-b border-primary/20 bg-black/90 backdrop-blur-xl neon-glow">
      <div className="container mx-auto px-4 md:px-8 max-w-7xl">
        <div className="flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center gap-3" onClick={closeMobile}>
            <img 
              src="https://customer-assets.emergentagent.com/job_pipeline-hiring/artifacts/bmvflg1k_asdaa.png" 
              alt="CGHire" 
              className="h-8"
            />
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-6">
            {user ? (
              <>
                {user.role === 'artist' ? (
                  <>
                    <Link to="/jobs" data-testid="browse-jobs-link">
                      <Button variant="ghost" className="gap-2 hover:text-primary">
                        <Briefcase className="h-4 w-4" />
                        Browse Jobs
                      </Button>
                    </Link>
                    
                    <Link to="/leaderboard">
                      <Button variant="ghost" className="gap-2 hover:text-primary">
                        <Trophy className="h-4 w-4" />
                        Leaderboard
                      </Button>
                    </Link>

                    <Link to="/messages">
                      <Button variant="ghost" className="gap-2 hover:text-primary">
                        <MessageCircle className="h-4 w-4" />
                        Messages
                      </Button>
                    </Link>

                    <Link to="/notifications">
                      <Button variant="ghost" className="gap-2 hover:text-primary relative">
                        <Bell className="h-4 w-4" />
                        {unreadCount > 0 && (
                          <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 bg-red-600 text-xs">
                            {unreadCount > 9 ? '9+' : unreadCount}
                          </Badge>
                        )}
                      </Button>
                    </Link>
                    
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="gap-2 hover:text-primary" data-testid="artist-menu">
                          <User className="h-4 w-4" />
                          Artist Tools
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="w-56 bg-zinc-900 border-primary/20">
                        <DropdownMenuItem onClick={() => navigate('/profile')} className="cursor-pointer">
                          <User className="mr-2 h-4 w-4" />
                          My Profile
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => navigate('/my-applications')} className="cursor-pointer">
                          <Briefcase className="mr-2 h-4 w-4" />
                          My Applications
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => navigate('/saved-jobs')} className="cursor-pointer">
                          <Bookmark className="mr-2 h-4 w-4" />
                          Saved Jobs
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => navigate('/create-team')} className="cursor-pointer">
                          <Users className="mr-2 h-4 w-4" />
                          Create Team
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => navigate('/score-portfolio')} className="cursor-pointer">
                          <Award className="mr-2 h-4 w-4 text-primary" />
                          Score Portfolio
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => navigate('/subscription')} className="cursor-pointer">
                          <Crown className="mr-2 h-4 w-4 text-yellow-500" />
                          Go Premium
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </>
                ) : (
                  <>
                    <Link to="/artists" data-testid="find-talent-link">
                      <Button variant="ghost" className="hover:text-primary">Find Talent</Button>
                    </Link>
                    <Link to="/client-dashboard">
                      <Button variant="ghost" className="gap-2 hover:text-primary">
                        <Briefcase className="h-4 w-4" />
                        My Jobs
                      </Button>
                    </Link>
                    <Link to="/leaderboard">
                      <Button variant="ghost" className="gap-2 hover:text-primary">
                        <Trophy className="h-4 w-4" />
                        Leaderboard
                      </Button>
                    </Link>
                    <Link to="/messages">
                      <Button variant="ghost" className="gap-2 hover:text-primary">
                        <MessageCircle className="h-4 w-4" />
                        Messages
                      </Button>
                    </Link>
                    <Link to="/ai-brief" data-testid="ai-brief-link">
                      <Button variant="ghost" className="gap-2 hover:text-primary">
                        <Sparkles className="h-4 w-4" />
                        AI Brief
                      </Button>
                    </Link>
                    <Link to="/post-job" data-testid="post-job-link">
                      <Button className="neon-button">Post a Job</Button>
                    </Link>
                  </>
                )}
                <Button 
                  variant="ghost" 
                  onClick={handleLogout}
                  className="gap-2 hover:text-primary"
                  data-testid="logout-button"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </Button>
              </>
            ) : (
              <>
                <Link to="/artists" data-testid="find-talent-guest-link">
                  <Button variant="ghost" className="hover:text-primary">Find Talent</Button>
                </Link>
                <Link to="/jobs" data-testid="browse-jobs-guest-link">
                  <Button variant="ghost" className="hover:text-primary">Browse Jobs</Button>
                </Link>
                <Link to="/leaderboard">
                  <Button variant="ghost" className="hover:text-primary">Leaderboard</Button>
                </Link>
                <Link to="/login" data-testid="login-link">
                  <Button variant="outline" className="border-primary/30 hover:border-primary">Login</Button>
                </Link>
                <Link to="/register" data-testid="get-started-link">
                  <Button className="neon-button">Get Started</Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild className="lg:hidden">
              <Button variant="ghost" size="icon">
                <Menu className="h-6 w-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[300px] bg-zinc-900 border-primary/20">
              <SheetHeader>
                <SheetTitle className="text-primary">Menu</SheetTitle>
              </SheetHeader>
              <div className="flex flex-col gap-4 mt-8">
                {user ? (
                  <>
                    {user.role === 'artist' ? (
                      <>
                        <Link to="/jobs" onClick={closeMobile}>
                          <Button variant="ghost" className="w-full justify-start gap-2">
                            <Briefcase className="h-4 w-4" />
                            Browse Jobs
                          </Button>
                        </Link>
                        <Link to="/profile" onClick={closeMobile}>
                          <Button variant="ghost" className="w-full justify-start gap-2">
                            <User className="h-4 w-4" />
                            My Profile
                          </Button>
                        </Link>
                        <Link to="/my-applications" onClick={closeMobile}>
                          <Button variant="ghost" className="w-full justify-start gap-2">
                            <Briefcase className="h-4 w-4" />
                            My Applications
                          </Button>
                        </Link>
                        <Link to="/saved-jobs" onClick={closeMobile}>
                          <Button variant="ghost" className="w-full justify-start gap-2">
                            <Bookmark className="h-4 w-4" />
                            Saved Jobs
                          </Button>
                        </Link>
                        <Link to="/create-team" onClick={closeMobile}>
                          <Button variant="ghost" className="w-full justify-start gap-2">
                            <Users className="h-4 w-4" />
                            Create Team
                          </Button>
                        </Link>
                        <Link to="/score-portfolio" onClick={closeMobile}>
                          <Button variant="ghost" className="w-full justify-start gap-2">
                            <Award className="h-4 w-4" />
                            Score Portfolio
                          </Button>
                        </Link>
                        <Link to="/messages" onClick={closeMobile}>
                          <Button variant="ghost" className="w-full justify-start gap-2">
                            <MessageCircle className="h-4 w-4" />
                            Messages
                          </Button>
                        </Link>
                        <Link to="/leaderboard" onClick={closeMobile}>
                          <Button variant="ghost" className="w-full justify-start gap-2">
                            <Trophy className="h-4 w-4" />
                            Leaderboard
                          </Button>
                        </Link>
                        <Link to="/subscription" onClick={closeMobile}>
                          <Button variant="ghost" className="w-full justify-start gap-2">
                            <Crown className="h-4 w-4 text-yellow-500" />
                            Go Premium
                          </Button>
                        </Link>
                      </>
                    ) : (
                      <>
                        <Link to="/artists" onClick={closeMobile}>
                          <Button variant="ghost" className="w-full justify-start">Find Talent</Button>
                        </Link>
                        <Link to="/client-dashboard" onClick={closeMobile}>
                          <Button variant="ghost" className="w-full justify-start gap-2">
                            <Briefcase className="h-4 w-4" />
                            My Jobs
                          </Button>
                        </Link>
                        <Link to="/ai-brief" onClick={closeMobile}>
                          <Button variant="ghost" className="w-full justify-start gap-2">
                            <Sparkles className="h-4 w-4" />
                            AI Brief
                          </Button>
                        </Link>
                        <Link to="/post-job" onClick={closeMobile}>
                          <Button className="w-full neon-button">Post a Job</Button>
                        </Link>
                        <Link to="/messages" onClick={closeMobile}>
                          <Button variant="ghost" className="w-full justify-start gap-2">
                            <MessageCircle className="h-4 w-4" />
                            Messages
                          </Button>
                        </Link>
                        <Link to="/leaderboard" onClick={closeMobile}>
                          <Button variant="ghost" className="w-full justify-start gap-2">
                            <Trophy className="h-4 w-4" />
                            Leaderboard
                          </Button>
                        </Link>
                      </>
                    )}
                    <Button 
                      variant="destructive" 
                      onClick={handleLogout}
                      className="w-full justify-start gap-2 mt-4"
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </Button>
                  </>
                ) : (
                  <>
                    <Link to="/artists" onClick={closeMobile}>
                      <Button variant="ghost" className="w-full justify-start">Find Talent</Button>
                    </Link>
                    <Link to="/jobs" onClick={closeMobile}>
                      <Button variant="ghost" className="w-full justify-start">Browse Jobs</Button>
                    </Link>
                    <Link to="/leaderboard" onClick={closeMobile}>
                      <Button variant="ghost" className="w-full justify-start gap-2">
                        <Trophy className="h-4 w-4" />
                        Leaderboard
                      </Button>
                    </Link>
                    <Link to="/login" onClick={closeMobile}>
                      <Button variant="outline" className="w-full border-primary/30">Login</Button>
                    </Link>
                    <Link to="/register" onClick={closeMobile}>
                      <Button className="w-full neon-button">Get Started</Button>
                    </Link>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </nav>
  );
}
