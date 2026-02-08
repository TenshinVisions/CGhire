import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Badge } from '../components/ui/badge';
import { toast } from 'sonner';
import { Plus, Trash2, Loader2, Upload } from 'lucide-react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

export function ProfilePage() {
  const { user, getAuthHeader } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [profile, setProfile] = useState({
    bio: '',
    title: '',
    skills: [],
    tools: [],
    experience_years: 0,
    hourly_rate: 0,
    portfolio: [],
    availability: 'available'
  });

  const [newSkill, setNewSkill] = useState({ name: '', level: 'intermediate' });
  const [newTool, setNewTool] = useState('');
  const [newPortfolio, setNewPortfolio] = useState({
    title: '',
    description: '',
    image_url: '',
    project_type: '',
    tags: ''
  });

  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user]);

  const fetchProfile = async () => {
    try {
      const response = await axios.get(`${API_URL}/artist/profile/${user.id}`, {
        headers: getAuthHeader()
      });
      setProfile(response.data);
    } catch (error) {
      if (error.response?.status !== 404) {
        toast.error('Failed to load profile');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await axios.put(`${API_URL}/artist/profile`, profile, {
        headers: getAuthHeader()
      });
      toast.success('Profile saved successfully!');
    } catch (error) {
      toast.error('Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const addSkill = () => {
    if (newSkill.name) {
      setProfile({
        ...profile,
        skills: [...profile.skills, { ...newSkill }]
      });
      setNewSkill({ name: '', level: 'intermediate' });
    }
  };

  const removeSkill = (index) => {
    setProfile({
      ...profile,
      skills: profile.skills.filter((_, i) => i !== index)
    });
  };

  const addTool = () => {
    if (newTool && !profile.tools.includes(newTool)) {
      setProfile({
        ...profile,
        tools: [...profile.tools, newTool]
      });
      setNewTool('');
    }
  };

  const removeTool = (tool) => {
    setProfile({
      ...profile,
      tools: profile.tools.filter(t => t !== tool)
    });
  };

  const addPortfolioItem = () => {
    if (newPortfolio.title && newPortfolio.image_url) {
      const portfolioItem = {
        ...newPortfolio,
        id: Date.now().toString(),
        tags: newPortfolio.tags.split(',').map(t => t.trim()).filter(t => t),
        created_at: new Date().toISOString()
      };
      setProfile({
        ...profile,
        portfolio: [...profile.portfolio, portfolioItem]
      });
      setNewPortfolio({
        title: '',
        description: '',
        image_url: '',
        project_type: '',
        tags: ''
      });
    }
  };

  const removePortfolioItem = (id) => {
    setProfile({
      ...profile,
      portfolio: profile.portfolio.filter(item => item.id !== id)
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen py-12 px-4" data-testid="profile-page">
      <div className="container mx-auto px-4 md:px-8 max-w-4xl">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold mb-2">My Profile</h1>
            <p className="text-muted-foreground">Build your professional presence</p>
          </div>
          <Button 
            onClick={handleSave} 
            disabled={saving}
            className="bg-primary hover:bg-primary/90"
            data-testid="save-profile-button"
          >
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Save Profile
          </Button>
        </div>

        <div className="space-y-6">
          {/* Basic Info */}
          <Card className="bg-zinc-900/50 border-white/10">
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="title">Professional Title</Label>
                <Input
                  id="title"
                  placeholder="e.g., 3D Character Artist"
                  value={profile.title || ''}
                  onChange={(e) => setProfile({ ...profile, title: e.target.value })}
                  className="bg-zinc-900/50 border-border"
                  data-testid="title-input"
                />
              </div>

              <div>
                <Label htmlFor="bio">Bio</Label>
                <Textarea
                  id="bio"
                  placeholder="Tell us about yourself and your experience..."
                  value={profile.bio || ''}
                  onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                  rows={4}
                  className="bg-zinc-900/50 border-border"
                  data-testid="bio-input"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="experience">Years of Experience</Label>
                  <Input
                    id="experience"
                    type="number"
                    min="0"
                    value={profile.experience_years || 0}
                    onChange={(e) => setProfile({ ...profile, experience_years: parseInt(e.target.value) || 0 })}
                    className="bg-zinc-900/50 border-border"
                    data-testid="experience-input"
                  />
                </div>

                <div>
                  <Label htmlFor="rate">Hourly Rate ($)</Label>
                  <Input
                    id="rate"
                    type="number"
                    min="0"
                    value={profile.hourly_rate || 0}
                    onChange={(e) => setProfile({ ...profile, hourly_rate: parseFloat(e.target.value) || 0 })}
                    className="bg-zinc-900/50 border-border"
                    data-testid="hourly-rate-input"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="availability">Availability</Label>
                <Select 
                  value={profile.availability} 
                  onValueChange={(value) => setProfile({ ...profile, availability: value })}
                >
                  <SelectTrigger className="bg-zinc-900/50 border-border" data-testid="availability-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="available">Available</SelectItem>
                    <SelectItem value="busy">Busy</SelectItem>
                    <SelectItem value="unavailable">Unavailable</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Skills */}
          <Card className="bg-zinc-900/50 border-white/10">
            <CardHeader>
              <CardTitle>Skills</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {profile.skills.map((skill, index) => (
                  <Badge 
                    key={index} 
                    variant="secondary" 
                    className="flex items-center gap-2 py-1.5 px-3"
                    data-testid={`skill-badge-${index}`}
                  >
                    {skill.name} ({skill.level})
                    <button onClick={() => removeSkill(index)} className="hover:text-destructive">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>

              <div className="flex gap-2">
                <Input
                  placeholder="Skill name"
                  value={newSkill.name}
                  onChange={(e) => setNewSkill({ ...newSkill, name: e.target.value })}
                  className="bg-zinc-900/50 border-border flex-1"
                  data-testid="new-skill-input"
                />
                <Select 
                  value={newSkill.level} 
                  onValueChange={(value) => setNewSkill({ ...newSkill, level: value })}
                >
                  <SelectTrigger className="bg-zinc-900/50 border-border w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="beginner">Beginner</SelectItem>
                    <SelectItem value="intermediate">Intermediate</SelectItem>
                    <SelectItem value="expert">Expert</SelectItem>
                  </SelectContent>
                </Select>
                <Button onClick={addSkill} variant="outline" data-testid="add-skill-button">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Tools */}
          <Card className="bg-zinc-900/50 border-white/10">
            <CardHeader>
              <CardTitle>Tools & Software</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {profile.tools.map((tool, index) => (
                  <Badge 
                    key={index} 
                    variant="secondary" 
                    className="flex items-center gap-2 py-1.5 px-3"
                    data-testid={`tool-badge-${index}`}
                  >
                    {tool}
                    <button onClick={() => removeTool(tool)} className="hover:text-destructive">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>

              <div className="flex gap-2">
                <Input
                  placeholder="e.g., Blender, Maya, ZBrush"
                  value={newTool}
                  onChange={(e) => setNewTool(e.target.value)}
                  className="bg-zinc-900/50 border-border flex-1"
                  data-testid="new-tool-input"
                />
                <Button onClick={addTool} variant="outline" data-testid="add-tool-button">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Portfolio */}
          <Card className="bg-zinc-900/50 border-white/10">
            <CardHeader>
              <CardTitle>Portfolio</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {profile.portfolio.map((item) => (
                  <div 
                    key={item.id} 
                    className="group relative overflow-hidden rounded-lg border border-white/10"
                    data-testid={`portfolio-item-${item.id}`}
                  >
                    <img 
                      src={item.image_url} 
                      alt={item.title}
                      className="w-full aspect-video object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="absolute bottom-0 left-0 right-0 p-4 translate-y-full group-hover:translate-y-0 transition-transform">
                      <h4 className="font-semibold mb-1">{item.title}</h4>
                      <p className="text-sm text-muted-foreground line-clamp-2">{item.description}</p>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => removePortfolioItem(item.id)}
                        className="mt-2"
                      >
                        <Trash2 className="h-3 w-3 mr-1" /> Remove
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-6 border-2 border-dashed border-border rounded-lg space-y-4">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Upload className="h-5 w-5" />
                  <span className="font-medium">Add Portfolio Item</span>
                </div>

                <div className="space-y-3">
                  <Input
                    placeholder="Project title"
                    value={newPortfolio.title}
                    onChange={(e) => setNewPortfolio({ ...newPortfolio, title: e.target.value })}
                    className="bg-zinc-900/50 border-border"
                    data-testid="portfolio-title-input"
                  />
                  <Textarea
                    placeholder="Project description"
                    value={newPortfolio.description}
                    onChange={(e) => setNewPortfolio({ ...newPortfolio, description: e.target.value })}
                    className="bg-zinc-900/50 border-border"
                    rows={2}
                    data-testid="portfolio-description-input"
                  />
                  <Input
                    placeholder="Image URL"
                    value={newPortfolio.image_url}
                    onChange={(e) => setNewPortfolio({ ...newPortfolio, image_url: e.target.value })}
                    className="bg-zinc-900/50 border-border"
                    data-testid="portfolio-image-input"
                  />
                  <Input
                    placeholder="Project type (e.g., Character, Environment)"
                    value={newPortfolio.project_type}
                    onChange={(e) => setNewPortfolio({ ...newPortfolio, project_type: e.target.value })}
                    className="bg-zinc-900/50 border-border"
                    data-testid="portfolio-type-input"
                  />
                  <Input
                    placeholder="Tags (comma-separated)"
                    value={newPortfolio.tags}
                    onChange={(e) => setNewPortfolio({ ...newPortfolio, tags: e.target.value })}
                    className="bg-zinc-900/50 border-border"
                    data-testid="portfolio-tags-input"
                  />
                  <Button onClick={addPortfolioItem} className="w-full" data-testid="add-portfolio-button">
                    <Plus className="h-4 w-4 mr-2" /> Add to Portfolio
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
