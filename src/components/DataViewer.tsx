import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Loader2, Download, RefreshCw, CheckCircle, Database, Info } from 'lucide-react';
import { db } from '../lib/dataService';
import { useToast } from '../hooks/use-toast';

interface DataViewerProps {
  userRole?: string;
  userId?: string;
}

export function DataViewer({ userRole, userId }: DataViewerProps) {
  const [users, setUsers] = useState<any[]>([]);
  const [donors, setDonors] = useState<any[]>([]);
  const [recipients, setRecipients] = useState<any[]>([]);
  const [matches, setMatches] = useState<any[]>([]);
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  // Manual verification removed - users must verify through automated email/phone OTP processes
  const [activeTab, setActiveTab] = useState('users');
  const { toast } = useToast();

  const loadData = async () => {
    setLoading(true);
    try {
      console.log('📊 Loading data from Blink database...');

      // Load all tables in parallel from Blink database
      const [
        usersData,
        donorsData,
        recipientsData,
        matchesData,
        hospitalsData,
        messagesData,
        notificationsData,
        auditLogsData
      ] = await Promise.all([
        db.users.list().catch(err => { console.error('Error loading users:', err); return []; }),
        db.donors.list().catch(err => { console.error('Error loading donors:', err); return []; }),
        db.recipients.list().catch(err => { console.error('Error loading recipients:', err); return []; }),
        db.organMatches.list().catch(err => { console.error('Error loading matches:', err); return []; }),
        db.hospitals.list().catch(err => { console.error('Error loading hospitals:', err); return []; }),
        db.messages.list().catch(err => { console.error('Error loading messages:', err); return []; }),
        db.notifications.list().catch(err => { console.error('Error loading notifications:', err); return []; }),
        db.auditLogs.list().catch(err => { console.error('Error loading audit logs:', err); return []; }),
      ]);

      setUsers(usersData || []);
      setDonors(donorsData || []);
      setRecipients(recipientsData || []);
      setMatches(matchesData || []);
      setHospitals(hospitalsData || []);
      setMessages(messagesData || []);
      setNotifications(notificationsData || []);
      setAuditLogs(auditLogsData || []);

      console.log('✅ Data loaded from Blink database:', {
        users: usersData?.length || 0,
        donors: donorsData?.length || 0,
        recipients: recipientsData?.length || 0,
        matches: matchesData?.length || 0,
        hospitals: hospitalsData?.length || 0,
        messages: messagesData?.length || 0,
        notifications: notificationsData?.length || 0,
        auditLogs: auditLogsData?.length || 0,
      });

      toast({
        title: 'Data Loaded',
        description: 'Successfully loaded data from Blink database',
      });
    } catch (error) {
      console.error('Error loading data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load data from database',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Note: Manual verification has been disabled for security.
  // Users must verify their email and phone through automated OTP processes.

  // Get display name for user
  const getUserDisplayName = (user: any): string => {
    if (user.displayName && user.displayName.trim()) {
      return user.displayName;
    }
    if (user.display_name && user.display_name.trim()) {
      return user.display_name;
    }
    if (user.email) {
      return user.email.split('@')[0];
    }
    return 'Unknown User';
  };

  // Check if user is verified
  const isUserVerified = (user: any): boolean => {
    const emailVerified = Number(user.emailVerified || user.email_verified) > 0;
    const phoneVerified = Number(user.phoneVerified || user.phone_verified) > 0;
    return emailVerified && phoneVerified;
  };

  const exportToCSV = (data: any[], filename: string) => {
    if (!data || data.length === 0) {
      toast({
        title: 'No Data',
        description: 'No data to export',
        variant: 'destructive',
      });
      return;
    }
    const headers = Object.keys(data[0] || {});
    const csv = [
      headers.join(','),
      ...data.map(row =>
        headers.map(header => {
          const value = row[header];
          if (typeof value === 'object') return JSON.stringify(value);
          return `"${String(value || '').replace(/"/g, '""')}"`;
        }).join(',')
      )
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (userRole !== 'admin') {
    return (
      <Card className="m-4">
        <CardHeader>
          <CardTitle>Data Viewer</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-red-500">Only administrators can view all data.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="m-4 space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Database className="h-6 w-6 text-primary" />
            <div>
              <CardTitle>Blink Database Viewer</CardTitle>
              <CardDescription>View all data stored in the Blink database for this project</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Button
            onClick={loadData}
            disabled={loading}
            className="mb-4"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading...
              </>
            ) : (
              <>
                <RefreshCw className="mr-2 h-4 w-4" />
                Refresh Data
              </>
            )}
          </Button>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-4">
            <TabsList className="grid w-full grid-cols-4 lg:grid-cols-8">
              <TabsTrigger value="users">Users ({users.length})</TabsTrigger>
              <TabsTrigger value="donors">Donors ({donors.length})</TabsTrigger>
              <TabsTrigger value="recipients">Recipients ({recipients.length})</TabsTrigger>
              <TabsTrigger value="matches">Matches ({matches.length})</TabsTrigger>
              <TabsTrigger value="hospitals">Hospitals ({hospitals.length})</TabsTrigger>
              <TabsTrigger value="messages">Messages ({messages.length})</TabsTrigger>
              <TabsTrigger value="notifications">Notifications ({notifications.length})</TabsTrigger>
              <TabsTrigger value="auditLogs">Audit Logs ({auditLogs.length})</TabsTrigger>
            </TabsList>

            {/* Users Tab */}
            <TabsContent value="users" className="mt-4">
              <div className="space-y-4">
                <Button
                  onClick={() => exportToCSV(users, 'users.csv')}
                  size="sm"
                  variant="outline"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Export CSV
                </Button>
                <div className="overflow-x-auto border rounded-lg">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>ID</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead>Phone</TableHead>
                        <TableHead>Created At</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Note</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {users.map((user) => (
                        <TableRow key={user.id}>
                          <TableCell className="font-mono text-xs">{user.id?.slice(0, 12)}...</TableCell>
                          <TableCell className="font-medium">
                            {getUserDisplayName(user)}
                          </TableCell>
                          <TableCell className="font-mono text-sm">{user.email}</TableCell>
                          <TableCell>
                            <Badge variant={
                              user.role === 'admin' ? 'destructive' :
                              user.role === 'hospital' ? 'default' :
                              'secondary'
                            }>
                              {user.role || 'N/A'}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm">
                            {user.phone || '-'}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {user.createdAt || user.created_at ? new Date(user.createdAt || user.created_at).toLocaleDateString() : '-'}
                          </TableCell>
                          <TableCell>
                            {isUserVerified(user) ? (
                              <Badge variant="default" className="bg-green-600">
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Verified
                              </Badge>
                            ) : (
                              <Badge variant="secondary">
                                Unverified
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            {!isUserVerified(user) && (
                              <span className="text-xs text-muted-foreground flex items-center gap-1">
                                <Info className="h-3 w-3" />
                                Pending auto-verification
                              </span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                      {users.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={8} className="text-center py-4 text-muted-foreground">
                            No users found
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </TabsContent>

            {/* Donors Tab */}
            <TabsContent value="donors" className="mt-4">
              <div className="space-y-4">
                <Button
                  onClick={() => exportToCSV(donors, 'donors.csv')}
                  size="sm"
                  variant="outline"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Export CSV
                </Button>
                <div className="overflow-x-auto border rounded-lg">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>ID</TableHead>
                        <TableHead>User ID</TableHead>
                        <TableHead>Organ Type</TableHead>
                        <TableHead>Blood Type</TableHead>
                        <TableHead>Available</TableHead>
                        <TableHead>Health Status</TableHead>
                        <TableHead>Location</TableHead>
                        <TableHead>Registration Date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {donors.map((donor) => (
                        <TableRow key={donor.id}>
                          <TableCell className="font-mono text-xs">{donor.id?.slice(0, 12)}...</TableCell>
                          <TableCell className="font-mono text-xs">{donor.userId || donor.user_id || '-'}</TableCell>
                          <TableCell>{donor.organType || donor.organ_type || '-'}</TableCell>
                          <TableCell>{donor.bloodType || donor.blood_type || '-'}</TableCell>
                          <TableCell>
                            <span className={`px-2 py-1 rounded text-sm ${
                              Number(donor.isAvailable || donor.is_available) > 0 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                            }`}>
                              {Number(donor.isAvailable || donor.is_available) > 0 ? 'Yes' : 'No'}
                            </span>
                          </TableCell>
                          <TableCell>{donor.healthStatus || donor.health_status || '-'}</TableCell>
                          <TableCell>{donor.location || '-'}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {donor.registrationDate || donor.registration_date ? new Date(donor.registrationDate || donor.registration_date).toLocaleDateString() : '-'}
                          </TableCell>
                        </TableRow>
                      ))}
                      {donors.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={8} className="text-center py-4 text-gray-500">
                            No donors found
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </TabsContent>

            {/* Recipients Tab */}
            <TabsContent value="recipients" className="mt-4">
              <div className="space-y-4">
                <Button
                  onClick={() => exportToCSV(recipients, 'recipients.csv')}
                  size="sm"
                  variant="outline"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Export CSV
                </Button>
                <div className="overflow-x-auto border rounded-lg">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>ID</TableHead>
                        <TableHead>User ID</TableHead>
                        <TableHead>Organ Needed</TableHead>
                        <TableHead>Blood Type</TableHead>
                        <TableHead>Urgency</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Medical Condition</TableHead>
                        <TableHead>Registration Date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {recipients.map((recipient) => (
                        <TableRow key={recipient.id}>
                          <TableCell className="font-mono text-xs">{recipient.id?.slice(0, 12)}...</TableCell>
                          <TableCell className="font-mono text-xs">{recipient.userId || recipient.user_id || '-'}</TableCell>
                          <TableCell>{recipient.organNeeded || recipient.organ_needed || '-'}</TableCell>
                          <TableCell>{recipient.bloodType || recipient.blood_type || '-'}</TableCell>
                          <TableCell>
                            <span className={`px-2 py-1 rounded text-sm ${
                              (recipient.urgencyLevel || recipient.urgency_level) === 'critical' ? 'bg-red-100 text-red-800' :
                              (recipient.urgencyLevel || recipient.urgency_level) === 'high' ? 'bg-orange-100 text-orange-800' :
                              'bg-yellow-100 text-yellow-800'
                            }`}>
                              {recipient.urgencyLevel || recipient.urgency_level || '-'}
                            </span>
                          </TableCell>
                          <TableCell>{recipient.matchStatus || recipient.match_status || 'waiting'}</TableCell>
                          <TableCell className="max-w-[200px] truncate">{recipient.medicalCondition || recipient.medical_condition || '-'}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {recipient.registrationDate || recipient.registration_date ? new Date(recipient.registrationDate || recipient.registration_date).toLocaleDateString() : '-'}
                          </TableCell>
                        </TableRow>
                      ))}
                      {recipients.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={8} className="text-center py-4 text-gray-500">
                            No recipients found
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </TabsContent>

            {/* Matches Tab */}
            <TabsContent value="matches" className="mt-4">
              <div className="space-y-4">
                <Button
                  onClick={() => exportToCSV(matches, 'organ_matches.csv')}
                  size="sm"
                  variant="outline"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Export CSV
                </Button>
                <div className="overflow-x-auto border rounded-lg">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Match ID</TableHead>
                        <TableHead>Donor ID</TableHead>
                        <TableHead>Recipient ID</TableHead>
                        <TableHead>Organ Type</TableHead>
                        <TableHead>Compatibility</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Match Date</TableHead>
                        <TableHead>Admin Notes</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {matches.map((match) => (
                        <TableRow key={match.id}>
                          <TableCell className="font-mono text-xs">{match.id?.slice(0, 12)}...</TableCell>
                          <TableCell className="font-mono text-xs">{(match.donorId || match.donor_id)?.slice(0, 12)}...</TableCell>
                          <TableCell className="font-mono text-xs">{(match.recipientId || match.recipient_id)?.slice(0, 12)}...</TableCell>
                          <TableCell>{match.organType || match.organ_type || '-'}</TableCell>
                          <TableCell>{match.compatibilityScore || match.compatibility_score || '-'}%</TableCell>
                          <TableCell>
                            <span className={`px-2 py-1 rounded text-sm ${
                              match.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                              match.status === 'approved' ? 'bg-green-100 text-green-800' :
                              'bg-red-100 text-red-800'
                            }`}>
                              {match.status || '-'}
                            </span>
                          </TableCell>
                          <TableCell className="text-sm text-gray-500">
                            {match.matchDate || match.match_date ? new Date(match.matchDate || match.match_date).toLocaleDateString() : '-'}
                          </TableCell>
                          <TableCell className="max-w-[200px] truncate">{match.adminNotes || match.admin_notes || '-'}</TableCell>
                        </TableRow>
                      ))}
                      {matches.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={8} className="text-center py-4 text-gray-500">
                            No matches found
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </TabsContent>

            {/* Hospitals Tab */}
            <TabsContent value="hospitals" className="mt-4">
              <div className="space-y-4">
                <Button
                  onClick={() => exportToCSV(hospitals, 'hospitals.csv')}
                  size="sm"
                  variant="outline"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Export CSV
                </Button>
                <div className="overflow-x-auto border rounded-lg">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>ID</TableHead>
                        <TableHead>Hospital Name</TableHead>
                        <TableHead>Location</TableHead>
                        <TableHead>Contact Person</TableHead>
                        <TableHead>Contact Email</TableHead>
                        <TableHead>Contact Phone</TableHead>
                        <TableHead>Verified</TableHead>
                        <TableHead>Registration Date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {hospitals.map((hospital) => (
                        <TableRow key={hospital.id}>
                          <TableCell className="font-mono text-xs">{hospital.id?.slice(0, 12)}...</TableCell>
                          <TableCell className="font-medium">{hospital.hospitalName || hospital.hospital_name || '-'}</TableCell>
                          <TableCell>{hospital.location || '-'}</TableCell>
                          <TableCell>{hospital.contactPerson || hospital.contact_person || '-'}</TableCell>
                          <TableCell className="font-mono text-sm">{hospital.contactEmail || hospital.contact_email || '-'}</TableCell>
                          <TableCell>{hospital.contactPhone || hospital.contact_phone || '-'}</TableCell>
                          <TableCell>
                            <span className={`px-2 py-1 rounded text-sm ${
                              Number(hospital.isVerified || hospital.is_verified) > 0 ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                            }`}>
                              {Number(hospital.isVerified || hospital.is_verified) > 0 ? 'Verified' : 'Pending'}
                            </span>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {hospital.registrationDate || hospital.registration_date ? new Date(hospital.registrationDate || hospital.registration_date).toLocaleDateString() : '-'}
                          </TableCell>
                        </TableRow>
                      ))}
                      {hospitals.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={8} className="text-center py-4 text-gray-500">
                            No hospitals found
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </TabsContent>

            {/* Messages Tab */}
            <TabsContent value="messages" className="mt-4">
              <div className="space-y-4">
                <Button
                  onClick={() => exportToCSV(messages, 'messages.csv')}
                  size="sm"
                  variant="outline"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Export CSV
                </Button>
                <div className="overflow-x-auto border rounded-lg">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>ID</TableHead>
                        <TableHead>Match ID</TableHead>
                        <TableHead>Sender ID</TableHead>
                        <TableHead>Sender Role</TableHead>
                        <TableHead>Message</TableHead>
                        <TableHead>Read</TableHead>
                        <TableHead>Created At</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {messages.map((message) => (
                        <TableRow key={message.id}>
                          <TableCell className="font-mono text-xs">{message.id?.slice(0, 12)}...</TableCell>
                          <TableCell className="font-mono text-xs">{(message.matchId || message.match_id)?.slice(0, 12)}...</TableCell>
                          <TableCell className="font-mono text-xs">{(message.senderId || message.sender_id)?.slice(0, 12)}...</TableCell>
                          <TableCell>
                            <Badge variant="outline">{message.senderRole || message.sender_role || '-'}</Badge>
                          </TableCell>
                          <TableCell className="max-w-[300px] truncate">{message.message || '-'}</TableCell>
                          <TableCell>
                            <span className={`px-2 py-1 rounded text-sm ${
                              Number(message.isRead || message.is_read) > 0 ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                            }`}>
                              {Number(message.isRead || message.is_read) > 0 ? 'Yes' : 'No'}
                            </span>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {message.createdAt || message.created_at ? new Date(message.createdAt || message.created_at).toLocaleString() : '-'}
                          </TableCell>
                        </TableRow>
                      ))}
                      {messages.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center py-4 text-gray-500">
                            No messages found
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </TabsContent>

            {/* Notifications Tab */}
            <TabsContent value="notifications" className="mt-4">
              <div className="space-y-4">
                <Button
                  onClick={() => exportToCSV(notifications, 'notifications.csv')}
                  size="sm"
                  variant="outline"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Export CSV
                </Button>
                <div className="overflow-x-auto border rounded-lg">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>ID</TableHead>
                        <TableHead>User ID</TableHead>
                        <TableHead>Title</TableHead>
                        <TableHead>Message</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Read</TableHead>
                        <TableHead>Created At</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {notifications.map((notification) => (
                        <TableRow key={notification.id}>
                          <TableCell className="font-mono text-xs">{notification.id?.slice(0, 12)}...</TableCell>
                          <TableCell className="font-mono text-xs">{(notification.userId || notification.user_id)?.slice(0, 12)}...</TableCell>
                          <TableCell className="font-medium">{notification.title || '-'}</TableCell>
                          <TableCell className="max-w-[300px] truncate">{notification.message || '-'}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{notification.type || '-'}</Badge>
                          </TableCell>
                          <TableCell>
                            <span className={`px-2 py-1 rounded text-sm ${
                              Number(notification.isRead || notification.is_read) > 0 ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                            }`}>
                              {Number(notification.isRead || notification.is_read) > 0 ? 'Yes' : 'No'}
                            </span>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {notification.createdAt || notification.created_at ? new Date(notification.createdAt || notification.created_at).toLocaleString() : '-'}
                          </TableCell>
                        </TableRow>
                      ))}
                      {notifications.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center py-4 text-gray-500">
                            No notifications found
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </TabsContent>

            {/* Audit Logs Tab */}
            <TabsContent value="auditLogs" className="mt-4">
              <div className="space-y-4">
                <Button
                  onClick={() => exportToCSV(auditLogs, 'audit_logs.csv')}
                  size="sm"
                  variant="outline"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Export CSV
                </Button>
                <div className="overflow-x-auto border rounded-lg">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>ID</TableHead>
                        <TableHead>User ID</TableHead>
                        <TableHead>Action</TableHead>
                        <TableHead>Entity Type</TableHead>
                        <TableHead>Entity ID</TableHead>
                        <TableHead>Details</TableHead>
                        <TableHead>Timestamp</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {auditLogs.map((log) => (
                        <TableRow key={log.id}>
                          <TableCell className="font-mono text-xs">{log.id?.slice(0, 12)}...</TableCell>
                          <TableCell className="font-mono text-xs">{(log.userId || log.user_id)?.slice(0, 12)}...</TableCell>
                          <TableCell>
                            <Badge variant={
                              log.action === 'delete' ? 'destructive' :
                              log.action === 'create' ? 'default' :
                              'secondary'
                            }>
                              {log.action || '-'}
                            </Badge>
                          </TableCell>
                          <TableCell>{log.entityType || log.entity_type || '-'}</TableCell>
                          <TableCell className="font-mono text-xs">{(log.entityId || log.entity_id)?.slice(0, 12)}...</TableCell>
                          <TableCell className="max-w-[300px] truncate">{log.details || '-'}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {log.timestamp ? new Date(log.timestamp).toLocaleString() : '-'}
                          </TableCell>
                        </TableRow>
                      ))}
                      {auditLogs.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center py-4 text-gray-500">
                            No audit logs found
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
