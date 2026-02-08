import { Link } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { motion } from 'framer-motion';
import { Search, Users, Briefcase, Award, ArrowRight, Sparkles } from 'lucide-react';

export function LandingPage() {
  const categories = [
    { name: '3D Modeling', image: 'https://images.unsplash.com/photo-1762701029287-3bf113fc8f0f?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NDh8MHwxfHNlYXJjaHwxfHwzZCUyMHdpcmVmcmFtZSUyMG1lc2glMjBhYnN0cmFjdHxlbnwwfHx8fDE3NzA1NzUyMzV8MA&ixlib=rb-4.1.0&q=85' },
    { name: 'VFX & Compositing', image: 'https://images.unsplash.com/photo-1759784120360-8b5044b71f47?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzR8MHwxfHNlYXJjaHwyfHx2aXN1YWwlMjBlZmZlY3RzJTIwZ3JlZW4lMjBzY3JlZW4lMjBmaWxtaW5nfGVufDB8fHx8MTc3MDU3NTIyMHww&ixlib=rb-4.1.0&q=85' },
    { name: 'Game Development', image: 'https://images.unsplash.com/photo-1668855516625-1e59ba050860?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMjd8MHwxfHNlYXJjaHwxfHxDR0klMjBjaGFyYWN0ZXIlMjByZW5kZXIlMjBoaWdoJTIwcXVhbGl0eXxlbnwwfHx8fDE3NzA1NzUyMTh8MA&ixlib=rb-4.1.0&q=85' },
    { name: 'Environment Art', image: 'https://images.unsplash.com/photo-1756701781600-12a63ab571fb?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA3MDR8MHwxfHNlYXJjaHwxfHxmdXR1cmlzdGljJTIwM2QlMjBjaXR5JTIwZW52aXJvbm1lbnR8ZW58MHx8fHwxNzcwNTc1MjE5fDA&ixlib=rb-4.1.0&q=85' }
  ];

  const features = [
    {
      icon: <Search className="h-8 w-8 text-primary" />,
      title: 'Pipeline-Based Discovery',
      description: 'Find specialists for every stage of production—modeling, texturing, rigging, animation, and more.'
    },
    {
      icon: <Users className="h-8 w-8 text-primary" />,
      title: 'Team Hiring',
      description: 'Hire complete teams or build your own. Scale production instantly with verified professionals.'
    },
    {
      icon: <Award className="h-8 w-8 text-primary" />,
      title: 'Verified Portfolios',
      description: 'Every portfolio is reviewed. See real work from real artists with credibility scores.'
    },
    {
      icon: <Briefcase className="h-8 w-8 text-primary" />,
      title: 'Escrow Protection',
      description: 'Secure payments with milestone-based releases. Both parties are protected throughout the project.'
    }
  ];

  return (
    <div className="min-h-screen" data-testid="landing-page">
      {/* Hero Section */}
      <section className="relative overflow-hidden py-24 md:py-32">
        <div className="hero-glow absolute inset-0 pointer-events-none" />
        
        <div className="container mx-auto px-4 md:px-8 max-w-7xl relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center max-w-4xl mx-auto"
          >
            <div className="flex items-center justify-center gap-2 mb-6">
              <Sparkles className="h-5 w-5 text-accent" />
              <span className="text-xs font-mono tracking-wider uppercase text-muted-foreground">CG & Game Production Marketplace</span>
            </div>
            
            <h1 className="text-5xl md:text-7xl font-bold tracking-tight leading-[1.1] mb-6" data-testid="hero-heading">
              Hire Elite <span className="text-primary">CG Talent</span> for Your Next Project
            </h1>
            
            <p className="text-lg md:text-xl leading-relaxed text-muted-foreground mb-12 max-w-2xl mx-auto">
              The world's first marketplace built for game development, VFX, and 3D production. 
              Find artists, teams, and studios who understand your pipeline.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/register">
                <Button 
                  size="lg" 
                  className="bg-accent hover:bg-accent/90 text-white h-12 px-8 shadow-[0_0_20px_-8px_rgba(249,115,22,0.5)] hover:shadow-[0_0_20px_-4px_rgba(249,115,22,0.7)] group"
                  data-testid="hero-cta-button"
                >
                  Get Started
                  <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
              <Link to="/artists">
                <Button 
                  size="lg" 
                  variant="outline" 
                  className="border-2 border-primary/20 hover:border-primary/50 text-primary hover:bg-primary/5 h-12 px-8"
                  data-testid="browse-talent-button"
                >
                  Browse Talent
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-24 md:py-32 border-t border-white/5">
        <div className="container mx-auto px-4 md:px-8 max-w-7xl">
          <div className="text-center mb-16">
            <span className="text-xs font-mono tracking-wider uppercase text-muted-foreground/70">Specializations</span>
            <h2 className="text-4xl md:text-5xl font-semibold tracking-tight mt-4 mb-6">Find Talent by Discipline</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">Search by production stage, skill set, or industry specialization</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {categories.map((category, index) => (
              <motion.div
                key={category.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                viewport={{ once: true }}
                className="group relative overflow-hidden rounded-xl border border-white/5 bg-zinc-900/50 hover:border-primary/50 transition-all duration-500 cursor-pointer"
                data-testid={`category-card-${index}`}
              >
                <div className="aspect-[4/3] overflow-hidden">
                  <img 
                    src={category.image} 
                    alt={category.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                  />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6">
                  <h3 className="text-xl font-semibold text-white">{category.name}</h3>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 md:py-32 border-t border-white/5" data-testid="features-section">
        <div className="container mx-auto px-4 md:px-8 max-w-7xl">
          <div className="text-center mb-16">
            <span className="text-xs font-mono tracking-wider uppercase text-muted-foreground/70">Why CGHire</span>
            <h2 className="text-4xl md:text-5xl font-semibold tracking-tight mt-4 mb-6">Built for Production</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                viewport={{ once: true }}
                className="p-8 rounded-2xl bg-gradient-to-br from-zinc-900 to-black border border-white/5 hover:border-white/10 transition-all"
                data-testid={`feature-card-${index}`}
              >
                <div className="mb-4">{feature.icon}</div>
                <h3 className="text-2xl font-medium mb-3">{feature.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 md:py-32 border-t border-white/5">
        <div className="container mx-auto px-4 md:px-8 max-w-7xl">
          <div className="glass-panel rounded-3xl p-12 md:p-16 text-center">
            <h2 className="text-4xl md:text-5xl font-semibold tracking-tight mb-6">
              Ready to Start Your Next Project?
            </h2>
            <p className="text-lg text-muted-foreground mb-10 max-w-2xl mx-auto">
              Join thousands of artists and studios already building the future of games and CG.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/register">
                <Button 
                  size="lg" 
                  className="bg-primary hover:bg-primary/90 h-12 px-8 shadow-[0_0_20px_-8px_rgba(59,130,246,0.5)]"
                  data-testid="cta-register-button"
                >
                  Sign Up Now
                </Button>
              </Link>
              <Link to="/jobs">
                <Button 
                  size="lg" 
                  variant="outline" 
                  className="border-2 border-white/10 hover:border-white/20 h-12 px-8"
                  data-testid="cta-browse-jobs-button"
                >
                  Browse Jobs
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
