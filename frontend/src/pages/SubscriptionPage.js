import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { toast } from 'sonner';
import { Crown, Check, Zap, TrendingUp, Star, Shield, Loader2 } from 'lucide-react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

export function SubscriptionPage() {
  const { user, getAuthHeader } = useAuth();
  const navigate = useNavigate();
  const [tiers, setTiers] = useState([]);
  const [currentSubscription, setCurrentSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [upgrading, setUpgrading] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [tiersRes, subRes] = await Promise.all([
        axios.get(`${API_URL}/subscription/tiers`),
        axios.get(`${API_URL}/subscription/my`, { headers: getAuthHeader() })
      ]);
      setTiers(tiersRes.data);
      setCurrentSubscription(subRes.data);
    } catch (error) {
      toast.error('Failed to load subscription data');
    } finally {
      setLoading(false);
    }
  };

  const handleUpgrade = async (tierName) => {
    if (tierName === 'free') return;
    
    setUpgrading(tierName);
    try {
      const response = await axios.post(
        `${API_URL}/subscription/upgrade?tier=${tierName}`,
        {},
        { headers: getAuthHeader() }
      );
      
      // Redirect to Stripe checkout
      window.location.href = response.data.url;
    } catch (error) {
      toast.error('Failed to start upgrade process');
      setUpgrading(null);
    }
  };

  const getTierIcon = (tierName) => {
    if (tierName === 'elite') return <Crown className="h-8 w-8 text-yellow-500" />;
    if (tierName === 'pro') return <Star className="h-8 w-8 text-primary" />;
    return <Shield className="h-8 w-8 text-muted-foreground" />;
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Please login to manage subscription</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-8 md:py-12 px-4" data-testid="subscription-page">
      <div className="container mx-auto px-4 md:px-8 max-w-6xl">
        <div className="mb-8 md:mb-12 text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Crown className="h-10 md:h-12 w-10 md:w-12 text-primary neon-glow" />
            <h1 className="text-4xl md:text-6xl font-bold">
              <span className="neon-text">Go Premium</span>
            </h1>
          </div>
          <p className="text-base md:text-lg text-muted-foreground">Unlock advanced features and stand out from the crowd</p>
          
          {currentSubscription && (
            <Badge className="mt-4 bg-primary text-primary-foreground text-sm md:text-base px-4 py-2">
              Current Plan: {currentSubscription.tier.toUpperCase()}
            </Badge>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            {tiers.map((tier, index) => (
              <Card 
                key={tier.name} 
                className={`${
                  tier.name === 'pro' 
                    ? 'neon-border ring-2 ring-primary scale-105 md:scale-110' 
                    : 'border-border'
                } bg-zinc-900/50 transition-all hover:scale-105`}
                data-testid={`tier-${tier.name}`}
              >
                <CardHeader className="text-center">
                  <div className="flex justify-center mb-4">
                    {getTierIcon(tier.name)}
                  </div>
                  <CardTitle className="text-2xl md:text-3xl capitalize">
                    {tier.name}
                  </CardTitle>
                  <CardDescription>
                    <div className="text-3xl md:text-4xl font-bold mt-4">
                      {tier.price_monthly === 0 ? (
                        <span className="text-primary">Free</span>
                      ) : (
                        <>
                          <span className="text-primary">${tier.price_monthly}</span>
                          <span className="text-sm text-muted-foreground">/month</span>
                        </>
                      )}
                    </div>
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    {tier.features.map((feature, idx) => (
                      <div key={idx} className="flex items-start gap-2" data-testid={`feature-${idx}`}>
                        <Check className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                        <span className="text-sm">{feature}</span>
                      </div>
                    ))}
                  </div>

                  <Button
                    onClick={() => handleUpgrade(tier.name)}
                    disabled={currentSubscription?.tier === tier.name || upgrading === tier.name || tier.name === 'free'}
                    className={`w-full mt-6 ${
                      tier.name === 'pro' ? 'neon-button' : tier.name === 'elite' ? 'bg-yellow-600 hover:bg-yellow-700' : ''
                    }`}
                    variant={tier.name === 'free' ? 'outline' : 'default'}
                    data-testid={`upgrade-button-${tier.name}`}
                  >
                    {upgrading === tier.name ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : currentSubscription?.tier === tier.name ? (
                      'Current Plan'
                    ) : tier.name === 'free' ? (
                      'Free Forever'
                    ) : (
                      `Upgrade to ${tier.name}`
                    )}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Benefits Section */}
        <div className="mt-12 md:mt-16 grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="bg-zinc-900/30 border-border">
            <CardContent className="pt-6 text-center">
              <Zap className="h-10 w-10 text-primary mx-auto mb-3" />
              <h3 className="font-semibold mb-2">Priority Matching</h3>
              <p className="text-sm text-muted-foreground">
                Get matched first with premium clients and high-value projects
              </p>
            </CardContent>
          </Card>

          <Card className="bg-zinc-900/30 border-border">
            <CardContent className="pt-6 text-center">
              <TrendingUp className="h-10 w-10 text-primary mx-auto mb-3" />
              <h3 className="font-semibold mb-2">Advanced Analytics</h3>
              <p className="text-sm text-muted-foreground">
                Track your performance, earnings, and growth with detailed insights
              </p>
            </CardContent>
          </Card>

          <Card className="bg-zinc-900/30 border-border">
            <CardContent className="pt-6 text-center">
              <Crown className="h-10 w-10 text-primary mx-auto mb-3" />
              <h3 className="font-semibold mb-2">Stand Out</h3>
              <p className="text-sm text-muted-foreground">
                Featured placement on leaderboards and premium badge on your profile
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
