import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Badge } from '../components/ui/badge';
import { toast } from 'sonner';
import { Sparkles, Loader2, ArrowRight, Zap } from 'lucide-react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

export function AIBriefPage() {
  const { user, getAuthHeader } = useAuth();
  const navigate = useNavigate();
  const [generating, setGenerating] = useState(false);
  const [projectIdea, setProjectIdea] = useState('');
  const [projectType, setProjectType] = useState('');
  const [generatedBrief, setGeneratedBrief] = useState(null);

  const handleGenerate = async () => {
    if (!projectIdea.trim()) {
      toast.error('Please describe your project idea');
      return;
    }

    setGenerating(true);
    try {
      const response = await axios.post(
        `${API_URL}/ai/generate-brief`,
        {
          project_idea: projectIdea,
          project_type: projectType || null
        },
        { headers: getAuthHeader() }
      );

      setGeneratedBrief(response.data);
      toast.success('Brief generated successfully!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to generate brief');
    } finally {
      setGenerating(false);
    }
  };

  const handleUsebrief = () => {
    // Navigate to post job with pre-filled data
    navigate('/post-job', { state: { generatedBrief } });
  };

  if (!user || user.role !== 'client') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Only clients can use AI Brief Assistant</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-12 px-4" data-testid="ai-brief-page">
      <div className="container mx-auto px-4 md:px-8 max-w-5xl">
        <div className="mb-12 text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Sparkles className="h-12 w-12 text-primary neon-glow" />
            <h1 className="text-4xl md:text-6xl font-bold">
              AI <span className="neon-text">Brief Assistant</span>
            </h1>
          </div>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Describe your project idea and let AI create a complete, professional job brief with budget estimates and skill requirements
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Input Section */}
          <Card className="neon-border bg-zinc-900/50">
            <CardHeader>
              <CardTitle className="text-primary flex items-center gap-2">
                <Zap className="h-5 w-5" />
                Project Input
              </CardTitle>
              <CardDescription>Tell us about your project vision</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="project-idea">Project Idea *</Label>
                <Textarea
                  id="project-idea"
                  placeholder="E.g., I need a realistic 3D character for my sci-fi game. The character should be a cyberpunk warrior with detailed armor, glowing elements, and multiple poses. The character will be used in Unreal Engine 5."
                  value={projectIdea}
                  onChange={(e) => setProjectIdea(e.target.value)}
                  rows={8}
                  className="bg-zinc-900/50 border-border"
                  data-testid="project-idea-input"
                />
              </div>

              <div>
                <Label htmlFor="project-type">Project Type (Optional)</Label>
                <Select value={projectType} onValueChange={setProjectType}>
                  <SelectTrigger className="bg-zinc-900/50 border-border" data-testid="project-type-select">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Any Type</SelectItem>
                    <SelectItem value="Character">Character</SelectItem>
                    <SelectItem value="Environment">Environment</SelectItem>
                    <SelectItem value="Animation">Animation</SelectItem>
                    <SelectItem value="VFX">VFX</SelectItem>
                    <SelectItem value="Game Assets">Game Assets</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button
                onClick={handleGenerate}
                disabled={generating}
                className="w-full h-12 neon-button text-lg"
                data-testid="generate-brief-button"
              >
                {generating ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-5 w-5" />
                    Generate Brief
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Output Section */}
          <Card className="neon-border bg-zinc-900/50">
            <CardHeader>
              <CardTitle className="text-primary">Generated Brief</CardTitle>
              <CardDescription>AI-powered professional job description</CardDescription>
            </CardHeader>
            <CardContent>
              {!generatedBrief ? (
                <div className="text-center py-12">
                  <Sparkles className="h-16 w-16 text-muted-foreground mx-auto mb-4 opacity-50" />
                  <p className="text-muted-foreground">
                    Your generated brief will appear here
                  </p>
                </div>
              ) : (
                <div className="space-y-6" data-testid="generated-brief">
                  <div>
                    <h3 className="text-xl font-bold text-primary mb-2">{generatedBrief.title}</h3>
                    <Badge variant="secondary">{generatedBrief.project_type}</Badge>
                  </div>

                  <div>
                    <h4 className="font-semibold mb-2">Description</h4>
                    <p className="text-sm text-muted-foreground whitespace-pre-line">{generatedBrief.description}</p>
                  </div>

                  <div>
                    <h4 className="font-semibold mb-2">Required Skills</h4>
                    <div className="flex flex-wrap gap-2">
                      {generatedBrief.required_skills.map((skill, index) => (
                        <Badge key={index} variant="outline" data-testid={`skill-badge-${index}`}>
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="font-semibold mb-2">Budget Estimate</h4>
                    <p className="text-sm text-muted-foreground">
                      ${generatedBrief.suggested_budget_min.toLocaleString()} - ${generatedBrief.suggested_budget_max.toLocaleString()}
                    </p>
                  </div>

                  <div>
                    <h4 className="font-semibold mb-2">Estimated Duration</h4>
                    <p className="text-sm text-muted-foreground">{generatedBrief.estimated_duration}</p>
                  </div>

                  <Button
                    onClick={handleUsebrief}
                    className="w-full neon-button"
                    data-testid="use-brief-button"
                  >
                    Use This Brief
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Features */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="bg-zinc-900/30 border-border">
            <CardContent className="pt-6 text-center">
              <Sparkles className="h-10 w-10 text-primary mx-auto mb-3" />
              <h3 className="font-semibold mb-2">Smart Analysis</h3>
              <p className="text-sm text-muted-foreground">
                AI analyzes your idea and suggests optimal skills and requirements
              </p>
            </CardContent>
          </Card>

          <Card className="bg-zinc-900/30 border-border">
            <CardContent className="pt-6 text-center">
              <Zap className="h-10 w-10 text-primary mx-auto mb-3" />
              <h3 className="font-semibold mb-2">Instant Generation</h3>
              <p className="text-sm text-muted-foreground">
                Get a complete professional brief in seconds
              </p>
            </CardContent>
          </Card>

          <Card className="bg-zinc-900/30 border-border">
            <CardContent className="pt-6 text-center">
              <ArrowRight className="h-10 w-10 text-primary mx-auto mb-3" />
              <h3 className="font-semibold mb-2">Ready to Post</h3>
              <p className="text-sm text-muted-foreground">
                Use the generated brief directly or customize it further
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
