import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { RadioGroup, RadioGroupItem } from '../components/ui/radio-group';
import { toast } from 'sonner';
import { Loader2, User, Briefcase } from 'lucide-react';

export function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('artist');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const user = await register(name, email, password, role);
      toast.success('Account created successfully!');
      
      if (user.role === 'artist') {
        navigate('/profile');
      } else {
        navigate('/post-job');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4" data-testid="register-page">
      <Card className="w-full max-w-md bg-zinc-900/80 backdrop-blur-xl border-white/10">
        <CardHeader className="space-y-2">
          <CardTitle className="text-3xl font-bold" data-testid="register-title">Create Account</CardTitle>
          <CardDescription className="text-muted-foreground">Join CGHire and start your journey</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                type="text"
                placeholder="John Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="bg-zinc-900/50 border-border focus:border-primary"
                data-testid="name-input"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="bg-zinc-900/50 border-border focus:border-primary"
                data-testid="email-input"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                className="bg-zinc-900/50 border-border focus:border-primary"
                data-testid="password-input"
              />
            </div>

            <div className="space-y-3">
              <Label>I am a...</Label>
              <RadioGroup value={role} onValueChange={setRole} data-testid="role-selector">
                <div 
                  className={`flex items-center space-x-3 p-4 rounded-lg border-2 transition-all cursor-pointer ${
                    role === 'artist' ? 'border-primary bg-primary/5' : 'border-border hover:border-border/80'
                  }`}
                  onClick={() => setRole('artist')}
                  data-testid="artist-role-option"
                >
                  <RadioGroupItem value="artist" id="artist" />
                  <div className="flex items-center gap-3 flex-1">
                    <User className="h-5 w-5 text-primary" />
                    <div>
                      <Label htmlFor="artist" className="cursor-pointer font-medium">Artist / Freelancer</Label>
                      <p className="text-xs text-muted-foreground">I'm looking for work</p>
                    </div>
                  </div>
                </div>

                <div 
                  className={`flex items-center space-x-3 p-4 rounded-lg border-2 transition-all cursor-pointer ${
                    role === 'client' ? 'border-primary bg-primary/5' : 'border-border hover:border-border/80'
                  }`}
                  onClick={() => setRole('client')}
                  data-testid="client-role-option"
                >
                  <RadioGroupItem value="client" id="client" />
                  <div className="flex items-center gap-3 flex-1">
                    <Briefcase className="h-5 w-5 text-accent" />
                    <div>
                      <Label htmlFor="client" className="cursor-pointer font-medium">Client / Studio</Label>
                      <p className="text-xs text-muted-foreground">I'm looking to hire</p>
                    </div>
                  </div>
                </div>
              </RadioGroup>
            </div>

            <Button
              type="submit"
              className="w-full bg-primary hover:bg-primary/90 h-11"
              disabled={loading}
              data-testid="register-submit-button"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating account...
                </>
              ) : (
                'Create Account'
              )}
            </Button>

            <div className="text-center text-sm text-muted-foreground">
              Already have an account?{' '}
              <Link to="/login" className="text-primary hover:underline" data-testid="login-link">
                Sign in
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
