import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { toast } from 'sonner';
import { Plus, Trash2, Loader2, Users } from 'lucide-react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

export function CreateTeamPage() {
  const { user, getAuthHeader } = useAuth();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  
  const [teamData, setTeamData] = useState({
    team_name: '',
    description: '',
    members: [],
    team_size: 1,
    combined_portfolio: []
  });

  const [newMember, setNewMember] = useState({
    name: '',
    role: '',
    skills: '',
    bio: ''
  });

  const [newPortfolio, setNewPortfolio] = useState({
    title: '',
    description: '',
    image_url: '',
    project_type: '',
    tags: ''
  });

  const addMember = () => {
    if (newMember.name && newMember.role) {
      const member = {
        name: newMember.name,
        role: newMember.role,
        skills: newMember.skills.split(',').map(s => s.trim()).filter(s => s),
        bio: newMember.bio
      };
      setTeamData({
        ...teamData,
        members: [...teamData.members, member],
        team_size: teamData.members.length + 1
      });
      setNewMember({ name: '', role: '', skills: '', bio: '' });
    }
  };

  const removeMember = (index) => {
    setTeamData({
      ...teamData,
      members: teamData.members.filter((_, i) => i !== index),
      team_size: teamData.members.length - 1
    });
  };

  const addPortfolioItem = () => {
    if (newPortfolio.title && newPortfolio.image_url) {
      const portfolioItem = {
        title: newPortfolio.title,
        description: newPortfolio.description,
        image_url: newPortfolio.image_url,
        project_type: newPortfolio.project_type,
        tags: newPortfolio.tags.split(',').map(t => t.trim()).filter(t => t)
      };
      setTeamData({
        ...teamData,
        combined_portfolio: [...teamData.combined_portfolio, portfolioItem]
      });
      setNewPortfolio({ title: '', description: '', image_url: '', project_type: '', tags: '' });
    }
  };

  const removePortfolioItem = (index) => {
    setTeamData({
      ...teamData,
      combined_portfolio: teamData.combined_portfolio.filter((_, i) => i !== index)
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!user || user.role !== 'artist') {
      toast.error('Only artists can create teams');
      return;
    }

    if (teamData.members.length === 0) {
      toast.error('Please add at least one team member');
      return;
    }

    setCreating(true);
    try {
      const response = await axios.post(
        `${API_URL}/teams`,
        teamData,
        { headers: getAuthHeader() }
      );

      toast.success('Team created successfully!');
      navigate(`/teams/${response.data.id}`);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create team');
    } finally {
      setCreating(false);
    }
  };

  if (!user || user.role !== 'artist') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Only artists can create teams</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-12 px-4" data-testid="create-team-page">
      <div className="container mx-auto px-4 md:px-8 max-w-4xl">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Users className="h-10 w-10 text-primary" />
            <h1 className="text-4xl md:text-5xl font-bold">Create Team</h1>
          </div>
          <p className="text-lg text-muted-foreground">Build your dream team for bigger projects</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Info */}
          <Card className="neon-border bg-zinc-900/50">
            <CardHeader>
              <CardTitle className="text-primary">Team Information</CardTitle>
              <CardDescription>Basic details about your team</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="team_name">Team Name *</Label>
                <Input
                  id="team_name"
                  placeholder="e.g., Elite 3D Studio"
                  value={teamData.team_name}
                  onChange={(e) => setTeamData({ ...teamData, team_name: e.target.value })}
                  required
                  className="bg-zinc-900/50 border-border"
                  data-testid="team-name-input"
                />
              </div>

              <div>
                <Label htmlFor="description">Team Description *</Label>
                <Textarea
                  id="description"
                  placeholder="Describe your team's expertise, experience, and what makes you unique..."
                  value={teamData.description}
                  onChange={(e) => setTeamData({ ...teamData, description: e.target.value })}
                  required
                  rows={4}
                  className="bg-zinc-900/50 border-border"
                  data-testid="team-description-input"
                />
              </div>
            </CardContent>
          </Card>

          {/* Team Members */}
          <Card className="neon-border bg-zinc-900/50">
            <CardHeader>
              <CardTitle className="text-primary">Team Members ({teamData.members.length})</CardTitle>
              <CardDescription>Add your team members and their roles</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-3">
                {teamData.members.map((member, index) => (
                  <div 
                    key={index} 
                    className="p-4 rounded-lg border border-border bg-zinc-900/30 flex justify-between items-start"
                    data-testid={`team-member-${index}`}
                  >
                    <div>
                      <h4 className="font-semibold text-primary">{member.name}</h4>
                      <p className="text-sm text-muted-foreground">{member.role}</p>
                      {member.skills.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {member.skills.map((skill, idx) => (
                            <Badge key={idx} variant="outline" className="text-xs">
                              {skill}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      onClick={() => removeMember(index)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>

              <div className="p-6 border-2 border-dashed border-border rounded-lg space-y-3">
                <div className="text-sm font-medium text-muted-foreground">Add New Member</div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <Input
                    placeholder="Member name"
                    value={newMember.name}
                    onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
                    className="bg-zinc-900/50 border-border"
                    data-testid="new-member-name-input"
                  />
                  <Input
                    placeholder="Role (e.g., 3D Artist)"
                    value={newMember.role}
                    onChange={(e) => setNewMember({ ...newMember, role: e.target.value })}
                    className="bg-zinc-900/50 border-border"
                    data-testid="new-member-role-input"
                  />
                </div>
                <Input
                  placeholder="Skills (comma-separated)"
                  value={newMember.skills}
                  onChange={(e) => setNewMember({ ...newMember, skills: e.target.value })}
                  className="bg-zinc-900/50 border-border"
                  data-testid="new-member-skills-input"
                />
                <Textarea
                  placeholder="Bio (optional)"
                  value={newMember.bio}
                  onChange={(e) => setNewMember({ ...newMember, bio: e.target.value })}
                  rows={2}
                  className="bg-zinc-900/50 border-border"
                  data-testid="new-member-bio-input"
                />
                <Button type="button" onClick={addMember} className="w-full neon-button" data-testid="add-member-button">
                  <Plus className="h-4 w-4 mr-2" /> Add Member
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Team Portfolio */}
          <Card className="neon-border bg-zinc-900/50">
            <CardHeader>
              <CardTitle className="text-primary">Team Portfolio ({teamData.combined_portfolio.length})</CardTitle>
              <CardDescription>Showcase your team's best collaborative work</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {teamData.combined_portfolio.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {teamData.combined_portfolio.map((item, index) => (
                    <div 
                      key={index} 
                      className="group relative overflow-hidden rounded-lg border border-white/10"
                      data-testid={`portfolio-item-${index}`}
                    >
                      <img 
                        src={item.image_url} 
                        alt={item.title}
                        className="w-full aspect-video object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                      <div className="absolute bottom-0 left-0 right-0 p-4 translate-y-full group-hover:translate-y-0 transition-transform">
                        <h4 className="font-semibold mb-1">{item.title}</h4>
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() => removePortfolioItem(index)}
                        >
                          <Trash2 className="h-3 w-3 mr-1" /> Remove
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="p-6 border-2 border-dashed border-border rounded-lg space-y-3">
                <div className="text-sm font-medium text-muted-foreground">Add Portfolio Item</div>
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
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    placeholder="Project type"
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
                </div>
                <Button type="button" onClick={addPortfolioItem} className="w-full" data-testid="add-portfolio-button">
                  <Plus className="h-4 w-4 mr-2" /> Add to Portfolio
                </Button>
              </div>
            </CardContent>
          </Card>

          <Button
            type="submit"
            disabled={creating}
            className="w-full h-12 neon-button text-lg"
            data-testid="create-team-button"
          >
            {creating ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Creating Team...
              </>
            ) : (
              <>
                <Users className="mr-2 h-5 w-5" />
                Create Team
              </>
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
