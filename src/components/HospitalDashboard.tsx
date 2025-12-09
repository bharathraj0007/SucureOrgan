import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Badge } from './ui/badge';
import { blink } from '../lib/blink';
import { useToast } from '../hooks/use-toast';
import { User } from '../types';
import { Hospital, Building2, Users, Heart, MapPin, Phone, Mail, FileText, CheckCircle, XCircle, MessageSquare, Bell, AlertTriangle, UserPlus, Calendar, Activity, RefreshCw } from 'lucide-react';
import { HospitalAdminChat } from './HospitalAdminChat';
import { HospitalPatientChat } from './HospitalPatientChat';
import { HospitalReportAccess } from './HospitalReportAccess';

interface HospitalData {
  id: string;
  userId: string;
  hospitalName: string;
  location: string;
  address: string;
  contactPerson: string;
  contactEmail: string;
  contactPhone: string;
  registrationDate: string;
  isVerified: boolean;
}

interface DonorData {
  id: string;
  userId: string;
  organType: string;
  bloodType: string;
  healthStatus: string;
  isAvailable: boolean;
  location: string;
  weight: number;
  height: number;
  registrationDate: string;
  // Enriched fields
  userName: string;
  userEmail: string;
}

interface RecipientData {
  id: string;
  userId: string;
  organNeeded: string;
  bloodType: string;
  urgencyLevel: string;
  medicalCondition: string;
  location: string;
  matchStatus: string;
  registrationDate: string;
  // Enriched fields
  userName: string;
  userEmail: string;
}

interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  relatedId: string;
  isRead: number;
  createdAt: string;
}

interface HospitalDashboardProps {
  user: User;
}

