import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Card, CardContent } from '../components/ui/card';
import { Textarea } from '../components/ui/textarea';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { DollarSign, Clock, Calendar, Loader2, Send, CheckCircle2, Bookmark, BookmarkCheck } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

export function JobDetailPage() {
  const { id } = useParams();
  const { user, getAuthHeader } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [hasApplied, setHasApplied] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [checkingApplication, setCheckingApplication] = useState(false);
  const [showApplicationForm, setShowApplicationForm] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [proposedRate, setProposedRate] = useState('');

  useEffect(() => {
    if (user) {
      fetchJob();
      checkIfApplied();
      checkIfSaved();
    } else {
      fetchJob();
    }
  }, [id, user]);

  const fetchJob = async () => {
    try {
      const response = await axios.get(`${API_URL}/jobs/${id}`);
      setJob(response.data);
    } catch (error) {
      toast.error('Failed to load job');
    } finally {
      setLoading(false);
    }
  };

  const checkIfApplied = async () => {
    if (!user || user.role !== 'artist') return;
    
    setCheckingApplication(true);


  const checkIfSaved = async () => {
    if (!user) return;
    
    try {
      const response = await axios.get(`${API_URL}/saved-jobs/check/${id}`, {
        headers: getAuthHeader()
      });
      setIsSaved(response.data.is_saved);
    } catch (error) {
      console.error('Failed to check if saved');
    }
  };

  const handleToggleSave = async () => {
    if (!user) {
      toast.error('Please login to save jobs');
      navigate('/login');
      return;
    }

    try {
      if (isSaved) {
        await axios.delete(`${API_URL}/saved-jobs/${id}`, {
          headers: getAuthHeader()
        });
        setIsSaved(false);
        toast.success('Job removed from saved');
      } else {
        await axios.post(`${API_URL}/saved-jobs/${id}`, {}, {
          headers: getAuthHeader()
        });
        setIsSaved(true);
        toast.success('Job saved successfully');
      }
    } catch (error) {
      toast.error('Failed to save job');
    }
  };

    try {
      const response = await axios.get(`${API_URL}/applications/my`, {
        headers: getAuthHeader()
      });
      const applied = response.data.some(app => app.job_id === id);
      setHasApplied(applied);
    } catch (error) {
      console.error('Failed to check application status');
    } finally {
      setCheckingApplication(false);
    }
  };

  const handleApply = async () => {
    if (!user) {
      toast.error('Please login to apply');
      navigate('/login');
      return;
    }

    if (user.role !== 'artist') {
      toast.error('Only artists can apply to jobs');
      return;
    }

    if (!coverLetter) {
      toast.error('Please write a cover letter');
      return;
    }

    setApplying(true);
    try {
      await axios.post(
        `${API_URL}/applications`,
        {
          job_id: id,
          cover_letter: coverLetter,
          proposed_rate: proposedRate ? parseFloat(proposedRate) : null
        },
        { headers: getAuthHeader() }
      );
      toast.success('Application submitted successfully!');
      setShowApplicationForm(false);
      setHasApplied(true);
      setCoverLetter('');
      setProposedRate('');
      
      // Refresh job to update application count
      fetchJob();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to submit application');
    } finally {
      setApplying(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Job not found</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-8 md:py-12 px-4" data-testid="job-detail-page">
      <div className="container mx-auto px-4 md:px-8 max-w-4xl">
        <div className="mb-8">
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <Badge variant="secondary" className="mb-3">{job.project_type}</Badge>
              <h1 className="text-3xl md:text-5xl font-bold mb-2" data-testid="job-title">{job.title}</h1>
              <p className="text-muted-foreground">Posted by {job.client_name}</p>
            </div>
            {user && (
              <Button
                variant="outline"
                size="icon"
                onClick={handleToggleSave}
                className={isSaved ? 'text-primary border-primary' : ''}
                data-testid="bookmark-button"
              >
                {isSaved ? <BookmarkCheck className="h-5 w-5" /> : <Bookmark className="h-5 w-5" />}
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-muted-foreground">
            {(job.budget_min || job.budget_max) && (
              <div className="flex items-center gap-2">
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
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                <span>{job.duration}</span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              <span>{new Date(job.created_at).toLocaleDateString()}</span>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {/* Description */}
          <Card className="bg-zinc-900/50 border-white/10">
            <CardContent className="pt-6">
              <h2 className="text-2xl font-semibold mb-4">Job Description</h2>
              <p className="text-muted-foreground leading-relaxed whitespace-pre-line">{job.description}</p>
            </CardContent>
          </Card>

          {/* Required Skills */}
          <Card className="bg-zinc-900/50 border-white/10">
            <CardContent className="pt-6">
              <h2 className="text-2xl font-semibold mb-4">Required Skills</h2>
              <div className="flex flex-wrap gap-2">
                {job.required_skills.map((skill, index) => (
                  <Badge key={index} variant="secondary" data-testid={`skill-badge-${index}`}>
                    {skill}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Application */}
          {user?.role === 'artist' && (
            <Card className="bg-zinc-900/50 border-white/10">
              <CardContent className="pt-6">
                {checkingApplication ? (
                  <div className="text-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto" />
                  </div>
                ) : hasApplied ? (
                  <div className="text-center py-8">
                    <CheckCircle2 className="h-16 w-16 text-primary mx-auto mb-4" />
                    <h2 className="text-2xl font-semibold mb-2">Application Submitted</h2>
                    <p className="text-muted-foreground">You have already applied to this job. The client will review your application.</p>
                  </div>
                ) : !showApplicationForm ? (
                  <div className="text-center py-8">
                    <h2 className="text-2xl font-semibold mb-4">Interested in this project?</h2>
                    <p className="text-muted-foreground mb-6">Submit your application and showcase your skills</p>
                    <Button 
                      size="lg"
                      onClick={() => setShowApplicationForm(true)}
                      className="neon-button"
                      data-testid="apply-button"
                    >
                      Apply Now
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <h2 className="text-2xl font-semibold mb-4">Submit Application</h2>
                    
                    <div>
                      <Label htmlFor="cover-letter">Cover Letter *</Label>
                      <Textarea
                        id="cover-letter"
                        placeholder="Tell the client why you're the perfect fit for this project..."
                        value={coverLetter}
                        onChange={(e) => setCoverLetter(e.target.value)}
                        rows={6}
                        className="bg-zinc-900/50 border-border"
                        data-testid="cover-letter-input"
                      />
                    </div>

                    <div>
                      <Label htmlFor="proposed-rate">Your Proposed Rate ($/hour) - Optional</Label>
                      <Input
                        id="proposed-rate"
                        type="number"
                        placeholder="e.g., 50"
                        value={proposedRate}
                        onChange={(e) => setProposedRate(e.target.value)}
                        className="bg-zinc-900/50 border-border"
                        data-testid="proposed-rate-input"
                      />
                    </div>

                    <div className="flex gap-3 pt-4">
                      <Button
                        onClick={handleApply}
                        disabled={applying}
                        className="flex-1 neon-button"
                        data-testid="submit-application-button"
                      >
                        {applying ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Submitting...
                          </>
                        ) : (
                          <>
                            <Send className="mr-2 h-4 w-4" />
                            Submit Application
                          </>
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setShowApplicationForm(false)}
                        disabled={applying}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          <div className="text-center text-sm text-muted-foreground">
            {job.applications_count} {job.applications_count === 1 ? 'application' : 'applications'} received
          </div>
        </div>
      </div>
    </div>
  );
}
