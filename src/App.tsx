import { useState, useEffect } from 'react';
import { blink } from './lib/blink';
import { Navbar } from './components/Navbar';
import { LandingPage } from './components/LandingPage';
import { AuthDialog } from './components/AuthDialog';
import { AdminPasscodeDialog } from './components/AdminPasscodeDialog';
import { PhoneEmailVerificationDialog } from './components/PhoneEmailVerificationDialog';
import { DonorDashboard } from './components/DonorDashboard';
import { RecipientDashboard } from './components/RecipientDashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { HospitalDashboard } from './components/HospitalDashboard';
import { PasswordResetPage } from './components/PasswordResetPage';
import { ChatbotWidget } from './components/ChatbotWidget';
import { Toaster } from './components/ui/toaster';
import { User } from './types';
import { getVerificationStatusViaBlink } from './lib/blinkVerificationService';
import { useToast } from './hooks/use-toast';

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  const [adminPasscodeOpen, setAdminPasscodeOpen] = useState(false);
  const [adminPasscodeVerified, setAdminPasscodeVerified] = useState(false);
  const [verificationDialogOpen, setVerificationDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showDashboard, setShowDashboard] = useState(false);
  const { toast } = useToast();

  // Handle special links (magic link, password reset) on mount
  useEffect(() => {
    const checkSpecialLinks = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const magicToken = urlParams.get('token');
      const resetToken = urlParams.get('reset_token');
      const type = urlParams.get('type');
      
      // Handle password reset link
      if (resetToken || type === 'recovery') {
        console.log('🔐 Password reset token detected');
        // The PasswordResetPage component will handle this
        return;
      }
      
      // Handle magic link verification
      if (magicToken) {
        console.log('🔗 Magic link token detected, verifying...');
        try {
          await blink.auth.verifyMagicLink(magicToken);
          console.log('✅ Magic link verified successfully');
          
          // Clean up URL by removing token
          window.history.replaceState({}, document.title, window.location.pathname);
          
          // Auth state will be handled by onAuthStateChanged listener
        } catch (error: any) {
          console.error('❌ Magic link verification failed:', error);
          // Show error to user but don't block - let them try other auth methods
        }
      }
    };
    
    checkSpecialLinks();
  }, []);

  useEffect(() => {
    const unsubscribe = blink.auth.onAuthStateChanged(async (state) => {
      console.log('🔄 onAuthStateChanged:', state.user ? state.user.email : 'signed out');

      if (state.user) {
        try {
          const authUser = state.user as any;

          // Parse metadata
          let metadata: any = {};
          if (authUser.metadata) {
            try {
              metadata = typeof authUser.metadata === 'string'
                ? JSON.parse(authUser.metadata)
                : authUser.metadata;
            } catch (e) {
              console.warn('⚠️ Failed to parse metadata');
            }
          }

          // **PRIMARY**: Get role from Blink database users table (source of truth)
          // User record is created during signup, so this should always work
          let userRole = null;
          console.log('🔍 Fetching role for user:', authUser.id, authUser.email);
          
          try {
            // Try email lookup first (more reliable than ID since ID might vary)
            const dbUsers = await (blink.db as any).users.list({ where: { email: authUser.email } });
            if (dbUsers && dbUsers.length > 0 && dbUsers[0].role) {
              userRole = dbUsers[0].role;
              console.log('✅ Role from Blink database (email lookup):', userRole);
            }
          } catch (dbError) {
            console.warn('⚠️ Failed to fetch role from Blink database by email:', dbError);
          }

          // **FALLBACK 1**: If database lookup failed, try Blink auth object
          if (!userRole) {
            userRole = authUser.role || metadata.userRole;
            if (userRole) {
              console.log('✅ Role from Blink auth (fallback 1):', userRole);
              
              // Sync role to database for future lookups
              try {
                console.log('🔄 Syncing role to database...');
                // Check if user exists in database
                const existingUsers = await (blink.db as any).users.list({ where: { email: authUser.email } });
                
                if (existingUsers && existingUsers.length > 0) {
                  // Update existing user with role
                  await (blink.db as any).users.update(existingUsers[0].id, { role: userRole });
                  console.log('✅ Updated existing user with role in database');
                } else {
                  // Create new user record with role
                  await (blink.db as any).users.create({
                    id: authUser.id,
                    email: authUser.email,
                    role: userRole,
                    displayName: authUser.displayName || metadata.fullName || authUser.email,
                    phone: authUser.phone || metadata.phone || '',
                    emailVerified: authUser.emailVerified ? 1 : 0,
                    phoneVerified: 0,
                    metadata: JSON.stringify(metadata),
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                    lastSignIn: new Date().toISOString()
                  });
                  console.log('✅ Created new user with role in database');
                }
              } catch (syncError) {
                console.warn('⚠️ Failed to sync role to database (non-fatal):', syncError);
              }
            } else {
              console.warn('⚠️ No role in Blink auth either');
            }
          }

          // **FALLBACK 2**: If still no role, prompt user to sign up with a role
          if (!userRole) {
            console.warn('⚠️ No role found in any source - prompting user to sign up with a role');
            toast({
              title: 'Role Not Found',
              description: 'Please sign up again to select your role (donor, recipient, hospital, or admin).',
              variant: 'destructive',
            });
            // Sign out the user so they can sign up properly
            try {
              await blink.auth.logout();
            } catch (logoutError) {
              console.warn('Logout during role fix failed:', logoutError);
            }
            setLoading(false);
            setUser(null);
            setShowDashboard(false);
            setAuthDialogOpen(true);
            return;
          }

          // Normalize and validate role
          const normalizedRole = (userRole || '').trim().toLowerCase() as 'admin' | 'donor' | 'recipient' | 'hospital';
          const validRoles = ['admin', 'donor', 'recipient', 'hospital'];

          if (!validRoles.includes(normalizedRole)) {
            console.warn('❌ Invalid role:', normalizedRole);
            setLoading(false);
            setUser(null);
            setShowDashboard(false);
            setAuthDialogOpen(true);
            return;
          }

          const userData: User = {
            id: authUser.id,
            email: authUser.email || '',
            role: normalizedRole,
            fullName: authUser.displayName || metadata.fullName || authUser.email || '',
            phone: authUser.phone || '',
            dateOfBirth: '',
            bloodType: metadata.bloodType || '',
            createdAt: authUser.createdAt || new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };

          console.log('✅ Auth successful:', userData.email, 'Role:', userData.role);
          
          // Check if email is verified (REQUIRED by Blink SDK)
          // **SKIP EMAIL VERIFICATION FOR ADMIN USERS**
          if (normalizedRole !== 'admin') {
            // Convert various formats to boolean
            const emailVerified = authUser.emailVerified || authUser.email_verified;
            const isEmailVerified = emailVerified === true || emailVerified === 1 || String(emailVerified) === '1' || String(emailVerified) === 'true';
            
            console.log('📧 Email verification status:', isEmailVerified, '(raw value:', emailVerified, ')');
            if (!isEmailVerified) {
              console.log('⚠️ Email not verified - blocking dashboard access');
              console.log('💡 User must click the verification link sent to:', authUser.email);
              // Don't set user to prevent dashboard access
              setUser(null);
              setShowDashboard(false);
              setLoading(false);
              return;
            }
          } else {
            console.log('✅ Admin user - skipping email verification requirement');
          }
          
          setUser(userData);

          // Check verification status for donors and recipients only
          // **ADMIN USERS DO NOT REQUIRE EMAIL OR PHONE VERIFICATION**
          if (normalizedRole === 'donor' || normalizedRole === 'recipient') {
            const verificationStatus = await getVerificationStatusViaBlink();
            console.log('📋 Verification status via Blink:', verificationStatus);

            if (!verificationStatus.fullyVerified) {
              console.log('⚠️ User not fully verified - showing verification dialog');
              setVerificationDialogOpen(true);
              setShowDashboard(false);
            } else {
              console.log('✅ User fully verified - showing dashboard');
              setShowDashboard(true);
            }
          } else if (normalizedRole === 'admin') {
            // Admin users bypass email/phone verification - only passcode required
            console.log('✅ Admin user - bypassing email/phone verification, checking passcode');
            // Handle admin passcode requirement
            if (adminPasscodeVerified) {
              setShowDashboard(true);
            } else {
              setAdminPasscodeOpen(true);
              setShowDashboard(false);
            }
          } else {
            // Hospital users go straight to dashboard
            setShowDashboard(true);
          }
        } catch (error) {
          console.error('❌ Error loading user data:', error);
          setLoading(false);
        }
      } else {
        console.log('🚪 User signed out');
        setUser(null);
        setShowDashboard(false);
      }

      setLoading(false);
    });

    return unsubscribe;
  }, [adminPasscodeVerified]);

  const handleAuthSuccess = async (userId?: string, role?: string) => {
    console.log('handleAuthSuccess called - waiting for auth state to propagate');
    
    // For donors/recipients, show verification dialog; for others, close auth dialog
    if (role === 'donor' || role === 'recipient') {
      console.log('📱 Showing verification dialog for', role);
      setAuthDialogOpen(false);
      // Verification dialog will be shown by onAuthStateChanged listener
    } else {
      // The onAuthStateChanged listener will handle setting user and showDashboard
      // We just need to close the dialog
      // Use a longer timeout to ensure auth state has propagated
      setTimeout(() => {
        console.log('Closing auth dialog after auth state change');
        setAuthDialogOpen(false);
      }, 500);
    }
  };

  const handleLogout = async () => {
    try {
      console.log('Logout initiated for user:', user?.email, 'role:', user?.role);
      await blink.auth.logout();
      setUser(null);
      setShowDashboard(false);
      setAdminPasscodeVerified(false);
      setAuthDialogOpen(false);
      console.log('Logout completed successfully');
    } catch (error) {
      console.error('Logout error:', error);
      // Force logout even if there's an error
      setUser(null);
      setShowDashboard(false);
      setAdminPasscodeVerified(false);
      setAuthDialogOpen(false);
    }
  };

  const handleAdminPasscodeSuccess = () => {
    setAdminPasscodeVerified(true);
    setShowDashboard(true);
  };

  const handleVerificationSuccess = () => {
    console.log('✅ Verification successful - closing dialog and showing dashboard');
    setVerificationDialogOpen(false);
    setShowDashboard(true);
  };

  const renderDashboard = () => {
    if (!user) {
      console.log('renderDashboard: No user found');
      return null;
    }

    // Normalize role: trim whitespace and convert to lowercase for comparison
    const normalizedRole = (user.role || '').trim().toLowerCase();
    
    console.log('renderDashboard: Rendering dashboard for role:', user.role, 'normalized:', normalizedRole, 'User:', user.email);
    
    switch (normalizedRole) {
      case 'donor':
        console.log('renderDashboard: Rendering DonorDashboard');
        return <DonorDashboard user={user} />;
      case 'recipient':
        console.log('renderDashboard: Rendering RecipientDashboard');
        return <RecipientDashboard user={user} />;
      case 'hospital':
        console.log('renderDashboard: Rendering HospitalDashboard');
        return <HospitalDashboard user={user} />;
      case 'admin':
        console.log('renderDashboard: Rendering AdminDashboard');
        return <AdminDashboard user={user} />;
      default:
        console.error('renderDashboard: Unknown role:', user.role, 'normalized:', normalizedRole);
        // Graceful fallback: show donor dashboard for unknown roles
        console.warn('Unknown role - falling back to DonorDashboard');
        return <DonorDashboard user={user} />;
    }
  };

  // Check if this is a password reset page
  const urlParams = new URLSearchParams(window.location.search);
  const isPasswordResetPage = urlParams.has('reset_token') || urlParams.get('type') === 'recovery';
  
  if (isPasswordResetPage) {
    return <PasswordResetPage />;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar
        onAuthClick={() => setAuthDialogOpen(true)}
        isAuthenticated={!!user}
        userRole={user?.role}
        onLogout={handleLogout}
      />

      {showDashboard && user ? renderDashboard() : <LandingPage onGetStarted={() => setAuthDialogOpen(true)} />}

      <AuthDialog
        open={authDialogOpen}
        onOpenChange={setAuthDialogOpen}
        onSuccess={handleAuthSuccess}
      />

      <AdminPasscodeDialog
        open={adminPasscodeOpen}
        onOpenChange={setAdminPasscodeOpen}
        onSuccess={handleAdminPasscodeSuccess}
      />

      {user && (
        <PhoneEmailVerificationDialog
          open={verificationDialogOpen}
          onOpenChange={setVerificationDialogOpen}
          userId={user.id}
          userEmail={user.email}
          userPhone={user.phone}
          onSuccess={handleVerificationSuccess}
        />
      )}

      <Toaster />
      
      {/* AI Chatbot Widget - Available on all pages */}
      <ChatbotWidget />
    </div>
  );
}

export default App; 