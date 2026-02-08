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
import { Plus, Trash2, Loader2 } from 'lucide-react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

export function PostJobPage() {
  const { user, getAuthHeader } = useAuth();
  const navigate = useNavigate();
  const [posting, setPosting] = useState(false);
  
  const [jobData, setJobData] = useState({
    title: '',
    description: '',
    required_skills: [],
    budget_min: '',
    budget_max: '',
    project_type: '',
    duration: ''
  });

  const [newSkill, setNewSkill] = useState('');

  const addSkill = () => {
    if (newSkill && !jobData.required_skills.includes(newSkill)) {
      setJobData({
        ...jobData,
        required_skills: [...jobData.required_skills, newSkill]
      });
      setNewSkill('');
    }
  };

  const removeSkill = (skill) => {
    setJobData({
      ...jobData,
      required_skills: jobData.required_skills.filter(s => s !== skill)
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!user || user.role !== 'client') {
      toast.error('Only clients can post jobs');
      return;
    }

    if (jobData.required_skills.length === 0) {
      toast.error('Please add at least one required skill');
      return;
    }

    setPosting(true);
    try {
      const payload = {
        title: jobData.title,
        description: jobData.description,
        required_skills: jobData.required_skills,
        project_type: jobData.project_type,
        budget_min: jobData.budget_min ? parseFloat(jobData.budget_min) : null,
        budget_max: jobData.budget_max ? parseFloat(jobData.budget_max) : null,
        duration: jobData.duration || null
      };

      const response = await axios.post(
        `${API_URL}/jobs`,
        payload,
        { headers: getAuthHeader() }
      );

      toast.success('Job posted successfully!');
      navigate(`/jobs/${response.data.id}`);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to post job');
    } finally {
      setPosting(false);
    }
  };

  if (!user || user.role !== 'client') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Only clients can post jobs</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-12 px-4" data-testid="post-job-page">
      <div className="container mx-auto px-4 md:px-8 max-w-3xl">
        <div className="mb-8">
          <h1 className="text-4xl md:text-5xl font-bold mb-2">Post a Job</h1>
          <p className="text-lg text-muted-foreground">Find the perfect CG talent for your project</p>
        </div>

        <form onSubmit={handleSubmit}>
          <Card className="bg-zinc-900/50 border-white/10">
            <CardHeader>
              <CardTitle>Job Details</CardTitle>
              <CardDescription>Provide clear information to attract the right talent</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label htmlFor="title">Job Title *</Label>
                <Input
                  id="title"
                  placeholder="e.g., 3D Character Artist for Game Project"
                  value={jobData.title}
                  onChange={(e) => setJobData({ ...jobData, title: e.target.value })}
                  required
                  className="bg-zinc-900/50 border-border"
                  data-testid="job-title-input"
                />
              </div>

              <div>
                <Label htmlFor="project-type">Project Type *</Label>
                <Select 
                  value={jobData.project_type} 
                  onValueChange={(value) => setJobData({ ...jobData, project_type: value })}
                  required
                >
                  <SelectTrigger className="bg-zinc-900/50 border-border" data-testid="project-type-select">
                    <SelectValue placeholder="Select project type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Character">Character</SelectItem>
                    <SelectItem value="Environment">Environment</SelectItem>
                    <SelectItem value="Animation">Animation</SelectItem>
                    <SelectItem value="VFX">VFX</SelectItem>
                    <SelectItem value="Game Assets">Game Assets</SelectItem>
                    <SelectItem value="Concept Art">Concept Art</SelectItem>
                    <SelectItem value="Technical Art">Technical Art</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="description">Job Description *</Label>
                <Textarea
                  id="description"
                  placeholder="Describe the project, deliverables, timeline, and any specific requirements..."
                  value={jobData.description}
                  onChange={(e) => setJobData({ ...jobData, description: e.target.value })}
                  required
                  rows={6}
                  className="bg-zinc-900/50 border-border"
                  data-testid="job-description-input"
                />
              </div>

              <div>
                <Label>Required Skills *</Label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {jobData.required_skills.map((skill, index) => (
                    <Badge 
                      key={index} 
                      variant="secondary" 
                      className="flex items-center gap-2 py-1.5 px-3"
                      data-testid={`skill-badge-${index}`}
                    >
                      {skill}
                      <button 
                        type="button"
                        onClick={() => removeSkill(skill)} 
                        className="hover:text-destructive"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input
                    placeholder="Add a skill"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addSkill())}
                    className="bg-zinc-900/50 border-border flex-1"
                    data-testid="new-skill-input"
                  />
                  <Button type="button" onClick={addSkill} variant="outline" data-testid="add-skill-button">
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="budget-min">Budget Min ($)</Label>
                  <Input
                    id="budget-min"
                    type="number"
                    placeholder="e.g., 500"
                    value={jobData.budget_min}
                    onChange={(e) => setJobData({ ...jobData, budget_min: e.target.value })}
                    className="bg-zinc-900/50 border-border"
                    data-testid="budget-min-input"
                  />
                </div>
                <div>
                  <Label htmlFor="budget-max">Budget Max ($)</Label>
                  <Input
                    id="budget-max"
                    type="number"
                    placeholder="e.g., 2000"
                    value={jobData.budget_max}
                    onChange={(e) => setJobData({ ...jobData, budget_max: e.target.value })}
                    className="bg-zinc-900/50 border-border"
                    data-testid="budget-max-input"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="duration">Project Duration</Label>
                <Input
                  id="duration"
                  placeholder="e.g., 2-4 weeks, 1 month"
                  value={jobData.duration}
                  onChange={(e) => setJobData({ ...jobData, duration: e.target.value })}
                  className="bg-zinc-900/50 border-border"
                  data-testid="duration-input"
                />
              </div>

              <Button
                type="submit"
                disabled={posting}
                className="w-full bg-accent hover:bg-accent/90 h-12"
                data-testid="submit-job-button"
              >
                {posting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Posting...
                  </>
                ) : (
                  'Post Job'
                )}
              </Button>
            </CardContent>
          </Card>
        </form>
      </div>
    </div>
  );
}
