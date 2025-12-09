import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Textarea } from './ui/textarea';
import { Badge } from './ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import { blink } from '../lib/blink';
import { useToast } from '../hooks/use-toast';
import { User, Donor } from '../types';
import { Heart, Activity, MapPin, Calendar, Bell, MessageSquare, Send, AlertCircle, Building2, Shield, Lock } from 'lucide-react';
import { ContactInfoUpdateDialog } from './ContactInfoUpdateDialog';
import { MedicalReportUpload } from './MedicalReportUpload';
import { isDonorProfileComplete, getDonorMissingFields } from '../lib/profileCompletion';

interface DonorDashboardProps {
  user: User;
}

interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  relatedId: string;
  isRead: number;
  createdAt: string;
}

interface Message {
  id: string;
  matchId: string;
  senderId: string;
  senderRole: string;
  message: string;
  createdAt: string;
  isRead: number;
}

interface Match {
  id: string;
  organType: string;
  compatibilityScore: number;
  status: string;
  matchDate: string;
}

export function DonorDashboard({ user }: DonorDashboardProps) {
  // Role-based access control: Only allow donors to view this dashboard
  if (user.role !== 'donor') {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-8">
          <h1 className="text-2xl font-bold text-destructive mb-2">Access Denied</h1>
          <p className="text-muted-foreground">
            You do not have permission to access the Donor Dashboard. 
            Your current role is: <span className="font-semibold">{user.role}</span>
          </p>
        </div>
      </div>
    );
  }

  const [donor, setDonor] = useState<Donor | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [showMessaging, setShowMessaging] = useState(false);
  const [messagingTarget, setMessagingTarget] = useState<'admin' | 'hospital'>('admin');
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [selectedHospitalId, setSelectedHospitalId] = useState<string>('');
  const [showContactVerification, setShowContactVerification] = useState(false);
  const [userVerificationStatus, setUserVerificationStatus] = useState({ emailVerified: false, phoneVerified: false });
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    organType: '',
    bloodType: '',
    medicalHistory: '',
    location: '',
    weight: '',
    height: '',
    healthStatus: 'healthy'
  });

  useEffect(() => {
    loadDonorProfile();
    checkVerificationStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id]);

  // Auto-enable editing for new donors
  useEffect(() => {
    if (!loading && !donor) {
      setEditing(true);
    }
  }, [loading, donor]);

  const checkVerificationStatus = async () => {
    try {
      const users = await (blink.db as any).users.list({ where: { id: user.id } });
      if (users && users.length > 0) {
        const userData = users[0];
        setUserVerificationStatus({
          emailVerified: Number(userData.emailVerified || 0) > 0,
          phoneVerified: Number(userData.phoneVerified || 0) > 0,
        });
      }
    } catch (error) {
      console.error('Error checking verification status:', error);
    }
  };

  const loadDonorProfile = async () => {
    try {
      // Fetch all donors - Blink SDK returns full list
      const allDonors = await (blink.db as any).donors.list();
      
      // Filter by user ID client-side
      const userDonors = allDonors.filter((d: Donor) => d.userId === user.id);

      // Track donor location for hospital filtering
      let donorLocationForFiltering = '';
      
      if (userDonors.length > 0) {
        const donorData = userDonors[0];
        setDonor(donorData);
        donorLocationForFiltering = donorData.location || '';
        setFormData({
          organType: donorData.organType || '',
          bloodType: donorData.bloodType || '',
          medicalHistory: donorData.medicalHistory || '',
          location: donorData.location || '',
          weight: donorData.weight?.toString() || '',
          height: donorData.height?.toString() || '',
          healthStatus: donorData.healthStatus || 'healthy'
        });

        // Load matches for this donor and enrich with recipient names
        const allMatches = await (blink.db as any).organMatches.list();
        const donorMatches = allMatches.filter((m: any) => m.donorId === donorData.id);
        
        // Enrich matches with recipient names
        const allRecipients = await (blink.db as any).recipients.list();
        const allUsers = await (blink.db as any).users.list();
        const userMap = new Map(allUsers.map((u: any) => [u.id, u]));
        
        const enrichedMatches = donorMatches.map((match: any) => {
          const recipient = allRecipients.find((r: any) => r.id === match.recipientId);
          const recipientUser = recipient ? userMap.get(recipient.userId) : null;
          return {
            ...match,
            donorName: user.fullName || user.email || 'You',
            recipientName: recipientUser?.displayName || recipientUser?.display_name || recipientUser?.fullName || recipientUser?.email || 'Anonymous Recipient'
          };
        });
        setMatches(enrichedMatches);

        // Load notifications
        const allNotifications = await (blink.db as any).notifications.list();
        const userNotifications = allNotifications.filter((n: any) => n.userId === user.id);
        setNotifications(userNotifications);
      }

      // Load hospitals for messaging - filter by donor location
      const allHospitals = await (blink.db as any).hospitals.list();
      const verifiedHospitals = allHospitals.filter((h: any) => Number(h.isVerified) > 0);
      
      // Filter hospitals by donor's location if available
      const donorLocationLower = donorLocationForFiltering.toLowerCase().trim();
      if (donorLocationLower) {
        // Filter hospitals that match donor's location (case-insensitive partial match)
        const locationFilteredHospitals = verifiedHospitals.filter((h: any) => {
          const hospitalLocation = (h.location || '').toLowerCase().trim();
          // Match if donor location contains hospital location or vice versa
          return hospitalLocation.includes(donorLocationLower) || 
                 donorLocationLower.includes(hospitalLocation) ||
                 hospitalLocation === donorLocationLower;
        });
        setHospitals(locationFilteredHospitals);
        console.log(`Filtered ${locationFilteredHospitals.length} hospitals for location: ${donorLocationLower}`);
      } else {
        // If no donor location, show all verified hospitals
        setHospitals(verifiedHospitals);
      }
    } catch (error) {
      console.error('Error loading donor profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = async (conversationId: string) => {
    try {
      console.log('📨 Loading messages for conversation:', conversationId);
      const allMessages = await (blink.db as any).messages.list();
      
      // Filter messages - check both snake_case and camelCase field names
      const messagesData = allMessages.filter((msg: any) => {
        const msgMatchId = msg.match_id || msg.matchId;
        return msgMatchId === conversationId;
      });
      
      console.log(`📨 Found ${messagesData.length} messages for conversation ${conversationId}`);
      
      // Sort by createdAt ascending
      messagesData.sort((a: any, b: any) => {
        const dateA = new Date(a.created_at || a.createdAt).getTime();
        const dateB = new Date(b.created_at || b.createdAt).getTime();
        return dateA - dateB;
      });
      
      // Normalize field names for consistent display
      const normalizedMessages = messagesData.map((msg: any) => ({
        id: msg.id,
        matchId: msg.match_id || msg.matchId,
        senderId: msg.sender_id || msg.senderId,
        senderRole: msg.sender_role || msg.senderRole,
        message: msg.message,
        createdAt: msg.created_at || msg.createdAt,
        isRead: msg.is_read ?? msg.isRead ?? 0,
      }));
      
      setMessages(normalizedMessages);
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return;

    // Generate conversation ID based on target (admin or hospital)
    const conversationId = messagingTarget === 'admin' 
      ? `donor_admin_${user.id}` 
      : `donor_hospital_${user.id}_${selectedHospitalId}`;

    try {
      const messageId = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const messageText = newMessage.trim();
      
      console.log('📤 Donor sending message:', { messageId, conversationId, messagingTarget });
      
      // Optimistic update - add message to UI immediately
      const optimisticMessage: Message = {
        id: messageId,
        matchId: conversationId,
        senderId: user.id,
        senderRole: 'donor',
        message: messageText,
        createdAt: new Date().toISOString(),
        isRead: 0,
      };
      
      setMessages(prev => [...prev, optimisticMessage]);
      setNewMessage('');
      
      // Use Blink SDK with camelCase field names (SDK converts to snake_case)
      await (blink.db as any).messages.create({
        id: messageId,
        matchId: conversationId,
        senderId: user.id,
        senderRole: 'donor',
        message: messageText,
        isRead: 0,
      });
      
      console.log('✅ Donor message sent successfully:', messageId);
      
      // Create notification for admin
      if (messagingTarget === 'admin') {
        const notifId = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        // Get admin users to notify
        const allUsers = await (blink.db as any).users.list();
        const adminUsers = allUsers.filter((u: any) => u.role === 'admin');
        
        for (const admin of adminUsers) {
          await (blink.db as any).notifications.create({
            id: `${notifId}_${admin.id}`,
            userId: admin.id,
            title: 'New Message from Donor',
            message: 'You have a new message from a donor.',
            type: 'message',
            relatedId: conversationId,
            isRead: 0,
          });
        }
      }
      
      toast({
        title: 'Message Sent',
        description: messagingTarget === 'admin' 
          ? 'Your message has been sent to the administrator.' 
          : 'Your message has been sent to the hospital.',
      });
      
      // Reload messages to ensure sync
      setTimeout(() => loadMessages(conversationId), 500);
    } catch (error: any) {
      console.error('❌ Error sending donor message:', error);
      // Remove optimistic message on failure
      setMessages(prev => prev.filter(m => m.id !== `msg_${Date.now().toString().slice(0, 10)}`));
      toast({
        title: 'Error',
        description: error.message || 'Failed to send message.',
        variant: 'destructive',
      });
    }
  };

  const handleOpenMessaging = async (match: Match) => {
    setSelectedMatch(match);
    // When donor clicks message on a match, open messaging to admin/hospital instead of recipient
    setMessagingTarget('admin');
    const conversationId = `donor_admin_${user.id}`;
    await loadMessages(conversationId);
    setShowMessaging(true);
  };

  const handleOpenAdminChat = async () => {
    setMessagingTarget('admin');
    const conversationId = `donor_admin_${user.id}`;
    await loadMessages(conversationId);
    setShowMessaging(true);
  };

  const handleOpenHospitalChat = async (hospitalId: string) => {
    setMessagingTarget('hospital');
    setSelectedHospitalId(hospitalId);
    const conversationId = `donor_hospital_${user.id}_${hospitalId}`;
    await loadMessages(conversationId);
    setShowMessaging(true);
  };

  const markNotificationAsRead = async (notificationId: string) => {
    try {
      await (blink.db as any).notifications.update(notificationId, {
        isRead: 1
      });

      loadDonorProfile();
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const handleSave = async () => {
    try {
      // Validate required fields
      if (!formData.organType) {
        toast({
          title: 'Validation Error',
          description: 'Please select an organ type.',
          variant: 'destructive',
        });
        return;
      }

      if (!formData.bloodType) {
        toast({
          title: 'Validation Error',
          description: 'Please select your blood type.',
          variant: 'destructive',
        });
        return;
      }

      if (donor) {
        await (blink.db as any).donors.update(donor.id, {
          organType: formData.organType,
          bloodType: formData.bloodType,
          medicalHistory: formData.medicalHistory,
          location: formData.location,
          weight: parseFloat(formData.weight) || undefined,
          height: parseFloat(formData.height) || undefined,
          healthStatus: formData.healthStatus,
          lastCheckupDate: new Date().toISOString()
        });

      } else {
        const donorId = `donor_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        await (blink.db as any).donors.create({
          id: donorId,
          userId: user.id,
          organType: formData.organType,
          bloodType: formData.bloodType,
          medicalHistory: formData.medicalHistory,
          healthStatus: formData.healthStatus,
          isAvailable: '1',
          registrationDate: new Date().toISOString(),
          location: formData.location,
          weight: parseFloat(formData.weight) || undefined,
          height: parseFloat(formData.height) || undefined
        });

        // Notify hospitals in the same location about new donor
        if (formData.location) {
          try {
            const allHospitals = await (blink.db as any).hospitals.list();
            const locationHospitals = allHospitals.filter((h: any) => {
              const hospitalLocation = (h.location || '').toLowerCase().trim();
              const donorLocation = formData.location.toLowerCase().trim();
              return hospitalLocation === donorLocation && Number(h.isVerified) > 0;
            });
            
            for (const hospital of locationHospitals) {
              const notifId = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
              await (blink.db as any).notifications.create({
                id: notifId,
                userId: hospital.userId,
                title: '🫀 New Donor Registered',
                message: `A new ${formData.organType} donor (${formData.bloodType}) has registered in ${formData.location}.`,
                type: 'new_donor',
                relatedId: donorId,
                isRead: 0,
                createdAt: new Date().toISOString()
              });
              console.log('✅ New donor notification sent to hospital:', hospital.hospitalName);
            }
          } catch (notifError) {
            console.warn('⚠️ Failed to send hospital notifications:', notifError);
          }
        }

      }

      toast({
        title: 'Success!',
        description: 'Your donor profile has been updated.',
      });

      setEditing(false);
      loadDonorProfile();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update profile.',
        variant: 'destructive',
      });
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64">Loading...</div>;
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Badge variant="secondary" className="text-xs font-semibold uppercase tracking-wide">
              Donor Portal
            </Badge>
          </div>
          <h1 className="text-3xl font-bold">Donor Dashboard</h1>
          <p className="text-muted-foreground">Welcome back, {user.fullName}</p>
        </div>
        <div className="flex gap-2 items-center">
          <Badge variant={donor ? 'default' : 'secondary'} className="text-sm">
            {donor ? 'Active Donor' : 'Profile Incomplete'}
          </Badge>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Donation Status</CardTitle>
            <Heart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {donor && Number(donor.isAvailable) > 0 ? 'Available' : 'Not Available'}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Health Status</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold capitalize">{formData.healthStatus}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Matches</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{matches.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Notifications</CardTitle>
            <Bell className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {notifications.filter(n => n.isRead === 0).length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Profile Form */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Donor Profile</CardTitle>
              <CardDescription>
                {donor ? 'Manage your donation information' : 'Complete your donor registration to start saving lives'}
              </CardDescription>
            </div>
            {donor && (
              <Button onClick={() => setEditing(!editing)} variant="outline">
                {editing ? 'Cancel' : 'Edit'}
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="organType">Organ Type</Label>
              <Select
                value={formData.organType}
                onValueChange={(value) => setFormData({ ...formData, organType: value })}
                disabled={!editing}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select organ type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="kidney">Kidney</SelectItem>
                  <SelectItem value="liver">Liver</SelectItem>
                  <SelectItem value="heart">Heart</SelectItem>
                  <SelectItem value="lung">Lung</SelectItem>
                  <SelectItem value="pancreas">Pancreas</SelectItem>
                  <SelectItem value="cornea">Cornea</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="bloodType">Blood Type</Label>
              <Select
                value={formData.bloodType}
                onValueChange={(value) => setFormData({ ...formData, bloodType: value })}
                disabled={!editing}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select blood type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="A+">A+</SelectItem>
                  <SelectItem value="A-">A-</SelectItem>
                  <SelectItem value="B+">B+</SelectItem>
                  <SelectItem value="B-">B-</SelectItem>
                  <SelectItem value="AB+">AB+</SelectItem>
                  <SelectItem value="AB-">AB-</SelectItem>
                  <SelectItem value="O+">O+</SelectItem>
                  <SelectItem value="O-">O-</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                placeholder="City, State"
                disabled={!editing}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="healthStatus">Health Status</Label>
              <Select
                value={formData.healthStatus}
                onValueChange={(value) => setFormData({ ...formData, healthStatus: value })}
                disabled={!editing}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="healthy">Healthy</SelectItem>
                  <SelectItem value="good">Good</SelectItem>
                  <SelectItem value="fair">Fair</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="weight">Weight (kg)</Label>
              <Input
                id="weight"
                type="number"
                value={formData.weight}
                onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                placeholder="70"
                disabled={!editing}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="height">Height (cm)</Label>
              <Input
                id="height"
                type="number"
                value={formData.height}
                onChange={(e) => setFormData({ ...formData, height: e.target.value })}
                placeholder="170"
                disabled={!editing}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="medicalHistory">Medical History</Label>
            <Textarea
              id="medicalHistory"
              value={formData.medicalHistory}
              onChange={(e) => setFormData({ ...formData, medicalHistory: e.target.value })}
              placeholder="Any relevant medical conditions or history..."
              rows={4}
              disabled={!editing}
            />
          </div>

          {(editing || !donor) && (
            <Button onClick={handleSave} className="w-full">
              {donor ? 'Save Changes' : 'Complete Registration'}
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Medical Reports Section */}
      {donor && (
        <MedicalReportUpload userId={user.id} userType="donor" />
      )}

      {/* Notifications */}
      {notifications.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
            <CardDescription>Recent updates about your donations</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`flex items-start gap-3 p-3 rounded-lg border ${
                    notification.isRead === 0 ? 'bg-secondary/50' : 'bg-background'
                  }`}
                >
                  <Bell className="h-5 w-5 text-primary mt-0.5" />
                  <div className="flex-1">
                    <div className="font-medium">{notification.title}</div>
                    <div className="text-sm text-muted-foreground">{notification.message}</div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {new Date(notification.createdAt).toLocaleString()}
                    </div>
                  </div>
                  {notification.isRead === 0 && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => markNotificationAsRead(notification.id)}
                    >
                      Mark as Read
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Contact Admin/Hospital Section */}
      <Card>
        <CardHeader>
          <CardTitle>Contact Support</CardTitle>
          <CardDescription>Message administrators or hospitals for assistance with your donation</CardDescription>
        </CardHeader>
        <CardContent>
          {/* Profile Incomplete Warning */}
          {!isDonorProfileComplete(donor) && (
            <div className="mb-4 p-4 border border-amber-500/30 bg-amber-500/10 rounded-lg">
              <div className="flex items-start gap-3">
                <Lock className="h-5 w-5 text-amber-500 mt-0.5" />
                <div>
                  <div className="font-medium text-amber-700 dark:text-amber-400">Complete Your Profile to Chat</div>
                  <div className="text-sm text-amber-600 dark:text-amber-500 mt-1">
                    You must complete your donor profile before you can contact administrators or hospitals.
                  </div>
                  <div className="text-sm text-muted-foreground mt-2">
                    <span className="font-medium">Missing fields:</span> {getDonorMissingFields(donor).join(', ')}
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="mt-3"
                    onClick={() => setEditing(true)}
                  >
                    Complete Profile
                  </Button>
                </div>
              </div>
            </div>
          )}

          <div className={`space-y-4 ${!isDonorProfileComplete(donor) ? 'opacity-50 pointer-events-none' : ''}`}>
            {/* Contact Admin */}
            <div className="flex items-center justify-between p-4 border rounded-lg bg-secondary/30">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-full">
                  <Shield className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <div className="font-medium">System Administrator</div>
                  <div className="text-sm text-muted-foreground">Contact for match inquiries, general support</div>
                </div>
              </div>
              <Button onClick={handleOpenAdminChat} disabled={!isDonorProfileComplete(donor)}>
                {!isDonorProfileComplete(donor) && <Lock className="h-4 w-4 mr-1" />}
                <MessageSquare className="h-4 w-4 mr-1" />
                Admin Chat
              </Button>
            </div>

            {/* Contact Hospitals */}
            <div className="space-y-2">
              <div className="text-sm font-medium text-muted-foreground">
                Available Hospitals {formData.location && <span className="text-xs">in {formData.location}</span>}
              </div>
              {hospitals.length === 0 ? (
                <div className="p-4 border rounded-lg bg-muted/30 text-center">
                  <Building2 className="h-8 w-8 mx-auto mb-2 text-muted-foreground opacity-50" />
                  <p className="text-sm text-muted-foreground">
                    {formData.location 
                      ? `No hospitals found in ${formData.location}. Update your location to see hospitals in your area.`
                      : 'Add your location in your profile to see hospitals in your area.'
                    }
                  </p>
                </div>
              ) : (
                hospitals.map((hospital) => (
                  <div
                    key={hospital.id}
                    className="flex items-center justify-between p-4 border rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-500/10 rounded-full">
                        <Building2 className="h-5 w-5 text-blue-500" />
                      </div>
                      <div>
                        <div className="font-medium">{hospital.hospitalName || hospital.hospital_name}</div>
                        <div className="text-sm text-muted-foreground">{hospital.location}</div>
                      </div>
                    </div>
                    <Button 
                      variant="outline" 
                      onClick={() => handleOpenHospitalChat(hospital.id)}
                      disabled={!isDonorProfileComplete(donor)}
                    >
                      {!isDonorProfileComplete(donor) && <Lock className="h-4 w-4 mr-1" />}
                      <MessageSquare className="h-4 w-4 mr-1" />
                      Hospital Chat
                    </Button>
                  </div>
                ))
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Matches */}
      {matches.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Your Matches</CardTitle>
            <CardDescription>View your organ donation matches (contact admin or hospital for inquiries)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {matches.map((match: any) => (
                <div
                  key={match.id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div className="space-y-1">
                    <div className="font-medium">
                      Recipient: {match.recipientName || `Match #${match.id.slice(-8)}`}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Organ: {match.organType} | Compatibility: {match.compatibilityScore}%
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(match.matchDate).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="flex gap-2 items-center">
                    <Badge variant={match.status === 'approved' ? 'default' : 'secondary'}>
                      {match.status}
                    </Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleOpenMessaging(match)}
                    >
                      <Shield className="h-4 w-4 mr-1" />
                      Contact Admin
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Messaging Dialog - Now for Admin/Hospital only */}
      <Dialog open={showMessaging} onOpenChange={setShowMessaging}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {messagingTarget === 'admin' ? (
                <span className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Admin Chat
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Building2 className="h-5 w-5" />
                  Hospital Chat
                </span>
              )}
            </DialogTitle>
            <DialogDescription>
              {messagingTarget === 'admin' 
                ? 'Contact the system administrator for support with your donation process'
                : `Contact ${hospitals.find(h => h.id === selectedHospitalId)?.hospitalName || hospitals.find(h => h.id === selectedHospitalId)?.hospital_name || 'Hospital'} for medical inquiries`
              }
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {/* Notice about messaging restriction */}
            <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-amber-500 mt-0.5" />
                <div className="text-sm text-amber-700 dark:text-amber-400">
                  For privacy and security, donors communicate with administrators and hospitals only. 
                  Direct messaging with recipients is not available.
                </div>
              </div>
            </div>

            <div className="h-80 overflow-y-auto border rounded-lg p-4 space-y-3">
              {messages.length === 0 ? (
                <div className="text-center text-muted-foreground py-8">
                  No messages yet. Start the conversation!
                </div>
              ) : (
                messages.map((msg: Message) => {
                  const isOwnMessage = msg.senderId === user.id || msg.senderRole === 'donor';
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${
                        isOwnMessage ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      <div
                        className={`max-w-[70%] rounded-lg p-3 ${
                          isOwnMessage
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-secondary'
                        }`}
                      >
                        <div className="text-xs opacity-70 mb-1">
                          {isOwnMessage ? 'You' : msg.senderRole === 'admin' ? '👨‍💼 Admin' : '🏥 Hospital'}
                        </div>
                        <div className="text-sm">{msg.message}</div>
                        <div className="text-xs opacity-70 mt-1">
                          {new Date(msg.createdAt).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            <div className="flex gap-2">
              <Input
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder={messagingTarget === 'admin' ? "Message to administrator..." : "Message to hospital..."}
                onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
              />
              <Button onClick={handleSendMessage}>
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Contact Info Verification Dialog */}
      <ContactInfoUpdateDialog
        open={showContactVerification}
        onOpenChange={setShowContactVerification}
        userId={user.id}
        currentEmail={user.email}
        currentPhone={user.phone || ''}
        onSuccess={() => {
          toast({
            title: 'Success!',
            description: 'Your contact information has been verified.',
          });
          checkVerificationStatus();
        }}
      />

    </div>
  );
}