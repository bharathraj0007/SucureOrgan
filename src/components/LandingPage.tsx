import { Heart, Shield, Users, Activity, ChevronRight } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { YouTubeEmbed } from './YouTubeEmbed';

interface LandingPageProps {
  onGetStarted: () => void;
}

export function LandingPage({ onGetStarted }: LandingPageProps) {
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section id="home" className="container mx-auto px-4 py-20 md:py-32">
        <div className="max-w-4xl mx-auto text-center space-y-8 animate-fade-in">
          <div className="flex justify-center">
            <Heart className="h-20 w-20 text-primary" fill="currentColor" />
          </div>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
            Give the Gift of Life
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            A secure platform connecting organ donors with recipients, saving lives through 
            efficient matching and transparent management.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" onClick={onGetStarted} className="text-lg">
              Get Started <ChevronRight className="ml-2 h-5 w-5" />
            </Button>
            <Button size="lg" variant="outline" className="text-lg" onClick={() => {
              window.open('https://youtu.be/E5VtUWKgkVs?si=i8gxlIDJQc4ww7RP', '_blank');
            }}>
              Learn More
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-12">
            <div className="space-y-2">
              <div className="text-4xl font-bold text-primary">10K+</div>
              <div className="text-sm text-muted-foreground">Lives Saved</div>
            </div>
            <div className="space-y-2">
              <div className="text-4xl font-bold text-primary">5K+</div>
              <div className="text-sm text-muted-foreground">Active Donors</div>
            </div>
            <div className="space-y-2">
              <div className="text-4xl font-bold text-primary">98%</div>
              <div className="text-sm text-muted-foreground">Match Success Rate</div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="about" className="bg-secondary/50 py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Why Choose Our Platform</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Built with security, efficiency, and compassion at its core
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="border-2 hover:border-primary transition-colors">
              <CardHeader>
                <Shield className="h-12 w-12 text-primary mb-4" />
                <CardTitle>Secure & Private</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  HIPAA-compliant data protection with end-to-end encryption for all medical information.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="border-2 hover:border-primary transition-colors">
              <CardHeader>
                <Activity className="h-12 w-12 text-primary mb-4" />
                <CardTitle>Smart Matching</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Advanced algorithm considers blood type, location, and medical compatibility for optimal matches.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="border-2 hover:border-primary transition-colors">
              <CardHeader>
                <Users className="h-12 w-12 text-primary mb-4" />
                <CardTitle>Easy Registration</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Simple onboarding process for both donors and recipients with role-based access.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="border-2 hover:border-primary transition-colors">
              <CardHeader>
                <Heart className="h-12 w-12 text-primary mb-4" fill="currentColor" />
                <CardTitle>Real-time Updates</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Instant notifications on match status and important updates throughout the process.
                </CardDescription>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">How It Works</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              A simple three-step process to save lives
            </p>
          </div>

          {/* Video Section */}
          <div className="max-w-4xl mx-auto mb-16">
            <YouTubeEmbed 
              videoId="E5VtUWKgkVs" 
              title="Organ Donation System Overview"
              className="mb-4"
            />
            <p className="text-center text-sm text-muted-foreground">
              Watch this video to learn more about our organ donation management system
            </p>
          </div>

          <div className="max-w-4xl mx-auto space-y-8">
            <div className="flex flex-col md:flex-row gap-6 items-start">
              <div className="flex-shrink-0 w-12 h-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xl font-bold">
                1
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-semibold">Register Your Profile</h3>
                <p className="text-muted-foreground">
                  Create your account as either a donor or recipient. Provide necessary medical information 
                  including blood type, organ details, and health status.
                </p>
              </div>
            </div>

            <div className="flex flex-col md:flex-row gap-6 items-start">
              <div className="flex-shrink-0 w-12 h-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xl font-bold">
                2
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-semibold">Smart Matching Process</h3>
                <p className="text-muted-foreground">
                  Our intelligent algorithm analyzes compatibility factors including blood type, location, 
                  urgency level, and medical history to find the best matches.
                </p>
              </div>
            </div>

            <div className="flex flex-col md:flex-row gap-6 items-start">
              <div className="flex-shrink-0 w-12 h-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xl font-bold">
                3
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-semibold">Administrative Approval</h3>
                <p className="text-muted-foreground">
                  Medical administrators review potential matches and coordinate the donation process, 
                  ensuring all protocols are followed for successful transplantation.
                </p>
              </div>
            </div>
          </div>

          <div className="text-center mt-12">
            <Button size="lg" onClick={onGetStarted}>
              Start Your Journey Today
            </Button>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-primary text-primary-foreground py-20">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Ready to Make a Difference?
          </h2>
          <p className="text-xl mb-8 opacity-90 max-w-2xl mx-auto">
            Join thousands of donors and recipients who are part of our life-saving community
          </p>
          <Button size="lg" variant="secondary" onClick={onGetStarted}>
            Register Now
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-secondary/30 py-12">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2">
              <Heart className="h-6 w-6 text-primary" fill="currentColor" />
              <span className="font-semibold">Organ Donation System</span>
            </div>
            <div className="text-sm text-muted-foreground">
              © 2025 Secure Organ Donation Management. All rights reserved.
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
}
