import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { RadioGroup, RadioGroupItem } from '../components/ui/radio-group';
import { toast } from 'sonner';
import { Loader2, User, Briefcase, Mail, ArrowLeft, RefreshCw } from 'lucide-react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

export function RegisterPage() {
  const [step, setStep] = useState(1); // 1: form, 2: verification
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('artist');
  const [verificationCode, setVerificationCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [debugCode, setDebugCode] = useState(null);
  const { user, login } = useAuth();
  const navigate = useNavigate();

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      navigate(user.role === 'artist' ? '/profile' : '/client-dashboard');
    }
  }, [user, navigate]);

  const handleRequestVerification = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await axios.post(`${API_URL}/auth/request-verification`, {
        name,
        email,
        password,
        role
      });
      
      toast.success('Verification code sent to your email!');
      setStep(2);
      
      // For testing without SendGrid
      if (response.data.debug_code) {
        setDebugCode(response.data.debug_code);
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to send verification code');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyEmail = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await axios.post(`${API_URL}/auth/verify-email`, {
        email,
        code: verificationCode
      });
      
      const { access_token, user: userData } = response.data;
      localStorage.setItem('token', access_token);
      
      toast.success('Account created successfully!');
      
      // Trigger login to update context
      window.location.href = userData.role === 'artist' ? '/profile' : '/client-dashboard';
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Invalid verification code');
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    setResending(true);
    try {
      const response = await axios.post(`${API_URL}/auth/resend-verification`, {
        email
      });
      toast.success('New verification code sent!');
      
      if (response.data.debug_code) {
        setDebugCode(response.data.debug_code);
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to resend code');
    } finally {
      setResending(false);
    }
  };

  if (user) {
    return null; // Will redirect via useEffect
  }

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4" data-testid="register-page">
      <Card className="w-full max-w-md bg-zinc-900/80 backdrop-blur-xl border-white/10">
        <CardHeader className="space-y-2">
          {step === 2 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setStep(1)}
              className="w-fit -ml-2 text-muted-foreground"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
          )}
          <CardTitle className="text-3xl font-bold" data-testid="register-title">
            {step === 1 ? 'Create Account' : 'Verify Email'}
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            {step === 1 
              ? 'Join CGHire and start your journey' 
              : `Enter the verification code sent to ${email}`
            }
          </CardDescription>
        </CardHeader>
        <CardContent>
          {step === 1 ? (
            <form onSubmit={handleRequestVerification} className="space-y-6">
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
                    Sending code...
                  </>
                ) : (
                  <>
                    <Mail className="mr-2 h-4 w-4" />
                    Send Verification Code
                  </>
                )}
              </Button>

              <div className="text-center text-sm text-muted-foreground">
                Already have an account?{' '}
                <Link to="/login" className="text-primary hover:underline" data-testid="login-link">
                  Sign in
                </Link>
              </div>
            </form>
          ) : (
            <form onSubmit={handleVerifyEmail} className="space-y-6">
              <div className="flex justify-center mb-4">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                  <Mail className="h-8 w-8 text-primary" />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="code">Verification Code</Label>
                <Input
                  id="code"
                  type="text"
                  placeholder="Enter 6-digit code"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  required
                  maxLength={6}
                  className="bg-zinc-900/50 border-border focus:border-primary text-center text-2xl tracking-widest"
                  data-testid="verification-code-input"
                />
              </div>

              {/* Debug code display - only shows when SendGrid is not configured */}
              {debugCode && (
                <div className="p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                  <p className="text-xs text-yellow-500 text-center">
                    <strong>Debug Mode:</strong> Your code is <span className="font-mono font-bold">{debugCode}</span>
                  </p>
                </div>
              )}

              <Button
                type="submit"
                className="w-full bg-primary hover:bg-primary/90 h-11"
                disabled={loading || verificationCode.length !== 6}
                data-testid="verify-submit-button"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  'Verify & Create Account'
                )}
              </Button>

              <div className="text-center">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleResendCode}
                  disabled={resending}
                  className="text-sm text-muted-foreground hover:text-primary"
                >
                  {resending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4" />
                      Resend Code
                    </>
                  )}
                </Button>
              </div>

              <p className="text-xs text-center text-muted-foreground">
                Code expires in 10 minutes
              </p>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
