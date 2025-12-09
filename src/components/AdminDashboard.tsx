import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle } from './ui/alert-dialog';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import { blink } from '../lib/blink';
import { supabasePromise } from '../lib/supabase';
import { useToast } from '../hooks/use-toast';
import { User, Donor, Recipient, OrganMatch } from '../types';
import { Users, Heart, Activity, TrendingUp, CheckCircle, XCircle, Database, Building2, Bell, MessageSquare, Trash2, ShieldCheck, UserX, User as UserIcon, Search, Filter, X, FileText, Shield, UserPlus, Calendar, AlertTriangle, RefreshCw } from 'lucide-react';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import { DataViewer } from './DataViewer';
import { DataMigrationTool } from './DataMigrationTool';
import { HospitalApprovalDialog } from './HospitalApprovalDialog';
import { HospitalAdminChat } from './HospitalAdminChat';
import { AdminPatientChat } from './AdminPatientChat';
import { AdminMedicalReports } from './AdminMedicalReports';
import { AdminHospitalReportAccess } from './AdminHospitalReportAccess';

interface AdminDashboardProps {
  user: User;
}

export function AdminDashboard({ user }: AdminDashboardProps) {
  // Role-based access control: Only allow admins to view this dashboard
  if (user.role !== 'admin') {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-8">
          <h1 className="text-2xl font-bold text-destructive mb-2">Access Denied</h1>
          <p className="text-muted-foreground">
            You do not have permission to access the Admin Dashboard. 
            Your current role is: <span className="font-semibold">{user.role}</span>
          </p>
        </div>
      </div>
    );
  }

  const [donors, setDonors] = useState<(Donor & { userName?: string; userEmail?: string; isVerified?: boolean })[]>([]);
  const [recipients, setRecipients] = useState<(Recipient & { userName?: string; userEmail?: string; isVerified?: boolean })[]>([]);
  const [matches, setMatches] = useState<(OrganMatch & { donorName?: string; recipientName?: string })[]>([]);
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedHospital, setSelectedHospital] = useState<any | null>(null);
  const [approvalMode, setApprovalMode] = useState<'approve' | 'reject' | null>(null);
  const [donorToDelete, setDonorToDelete] = useState<any | null>(null);
  const [recipientToDelete, setRecipientToDelete] = useState<any | null>(null);
  const [matchToDelete, setMatchToDelete] = useState<any | null>(null);
  const [userToDelete, setUserToDelete] = useState<any | null>(null);
  const [hospitalToDelete, setHospitalToDelete] = useState<any | null>(null);
  const [adminToRemove, setAdminToRemove] = useState<any | null>(null);
  const [showMigration, setShowMigration] = useState(false);
  const [refreshingNotifications, setRefreshingNotifications] = useState(false);
  const [activeTab, setActiveTab] = useState('matches');
  const [selectedHospitalForChat, setSelectedHospitalForChat] = useState<any | null>(null);
  const [chatSubTab, setChatSubTab] = useState<'hospitals' | 'patients'>('hospitals');
  const [reportsSubTab, setReportsSubTab] = useState<'reports' | 'access'>('reports');
  
  // User search and filter state
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<string>('all');
  const [userVerificationFilter, setUserVerificationFilter] = useState<string>('all');
  
  const { toast } = useToast();

  useEffect(() => {
    loadData();
  }, []);

  // Load notifications for admin user
  const loadNotifications = async () => {
    try {
      setRefreshingNotifications(true);
      const allNotifications = await (blink.db as any).notifications.list();
      // Filter notifications for this admin user
      const userNotifications = allNotifications.filter((n: any) => n.userId === user.id);
      // Sort by date descending (newest first)
      userNotifications.sort((a: any, b: any) => 
        new Date(b.createdAt || b.created_at).getTime() - new Date(a.createdAt || a.created_at).getTime()
      );
      setNotifications(userNotifications);
    } catch (error) {
      console.error('Error loading notifications:', error);
    } finally {
      setRefreshingNotifications(false);
    }
  };

  // Mark a single notification as read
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

  // Mark all notifications as read
  const markAllNotificationsAsRead = async () => {
    try {
      const unreadNotifications = notifications.filter(n => !n.isRead && n.isRead !== 1);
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

  // Get notification icon based on type
  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'new_donor':
        return <UserPlus className="h-4 w-4 text-green-500" />;
      case 'new_recipient':
        return <Users className="h-4 w-4 text-blue-500" />;
      case 'match_created':
      case 'match':
        return <Heart className="h-4 w-4 text-red-500" />;
      case 'match_approved':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'match_rejected':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'hospital_registration':
        return <Building2 className="h-4 w-4 text-purple-500" />;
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

  // Helper function to enrich donors/recipients with user data
  const enrichWithUserData = async (items: any[], userIds: string[]) => {
    try {
      if (userIds.length === 0) return items;

      // Fetch all unique users
      const allUsers = await (blink.db as any).users.list();
      const userMap = new Map(allUsers.map((u: any) => [u.id, u]));

      // Enrich items with user data including verification status
      return items.map((item) => {
        const user: any = userMap.get(item.userId);
        const emailVerified = Number(user?.emailVerified || user?.email_verified || 0) > 0;
        const phoneVerified = Number(user?.phoneVerified || user?.phone_verified || 0) > 0;
        return {
          ...item,
          userName: user?.fullName || user?.email || 'Unknown',
          userEmail: user?.email || 'N/A',
          isVerified: emailVerified && phoneVerified
        };
      });
    } catch (error) {
      console.error('Error enriching data with user information:', error);
      return items;
    }
  };

  const loadData = async () => {
    try {
      const [donorsData, recipientsData, matchesData, hospitalsData, allNotifications, usersData] = await Promise.all([
        (blink.db as any).donors.list(),
        (blink.db as any).recipients.list(),
        (blink.db as any).organMatches.list(),
        (blink.db as any).hospitals.list(),
        (blink.db as any).notifications.list(),
        (blink.db as any).users.list()
      ]);

      // Filter notifications for current user and sort by created_at desc
      const notificationsData = allNotifications
        .filter((n: any) => n.userId === user.id)
        .sort((a: any, b: any) => {
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        });

      // Enrich donors and recipients with user data
      const enrichedDonors = await enrichWithUserData(
        donorsData,
        donorsData.map((d: Donor) => d.userId)
      );
      const enrichedRecipients = await enrichWithUserData(
        recipientsData,
        recipientsData.map((r: Recipient) => r.userId)
      );

      // Enrich matches with donor and recipient names
      const enrichedMatches = matchesData.map((match) => {
        const donor = enrichedDonors.find((d) => d.id === match.donorId);
        const recipient = enrichedRecipients.find((r) => r.id === match.recipientId);
        return {
          ...match,
          donorName: donor?.userName || 'Unknown',
          recipientName: recipient?.userName || 'Unknown'
        };
      });

      setDonors(enrichedDonors);
      setRecipients(enrichedRecipients);
      setMatches(enrichedMatches);
      setHospitals(hospitalsData);
      setNotifications(notificationsData);
      setAllUsers(usersData);
    } catch (error) {
      console.error('Error loading admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApproveMatch = async (matchId: string) => {
    try {
      // Find the match to get the recipient ID
      const match = matches.find(m => m.id === matchId);
      
      await (blink.db as any).organMatches.update(matchId, {
        status: 'approved'
      });

      // Update recipient's matchStatus to 'completed' when match is approved
      if (match) {
        const recipient = recipients.find(r => r.id === match.recipientId);
        if (recipient) {
          await (blink.db as any).recipients.update(recipient.id, {
            matchStatus: 'completed'
          });

          // Send notification to recipient about approval
          const notificationId = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
          await (blink.db as any).notifications.create({
            id: notificationId,
            userId: recipient.userId,
            title: 'Match Approved!',
            message: `Your organ match has been approved. Please proceed with the next steps.`,
            type: 'match_approved',
            relatedId: matchId,
            isRead: 0,
            createdAt: new Date().toISOString()
          });
        }
      }

      // Log the action
      const auditLogId = `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      await (blink.db as any).auditLogs.create({
        id: auditLogId,
        userId: user.id,
        action: 'approve_match',
        entityType: 'organ_match',
        entityId: matchId,
        timestamp: new Date().toISOString(),
        details: JSON.stringify({ status: 'approved' })
      });

      toast({
        title: 'Match Approved',
        description: 'The organ match has been approved.',
      });

      loadData();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to approve match.',
        variant: 'destructive',
      });
    }
  };

  const handleRejectMatch = async (matchId: string) => {
    try {
      // Find the match to get the recipient ID
      const match = matches.find(m => m.id === matchId);
      
      await (blink.db as any).organMatches.update(matchId, {
        status: 'rejected'
      });

      // Reset recipient's matchStatus back to 'waiting' when match is rejected
      if (match) {
        const recipient = recipients.find(r => r.id === match.recipientId);
        if (recipient) {
          await (blink.db as any).recipients.update(recipient.id, {
            matchStatus: 'waiting'
          });

          // Send notification to recipient about rejection
          const notificationId = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
          await (blink.db as any).notifications.create({
            id: notificationId,
            userId: recipient.userId,
            title: 'Match Update',
            message: `Your previous match was not approved. You remain on the waiting list.`,
            type: 'match_rejected',
            relatedId: matchId,
            isRead: 0,
            createdAt: new Date().toISOString()
          });
        }
      }

      // Log the action
      const auditLogId = `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      await (blink.db as any).auditLogs.create({
        id: auditLogId,
        userId: user.id,
        action: 'reject_match',
        entityType: 'organ_match',
        entityId: matchId,
        timestamp: new Date().toISOString(),
        details: JSON.stringify({ status: 'rejected' })
      });

      toast({
        title: 'Match Rejected',
        description: 'The organ match has been rejected.',
      });

      loadData();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to reject match.',
        variant: 'destructive',
      });
    }
  };

  const handleApproveHospital = async (hospitalId: string, notes: string) => {
    try {
      // Get hospital data to find userId for notification
      const hospital = hospitals.find(h => h.id === hospitalId);
      
      await (blink.db as any).hospitals.update(hospitalId, {
        isVerified: '1'
      });

      // Send notification to hospital about approval
      if (hospital && hospital.userId) {
        const notificationId = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        await (blink.db as any).notifications.create({
          id: notificationId,
          userId: hospital.userId,
          title: '🎉 Hospital Verified!',
          message: `Congratulations! ${hospital.hospitalName} has been verified and approved. You now have full access to the platform.`,
          type: 'verification_approved',
          relatedId: hospitalId,
          isRead: 0,
          createdAt: new Date().toISOString()
        });
        console.log('✅ Notification sent to hospital:', hospital.contactEmail);
      }

      // Log the action
      const auditLogId = `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      await (blink.db as any).auditLogs.create({
        id: auditLogId,
        userId: user.id,
        action: 'approve_hospital',
        entityType: 'hospital',
        entityId: hospitalId,
        timestamp: new Date().toISOString(),
        details: JSON.stringify({ status: 'approved', notes })
      });

      toast({
        title: 'Hospital Approved',
        description: 'The hospital has been verified and approved.',
      });

      loadData();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to approve hospital.',
        variant: 'destructive',
      });
    }
  };

  const handleRejectHospital = async (hospitalId: string, notes: string) => {
    try {
      // Delete the hospital registration from Blink SDK
      await (blink.db as any).hospitals.delete(hospitalId);
      
      // Also delete from Supabase for DataViewer sync
      const supabase = await supabasePromise;
      if (supabase) {
        await supabase.from('hospitals').delete().eq('id', hospitalId);
        console.log(`Deleted hospital from Supabase: ${hospitalId}`);
      }

      // Log the action
      const auditLogId = `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      await (blink.db as any).auditLogs.create({
        id: auditLogId,
        userId: user.id,
        action: 'reject_hospital',
        entityType: 'hospital',
        entityId: hospitalId,
        timestamp: new Date().toISOString(),
        details: JSON.stringify({ status: 'rejected', reason: notes })
      });

      toast({
        title: 'Hospital Rejected',
        description: 'The hospital registration has been rejected.',
      });

      loadData();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to reject hospital.',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteDonor = async (donorId: string, donorName: string) => {
    try {
      // Delete the donor record from Blink SDK
      await (blink.db as any).donors.delete(donorId);
      
      // Also delete from Supabase for DataViewer sync
      const supabase = await supabasePromise;
      if (supabase) {
        await supabase.from('donors').delete().eq('id', donorId);
        console.log(`Deleted donor from Supabase: ${donorId}`);
      }

      // Log the action
      const auditLogId = `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      await (blink.db as any).auditLogs.create({
        id: auditLogId,
        userId: user.id,
        action: 'delete_donor',
        entityType: 'donor',
        entityId: donorId,
        timestamp: new Date().toISOString(),
        details: JSON.stringify({ donor_name: donorName })
      });

      toast({
        title: 'Donor Deleted',
        description: `${donorName} has been removed from the system.`,
      });

      setDonorToDelete(null);
      loadData();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete donor.',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteRecipient = async (recipientId: string, recipientName: string) => {
    try {
      // Delete the recipient record from Blink SDK
      await (blink.db as any).recipients.delete(recipientId);
      
      // Also delete from Supabase for DataViewer sync
      const supabase = await supabasePromise;
      if (supabase) {
        await supabase.from('recipients').delete().eq('id', recipientId);
        console.log(`Deleted recipient from Supabase: ${recipientId}`);
      }

      // Log the action
      const auditLogId = `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      await (blink.db as any).auditLogs.create({
        id: auditLogId,
        userId: user.id,
        action: 'delete_recipient',
        entityType: 'recipient',
        entityId: recipientId,
        timestamp: new Date().toISOString(),
        details: JSON.stringify({ recipient_name: recipientName })
      });

      toast({
        title: 'Recipient Deleted',
        description: `${recipientName} has been removed from the system.`,
      });

      setRecipientToDelete(null);
      loadData();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete recipient.',
        variant: 'destructive',
      });
    }
  };

  const handleChatWithHospital = (hospital: any) => {
    setSelectedHospitalForChat(hospital);
    setActiveTab('chat');
  };

  const handleDeleteHospital = async (hospitalId: string, hospitalName: string) => {
    try {
      // Delete the hospital record from Blink SDK
      await (blink.db as any).hospitals.delete(hospitalId);
      
      // Also delete from Supabase for DataViewer sync
      const supabase = await supabasePromise;
      if (supabase) {
        await supabase.from('hospitals').delete().eq('id', hospitalId);
        console.log(`Deleted hospital from Supabase: ${hospitalId}`);
      }

      // Log the action
      const auditLogId = `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      await (blink.db as any).auditLogs.create({
        id: auditLogId,
        userId: user.id,
        action: 'delete_hospital',
        entityType: 'hospital',
        entityId: hospitalId,
        timestamp: new Date().toISOString(),
        details: JSON.stringify({ hospital_name: hospitalName })
      });

      toast({
        title: 'Hospital Deleted',
        description: `${hospitalName} has been removed from the system.`,
      });

      setHospitalToDelete(null);
      loadData();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete hospital.',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteUser = async (userId: string, userEmail: string, userRole: string) => {
    try {
      // Prevent deleting yourself
      if (userId === user.id) {
        toast({
          title: 'Cannot Delete Self',
          description: 'You cannot delete your own account.',
          variant: 'destructive',
        });
        setUserToDelete(null);
        return;
      }

      console.log(`Starting deletion of user: ${userEmail} (${userId}), role: ${userRole}`);
      
      // Get Supabase client for direct database deletion
      const supabase = await supabasePromise;

      // Get all related records from loaded data
      const userDonorRecords = donors.filter(d => d.userId === userId);
      const userRecipientRecords = recipients.filter(r => r.userId === userId);
      const userHospitalRecords = hospitals.filter(h => h.userId === userId);

      // Delete associated organ matches
      for (const donor of userDonorRecords) {
        const donorMatches = matches.filter(m => m.donorId === donor.id);
        for (const match of donorMatches) {
          try {
            await (blink.db as any).organMatches.delete(match.id);
            console.log(`Deleted match: ${match.id}`);
          } catch (e) {
            console.error(`Failed to delete match ${match.id}:`, e);
          }
        }
      }

      for (const recipient of userRecipientRecords) {
        const recipientMatches = matches.filter(m => m.recipientId === recipient.id);
        for (const match of recipientMatches) {
          try {
            await (blink.db as any).organMatches.delete(match.id);
            console.log(`Deleted match: ${match.id}`);
          } catch (e) {
            console.error(`Failed to delete match ${match.id}:`, e);
          }
        }
      }

      // Delete messages sent by this user
      try {
        const allMessages = await (blink.db as any).messages.list();
        const userMessages = allMessages.filter((m: any) => m.sender_id === userId || m.senderId === userId);
        for (const message of userMessages) {
          try {
            await (blink.db as any).messages.delete(message.id);
            console.log(`Deleted message: ${message.id}`);
          } catch (e) {
            console.error(`Failed to delete message ${message.id}:`, e);
          }
        }
      } catch (e) {
        console.error('Failed to delete user messages:', e);
      }

      // Delete donor records
      for (const donor of userDonorRecords) {
        try {
          await (blink.db as any).donors.delete(donor.id);
          console.log(`Deleted donor: ${donor.id}`);
        } catch (e) {
          console.error(`Failed to delete donor ${donor.id}:`, e);
        }
      }

      // Delete recipient records
      for (const recipient of userRecipientRecords) {
        try {
          await (blink.db as any).recipients.delete(recipient.id);
          console.log(`Deleted recipient: ${recipient.id}`);
        } catch (e) {
          console.error(`Failed to delete recipient ${recipient.id}:`, e);
        }
      }

      // Delete hospital records
      for (const hospital of userHospitalRecords) {
        try {
          await (blink.db as any).hospitals.delete(hospital.id);
          console.log(`Deleted hospital: ${hospital.id}`);
        } catch (e) {
          console.error(`Failed to delete hospital ${hospital.id}:`, e);
        }
      }

      // Delete all user notifications
      try {
        const allNotifications = await (blink.db as any).notifications.list();
        const userNotifs = allNotifications.filter((n: any) => n.userId === userId || n.user_id === userId);
        for (const notification of userNotifs) {
          try {
            await (blink.db as any).notifications.delete(notification.id);
            console.log(`Deleted notification: ${notification.id}`);
          } catch (e) {
            console.error(`Failed to delete notification ${notification.id}:`, e);
          }
        }
      } catch (e) {
        console.error('Failed to delete user notifications:', e);
      }

      // Finally, delete the user record from BOTH databases
      
      // 1. Delete from Blink SDK database
      try {
        await (blink.db as any).users.delete(userId);
        console.log(`Deleted user from Blink DB: ${userId}`);
      } catch (blinkError) {
        console.error(`Failed to delete user from Blink DB:`, blinkError);
      }
      
      // 2. Delete from Supabase database (for DataViewer sync)
      if (supabase) {
        try {
          // Delete associated records from Supabase first (foreign key constraints)
          await supabase.from('messages').delete().or(`sender_id.eq.${userId}`);
          await supabase.from('notifications').delete().eq('user_id', userId);
          await supabase.from('donors').delete().eq('user_id', userId);
          await supabase.from('recipients').delete().eq('user_id', userId);
          await supabase.from('hospitals').delete().eq('user_id', userId);
          
          // Finally delete the user record from Supabase
          const { error: supabaseDeleteError } = await supabase
            .from('users')
            .delete()
            .eq('id', userId);
          
          if (supabaseDeleteError) {
            console.error(`Failed to delete user from Supabase:`, supabaseDeleteError);
          } else {
            console.log(`Deleted user from Supabase: ${userId}`);
          }
        } catch (supabaseError) {
          console.error(`Supabase deletion error:`, supabaseError);
        }
      }
      
      console.log(`User deletion completed: ${userId}`);

      // Log the action in audit trail
      const auditLogId = `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      await (blink.db as any).auditLogs.create({
        id: auditLogId,
        userId: user.id,
        action: userRole === 'admin' ? 'remove_admin' : 'delete_user',
        entityType: 'user',
        entityId: userId,
        timestamp: new Date().toISOString(),
        details: JSON.stringify({ 
          email: userEmail, 
          role: userRole,
          deletedDonors: userDonorRecords.length,
          deletedRecipients: userRecipientRecords.length,
          deletedHospitals: userHospitalRecords.length,
          removedByAdmin: user.email
        })
      });

      toast({
        title: userRole === 'admin' ? 'Admin Removed Successfully' : 'User Deleted Successfully',
        description: `${userEmail} and all associated data have been permanently removed from the system.`,
      });

      setUserToDelete(null);
      setAdminToRemove(null);
      loadData();
    } catch (error: any) {
      console.error('Error deleting user:', error);
      toast({
        title: 'Error Deleting User',
        description: error.message || 'Failed to delete user. Please try again.',
        variant: 'destructive',
      });
      setUserToDelete(null);
      setAdminToRemove(null);
    }
  };

  // Handle admin removal (separate handler with extra confirmation)
  const handleRemoveAdmin = async (adminUser: any) => {
    // Prevent removing yourself
    if (adminUser.id === user.id) {
      toast({
        title: 'Cannot Remove Self',
        description: 'You cannot remove your own admin account.',
        variant: 'destructive',
      });
      setAdminToRemove(null);
      return;
    }
    
    // Call the main delete handler
    await handleDeleteUser(adminUser.id, adminUser.email || 'Unknown', 'admin');
  };

  const handleDeleteMatch = async (matchId: string, donorName: string, recipientName: string) => {
    try {
      // Delete the match record from Blink SDK
      await (blink.db as any).organMatches.delete(matchId);
      
      // Also delete from Supabase for DataViewer sync
      const supabase = await supabasePromise;
      if (supabase) {
        await supabase.from('organ_matches').delete().eq('id', matchId);
        console.log(`Deleted match from Supabase: ${matchId}`);
      }

      // Log the action
      const auditLogId = `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      await (blink.db as any).auditLogs.create({
        id: auditLogId,
        userId: user.id,
        action: 'delete_match',
        entityType: 'organ_match',
        entityId: matchId,
        timestamp: new Date().toISOString(),
        details: JSON.stringify({ donor_name: donorName, recipient_name: recipientName })
      });

      toast({
        title: 'Match Deleted',
        description: `The match between ${donorName} and ${recipientName} has been removed.`,
      });

      setMatchToDelete(null);
      loadData();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete match.',
        variant: 'destructive',
      });
    }
  };

  const handleCreateMatch = async () => {
    try {
      setLoading(true);

      console.log('Running matching algorithm using Blink SDK');

      // Run matching algorithm directly using Blink SDK
      const newMatches: any[] = [];

      // Get available donors and recipients
      const availableDonors = donors.filter(d => Number(d.isAvailable) > 0);
      const waitingRecipients = recipients.filter(r => r.matchStatus === 'waiting');

      if (availableDonors.length === 0 || waitingRecipients.length === 0) {
        toast({
          title: 'No New Matches',
          description: 'No compatible donor-recipient pairs found.',
        });
        setLoading(false);
        return;
      }

      // Simple matching algorithm
      for (const recipient of waitingRecipients) {
        // Find compatible donor
        for (const donor of availableDonors) {
          if (donor.organType === recipient.organNeeded) {
            // Check if match already exists
            const existingMatch = matches.find(
              m => m.donorId === donor.id && m.recipientId === recipient.id
            );

            if (!existingMatch) {
              // Calculate compatibility score
              const compatibilityScore = calculateCompatibilityScore(donor, recipient);

              const matchId = `match_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
              const newMatch = await (blink.db as any).organMatches.create({
                id: matchId,
                donorId: donor.id,
                recipientId: recipient.id,
                organType: recipient.organNeeded,
                compatibilityScore,
                matchDate: new Date().toISOString(),
                status: 'pending',
                adminNotes: `Auto-matched: ${donor.bloodType} donor with ${recipient.bloodType} recipient`
              });

              newMatches.push(newMatch);

              // Create notifications for donor and recipient
              const donorNotificationId = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
              await (blink.db as any).notifications.create({
                id: donorNotificationId,
                userId: donor.userId,
                title: 'New Match Found',
                message: `A potential recipient has been found for your ${donor.organType}.`,
                type: 'match',
                relatedId: matchId,
                isRead: 0,
                createdAt: new Date().toISOString()
              });

              const recipientNotificationId = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
              await (blink.db as any).notifications.create({
                id: recipientNotificationId,
                userId: recipient.userId,
                title: 'New Match Found',
                message: `A potential ${recipient.organNeeded} donor has been found for you.`,
                type: 'match',
                relatedId: matchId,
                isRead: 0,
                createdAt: new Date().toISOString()
              });

              // Notify hospitals in the same location about the match
              try {
                const allHospitals = await (blink.db as any).hospitals.list();
                const matchLocation = donor.location || recipient.location;
                if (matchLocation) {
                  const locationHospitals = allHospitals.filter((h: any) => {
                    const hospitalLocation = (h.location || '').toLowerCase().trim();
                    return hospitalLocation === matchLocation.toLowerCase().trim() && Number(h.isVerified) > 0;
                  });
                  
                  for (const hospital of locationHospitals) {
                    const hospNotifId = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                    await (blink.db as any).notifications.create({
                      id: hospNotifId,
                      userId: hospital.userId,
                      title: '💫 New Match Created',
                      message: `A ${recipient.organNeeded} match (${compatibilityScore}% compatibility) has been created in your area.`,
                      type: 'match_created',
                      relatedId: matchId,
                      isRead: 0,
                      createdAt: new Date().toISOString()
                    });
                    console.log('✅ Match notification sent to hospital:', hospital.hospitalName);
                  }
                }
              } catch (hospNotifError) {
                console.warn('⚠️ Failed to send hospital match notifications:', hospNotifError);
              }

              // Update recipient's matchStatus from 'waiting' to 'matched'
              await (blink.db as any).recipients.update(recipient.id, {
                matchStatus: 'matched'
              });

              break; // Move to next recipient
            }
          }
        }
      }

      if (newMatches.length > 0) {
        toast({
          title: 'Matching Complete',
          description: `${newMatches.length} new match${newMatches.length !== 1 ? 'es' : ''} created with notifications sent.`,
        });
      } else {
        toast({
          title: 'No New Matches',
          description: 'No compatible donor-recipient pairs found.',
        });
      }

      loadData();
    } catch (error: any) {
      console.error('Matching error:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to create matches.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  // Blood type compatibility helper
  const isBloodTypeCompatible = (donorType: string, recipientType: string): boolean => {
    const compatibility: Record<string, string[]> = {
      'O-': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
      'O+': ['O+', 'A+', 'B+', 'AB+'],
      'A-': ['A-', 'A+', 'AB-', 'AB+'],
      'A+': ['A+', 'AB+'],
      'B-': ['B-', 'B+', 'AB-', 'AB+'],
      'B+': ['B+', 'AB+'],
      'AB-': ['AB-', 'AB+'],
      'AB+': ['AB+']
    };
    
    return compatibility[donorType]?.includes(recipientType) || false;
  };

  // Calculate compatibility score based on multiple factors
  const calculateCompatibilityScore = (donor: Donor, recipient: Recipient): number => {
    let score = 70; // Base score

    // Blood type match (exact match gets bonus)
    if (donor.bloodType === recipient.bloodType) {
      score += 15;
    } else if (isBloodTypeCompatible(donor.bloodType, recipient.bloodType)) {
      score += 5;
    }

    // Location proximity (same location gets bonus)
    if (donor.location && recipient.location && 
        donor.location.toLowerCase() === recipient.location.toLowerCase()) {
      score += 10;
    }

    // Urgency factor
    if (recipient.urgencyLevel === 'critical') {
      score += 5;
    }

    return Math.min(score, 100); // Cap at 100
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64">Loading...</div>;
  }

  const availableDonors = donors.filter(d => Number(d.isAvailable) > 0).length;
  const pendingMatches = matches.filter(m => m.status === 'pending').length;
  const approvedMatches = matches.filter(m => m.status === 'approved').length;
  const pendingHospitals = hospitals.filter(h => !h.isVerified).length;
  const unreadNotifications = notifications.filter(n => !n.isRead).length;
  
  // Filter users based on search and filter criteria
  const filteredUsers = allUsers.filter((u) => {
    // Search by email or display name
    const searchLower = userSearchQuery.toLowerCase().trim();
    const emailMatch = (u.email || '').toLowerCase().includes(searchLower);
    const nameMatch = (u.displayName || u.display_name || '').toLowerCase().includes(searchLower);
    const phoneMatch = (u.phone || '').toLowerCase().includes(searchLower);
    const searchMatch = !searchLower || emailMatch || nameMatch || phoneMatch;
    
    // Filter by role
    const roleMatch = userRoleFilter === 'all' || u.role === userRoleFilter;
    
    // Filter by verification status
    const isEmailVerified = Number(u.emailVerified || u.email_verified || 0) > 0;
    const isPhoneVerified = Number(u.phoneVerified || u.phone_verified || 0) > 0;
    const isFullyVerified = isEmailVerified && isPhoneVerified;
    
    let verificationMatch = true;
    if (userVerificationFilter === 'verified') {
      verificationMatch = isFullyVerified;
    } else if (userVerificationFilter === 'email_verified') {
      verificationMatch = isEmailVerified;
    } else if (userVerificationFilter === 'phone_verified') {
      verificationMatch = isPhoneVerified;
    } else if (userVerificationFilter === 'unverified') {
      verificationMatch = !isEmailVerified && !isPhoneVerified;
    }
    
    return searchMatch && roleMatch && verificationMatch;
  });
  
  // Get unique roles for filter dropdown
  const uniqueRoles = [...new Set(allUsers.map(u => u.role).filter(Boolean))];
  
  // Clear all user filters
  const clearUserFilters = () => {
    setUserSearchQuery('');
    setUserRoleFilter('all');
    setUserVerificationFilter('all');
  };

  return (
    <div className="container mx-auto px-4 py-8 space-y-6">
      <div className="space-y-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Badge variant="destructive" className="text-xs font-semibold uppercase tracking-wide">
              Admin Portal
            </Badge>
          </div>
          <h1 className="text-3xl font-bold">Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage organ donations and matching</p>
        </div>
        
        {/* Action Buttons Row */}
        <div className="flex flex-wrap gap-3 items-center">
          <Button onClick={handleCreateMatch} disabled={donors.length === 0 || recipients.length === 0}>
            Run Matching Algorithm
          </Button>
          <Button variant="outline" onClick={() => setShowMigration(true)}>
            Migration Tool
          </Button>
        </div>
      </div>

      {/* Help Card */}
      {(donors.length === 0 || recipients.length === 0) && (
        <Card className="border-amber-200 bg-amber-50 dark:bg-amber-950 dark:border-amber-800">
          <CardHeader>
            <CardTitle className="text-amber-900 dark:text-amber-100">Getting Started</CardTitle>
            <CardDescription className="text-amber-700 dark:text-amber-300">
              To run the matching algorithm, you need both donors and recipients in the system.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-200 dark:bg-amber-800 text-amber-900 dark:text-amber-100 text-sm font-medium">
                1
              </div>
              <div>
                <div className="font-medium text-amber-900 dark:text-amber-100">
                  {donors.length === 0 ? '⚠️ No donors registered' : `✓ ${donors.length} donor(s) registered`}
                </div>
                <div className="text-sm text-amber-700 dark:text-amber-300">
                  Users with donor role need to register as organ donors with their medical details.
                </div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-200 dark:bg-amber-800 text-amber-900 dark:text-amber-100 text-sm font-medium">
                2
              </div>
              <div>
                <div className="font-medium text-amber-900 dark:text-amber-100">
                  {recipients.length === 0 ? '⚠️ No recipients registered' : `✓ ${recipients.length} recipient(s) registered`}
                </div>
                <div className="text-sm text-amber-700 dark:text-amber-300">
                  Users with recipient role need to register their organ needs and medical information.
                </div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-200 dark:bg-amber-800 text-amber-900 dark:text-amber-100 text-sm font-medium">
                3
              </div>
              <div>
                <div className="font-medium text-amber-900 dark:text-amber-100">Run matching algorithm</div>
                <div className="text-sm text-amber-700 dark:text-amber-300">
                  Once both donors and recipients are registered, click "Run Matching Algorithm" to automatically find compatible matches based on organ type, blood compatibility, and other factors.
                </div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-200 dark:bg-amber-800 text-amber-900 dark:text-amber-100 text-sm font-medium">
                4
              </div>
              <div>
                <div className="font-medium text-amber-900 dark:text-amber-100">Communication & approval</div>
                <div className="text-sm text-amber-700 dark:text-amber-300">
                  After matching, donors and recipients can communicate through the messaging system in their dashboards. Admins review and approve/reject matches.
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Donors</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{donors.length}</div>
            <p className="text-xs text-muted-foreground">{availableDonors} available</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Recipients</CardTitle>
            <Heart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{recipients.length}</div>
            <p className="text-xs text-muted-foreground">on waitlist</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Matches</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingMatches}</div>
            <p className="text-xs text-muted-foreground">awaiting review</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Approved</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{approvedMatches}</div>
            <p className="text-xs text-muted-foreground">successful matches</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid grid-cols-4 lg:grid-cols-9">
          <TabsTrigger value="matches">Matches</TabsTrigger>
          <TabsTrigger value="donors">Donors</TabsTrigger>
          <TabsTrigger value="recipients">Recipients</TabsTrigger>
          <TabsTrigger value="users" className="flex items-center gap-1">
            <Users className="h-4 w-4" />
            Users ({allUsers.length})
          </TabsTrigger>
          <TabsTrigger value="hospitals">
            Hospitals {pendingHospitals > 0 && <span className="ml-1 bg-red-500 text-white text-xs px-1.5 py-0.5 rounded">({pendingHospitals})</span>}
          </TabsTrigger>
          <TabsTrigger value="reports" className="flex items-center gap-1">
            <Heart className="h-4 w-4" />
            Reports
          </TabsTrigger>
          <TabsTrigger value="chat" className="flex items-center gap-1">
            <MessageSquare className="h-4 w-4" />
            Chat
          </TabsTrigger>
          <TabsTrigger value="notifications">
            <Bell className="h-4 w-4 mr-1" /> {unreadNotifications > 0 && <span className="bg-red-500 text-white text-xs px-1.5 py-0.5 rounded">({unreadNotifications})</span>}
          </TabsTrigger>
          <TabsTrigger value="database">Database</TabsTrigger>
        </TabsList>

        <TabsContent value="matches" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Organ Matches</CardTitle>
              <CardDescription>Review and approve organ donation matches</CardDescription>
            </CardHeader>
            <CardContent>
              {matches.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No matches found. Run the matching algorithm to generate matches.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Donor</TableHead>
                      <TableHead>Recipient</TableHead>
                      <TableHead>Organ Type</TableHead>
                      <TableHead>Compatibility</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {matches.map((match) => (
                      <TableRow key={match.id}>
                        <TableCell className="font-medium">
                          {match.donorName || 'Unknown'}
                        </TableCell>
                        <TableCell className="font-medium">
                          {match.recipientName || 'Unknown'}
                        </TableCell>
                        <TableCell className="capitalize">{match.organType}</TableCell>
                        <TableCell>{match.compatibilityScore || 'N/A'}%</TableCell>
                        <TableCell>
                          {new Date(match.matchDate).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              match.status === 'approved'
                                ? 'default'
                                : match.status === 'pending'
                                ? 'secondary'
                                : 'destructive'
                            }
                          >
                            {match.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2 items-center">
                            {match.status === 'pending' && (
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleApproveMatch(match.id)}
                                >
                                  <CheckCircle className="h-4 w-4" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleRejectMatch(match.id)}
                                >
                                  <XCircle className="h-4 w-4" />
                                </Button>
                              </div>
                            )}
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => setMatchToDelete(match)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="donors" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Registered Donors</CardTitle>
              <CardDescription>View all registered organ donors</CardDescription>
            </CardHeader>
            <CardContent>
              {donors.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No donors registered yet.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Organ Type</TableHead>
                      <TableHead>Health Status</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Registration Date</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {donors.map((donor) => (
                      <TableRow key={donor.id}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            {donor.userName || 'Unknown'}
                            {donor.isVerified && (
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger>
                                    <Badge variant="default" className="bg-green-600 text-xs px-1.5 py-0.5">
                                      <ShieldCheck className="h-3 w-3" />
                                    </Badge>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>Verified user - Protected from deletion</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="capitalize">{donor.organType}</TableCell>
                        <TableCell className="capitalize">{donor.healthStatus}</TableCell>
                        <TableCell>{donor.location || 'N/A'}</TableCell>
                        <TableCell>
                          <Badge variant={Number(donor.isAvailable) > 0 ? 'default' : 'secondary'}>
                            {Number(donor.isAvailable) > 0 ? 'Available' : 'Unavailable'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {new Date(donor.registrationDate).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => setDonorToDelete(donor)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="recipients" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Registered Recipients</CardTitle>
              <CardDescription>View all recipients waiting for organs</CardDescription>
            </CardHeader>
            <CardContent>
              {recipients.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No recipients registered yet.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Organ Needed</TableHead>
                      <TableHead>Urgency</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Match Status</TableHead>
                      <TableHead>Days on Waitlist</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recipients.map((recipient) => (
                      <TableRow key={recipient.id}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            {recipient.userName || 'Unknown'}
                            {recipient.isVerified && (
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger>
                                    <Badge variant="default" className="bg-green-600 text-xs px-1.5 py-0.5">
                                      <ShieldCheck className="h-3 w-3" />
                                    </Badge>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>Verified user - Protected from deletion</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="capitalize">{recipient.organNeeded}</TableCell>
                        <TableCell>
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
                        </TableCell>
                        <TableCell>{recipient.location || 'N/A'}</TableCell>
                        <TableCell className="capitalize">{recipient.matchStatus}</TableCell>
                        <TableCell>
                          {Math.floor(
                            (new Date().getTime() -
                              new Date(recipient.registrationDate).getTime()) /
                              (1000 * 60 * 60 * 24)
                          )}
                        </TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => setRecipientToDelete(recipient)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="database" className="space-y-4">
          <DataViewer userRole={user.role} userId={user.id} />
        </TabsContent>

        <TabsContent value="reports" className="space-y-4">
          <div className="flex gap-2 mb-4 flex-wrap">
            <Button
              variant={reportsSubTab === 'reports' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setReportsSubTab('reports')}
            >
              <FileText className="h-4 w-4 mr-2" />
              Medical Reports
            </Button>
            <Button
              variant={reportsSubTab === 'access' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setReportsSubTab('access')}
            >
              <Shield className="h-4 w-4 mr-2" />
              Hospital Access Management
            </Button>
          </div>
          
          {reportsSubTab === 'reports' ? (
            <AdminMedicalReports />
          ) : (
            <AdminHospitalReportAccess />
          )}
        </TabsContent>

        <TabsContent value="users" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    All Users
                  </CardTitle>
                  <CardDescription>Manage all registered users in the system</CardDescription>
                </div>
                <div className="text-sm text-muted-foreground">
                  Showing {filteredUsers.length} of {allUsers.length} users
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Search and Filter Section */}
              <div className="flex flex-col md:flex-row gap-3">
                {/* Search Input */}
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by email, name, or phone..."
                    value={userSearchQuery}
                    onChange={(e) => setUserSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                  {userSearchQuery && (
                    <button
                      onClick={() => setUserSearchQuery('')}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
                
                {/* Role Filter */}
                <Select value={userRoleFilter} onValueChange={setUserRoleFilter}>
                  <SelectTrigger className="w-full md:w-[180px]">
                    <Filter className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Filter by role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Roles</SelectItem>
                    {uniqueRoles.map((role) => (
                      <SelectItem key={role} value={role} className="capitalize">
                        {role}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                {/* Verification Filter */}
                <Select value={userVerificationFilter} onValueChange={setUserVerificationFilter}>
                  <SelectTrigger className="w-full md:w-[200px]">
                    <ShieldCheck className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Filter by verification" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="verified">Fully Verified</SelectItem>
                    <SelectItem value="email_verified">Email Verified</SelectItem>
                    <SelectItem value="phone_verified">Phone Verified</SelectItem>
                    <SelectItem value="unverified">Unverified</SelectItem>
                  </SelectContent>
                </Select>
                
                {/* Clear Filters Button */}
                {(userSearchQuery || userRoleFilter !== 'all' || userVerificationFilter !== 'all') && (
                  <Button variant="outline" size="sm" onClick={clearUserFilters} className="whitespace-nowrap">
                    <X className="h-4 w-4 mr-1" />
                    Clear Filters
                  </Button>
                )}
              </div>
              
              {/* Users Table */}
              {allUsers.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No users registered yet.
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Search className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No users match your search criteria.</p>
                  <Button variant="link" onClick={clearUserFilters} className="mt-2">
                    Clear filters to see all users
                  </Button>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Email</TableHead>
                      <TableHead>Display Name</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Email Verified</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Phone Verified</TableHead>
                      <TableHead>Created At</TableHead>
                      <TableHead>Last Sign In</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUsers.map((u) => {
                      const isEmailVerified = Number(u.emailVerified || u.email_verified || 0) > 0;
                      const isPhoneVerified = Number(u.phoneVerified || u.phone_verified || 0) > 0;
                      const isCurrentUser = u.id === user.id;
                      const isAdmin = u.role === 'admin';
                      return (
                        <TableRow key={u.id} className={isCurrentUser ? 'bg-primary/5' : ''}>
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-2">
                              {u.email}
                              {isCurrentUser && (
                                <Badge variant="outline" className="text-xs">You</Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>{u.displayName || u.display_name || 'N/A'}</TableCell>
                          <TableCell>
                            <Badge variant={isAdmin ? 'destructive' : u.role === 'hospital' ? 'default' : 'secondary'}>
                              {u.role || 'No role'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={isEmailVerified ? 'default' : 'secondary'}>
                              {isEmailVerified ? 'Verified' : 'Not Verified'}
                            </Badge>
                          </TableCell>
                          <TableCell>{u.phone || 'N/A'}</TableCell>
                          <TableCell>
                            <Badge variant={isPhoneVerified ? 'default' : 'secondary'}>
                              {isPhoneVerified ? 'Verified' : 'Not Verified'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {u.createdAt || u.created_at ? new Date(u.createdAt || u.created_at).toLocaleDateString() : 'N/A'}
                          </TableCell>
                          <TableCell>
                            {u.lastSignIn || u.last_sign_in ? new Date(u.lastSignIn || u.last_sign_in).toLocaleDateString() : 'Never'}
                          </TableCell>
                          <TableCell>
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  {isAdmin && !isCurrentUser ? (
                                    <Button
                                      size="sm"
                                      variant="destructive"
                                      onClick={() => setAdminToRemove(u)}
                                    >
                                      <UserX className="h-4 w-4" />
                                    </Button>
                                  ) : (
                                    <Button
                                      size="sm"
                                      variant="destructive"
                                      disabled={isCurrentUser}
                                      onClick={() => setUserToDelete(u)}
                                    >
                                      <UserX className="h-4 w-4" />
                                    </Button>
                                  )}
                                </TooltipTrigger>
                                <TooltipContent>
                                  {isCurrentUser 
                                    ? "Cannot delete your own account" 
                                    : isAdmin 
                                    ? "Remove admin account" 
                                    : "Delete user"}
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="hospitals" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Registered Hospitals
              </CardTitle>
              <CardDescription>View and verify hospital registrations</CardDescription>
            </CardHeader>
            <CardContent>
              {hospitals.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No hospitals registered yet.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Hospital Name</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Contact Person</TableHead>
                      <TableHead>Contact Email</TableHead>
                      <TableHead>Contact Phone</TableHead>
                      <TableHead>Registration Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {hospitals.map((hospital) => (
                      <TableRow key={hospital.id}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            {hospital.hospitalName}
                            <MessageSquare 
                              className="h-4 w-4 text-primary cursor-pointer hover:text-primary/80 transition-colors" 
                              onClick={() => handleChatWithHospital(hospital)}
                              title={`Chat with ${hospital.hospitalName}`}
                            />
                          </div>
                        </TableCell>
                        <TableCell>{hospital.location}</TableCell>
                        <TableCell>{hospital.contactPerson}</TableCell>
                        <TableCell className="text-sm">{hospital.contactEmail}</TableCell>
                        <TableCell className="text-sm">{hospital.contactPhone}</TableCell>
                        <TableCell>
                          {new Date(hospital.registrationDate).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <Badge variant={hospital.isVerified ? 'default' : 'secondary'}>
                            {hospital.isVerified ? 'Verified' : 'Pending'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            {!hospital.isVerified && (
                              <>
                                <Button
                                  size="sm"
                                  variant="default"
                                  onClick={() => {
                                    setSelectedHospital(hospital);
                                    setApprovalMode('approve');
                                  }}
                                >
                                  <CheckCircle className="h-4 w-4 mr-2" />
                                  Approve
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => {
                                    setSelectedHospital(hospital);
                                    setApprovalMode('reject');
                                  }}
                                >
                                  <XCircle className="h-4 w-4 mr-2" />
                                  Reject
                                </Button>
                              </>
                            )}
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleChatWithHospital(hospital)}
                            >
                              <MessageSquare className="h-4 w-4 mr-2" />
                              Chat
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => setHospitalToDelete(hospital)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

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
                    Stay updated on hospital registrations, matches, and system alerts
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
                  {notifications.filter(n => !n.isRead && n.isRead !== 1).length > 0 && (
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
                    You'll receive alerts about hospital registrations, matches, and system updates here
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {notifications.map((notification) => {
                    const isUnread = !notification.isRead && notification.isRead !== 1;
                    return (
                      <div
                        key={notification.id}
                        className={`flex items-start gap-3 p-4 rounded-lg border transition-colors ${
                          isUnread 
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
                            {isUnread && (
                              <Badge variant="secondary" className="text-xs shrink-0">New</Badge>
                            )}
                          </div>
                          <div className="text-sm text-muted-foreground mt-1">
                            {notification.message}
                          </div>
                          <div className="flex items-center gap-3 mt-2">
                            <span className="text-xs text-muted-foreground">
                              {new Date(notification.createdAt || notification.created_at).toLocaleString()}
                            </span>
                            {isUnread && (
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
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="chat" className="space-y-4">
          <div className="flex gap-2 mb-4 flex-wrap">
            <Button
              variant={chatSubTab === 'hospitals' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setChatSubTab('hospitals')}
            >
              <Building2 className="h-4 w-4 mr-2" />
              Hospital Chat
            </Button>
            <Button
              variant={chatSubTab === 'patients' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setChatSubTab('patients')}
            >
              <Heart className="h-4 w-4 mr-2" />
              Patient Chat (Donors & Recipients)
            </Button>
          </div>
          
          {chatSubTab === 'hospitals' ? (
            <HospitalAdminChat
              userRole="admin"
              userId={user.id}
              userName={user.fullName || user.email}
              hospitalId={selectedHospitalForChat?.id}
              hospitalName={selectedHospitalForChat?.hospitalName}
            />
          ) : (
            <AdminPatientChat
              userId={user.id}
              userName={user.fullName || user.email}
            />
          )}
        </TabsContent>
      </Tabs>

      {/* Hospital Approval/Rejection Dialog */}
      <HospitalApprovalDialog
        hospital={selectedHospital}
        isOpen={approvalMode !== null}
        mode={approvalMode}
        onClose={() => {
          setSelectedHospital(null);
          setApprovalMode(null);
        }}
        onConfirm={async (hospitalId: string, notes: string) => {
          if (approvalMode === 'approve') {
            await handleApproveHospital(hospitalId, notes);
          } else {
            await handleRejectHospital(hospitalId, notes);
          }
          setSelectedHospital(null);
          setApprovalMode(null);
        }}
      />

      {/* Delete Donor Confirmation Dialog */}
      <AlertDialog open={!!donorToDelete} onOpenChange={() => setDonorToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Donor</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <span className="font-semibold">{donorToDelete?.userName || 'Unknown'}</span> as a donor? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="bg-destructive/10 border border-destructive/20 rounded px-3 py-2 text-sm">
            <p className="font-medium text-destructive mb-1">Warning:</p>
            <ul className="text-xs text-destructive/80 space-y-1">
              <li>• This will remove all donor registration data</li>
              <li>• Associated matches will be affected</li>
              <li>• This action will be logged in audit trail</li>
            </ul>
          </div>
          <div className="flex gap-3 justify-end pt-4">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => handleDeleteDonor(donorToDelete.id, donorToDelete.userName || 'Unknown')}
              className="bg-destructive hover:bg-destructive/90"
            >
              Delete Donor
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Recipient Confirmation Dialog */}
      <AlertDialog open={!!recipientToDelete} onOpenChange={() => setRecipientToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Recipient</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <span className="font-semibold">{recipientToDelete?.userName || 'Unknown'}</span> from the recipient list? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="bg-destructive/10 border border-destructive/20 rounded px-3 py-2 text-sm">
            <p className="font-medium text-destructive mb-1">Warning:</p>
            <ul className="text-xs text-destructive/80 space-y-1">
              <li>• This will remove all recipient registration data</li>
              <li>• Associated matches will be affected</li>
              <li>• This action will be logged in audit trail</li>
            </ul>
          </div>
          <div className="flex gap-3 justify-end pt-4">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => handleDeleteRecipient(recipientToDelete.id, recipientToDelete.userName || 'Unknown')}
              className="bg-destructive hover:bg-destructive/90"
            >
              Delete Recipient
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Match Confirmation Dialog */}
      <AlertDialog open={!!matchToDelete} onOpenChange={() => setMatchToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Match</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the match between <span className="font-semibold">{matchToDelete?.donorName || 'Unknown'}</span> and <span className="font-semibold">{matchToDelete?.recipientName || 'Unknown'}</span>? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="bg-destructive/10 border border-destructive/20 rounded px-3 py-2 text-sm">
            <p className="font-medium text-destructive mb-1">Warning:</p>
            <ul className="text-xs text-destructive/80 space-y-1">
              <li>• This will remove the organ match record</li>
              <li>• Donor and recipient will be notified</li>
              <li>• This action will be logged in audit trail</li>
            </ul>
          </div>
          <div className="flex gap-3 justify-end pt-4">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => handleDeleteMatch(matchToDelete.id, matchToDelete.donorName || 'Unknown', matchToDelete.recipientName || 'Unknown')}
              className="bg-destructive hover:bg-destructive/90"
            >
              Delete Match
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete User Confirmation Dialog */}
      <AlertDialog open={!!userToDelete} onOpenChange={(open) => { if (!open) setUserToDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <UserX className="h-5 w-5 text-destructive" />
              Delete User Permanently
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete <span className="font-semibold">{userToDelete?.email || 'Unknown'}</span>? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="bg-destructive/10 border border-destructive/20 rounded px-3 py-2 text-sm">
            <p className="font-medium text-destructive mb-1">⚠️ Warning - This will permanently delete:</p>
            <ul className="text-xs text-destructive/80 space-y-1">
              <li>• User account and all profile data</li>
              <li>• All {userToDelete?.role === 'donor' ? 'donor registration and organ matches' : userToDelete?.role === 'recipient' ? 'recipient registration and organ matches' : userToDelete?.role === 'hospital' ? 'hospital registration' : 'associated'} records</li>
              <li>• All messages sent by this user</li>
              <li>• All notifications for this user</li>
              <li>• This action will be logged in audit trail</li>
            </ul>
          </div>
          <div className="p-3 bg-muted rounded-md text-sm">
            <div className="grid grid-cols-2 gap-2">
              <span className="text-muted-foreground">Email:</span>
              <span className="font-medium">{userToDelete?.email}</span>
              <span className="text-muted-foreground">Role:</span>
              <span className="font-medium capitalize">{userToDelete?.role || 'No role'}</span>
              <span className="text-muted-foreground">Display Name:</span>
              <span className="font-medium">{userToDelete?.displayName || userToDelete?.display_name || 'N/A'}</span>
              <span className="text-muted-foreground">Created:</span>
              <span className="font-medium">
                {userToDelete?.createdAt || userToDelete?.created_at 
                  ? new Date(userToDelete.createdAt || userToDelete.created_at).toLocaleDateString() 
                  : 'N/A'}
              </span>
            </div>
          </div>
          <div className="flex gap-3 justify-end pt-4">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                if (userToDelete) {
                  handleDeleteUser(userToDelete.id, userToDelete.email || 'Unknown', userToDelete.role || '');
                }
              }}
              className="bg-destructive hover:bg-destructive/90"
            >
              Yes, Delete User
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Hospital Confirmation Dialog */}
      <AlertDialog open={!!hospitalToDelete} onOpenChange={() => setHospitalToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Hospital</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <span className="font-semibold">{hospitalToDelete?.hospitalName || 'Unknown'}</span>? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="bg-destructive/10 border border-destructive/20 rounded px-3 py-2 text-sm">
            <p className="font-medium text-destructive mb-1">Warning:</p>
            <ul className="text-xs text-destructive/80 space-y-1">
              <li>• This will permanently remove the hospital registration</li>
              <li>• All hospital data will be deleted</li>
              <li>• The hospital user account will remain (delete separately if needed)</li>
              <li>• This action will be logged in audit trail</li>
            </ul>
          </div>
          <div className="p-3 bg-muted rounded-md text-sm">
            <div className="grid grid-cols-2 gap-2">
              <span className="text-muted-foreground">Hospital:</span>
              <span className="font-medium">{hospitalToDelete?.hospitalName}</span>
              <span className="text-muted-foreground">Location:</span>
              <span className="font-medium">{hospitalToDelete?.location || 'N/A'}</span>
              <span className="text-muted-foreground">Contact:</span>
              <span className="font-medium">{hospitalToDelete?.contactEmail || 'N/A'}</span>
              <span className="text-muted-foreground">Status:</span>
              <span className="font-medium">{hospitalToDelete?.isVerified ? 'Verified' : 'Pending'}</span>
            </div>
          </div>
          <div className="flex gap-3 justify-end pt-4">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => handleDeleteHospital(hospitalToDelete.id, hospitalToDelete.hospitalName || 'Unknown')}
              className="bg-destructive hover:bg-destructive/90"
            >
              Delete Hospital
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>

      {/* Migration Tool Dialog */}
      <Dialog open={showMigration} onOpenChange={setShowMigration}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Data Migration Tool</DialogTitle>
            <DialogDescription>
              Manage data migrations between systems
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <DataMigrationTool />
          </div>
        </DialogContent>
      </Dialog>

      {/* Remove Admin Confirmation Dialog - Extra confirmation required */}
      <AlertDialog open={!!adminToRemove} onOpenChange={(open) => { if (!open) setAdminToRemove(null); }}>
        <AlertDialogContent className="border-destructive/50">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <UserX className="h-5 w-5" />
              Remove Admin Account
            </AlertDialogTitle>
            <AlertDialogDescription>
              You are about to remove <span className="font-semibold text-foreground">{adminToRemove?.email || 'Unknown'}</span> from the admin team. This action requires extra confirmation.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="bg-destructive/10 border border-destructive/30 rounded-lg px-4 py-3 text-sm">
            <p className="font-semibold text-destructive mb-2 flex items-center gap-2">
              <XCircle className="h-4 w-4" />
              ⚠️ CRITICAL WARNING - Admin Removal
            </p>
            <ul className="text-xs text-destructive/90 space-y-1 list-disc list-inside">
              <li>This will <strong>permanently delete</strong> the admin account</li>
              <li>The admin will lose <strong>all administrative privileges</strong></li>
              <li>All associated data (messages, notifications) will be deleted</li>
              <li>This action is <strong>irreversible</strong> and cannot be undone</li>
              <li>This action will be logged in the audit trail with your identity</li>
            </ul>
          </div>
          <div className="p-3 bg-muted rounded-md text-sm">
            <h4 className="font-medium mb-2 flex items-center gap-2">
              <UserIcon className="h-4 w-4" />
              Admin Account Details
            </h4>
            <div className="grid grid-cols-2 gap-2">
              <span className="text-muted-foreground">Email:</span>
              <span className="font-medium">{adminToRemove?.email}</span>
              <span className="text-muted-foreground">Display Name:</span>
              <span className="font-medium">{adminToRemove?.displayName || adminToRemove?.display_name || 'N/A'}</span>
              <span className="text-muted-foreground">Created:</span>
              <span className="font-medium">
                {adminToRemove?.createdAt || adminToRemove?.created_at 
                  ? new Date(adminToRemove.createdAt || adminToRemove.created_at).toLocaleDateString() 
                  : 'N/A'}
              </span>
              <span className="text-muted-foreground">Last Sign In:</span>
              <span className="font-medium">
                {adminToRemove?.lastSignIn || adminToRemove?.last_sign_in 
                  ? new Date(adminToRemove.lastSignIn || adminToRemove.last_sign_in).toLocaleDateString() 
                  : 'Never'}
              </span>
            </div>
          </div>
          <div className="flex gap-3 justify-end pt-4">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                if (adminToRemove) {
                  handleRemoveAdmin(adminToRemove);
                }
              }}
              className="bg-destructive hover:bg-destructive/90"
            >
              Yes, Remove Admin
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>

    </div>
  );
}
