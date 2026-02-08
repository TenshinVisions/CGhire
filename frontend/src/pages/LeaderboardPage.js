import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Badge } from '../components/ui/badge';
import { Avatar, AvatarFallback } from '../components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { toast } from 'sonner';
import { Trophy, Star, TrendingUp, Users, Award, Loader2 } from 'lucide-react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

export function LeaderboardPage() {
  const [artists, setArtists] = useState([]);
  const [teams, setTeams] = useState([]);
  const [category, setCategory] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboards();
  }, [category]);

  const fetchLeaderboards = async () => {
    setLoading(true);
    try {
      const categoryParam = (category && category !== 'all') ? `?category=${category}` : '';
      const [artistsRes, teamsRes] = await Promise.all([
        axios.get(`${API_URL}/leaderboard/artists${categoryParam}`),
        axios.get(`${API_URL}/leaderboard/teams`)
      ]);
      setArtists(artistsRes.data);
      setTeams(teamsRes.data);
    } catch (error) {
      toast.error('Failed to load leaderboards');
    } finally {
      setLoading(false);
    }
  };

  const getRankIcon = (index) => {
    if (index === 0) return <Trophy className="h-6 w-6 text-yellow-500" />;
    if (index === 1) return <Trophy className="h-6 w-6 text-gray-400" />;
    if (index === 2) return <Trophy className="h-6 w-6 text-amber-700" />;
    return <span className="text-lg font-bold text-muted-foreground">#{index + 1}</span>;
  };

  return (
    <div className="min-h-screen py-8 md:py-12 px-4" data-testid="leaderboard-page">
      <div className="container mx-auto px-4 md:px-8 max-w-6xl">
        <div className="mb-8 md:mb-12 text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Trophy className="h-10 md:h-12 w-10 md:w-12 text-primary neon-glow" />
            <h1 className="text-4xl md:text-6xl font-bold">
              <span className="neon-text">Leaderboards</span>
            </h1>
          </div>
          <p className="text-base md:text-lg text-muted-foreground">Top CG artists and teams on CGHire</p>
        </div>

        <Tabs defaultValue="artists" className="space-y-6">
          <TabsList className="grid w-full max-w-md mx-auto grid-cols-2 bg-zinc-900/50 border border-border">
            <TabsTrigger value="artists" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Star className="h-4 w-4 mr-2" />
              Top Artists
            </TabsTrigger>
            <TabsTrigger value="teams" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Users className="h-4 w-4 mr-2" />
              Top Teams
            </TabsTrigger>
          </TabsList>

          <TabsContent value="artists" className="space-y-6">
            <div className="flex justify-center mb-6">
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="w-full md:w-64 bg-zinc-900/50 border-border" data-testid="category-filter">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="3D Modeling">3D Modeling</SelectItem>
                  <SelectItem value="Animation">Animation</SelectItem>
                  <SelectItem value="VFX">VFX</SelectItem>
                  <SelectItem value="Texturing">Texturing</SelectItem>
                  <SelectItem value="Rigging">Rigging</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : artists.length === 0 ? (
              <Card className="bg-zinc-900/50 border-border">
                <CardContent className="py-12 text-center text-muted-foreground">
                  No artists found in this category
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {artists.map((artist, index) => (
                  <Card 
                    key={artist.user_id} 
                    className={`neon-border bg-zinc-900/50 transition-all hover:scale-[1.02] ${
                      index < 3 ? 'ring-2 ring-primary/50' : ''
                    }`}
                    data-testid={`artist-rank-${index + 1}`}
                  >
                    <CardContent className="p-4 md:p-6">
                      <div className="flex items-center gap-4">
                        <div className="flex-shrink-0 w-12 md:w-16 flex items-center justify-center">
                          {getRankIcon(index)}
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 md:gap-4">
                            <div className="flex-1 min-w-0">
                              <Link to={`/artists/${artist.user_id}`}>
                                <h3 className="text-lg md:text-xl font-bold text-primary hover:underline truncate">
                                  {artist.name}
                                </h3>
                              </Link>
                              <p className="text-sm text-muted-foreground truncate">{artist.title || 'CG Artist'}</p>
                            </div>
                            
                            <div className="flex flex-wrap items-center gap-2 md:gap-4">
                              <div className="flex items-center gap-1">
                                <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                                <span className="font-semibold">{artist.average_rating.toFixed(1)}</span>
                                <span className="text-xs text-muted-foreground">({artist.review_count})</span>
                              </div>
                              
                              <Badge variant="outline" className="text-xs">
                                <TrendingUp className="h-3 w-3 mr-1" />
                                {artist.projects_completed} projects
                              </Badge>
                              
                              {artist.credibility_score && (
                                <Badge className="bg-primary text-primary-foreground text-xs">
                                  <Award className="h-3 w-3 mr-1" />
                                  {artist.credibility_score.toFixed(0)}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="teams" className="space-y-6">
            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : teams.length === 0 ? (
              <Card className="bg-zinc-900/50 border-border">
                <CardContent className="py-12 text-center text-muted-foreground">
                  No teams ranked yet
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {teams.map((team, index) => (
                  <Card 
                    key={team.user_id} 
                    className={`neon-border bg-zinc-900/50 transition-all hover:scale-[1.02] ${
                      index < 3 ? 'ring-2 ring-primary/50' : ''
                    }`}
                    data-testid={`team-rank-${index + 1}`}
                  >
                    <CardContent className="p-4 md:p-6">
                      <div className="flex items-center gap-4">
                        <div className="flex-shrink-0 w-12 md:w-16 flex items-center justify-center">
                          {getRankIcon(index)}
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 md:gap-4">
                            <div className="flex-1 min-w-0">
                              <h3 className="text-lg md:text-xl font-bold text-primary truncate">
                                {team.team_name}
                              </h3>
                              <p className="text-sm text-muted-foreground truncate">by {team.name}</p>
                            </div>
                            
                            <div className="flex flex-wrap items-center gap-2 md:gap-4">
                              <div className="flex items-center gap-1">
                                <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                                <span className="font-semibold">{team.average_rating.toFixed(1)}</span>
                                <span className="text-xs text-muted-foreground">({team.review_count})</span>
                              </div>
                              
                              <Badge variant="outline" className="text-xs">
                                <Users className="h-3 w-3 mr-1" />
                                {team.projects_completed} projects
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
