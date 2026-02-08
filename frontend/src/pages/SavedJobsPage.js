import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Loader2, Bookmark, BookmarkCheck, DollarSign, Clock } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

export function SavedJobsPage() {
  const { user, getAuthHeader } = useAuth();
  const [savedJobs, setSavedJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchSavedJobs();
    }
  }, [user]);

  const fetchSavedJobs = async () => {
    try {
      const response = await axios.get(`${API_URL}/saved-jobs`, {
        headers: getAuthHeader()
      });
      setSavedJobs(response.data);
    } catch (error) {
      toast.error('Failed to load saved jobs');
    } finally {
      setLoading(false);
    }
  };

  const handleUnsave = async (jobId) => {
    try {
      await axios.delete(`${API_URL}/saved-jobs/${jobId}`, {
        headers: getAuthHeader()
      });
      setSavedJobs(savedJobs.filter(job => job.id !== jobId));
      toast.success('Job removed from saved');
    } catch (error) {
      toast.error('Failed to remove job');
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Please login to view saved jobs</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-8 md:py-12 px-4" data-testid="saved-jobs-page">
      <div className="container mx-auto px-4 md:px-8 max-w-6xl">
        <div className="mb-8">
          <h1 className="text-4xl md:text-5xl font-bold mb-2">
            <span className="neon-text">Saved Jobs</span>
          </h1>
          <p className="text-muted-foreground">Jobs you've bookmarked for later</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : savedJobs.length === 0 ? (
          <Card className="bg-zinc-900/50 border-white/10">
            <CardContent className="py-12 text-center">
              <Bookmark className="h-16 w-16 text-muted-foreground mx-auto mb-4 opacity-50" />
              <h3 className="text-xl font-semibold mb-2">No Saved Jobs</h3>
              <p className="text-muted-foreground mb-6">Bookmark jobs you're interested in to save them for later</p>
              <Link to="/jobs">
                <Button className="neon-button">Browse Jobs</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {savedJobs.map((job, index) => (
              <Card 
                key={job.id} 
                className="neon-border bg-zinc-900/50 hover:scale-[1.01] transition-all"
                data-testid={`saved-job-${index}`}
              >
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row md:items-start gap-4">
                    <div className="flex-1">
                      <div className="flex items-start gap-3 mb-3">
                        <div className="flex-1">
                          <Link to={`/jobs/${job.id}`}>
                            <h3 className="text-xl font-semibold mb-1 text-primary hover:underline">
                              {job.title}
                            </h3>
                          </Link>
                          <p className="text-sm text-muted-foreground">Posted by {job.client_name}</p>
                        </div>
                        <Badge variant="secondary">{job.project_type}</Badge>
                      </div>

                      <p className="text-muted-foreground mb-4 line-clamp-2">{job.description}</p>

                      <div className="flex flex-wrap gap-2 mb-4">
                        {job.required_skills.map((skill, idx) => (
                          <Badge key={idx} variant="outline" className="text-xs">
                            {skill}
                          </Badge>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                        {(job.budget_min || job.budget_max) && (
                          <div className="flex items-center gap-1.5">
                            <DollarSign className="h-4 w-4" />
                            <span>
                              {job.budget_min && job.budget_max
                                ? `$${job.budget_min} - $${job.budget_max}`
                                : job.budget_min
                                ? `From $${job.budget_min}`
                                : `Up to $${job.budget_max}`}
                            </span>
                          </div>
                        )}
                        {job.duration && (
                          <div className="flex items-center gap-1.5">
                            <Clock className="h-4 w-4" />
                            <span>{job.duration}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <Link to={`/jobs/${job.id}`}>
                        <Button className="w-full md:w-auto">
                          View Details
                        </Button>
                      </Link>
                      <Button 
                        variant="outline"
                        onClick={() => handleUnsave(job.id)}
                        className="w-full md:w-auto"
                      >
                        <BookmarkCheck className="h-4 w-4 mr-2" />
                        Remove
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
                    ))
                  }
                </div>
              </TabsContent>
            ))}
          </Tabs>
        )}
      </div>
    </div>
  );
}
