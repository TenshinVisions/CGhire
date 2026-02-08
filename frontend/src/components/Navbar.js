import { Link, useNavigate } from 'react-router-dom';
import { Button } from './ui/button';
import { useAuth } from '../contexts/AuthContext';
import { LogOut, User, Briefcase, Users, Sparkles, Award } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="sticky top-0 z-50 border-b border-primary/20 bg-black/90 backdrop-blur-xl neon-glow">
      <div className="container mx-auto px-4 md:px-8 max-w-7xl">
        <div className="flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <img 
              src="https://customer-assets.emergentagent.com/job_pipeline-hiring/artifacts/bmvflg1k_asdaa.png" 
              alt="CGHire" 
              className="h-8"
            />
          </Link>

          <div className="flex items-center gap-6">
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
                        <DropdownMenuItem onClick={() => navigate('/create-team')} className="cursor-pointer">
                          <Users className="mr-2 h-4 w-4" />
                          Create Team
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => navigate('/score-portfolio')} className="cursor-pointer">
                          <Award className="mr-2 h-4 w-4 text-primary" />
                          Score Portfolio
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </>
                ) : (
                  <>
                    <Link to="/artists" data-testid="find-talent-link">
                      <Button variant="ghost" className="hover:text-primary">Find Talent</Button>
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
                <Link to="/login" data-testid="login-link">
                  <Button variant="outline" className="border-primary/30 hover:border-primary">Login</Button>
                </Link>
                <Link to="/register" data-testid="get-started-link">
                  <Button className="neon-button">Get Started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
