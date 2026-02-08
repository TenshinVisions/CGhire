import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Card, CardContent } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Search, MapPin, DollarSign, Loader2 } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

export function ArtistsPage() {
  const [artists, setArtists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchSkills, setSearchSkills] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('all');

  useEffect(() => {
    fetchArtists();
  }, []);

  const fetchArtists = async () => {
    setLoading(true);
    try {
      let url = `${API_URL}/artists?`;
      if (searchSkills) url += `skills=${searchSkills}&`;
      if (availabilityFilter !== 'all') url += `availability=${availabilityFilter}`;
      
      const response = await axios.get(url);
      setArtists(response.data);
    } catch (error) {
      toast.error('Failed to load artists');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    fetchArtists();
  };

  return (
    <div className="min-h-screen py-12 px-4" data-testid="artists-page">
      <div className="container mx-auto px-4 md:px-8 max-w-7xl">
        <div className="mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Find Top CG Talent</h1>
          <p className="text-lg text-muted-foreground">Browse verified artists and teams ready for your next project</p>
        </div>

        {/* Search & Filters */}
        <Card className="bg-zinc-900/50 border-white/10 mb-8">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by skills (e.g., 3D Modeling, Animation)"
                  value={searchSkills}
                  onChange={(e) => setSearchSkills(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  className="pl-10 bg-zinc-900/80 border-border"
                  data-testid="search-skills-input"
                />
              </div>

              <Select value={availabilityFilter} onValueChange={setAvailabilityFilter}>
                <SelectTrigger className="w-full md:w-48 bg-zinc-900/80 border-border" data-testid="availability-filter">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Availability</SelectItem>
                  <SelectItem value="available">Available</SelectItem>
                  <SelectItem value="busy">Busy</SelectItem>
                  <SelectItem value="unavailable">Unavailable</SelectItem>
                </SelectContent>
              </Select>

              <Button 
                onClick={handleSearch}
                className="bg-primary hover:bg-primary/90"
                data-testid="search-button"
              >
                Search
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Results */}
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : artists.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground text-lg">No artists found. Try adjusting your search.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {artists.map((artist, index) => (
              <Card 
                key={artist.user.id} 
                className="bg-zinc-900/50 border-white/10 hover:border-primary/50 transition-all group"
                data-testid={`artist-card-${index}`}
              >
                <CardContent className="p-6">
                  <div className="mb-4">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="text-xl font-semibold mb-1">{artist.user.name}</h3>
                        <p className="text-sm text-primary">{artist.title || 'CG Artist'}</p>
                      </div>
                      <Badge 
                        variant={artist.availability === 'available' ? 'default' : 'secondary'}
                        className={artist.availability === 'available' ? 'bg-green-600' : ''}
                      >
                        {artist.availability}
                      </Badge>
                    </div>
                    {artist.bio && (
                      <p className="text-sm text-muted-foreground line-clamp-2 mt-2">{artist.bio}</p>
                    )}
                  </div>

                  {artist.skills.length > 0 && (
                    <div className="mb-4">
                      <div className="flex flex-wrap gap-1.5">
                        {artist.skills.slice(0, 4).map((skill, idx) => (
                          <Badge key={idx} variant="outline" className="text-xs">
                            {skill.name}
                          </Badge>
                        ))}
                        {artist.skills.length > 4 && (
                          <Badge variant="outline" className="text-xs">+{artist.skills.length - 4}</Badge>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                    {artist.experience_years > 0 && (
                      <span>{artist.experience_years} yrs exp</span>
                    )}
                    {artist.hourly_rate > 0 && (
                      <div className="flex items-center gap-1">
                        <DollarSign className="h-3 w-3" />
                        <span>${artist.hourly_rate}/hr</span>
                      </div>
                    )}
                  </div>

                  {artist.portfolio.length > 0 && (
                    <div className="grid grid-cols-3 gap-2 mb-4">
                      {artist.portfolio.slice(0, 3).map((item, idx) => (
                        <div key={idx} className="aspect-square rounded overflow-hidden">
                          <img 
                            src={item.image_url} 
                            alt={item.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  <Link to={`/artists/${artist.user.id}`}>
                    <Button 
                      className="w-full" 
                      variant="outline"
                      data-testid={`view-profile-button-${index}`}
                    >
                      View Profile
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
