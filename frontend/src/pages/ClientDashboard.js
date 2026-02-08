import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Loader2, Briefcase, Mail, DollarSign, Clock, CheckCircle, XCircle, User } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

export function ClientDashboard() {
  const { user, getAuthHeader } = useAuth();
  const navigate = useNavigate();
  const [myJobs, setMyJobs] = useState([]);
  const [applications, setApplications] = useState({});
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState({});

  useEffect(() => {
    if (user && user.role === 'client') {
      fetchMyJobs();
    }
  }, [user]);

  const fetchMyJobs = async () => {
    try {
      // Get all jobs
      const jobsRes = await axios.get(`${API_URL}/jobs`);
      const myJobsList = jobsRes.data.filter(job => job.client_id === user.id);
      setMyJobs(myJobsList);

      // Get applications for each job
      const appsData = {};
      for (const job of myJobsList) {
        try {
          const appsRes = await axios.get(`${API_URL}/applications/job/${job.id}`, {
            headers: getAuthHeader()
          });
          appsData[job.id] = appsRes.data;
        } catch (error) {
          appsData[job.id] = [];
        }
      }
      setApplications(appsData);
    } catch (error) {
      toast.error('Failed to load jobs');
    } finally {
      setLoading(false);
    }
  };

  const handleStartConversation = async (artistId, artistName) => {
    try {
      // Send initial message to create conversation
      await axios.post(
        `${API_URL}/messages`,
        {
          receiver_id: artistId,
          message: `Hi ${artistName}, I reviewed your application and would like to discuss the project with you.`
        },
        { headers: getAuthHeader() }
      );
      
      toast.success('Conversation started!');
      navigate('/messages');
    } catch (error) {
      toast.error('Failed to start conversation');
    }
  };

  const handleUpdateApplicationStatus = async (applicationId, jobId, status, artistName) => {
    setUpdatingStatus({ ...updatingStatus, [applicationId]: true });
    
    try {
      await axios.patch(
        `${API_URL}/applications/${applicationId}/status`,
        { status },
        { headers: getAuthHeader() }
      );
      
      toast.success(`Application ${status}!`);
      
      // Update local state
      setApplications(prev => ({
        ...prev,
        [jobId]: prev[jobId].map(app => 
          app.id === applicationId ? { ...app, status } : app
        )
      }));
      
      // If accepted, update job status locally
      if (status === 'accepted') {
        setMyJobs(prev => prev.map(job => 
          job.id === jobId ? { ...job, status: 'in_progress' } : job
        ));
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update application');
    } finally {
      setUpdatingStatus({ ...updatingStatus, [applicationId]: false });
    }
  };

  if (!user || user.role !== 'client') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Only clients can access this page</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-8 md:py-12 px-4" data-testid="client-dashboard">
      <div className="container mx-auto px-4 md:px-8 max-w-7xl">
        <div className="mb-8">
          <h1 className="text-4xl md:text-5xl font-bold mb-2">
            <span className="neon-text">Client Dashboard</span>
          </h1>
          <p className="text-muted-foreground">Manage your jobs and review applications</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : myJobs.length === 0 ? (
          <Card className="bg-zinc-900/50 border-white/10">
            <CardContent className="py-12 text-center">
              <Briefcase className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">No Jobs Posted Yet</h3>
              <p className="text-muted-foreground mb-6">Start by posting your first job</p>
              <Link to="/post-job">
                <Button className="neon-button">Post a Job</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-8">
            {myJobs.map((job) => (
              <Card key={job.id} className="neon-border bg-zinc-900/50">
                <CardHeader>
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2 flex-wrap">
                        <CardTitle className="text-2xl">{job.title}</CardTitle>
                        <Badge variant="secondary">{job.project_type}</Badge>
                        <Badge 
                          className={
                            job.status === 'open' ? 'bg-green-600' : 
                            job.status === 'in_progress' ? 'bg-blue-600' : 
                            'bg-gray-600'
                          }
                        >
                          {job.status.replace('_', ' ')}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                        {(job.budget_min || job.budget_max) && (
                          <div className="flex items-center gap-1">
                            <DollarSign className="h-4 w-4" />
                            <span>
                              ${job.budget_min} - ${job.budget_max}
                            </span>
                          </div>
                        )}
                        {job.duration && (
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            <span>{job.duration}</span>
                          </div>
                        )}
                        <span>{job.applications_count} applications</span>
                      </div>
                    </div>
                    <Link to={`/jobs/${job.id}`}>
                      <Button variant="outline">View Job</Button>
                    </Link>
                  </div>
                </CardHeader>
                <CardContent>
                  <h3 className="text-lg font-semibold mb-4">Applications Received</h3>
                  
                  {!applications[job.id] || applications[job.id].length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Mail className="h-12 w-12 mx-auto mb-2 opacity-50" />
                      <p>No applications yet</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {applications[job.id].map((app) => (
                        <div 
                          key={app.id} 
                          className={`p-4 rounded-lg border transition-all ${
                            app.status === 'accepted' 
                              ? 'bg-green-900/20 border-green-500/50' 
                              : app.status === 'rejected'
                              ? 'bg-red-900/10 border-red-500/30'
                              : 'bg-zinc-900/30 border-border hover:border-primary/50'
                          }`}
                          data-testid={`application-${app.id}`}
                        >
                          <div className="flex flex-col gap-4">
                            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2 flex-wrap">
                                  <User className="h-5 w-5 text-primary" />
                                  <Link to={`/artists/${app.artist_id}`}>
                                    <h4 className="font-semibold text-primary hover:underline text-lg">
                                      {app.artist_name}
                                    </h4>
                                  </Link>
                                  <Badge 
                                    variant={
                                      app.status === 'accepted' ? 'default' : 
                                      app.status === 'rejected' ? 'destructive' : 
                                      'secondary'
                                    }
                                    className={app.status === 'accepted' ? 'bg-green-600' : ''}
                                  >
                                    {app.status}
                                  </Badge>
                                </div>
                                <p className="text-sm text-muted-foreground mb-2 line-clamp-3">
                                  {app.cover_letter}
                                </p>
                                {app.proposed_rate && (
                                  <div className="flex items-center gap-1 text-sm text-primary">
                                    <DollarSign className="h-4 w-4" />
                                    <span className="font-medium">${app.proposed_rate}/hour</span>
                                  </div>
                                )}
                              </div>
                            </div>
                            
                            {/* Action Buttons */}
                            <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
                              <Link to={`/artists/${app.artist_id}`}>
                                <Button variant="outline" size="sm">
                                  View Profile
                                </Button>
                              </Link>
                              
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => handleStartConversation(app.artist_id, app.artist_name)}
                              >
                                <Mail className="h-4 w-4 mr-1" />
                                Message
                              </Button>
                              
                              {app.status === 'pending' && (
                                <>
                                  <Button 
                                    size="sm" 
                                    className="bg-green-600 hover:bg-green-700"
                                    onClick={() => handleUpdateApplicationStatus(app.id, job.id, 'accepted', app.artist_name)}
                                    disabled={updatingStatus[app.id]}
                                    data-testid={`accept-btn-${app.id}`}
                                  >
                                    {updatingStatus[app.id] ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                      <>
                                        <CheckCircle className="h-4 w-4 mr-1" />
                                        Accept
                                      </>
                                    )}
                                  </Button>
                                  
                                  <Button 
                                    size="sm" 
                                    variant="destructive"
                                    onClick={() => handleUpdateApplicationStatus(app.id, job.id, 'rejected', app.artist_name)}
                                    disabled={updatingStatus[app.id]}
                                    data-testid={`reject-btn-${app.id}`}
                                  >
                                    {updatingStatus[app.id] ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                      <>
                                        <XCircle className="h-4 w-4 mr-1" />
                                        Reject
                                      </>
                                    )}
                                  </Button>
                                </>
                              )}
                              
                              {app.status === 'accepted' && (
                                <Badge className="bg-green-600 text-white">
                                  <CheckCircle className="h-3 w-3 mr-1" />
                                  Hired
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
