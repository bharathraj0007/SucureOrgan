import { Heart, Menu, X } from 'lucide-react';
import { Button } from './ui/button';
import { useState } from 'react';

interface NavbarProps {
  onAuthClick: () => void;
  isAuthenticated: boolean;
  userRole?: string;
  onLogout: () => void;
}

export function Navbar({ onAuthClick, isAuthenticated, userRole, onLogout }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <nav className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            <Heart className="h-8 w-8 text-primary" fill="currentColor" />
            <span className="text-xl font-semibold">Organ Donation System</span>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-6">
            {!isAuthenticated && (
              <>
                <a href="#home" className="text-sm font-medium hover:text-primary transition-colors">
                  Home
                </a>
                <a href="#about" className="text-sm font-medium hover:text-primary transition-colors">
                  About
                </a>
                <a href="#how-it-works" className="text-sm font-medium hover:text-primary transition-colors">
                  How It Works
                </a>
              </>
            )}
            {isAuthenticated ? (
              <>
                <span className="text-xs px-2 py-1 rounded-full bg-secondary text-secondary-foreground">
                  {userRole}
                </span>
                <Button variant="outline" onClick={onLogout}>
                  Logout
                </Button>
              </>
            ) : (
              <Button onClick={onAuthClick}>
                Sign In
              </Button>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X /> : <Menu />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden py-4 space-y-4 animate-fade-in">
            {!isAuthenticated && (
              <>
                <a href="#home" className="block text-sm font-medium hover:text-primary transition-colors">
                  Home
                </a>
                <a href="#about" className="block text-sm font-medium hover:text-primary transition-colors">
                  About
                </a>
                <a href="#how-it-works" className="block text-sm font-medium hover:text-primary transition-colors">
                  How It Works
                </a>
              </>
            )}
            {isAuthenticated ? (
              <>
                <span className="inline-block text-xs px-2 py-1 rounded-full bg-secondary text-secondary-foreground">
                  {userRole}
                </span>
                <Button variant="outline" onClick={onLogout} className="w-full">
                  Logout
                </Button>
              </>
            ) : (
              <Button onClick={onAuthClick} className="w-full">
                Sign In
              </Button>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}