export function HospitalDashboard({ user }: HospitalDashboardProps) {
  // Role-based access control: Only allow hospitals to view this dashboard
  if (user.role !== 'hospital') {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-8">
          <h1 className="text-2xl font-bold text-destructive mb-2">Access Denied</h1>
          <p className="text-muted-foreground">
            You do not have permission to access the Hospital Dashboard. 
            Your current role is: <span className="font-semibold">{user.role}</span>
          </p>
        </div>
      </div>
    );
  }

  const [hospitalData, setHospitalData] = useState<HospitalData | null>(null);
  const [donors, setDonors] = useState<DonorData[]>([]);
  const [recipients, setRecipients] = useState<RecipientData[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [refreshingNotifications, setRefreshingNotifications] = useState(false);
  const { toast } = useToast();

  // Hospital registration form
  const [hospitalName, setHospitalName] = useState('');
  const [location, setLocation] = useState('');
  const [address, setAddress] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [contactEmail, setContactEmail] = useState(user.email);
  const [contactPhone, setContactPhone] = useState('');

  const loadLocationBasedData = useCallback(async (hospitalLocation: string) => {
    try {
      // Load all users first for name enrichment
      const allUsers = await (blink.db as any).users.list();
      const userMap = new Map(allUsers.map((u: any) => [u.id, u]));

      // Load donors from the same location via Blink SDK
      const donorsList = await (blink.db as any).donors.list({ where: { location: hospitalLocation } });
      if (donorsList) {
        const mappedDonors: DonorData[] = donorsList.map((d: any) => {
          const user: any = userMap.get(d.userId);
          return {
            id: d.id,
            userId: d.userId,
            organType: d.organType,
            bloodType: d.bloodType || '',
            healthStatus: d.healthStatus || 'healthy',
            isAvailable: Boolean(d.isAvailable ?? false),
            location: d.location || '',
            weight: d.weight || 0,
            height: d.height || 0,
            registrationDate: d.registrationDate,
            userName: user?.displayName || user?.display_name || user?.fullName || user?.email || 'Unknown',
            userEmail: user?.email || 'N/A',
          };
        });
        setDonors(mappedDonors);
      }

      // Load recipients from the same location via Blink SDK
      const recipientsList = await (blink.db as any).recipients.list({ where: { location: hospitalLocation } });
      if (recipientsList) {
        const mappedRecipients: RecipientData[] = recipientsList.map((r: any) => {
          const user: any = userMap.get(r.userId);
          return {
            id: r.id,
            userId: r.userId,
            organNeeded: r.organNeeded,
            bloodType: r.bloodType || '',
            urgencyLevel: r.urgencyLevel,
            medicalCondition: r.medicalCondition,
            location: r.location || '',
            matchStatus: r.matchStatus || 'waiting',
            registrationDate: r.registrationDate,
            userName: user?.displayName || user?.display_name || user?.fullName || user?.email || 'Unknown',
            userEmail: user?.email || 'N/A',
          };
        });
        setRecipients(mappedRecipients);
      }
    } catch (error: any) {
      console.error('Error loading location-based data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load donors and recipients',
        variant: 'destructive',
      });
    }
  }, [toast]);

  const loadHospitalData = useCallback(async () => {
    try {
      setLoading(true);

      // Load hospital data via Blink SDK
      const hospitals = await (blink.db as any).hospitals.list({ where: { userId: user.id }, limit: 1 });
      const hospital = hospitals?.[0] ?? null;

      if (hospital) {
        const hospitalData: HospitalData = {
          id: hospital.id,
          userId: hospital.userId,
          hospitalName: hospital.hospitalName || '',
          location: hospital.location,
          address: (hospital.address || '') as string,
          contactPerson: (hospital.contactPerson || '') as string,
          contactEmail: (hospital.contactEmail || '') as string,
          contactPhone: (hospital.contactPhone || '') as string,
          registrationDate: hospital.registrationDate || new Date().toISOString(),
          isVerified: Boolean(hospital.isVerified ?? false),
        };
        setHospitalData(hospitalData);

        // Load donors and recipients from the same location
        await loadLocationBasedData(hospitalData.location);
        
        // Load notifications for this hospital
        await loadNotifications();
      }
    } catch (error: any) {
      console.error('Error loading hospital data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load hospital data',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [user.id, toast, loadLocationBasedData]);

  const loadNotifications = useCallback(async () => {
    try {
      setRefreshingNotifications(true);
      const allNotifications = await (blink.db as any).notifications.list();
      // Filter notifications for this user (hospital user)
      const userNotifications = allNotifications.filter((n: Notification) => n.userId === user.id);
      // Sort by date descending (newest first)
      userNotifications.sort((a: Notification, b: Notification) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      setNotifications(userNotifications);
    } catch (error) {
      console.error('Error loading notifications:', error);
    } finally {
      setRefreshingNotifications(false);
    }
  }, [user.id]);

  const markNotificationAsRead = async (notificationId: string) => {
    try {
      await (blink.db as any).notifications.update(notificationId, {
        isRead: 1
      });
      // Update local state
      setNotifications(prev => prev.map(n => 
        n.id === notificationId ? { ...n, isRead: 1 } : n
      ));
      toast({
        title: 'Notification marked as read',
        description: 'The notification has been updated.',
      });
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const markAllNotificationsAsRead = async () => {
    try {
      const unreadNotifications = notifications.filter(n => n.isRead === 0);
      for (const notification of unreadNotifications) {
        await (blink.db as any).notifications.update(notification.id, {
          isRead: 1
        });
      }
      // Update local state
      setNotifications(prev => prev.map(n => ({ ...n, isRead: 1 })));
      toast({
        title: 'All notifications marked as read',
        description: `${unreadNotifications.length} notification(s) updated.`,
      });
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'new_donor':
        return <UserPlus className="h-4 w-4 text-green-500" />;
      case 'new_recipient':
        return <Users className="h-4 w-4 text-blue-500" />;
      case 'match_created':
        return <Heart className="h-4 w-4 text-red-500" />;
      case 'verification_approved':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'verification_pending':
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      case 'message':
        return <MessageSquare className="h-4 w-4 text-primary" />;
      case 'appointment':
        return <Calendar className="h-4 w-4 text-purple-500" />;
      case 'status_update':
        return <Activity className="h-4 w-4 text-orange-500" />;
      default:
        return <Bell className="h-4 w-4 text-primary" />;
    }
  };

  useEffect(() => {
    loadHospitalData();
  }, [loadHospitalData]);



  const handleRegisterHospital = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegistering(true);

    try {
      // Create hospital record via Blink SDK
      const hospitalRecord = await (blink.db as any).hospitals.create({
        userId: user.id,
        hospitalName: hospitalName,
        location: location,
        address: address,
        contactPerson: contactPerson,
        contactEmail: contactEmail,
        contactPhone: contactPhone,
        isVerified: '0',
      });

      // Fetch all admin users to send notifications
      try {
        const admins = await (blink.db as any).users.list({ where: { role: 'admin' } });
        
        if (admins && admins.length > 0) {
          // Create notification for each admin
          for (const admin of admins) {
            const notificationId = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            await (blink.db as any).notifications.create({
              id: notificationId,
              userId: admin.id,
              title: 'New Hospital Registration',
              message: `${hospitalName} (${location}) has registered and is pending verification.`,
              type: 'hospital_registration',
              relatedId: hospitalRecord.id,
              isRead: 0,
              createdAt: new Date().toISOString()
            });
            
            console.log('✅ Notification created for admin:', admin.email);
          }
        } else {
          console.warn('⚠️ No admin users found to notify');
        }
      } catch (notificationError) {
        console.warn('⚠️ Failed to create admin notification:', notificationError);
        // Don't throw - still allow registration even if notification fails
      }

      toast({
        title: 'Success',
        description: 'Hospital registered successfully! Awaiting admin verification.',
      });

      // Reload hospital data
      await loadHospitalData();
    } catch (error: any) {
      console.error('Error registering hospital:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to register hospital',
        variant: 'destructive',
      });
    } finally {
      setRegistering(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Hospital registration form
  if (!hospitalData) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Hospital className="h-6 w-6" />
              Register Your Hospital
            </CardTitle>
            <CardDescription>
              Register your hospital to access donor and recipient information in your area
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleRegisterHospital} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="hospitalName">Hospital Name *</Label>
                <Input
                  id="hospitalName"
                  value={hospitalName}
                  onChange={(e) => setHospitalName(e.target.value)}
                  placeholder="e.g., City General Hospital"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="location">Location/City *</Label>
                <Input
                  id="location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., New York, Mumbai, London"
                  required
                />
                <p className="text-xs text-muted-foreground">
                  You will only see donors and recipients from this location
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Full Address</Label>
                <Input
                  id="address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street address, city, state, zip"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="contactPerson">Contact Person *</Label>
                <Input
                  id="contactPerson"
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  placeholder="e.g., Dr. John Smith"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="contactEmail">Contact Email *</Label>
                <Input
                  id="contactEmail"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="contactPhone">Contact Phone *</Label>
                <Input
                  id="contactPhone"
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="e.g., +1 234 567 8900"
                  required
                />
              </div>

              <Button type="submit" className="w-full" disabled={registering}>
                {registering ? 'Registering...' : 'Register Hospital'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Hospital dashboard
  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Building2 className="h-8 w-8 text-primary" />
              {hospitalData.hospitalName}
            </h1>
            <p className="text-muted-foreground mt-1 flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              {hospitalData.location}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant={hospitalData.isVerified ? 'default' : 'secondary'}>
              {hospitalData.isVerified ? (
                <>
                  <CheckCircle className="h-4 w-4 mr-1" />
                  Verified
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4 mr-1" />
                  Pending Verification
                </>
              )}
            </Badge>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Available Donors
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold flex items-center gap-2">
                <Heart className="h-6 w-6 text-primary" />
                {donors.filter((d) => d.isAvailable).length}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Active Recipients
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold flex items-center gap-2">
                <Users className="h-6 w-6 text-primary" />
                {recipients.filter((r) => r.matchStatus === 'waiting').length}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Notifications
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold flex items-center gap-2">
                <Bell className="h-6 w-6 text-primary" />
                {notifications.filter(n => n.isRead === 0).length}
                <span className="text-sm font-normal text-muted-foreground">unread</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Your Location
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xl font-bold flex items-center gap-2">
                <MapPin className="h-5 w-5 text-primary" />
                {hospitalData.location}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Tabs for Donors and Recipients */}
      <Tabs defaultValue="donors" className="w-full">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="donors">
            <Heart className="h-4 w-4 mr-2" />
            Donors ({donors.length})
          </TabsTrigger>
          <TabsTrigger value="recipients">
            <Users className="h-4 w-4 mr-2" />
            Recipients ({recipients.length})
          </TabsTrigger>
          <TabsTrigger value="medical-reports" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Reports
          </TabsTrigger>
          <TabsTrigger value="notifications" className="flex items-center gap-2 relative">
            <Bell className="h-4 w-4" />
            Notifications
            {notifications.filter(n => n.isRead === 0).length > 0 && (
              <span className="absolute -top-1 -right-1 h-5 w-5 bg-destructive text-destructive-foreground text-xs rounded-full flex items-center justify-center">
                {notifications.filter(n => n.isRead === 0).length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="patient-chat" className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4" />
            Patient Chat
          </TabsTrigger>
          <TabsTrigger value="admin-chat" className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4" />
            Admin Chat
          </TabsTrigger>
        </TabsList>

        {/* Donors Tab */}
        <TabsContent value="donors" className="space-y-4">
          {donors.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Heart className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">
                  No donors found in {hospitalData.location}
                </p>
              </CardContent>
            </Card>
          ) : (
            donors.map((donor) => (
              <Card key={donor.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{donor.userName}</CardTitle>
                    <Badge variant={donor.isAvailable ? 'default' : 'secondary'}>
                      {donor.isAvailable ? 'Available' : 'Unavailable'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Organ Type</p>
                      <p className="font-medium">{donor.organType}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Blood Type</p>
                      <p className="font-medium">{donor.bloodType || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Health Status</p>
                      <p className="font-medium capitalize">{donor.healthStatus}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Weight</p>
                      <p className="font-medium">{donor.weight ? `${donor.weight} kg` : 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Height</p>
                      <p className="font-medium">{donor.height ? `${donor.height} cm` : 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Registered</p>
                      <p className="font-medium">
                        {new Date(donor.registrationDate).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        {/* Medical Reports Tab */}
        <TabsContent value="medical-reports" className="space-y-4">
          <HospitalReportAccess
            hospitalId={hospitalData.id}
            hospitalName={hospitalData.hospitalName}
            location={hospitalData.location}
          />
        </TabsContent>

        {/* Notifications Tab */}
        <TabsContent value="notifications" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Bell className="h-5 w-5" />
                    Notifications
                  </CardTitle>
                  <CardDescription>
                    Stay updated on donor registrations, recipient requests, and system alerts
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={loadNotifications}
                    disabled={refreshingNotifications}
                  >
                    <RefreshCw className={`h-4 w-4 mr-1 ${refreshingNotifications ? 'animate-spin' : ''}`} />
                    Refresh
                  </Button>
                  {notifications.filter(n => n.isRead === 0).length > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={markAllNotificationsAsRead}
                    >
                      <CheckCircle className="h-4 w-4 mr-1" />
                      Mark All Read
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {notifications.length === 0 ? (
                <div className="text-center py-12">
                  <Bell className="h-12 w-12 mx-auto text-muted-foreground mb-4 opacity-50" />
                  <p className="text-muted-foreground">No notifications yet</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    You'll receive alerts about new donors, recipients, and system updates here
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {notifications.map((notification) => (
                    <div
                      key={notification.id}
                      className={`flex items-start gap-3 p-4 rounded-lg border transition-colors ${
                        notification.isRead === 0 
                          ? 'bg-primary/5 border-primary/20' 
                          : 'bg-background hover:bg-secondary/30'
                      }`}
                    >
                      <div className="mt-0.5">
                        {getNotificationIcon(notification.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-medium text-sm">{notification.title}</div>
                          {notification.isRead === 0 && (
                            <Badge variant="secondary" className="text-xs shrink-0">New</Badge>
                          )}
                        </div>
                        <div className="text-sm text-muted-foreground mt-1">
                          {notification.message}
                        </div>
                        <div className="flex items-center gap-3 mt-2">
                          <span className="text-xs text-muted-foreground">
                            {new Date(notification.createdAt).toLocaleString()}
                          </span>
                          {notification.isRead === 0 && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-auto py-1 px-2 text-xs"
                              onClick={() => markNotificationAsRead(notification.id)}
                            >
                              Mark as Read
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Patient Chat Tab */}
        <TabsContent value="patient-chat" className="space-y-4">
          <HospitalPatientChat
            hospitalId={hospitalData.id}
            hospitalName={hospitalData.hospitalName}
            userId={user.id}
            location={hospitalData.location}
          />
        </TabsContent>

        {/* Admin Chat Tab */}
        <TabsContent value="admin-chat" className="space-y-4">
          <HospitalAdminChat
            userRole="hospital"
            userId={user.id}
            userName={user.fullName || user.email}
            hospitalId={hospitalData.id}
            hospitalName={hospitalData.hospitalName}
          />
        </TabsContent>

        {/* Recipients Tab */}
        <TabsContent value="recipients" className="space-y-4">
          {recipients.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">
                  No recipients found in {hospitalData.location}
                </p>
              </CardContent>
            </Card>
          ) : (
            recipients.map((recipient) => (
              <Card key={recipient.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">
                      {recipient.userName}
                    </CardTitle>
                    <Badge
                      variant={
                        recipient.urgencyLevel === 'critical'
                          ? 'destructive'
                          : recipient.urgencyLevel === 'high'
                          ? 'default'
                          : 'secondary'
                      }
                    >
                      {recipient.urgencyLevel}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Organ Needed</p>
                      <p className="font-medium">{recipient.organNeeded}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Blood Type</p>
                      <p className="font-medium">{recipient.bloodType || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Match Status</p>
                      <p className="font-medium capitalize">{recipient.matchStatus}</p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-sm text-muted-foreground">Medical Condition</p>
                      <p className="font-medium">{recipient.medicalCondition}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Registered</p>
                      <p className="font-medium">
                        {new Date(recipient.registrationDate).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>

      {/* Hospital Info Card */}
      <Card className="mt-8">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Hospital Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-muted-foreground flex items-center gap-2">
                <Mail className="h-4 w-4" />
                Contact Email
              </p>
              <p className="font-medium">{hospitalData.contactEmail}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground flex items-center gap-2">
                <Phone className="h-4 w-4" />
                Contact Phone
              </p>
              <p className="font-medium">{hospitalData.contactPhone}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Contact Person</p>
              <p className="font-medium">{hospitalData.contactPerson}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Address</p>
              <p className="font-medium">{hospitalData.address || 'N/A'}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {!hospitalData.isVerified && (
        <Card className="mt-4 border-yellow-500">
          <CardContent className="py-4">
            <p className="text-sm text-center text-muted-foreground">
              ⚠️ Your hospital is pending verification by an administrator. Full access will be
              granted after verification.
            </p>
          </CardContent>
        </Card>
      )}

    </div>
  );
}
