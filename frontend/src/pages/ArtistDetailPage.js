import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Card, CardContent } from '../components/ui/card';
import { Separator } from '../components/ui/separator';
import { MapPin, DollarSign, Calendar, Mail, Loader2 } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

export function ArtistDetailPage() {
  const { id } = useParams();
  const [artist, setArtist] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchArtist();
  }, [id]);

  const fetchArtist = async () => {
    try {
      const response = await axios.get(`${API_URL}/artist/profile/${id}`);
      setArtist(response.data);
    } catch (error) {
      toast.error('Failed to load artist profile');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!artist) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Artist not found</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-12 px-4" data-testid="artist-detail-page">
      <div className="container mx-auto px-4 md:px-8 max-w-6xl">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6">
            <div className="flex-1">
              <h1 className="text-4xl md:text-5xl font-bold mb-2" data-testid="artist-name">{artist.user.name}</h1>
              <p className="text-xl text-primary mb-4">{artist.title || 'CG Artist'}</p>
              
              <div className="flex flex-wrap items-center gap-4 text-muted-foreground">
                {artist.experience_years > 0 && (
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    <span>{artist.experience_years} years experience</span>
                  </div>
                )}
                {artist.hourly_rate > 0 && (
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4" />
                    <span>${artist.hourly_rate}/hour</span>
                  </div>
                )}
                <Badge 
                  variant={artist.availability === 'available' ? 'default' : 'secondary'}
                  className={artist.availability === 'available' ? 'bg-green-600' : ''}
                  data-testid="availability-badge"
                >
                  {artist.availability}
                </Badge>
              </div>
            </div>

            <Button 
              size="lg" 
              className="bg-accent hover:bg-accent/90"
              data-testid="contact-button"
            >
              <Mail className="mr-2 h-4 w-4" />
              Contact
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Bio */}
            {artist.bio && (
              <Card className="bg-zinc-900/50 border-white/10">
                <CardContent className="pt-6">
                  <h2 className="text-2xl font-semibold mb-4">About</h2>
                  <p className="text-muted-foreground leading-relaxed">{artist.bio}</p>
                </CardContent>
              </Card>
            )}

            {/* Portfolio */}
            {artist.portfolio.length > 0 && (
              <Card className="bg-zinc-900/50 border-white/10">
                <CardContent className="pt-6">
                  <h2 className="text-2xl font-semibold mb-6">Portfolio</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {artist.portfolio.map((item, index) => (
                      <div 
                        key={item.id} 
                        className="group relative overflow-hidden rounded-lg border border-white/10"
                        data-testid={`portfolio-item-${index}`}
                      >
                        <img 
                          src={item.image_url} 
                          alt={item.title}
                          className="w-full aspect-video object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        <div className="absolute bottom-0 left-0 right-0 p-4">
                          <h4 className="font-semibold mb-1">{item.title}</h4>
                          <p className="text-sm text-muted-foreground">{item.description}</p>
                          {item.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {item.tags.map((tag, idx) => (
                                <Badge key={idx} variant="secondary" className="text-xs">
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Skills */}
            {artist.skills.length > 0 && (
              <Card className="bg-zinc-900/50 border-white/10">
                <CardContent className="pt-6">
                  <h3 className="text-xl font-semibold mb-4">Skills</h3>
                  <div className="space-y-2">
                    {artist.skills.map((skill, index) => (
                      <div key={index} className="flex justify-between items-center" data-testid={`skill-item-${index}`}>
                        <span className="text-sm">{skill.name}</span>
                        <Badge variant="outline" className="text-xs">{skill.level}</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Tools */}
            {artist.tools.length > 0 && (
              <Card className="bg-zinc-900/50 border-white/10">
                <CardContent className="pt-6">
                  <h3 className="text-xl font-semibold mb-4">Tools & Software</h3>
                  <div className="flex flex-wrap gap-2">
                    {artist.tools.map((tool, index) => (
                      <Badge key={index} variant="secondary" data-testid={`tool-badge-${index}`}>
                        {tool}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
