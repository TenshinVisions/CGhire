import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Progress } from '../components/ui/progress';
import { Loader2, Briefcase, CheckCircle2, Clock, XCircle, DollarSign } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

export function MyApplicationsPage() {
  const { user, getAuthHeader } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && user.role === 'artist') {
      fetchApplications();
    }
  }, [user]);

  const fetchApplications = async () => {
    try {
      const response = await axios.get(`${API_URL}/applications/my`, {
        headers: getAuthHeader()
      });
      setApplications(response.data);
    } catch (error) {
      toast.error('Failed to load applications');
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    if (status === 'accepted') return <CheckCircle2 className="h-5 w-5 text-green-500" />;
    if (status === 'rejected') return <XCircle className="h-5 w-5 text-red-500" />;
    return <Clock className="h-5 w-5 text-yellow-500" />;
  };

  const getStatusColor = (status) => {
    if (status === 'accepted') return 'bg-green-600';
    if (status === 'rejected') return 'bg-red-600';
    return 'bg-yellow-600';
  };

  const pending = applications.filter(a => a.status === 'pending').length;
  const accepted = applications.filter(a => a.status === 'accepted').length;
  const rejected = applications.filter(a => a.status === 'rejected').length;

  if (!user || user.role !== 'artist') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Only artists can view applications</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-8 md:py-12 px-4" data-testid="my-applications-page">
      <div className="container mx-auto px-4 md:px-8 max-w-6xl">
        <div className="mb-8">
          <h1 className="text-4xl md:text-5xl font-bold mb-2">
            <span className="neon-text">My Applications</span>
          </h1>
          <p className="text-muted-foreground">Track all your job applications in one place</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 md:gap-6 mb-8">
          <Card className="bg-zinc-900/50 border-border">
            <CardContent className="pt-6">
              <div className="text-3xl font-bold text-primary mb-1">{applications.length}</div>
              <div className="text-sm text-muted-foreground">Total Applications</div>
            </CardContent>
          </Card>
          <Card className="bg-zinc-900/50 border-border">
            <CardContent className="pt-6">
              <div className="text-3xl font-bold text-yellow-500 mb-1">{pending}</div>
              <div className="text-sm text-muted-foreground">Pending Review</div>
            </CardContent>
          </Card>
          <Card className="bg-zinc-900/50 border-border">
            <CardContent className="pt-6">
              <div className="text-3xl font-bold text-green-500 mb-1">{accepted}</div>
              <div className="text-sm text-muted-foreground">Accepted</div>
            </CardContent>
          </Card>
          <Card className="bg-zinc-900/50 border-border">
            <CardContent className="pt-6">
              <div className="text-3xl font-bold text-red-500 mb-1">{rejected}</div>
              <div className="text-sm text-muted-foreground">Rejected</div>
            </CardContent>
          </Card>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : applications.length === 0 ? (
          <Card className="bg-zinc-900/50 border-white/10">
            <CardContent className="py-12 text-center">
              <Briefcase className="h-16 w-16 text-muted-foreground mx-auto mb-4 opacity-50" />
              <h3 className="text-xl font-semibold mb-2">No Applications Yet</h3>
              <p className="text-muted-foreground mb-6">Start applying to jobs to see your applications here</p>
              <Link to="/jobs">
                <Button className="neon-button">Browse Jobs</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <Tabs defaultValue="all" className="space-y-6">
            <TabsList className="grid w-full max-w-lg mx-auto grid-cols-4 bg-zinc-900/50 border border-border">
              <TabsTrigger value="all" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                All ({applications.length})
              </TabsTrigger>
              <TabsTrigger value="pending" className="data-[state=active]:bg-yellow-600">
                Pending ({pending})
              </TabsTrigger>
              <TabsTrigger value="accepted" className="data-[state=active]:bg-green-600">
                Accepted ({accepted})
              </TabsTrigger>
              <TabsTrigger value="rejected" className="data-[state=active]:bg-red-600">
                Rejected ({rejected})
              </TabsTrigger>
            </TabsList>

            {['all', 'pending', 'accepted', 'rejected'].map((tab) => (
              <TabsContent key={tab} value={tab}>
                <div className="space-y-4">
                  {applications
                    .filter(app => tab === 'all' || app.status === tab)
                    .map((app, index) => (
                      <Card 
                        key={app.id} 
                        className="neon-border bg-zinc-900/50 hover:scale-[1.01] transition-all"
                        data-testid={`application-${index}`}
                      >
                        <CardContent className="p-6">
                          <div className="flex flex-col md:flex-row md:items-start gap-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-2">
                                {getStatusIcon(app.status)}
                                <Link to={`/jobs/${app.job_id}`}>
                                  <h3 className="text-xl font-bold text-primary hover:underline">
                                    {app.job_title}
                                  </h3>
                                </Link>
                                <Badge className={getStatusColor(app.status)}>
                                  {app.status}
                                </Badge>
                              </div>

                              <div className="space-y-2 text-sm">
                                <p className="text-muted-foreground line-clamp-2">
                                  {app.cover_letter}
                                </p>
                                <div className="flex flex-wrap gap-4 text-muted-foreground">
                                  {app.proposed_rate && (
                                    <div className="flex items-center gap-1">
                                      <DollarSign className="h-4 w-4" />
                                      <span>${app.proposed_rate}/hour</span>
                                    </div>
                                  )}
                                  <span>Applied {new Date(app.created_at).toLocaleDateString()}</span>
                                </div>
                              </div>
                            </div>

                            <Link to={`/jobs/${app.job_id}`}>
                              <Button variant="outline" size="sm">
                                View Job
                              </Button>
                            </Link>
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
