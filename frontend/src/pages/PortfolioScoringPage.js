import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Progress } from '../components/ui/progress';
import { toast } from 'sonner';
import { Award, Sparkles, Loader2, TrendingUp, CheckCircle2, AlertCircle } from 'lucide-react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

export function PortfolioScoringPage() {
  const { user, getAuthHeader } = useAuth();
  const [scoring, setScoring] = useState(false);
  const [scoreResult, setScoreResult] = useState(null);

  const handleScore = async () => {
    setScoring(true);
    try {
      const response = await axios.post(
        `${API_URL}/ai/score-portfolio`,
        {},
        { headers: getAuthHeader() }
      );

      setScoreResult(response.data);
      toast.success('Portfolio scored successfully!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to score portfolio');
    } finally {
      setScoring(false);
    }
  };

  if (!user || user.role !== 'artist') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Only artists can score portfolios</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-12 px-4" data-testid="portfolio-scoring-page">
      <div className="container mx-auto px-4 md:px-8 max-w-4xl">
        <div className="mb-12 text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Award className="h-12 w-12 text-primary neon-glow" />
            <h1 className="text-4xl md:text-6xl font-bold">
              Portfolio <span className="neon-text">Credibility</span> Score
            </h1>
          </div>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Get AI-powered analysis of your portfolio quality, consistency, and professionalism
          </p>
        </div>

        {!scoreResult ? (
          <Card className="neon-border bg-zinc-900/50">
            <CardHeader>
              <CardTitle className="text-primary">Analyze Your Portfolio</CardTitle>
              <CardDescription>
                Our AI will evaluate your portfolio based on industry standards and provide actionable feedback
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="text-center p-4 rounded-lg bg-zinc-900/30 border border-border">
                  <Sparkles className="h-8 w-8 text-primary mx-auto mb-2" />
                  <h3 className="font-semibold text-sm mb-1">Quality Analysis</h3>
                  <p className="text-xs text-muted-foreground">Technical skill & execution</p>
                </div>
                <div className="text-center p-4 rounded-lg bg-zinc-900/30 border border-border">
                  <TrendingUp className="h-8 w-8 text-primary mx-auto mb-2" />
                  <h3 className="font-semibold text-sm mb-1">Consistency Check</h3>
                  <p className="text-xs text-muted-foreground">Style & quality consistency</p>
                </div>
                <div className="text-center p-4 rounded-lg bg-zinc-900/30 border border-border">
                  <Award className="h-8 w-8 text-primary mx-auto mb-2" />
                  <h3 className="font-semibold text-sm mb-1">Industry Relevance</h3>
                  <p className="text-xs text-muted-foreground">Market standards alignment</p>
                </div>
              </div>

              <Button
                onClick={handleScore}
                disabled={scoring}
                className="w-full h-14 neon-button text-lg"
                data-testid="score-portfolio-button"
              >
                {scoring ? (
                  <>
                    <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                    Analyzing Portfolio...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-6 w-6" />
                    Score My Portfolio
                  </>
                )}
              </Button>

              <p className="text-xs text-center text-muted-foreground">
                This analysis is based on your current portfolio items. Add more work for better accuracy.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6" data-testid="score-result">
            {/* Score Display */}
            <Card className="neon-border bg-zinc-900/50">
              <CardContent className="pt-6">
                <div className="text-center mb-6">
                  <div className="relative inline-block">
                    <div className="text-6xl font-bold neon-text mb-2">
                      {scoreResult.score.toFixed(1)}
                    </div>
                    <Badge className="absolute -top-2 -right-16 credibility-badge neon-border bg-primary text-primary-foreground">
                      {scoreResult.badge}
                    </Badge>
                  </div>
                  <Progress value={scoreResult.score} className="w-full max-w-md mx-auto mt-4 h-3" />
                </div>

                <div className="max-w-2xl mx-auto">
                  <h3 className="font-semibold text-lg mb-3 text-center">Overall Assessment</h3>
                  <p className="text-muted-foreground text-center leading-relaxed">
                    {scoreResult.feedback}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Strengths */}
            <Card className="bg-zinc-900/50 border-border">
              <CardHeader>
                <CardTitle className="text-primary flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5" />
                  Strengths
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {scoreResult.strengths.map((strength, index) => (
                    <div 
                      key={index} 
                      className="flex items-start gap-3 p-3 rounded-lg bg-zinc-900/30"
                      data-testid={`strength-${index}`}
                    >
                      <CheckCircle2 className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                      <span className="text-sm">{strength}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Improvements */}
            <Card className="bg-zinc-900/50 border-border">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5" />
                  Areas for Improvement
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {scoreResult.improvements.map((improvement, index) => (
                    <div 
                      key={index} 
                      className="flex items-start gap-3 p-3 rounded-lg bg-zinc-900/30"
                      data-testid={`improvement-${index}`}
                    >
                      <AlertCircle className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
                      <span className="text-sm text-muted-foreground">{improvement}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <div className="flex gap-4">
              <Button
                onClick={() => setScoreResult(null)}
                variant="outline"
                className="flex-1"
              >
                Score Again
              </Button>
              <Button
                onClick={() => window.location.href = '/profile'}
                className="flex-1 neon-button"
              >
                Update Portfolio
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
