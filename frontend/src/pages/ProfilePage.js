import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Badge } from '../components/ui/badge';
import { Avatar, AvatarFallback } from '../components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { toast } from 'sonner';
import { 
  Plus, Trash2, Loader2, Upload, Edit2, Star, MapPin, Clock, 
  DollarSign, Briefcase, Award, CheckCircle, ExternalLink, Settings
} from 'lucide-react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

export function ProfilePage() {
  const { user, getAuthHeader } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editMode, setEditMode] = useState(false);
  
  const [profile, setProfile] = useState({
    bio: '',
    title: '',
    skills: [],
    tools: [],
    experience_years: 0,
    hourly_rate: 0,
    portfolio: [],
    availability: 'available',
    credibility_score: null,
    credibility_badge: null,
    average_rating: null,
    review_count: 0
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
    if (!user) {
      navigate('/login');
    } else if (user.role !== 'artist') {
      navigate('/client-dashboard');
    } else {
      fetchProfile();
    }
  }, [user, navigate]);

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
      setEditMode(false);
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

  const getAvailabilityColor = (status) => {
    switch(status) {
      case 'available': return 'bg-green-500';
      case 'busy': return 'bg-yellow-500';
      default: return 'bg-red-500';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen py-8 px-4 bg-background" data-testid="profile-page">
      <div className="container mx-auto max-w-6xl">
        {/* Header Section - Upwork Style */}
        <Card className="bg-zinc-900/50 border-white/10 mb-6 overflow-hidden">
          {/* Cover Image Area */}
          <div className="h-32 bg-gradient-to-r from-primary/20 via-primary/10 to-zinc-900" />
          
          <CardContent className="relative pt-0 pb-6">
            <div className="flex flex-col md:flex-row gap-6">
              {/* Avatar */}
              <div className="-mt-16 md:-mt-12 relative z-10">
                <Avatar className="h-32 w-32 border-4 border-zinc-900 bg-zinc-800">
                  <AvatarFallback className="text-4xl font-bold bg-primary text-primary-foreground">
                    {user?.name?.charAt(0)?.toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className={`absolute bottom-2 right-2 h-4 w-4 rounded-full border-2 border-zinc-900 ${getAvailabilityColor(profile.availability)}`} />
              </div>
              
              {/* Main Info */}
              <div className="flex-1 md:pt-4">
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                  <div>
                    <h1 className="text-3xl font-bold mb-1">{user?.name}</h1>
                    <p className="text-xl text-primary font-medium mb-2">
                      {profile.title || 'CG Artist'}
                    </p>
                    <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                      {profile.experience_years > 0 && (
                        <span className="flex items-center gap-1">
                          <Briefcase className="h-4 w-4" />
                          {profile.experience_years} years experience
                        </span>
                      )}
                      {profile.hourly_rate > 0 && (
                        <span className="flex items-center gap-1">
                          <DollarSign className="h-4 w-4" />
                          ${profile.hourly_rate}/hr
                        </span>
                      )}
                      {profile.average_rating && (
                        <span className="flex items-center gap-1">
                          <Star className="h-4 w-4 fill-yellow-500 text-yellow-500" />
                          {profile.average_rating.toFixed(1)} ({profile.review_count} reviews)
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    {profile.credibility_badge && (
                      <Badge className="bg-primary text-primary-foreground h-8">
                        <Award className="h-4 w-4 mr-1" />
                        {profile.credibility_badge}
                      </Badge>
                    )}
                    <Button 
                      variant="outline" 
                      onClick={() => setEditMode(!editMode)}
                      data-testid="edit-profile-button"
                    >
                      <Edit2 className="h-4 w-4 mr-2" />
                      {editMode ? 'Cancel' : 'Edit Profile'}
                    </Button>
                    {editMode && (
                      <Button 
                        onClick={handleSave} 
                        disabled={saving}
                        className="bg-primary hover:bg-primary/90"
                        data-testid="save-profile-button"
                      >
                        {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle className="mr-2 h-4 w-4" />}
                        Save
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Profile Details */}
          <div className="lg:col-span-1 space-y-6">
            {/* About Section */}
            <Card className="bg-zinc-900/50 border-white/10">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-lg">About</CardTitle>
              </CardHeader>
              <CardContent>
                {editMode ? (
                  <Textarea
                    placeholder="Tell clients about yourself, your experience, and what makes you unique..."
                    value={profile.bio || ''}
                    onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                    rows={6}
                    className="bg-zinc-900/50 border-border"
                    data-testid="bio-input"
                  />
                ) : (
                  <p className="text-muted-foreground whitespace-pre-line">
                    {profile.bio || 'No bio added yet. Click Edit Profile to add one.'}
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Professional Details */}
            {editMode && (
              <Card className="bg-zinc-900/50 border-white/10">
                <CardHeader>
                  <CardTitle className="text-lg">Professional Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="title">Title</Label>
                    <Input
                      id="title"
                      placeholder="e.g., 3D Character Artist"
                      value={profile.title || ''}
                      onChange={(e) => setProfile({ ...profile, title: e.target.value })}
                      className="bg-zinc-900/50 border-border"
                      data-testid="title-input"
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
            )}

            {/* Skills Section */}
            <Card className="bg-zinc-900/50 border-white/10">
              <CardHeader>
                <CardTitle className="text-lg">Skills</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {profile.skills.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No skills added yet</p>
                  ) : (
                    profile.skills.map((skill, index) => (
                      <Badge 
                        key={index} 
                        variant="secondary" 
                        className="flex items-center gap-2 py-1.5 px-3"
                        data-testid={`skill-badge-${index}`}
                      >
                        {skill.name}
                        <span className="text-xs opacity-70">({skill.level})</span>
                        {editMode && (
                          <button onClick={() => removeSkill(index)} className="hover:text-destructive ml-1">
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </Badge>
                    ))
                  )}
                </div>

                {editMode && (
                  <div className="flex gap-2 pt-2">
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
                      <SelectTrigger className="bg-zinc-900/50 border-border w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="beginner">Beginner</SelectItem>
                        <SelectItem value="intermediate">Intermediate</SelectItem>
                        <SelectItem value="expert">Expert</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button onClick={addSkill} variant="outline" size="icon" data-testid="add-skill-button">
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Tools Section */}
            <Card className="bg-zinc-900/50 border-white/10">
              <CardHeader>
                <CardTitle className="text-lg">Tools & Software</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {profile.tools.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No tools added yet</p>
                  ) : (
                    profile.tools.map((tool, index) => (
                      <Badge 
                        key={index} 
                        variant="outline" 
                        className="py-1.5 px-3"
                        data-testid={`tool-badge-${index}`}
                      >
                        {tool}
                        {editMode && (
                          <button onClick={() => removeTool(tool)} className="hover:text-destructive ml-2">
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </Badge>
                    ))
                  )}
                </div>

                {editMode && (
                  <div className="flex gap-2 pt-2">
                    <Input
                      placeholder="e.g., Blender, Maya, ZBrush"
                      value={newTool}
                      onChange={(e) => setNewTool(e.target.value)}
                      className="bg-zinc-900/50 border-border flex-1"
                      data-testid="new-tool-input"
                    />
                    <Button onClick={addTool} variant="outline" size="icon" data-testid="add-tool-button">
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Portfolio */}
          <div className="lg:col-span-2">
            <Card className="bg-zinc-900/50 border-white/10">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-lg">Portfolio</CardTitle>
                {editMode && (
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm">
                        <Plus className="h-4 w-4 mr-2" />
                        Add Work
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="bg-zinc-900 border-white/10">
                      <DialogHeader>
                        <DialogTitle>Add Portfolio Item</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4 pt-4">
                        <div>
                          <Label>Project Title *</Label>
                          <Input
                            placeholder="Project title"
                            value={newPortfolio.title}
                            onChange={(e) => setNewPortfolio({ ...newPortfolio, title: e.target.value })}
                            className="bg-zinc-900/50 border-border"
                            data-testid="portfolio-title-input"
                          />
                        </div>
                        <div>
                          <Label>Description</Label>
                          <Textarea
                            placeholder="Describe this project..."
                            value={newPortfolio.description}
                            onChange={(e) => setNewPortfolio({ ...newPortfolio, description: e.target.value })}
                            className="bg-zinc-900/50 border-border"
                            rows={3}
                            data-testid="portfolio-description-input"
                          />
                        </div>
                        <div>
                          <Label>Image URL *</Label>
                          <Input
                            placeholder="https://..."
                            value={newPortfolio.image_url}
                            onChange={(e) => setNewPortfolio({ ...newPortfolio, image_url: e.target.value })}
                            className="bg-zinc-900/50 border-border"
                            data-testid="portfolio-image-input"
                          />
                        </div>
                        <div>
                          <Label>Project Type</Label>
                          <Input
                            placeholder="e.g., Character, Environment, VFX"
                            value={newPortfolio.project_type}
                            onChange={(e) => setNewPortfolio({ ...newPortfolio, project_type: e.target.value })}
                            className="bg-zinc-900/50 border-border"
                            data-testid="portfolio-type-input"
                          />
                        </div>
                        <div>
                          <Label>Tags (comma-separated)</Label>
                          <Input
                            placeholder="3D, Blender, Character"
                            value={newPortfolio.tags}
                            onChange={(e) => setNewPortfolio({ ...newPortfolio, tags: e.target.value })}
                            className="bg-zinc-900/50 border-border"
                            data-testid="portfolio-tags-input"
                          />
                        </div>
                        <Button 
                          onClick={addPortfolioItem} 
                          className="w-full bg-primary"
                          disabled={!newPortfolio.title || !newPortfolio.image_url}
                          data-testid="add-portfolio-button"
                        >
                          Add to Portfolio
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                )}
              </CardHeader>
              <CardContent>
                {profile.portfolio.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <Upload className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No portfolio items yet</p>
                    {editMode && <p className="text-sm mt-2">Click "Add Work" to showcase your projects</p>}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {profile.portfolio.map((item) => (
                      <div 
                        key={item.id} 
                        className="group relative overflow-hidden rounded-xl border border-white/10 bg-zinc-900/30"
                        data-testid={`portfolio-item-${item.id}`}
                      >
                        <div className="aspect-video overflow-hidden">
                          <img 
                            src={item.image_url} 
                            alt={item.title}
                            className="w-full h-full object-cover transition-transform group-hover:scale-105"
                          />
                        </div>
                        <div className="p-4">
                          <div className="flex items-start justify-between mb-2">
                            <h4 className="font-semibold text-lg">{item.title}</h4>
                            {item.project_type && (
                              <Badge variant="secondary" className="text-xs">
                                {item.project_type}
                              </Badge>
                            )}
                          </div>
                          {item.description && (
                            <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                              {item.description}
                            </p>
                          )}
                          {item.tags && item.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 mb-3">
                              {item.tags.map((tag, i) => (
                                <span key={i} className="text-xs text-muted-foreground bg-zinc-800 px-2 py-0.5 rounded">
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}
                          {editMode && (
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => removePortfolioItem(item.id)}
                              className="w-full"
                            >
                              <Trash2 className="h-3 w-3 mr-1" /> Remove
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
