import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Card, CardContent } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Search, DollarSign, Clock, MapPin, Loader2 } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

export function JobsPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchSkills, setSearchSkills] = useState('');
  const [projectTypeFilter, setProjectTypeFilter] = useState('all');

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    setLoading(true);
    try {
      let url = `${API_URL}/jobs?status=open`;
      if (searchSkills) url += `&skills=${searchSkills}`;
      if (projectTypeFilter !== 'all') url += `&project_type=${projectTypeFilter}`;
      
      const response = await axios.get(url);
      setJobs(response.data);
    } catch (error) {
      toast.error('Failed to load jobs');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    fetchJobs();
  };

  return (
    <div className="min-h-screen py-12 px-4" data-testid="jobs-page">
      <div className="container mx-auto px-4 md:px-8 max-w-7xl">
        <div className="mb-12 flex justify-between items-start">
          <div>
            <h1 className="text-4xl md:text-5xl font-bold mb-4">Browse Jobs</h1>
            <p className="text-lg text-muted-foreground">Find your next CG project opportunity</p>
          </div>
          {user?.role === 'client' && (
            <Link to="/post-job">
              <Button className="bg-accent hover:bg-accent/90" data-testid="post-job-button">
                Post a Job
              </Button>
            </Link>
          )}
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

              <Select value={projectTypeFilter} onValueChange={setProjectTypeFilter}>
                <SelectTrigger className="w-full md:w-48 bg-zinc-900/80 border-border" data-testid="project-type-filter">
                  <SelectValue placeholder="Project Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="Character">Character</SelectItem>
                  <SelectItem value="Environment">Environment</SelectItem>
                  <SelectItem value="Animation">Animation</SelectItem>
                  <SelectItem value="VFX">VFX</SelectItem>
                  <SelectItem value="Game Assets">Game Assets</SelectItem>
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
        ) : jobs.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground text-lg">No jobs found. Try adjusting your search.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {jobs.map((job, index) => (
              <Card 
                key={job.id} 
                className="bg-zinc-900/50 border-white/10 hover:border-primary/50 transition-all group"
                data-testid={`job-card-${index}`}
              >
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-start gap-3 mb-3">
                        <div className="flex-1">
                          <h3 className="text-xl font-semibold mb-1 group-hover:text-primary transition-colors">
                            {job.title}
                          </h3>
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
                        <span>{job.applications_count} applications</span>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <Link to={`/jobs/${job.id}`}>
                        <Button 
                          className="w-full md:w-auto"
                          data-testid={`view-job-button-${index}`}
                        >
                          View Details
                        </Button>
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
