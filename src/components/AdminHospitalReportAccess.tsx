import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { blink } from '../lib/blink';
import { useToast } from '../hooks/use-toast';
import { 
  Building2, 
  FileText, 
  Shield, 
  CheckCircle, 
  XCircle, 
  Loader2, 
  Eye, 
  Plus,
  RefreshCw,
  User,
  Trash2,
  Clock
} from 'lucide-react';

interface Hospital {
  id: string;
  userId: string;
  hospitalName: string;
  location: string;
  contactEmail: string;
  isVerified: number;
}

interface MedicalReport {
  id: string;
  userId: string;
  userType: string;
  reportName: string;
  reportUrl: string;
  fileType: string;
  fileSize: number;
  description: string;
  uploadedAt: string;
  isActive: number;
  userName?: string;
  userEmail?: string;
}

interface AccessGrant {
  id: string;
  reportId: string;
  hospitalId: string;
  hospitalName: string;
  patientUserId: string;
  patientType: string;
  status: string;
  requestReason: string;
  requestedAt: string;
  respondedAt: string;
  responseNote: string;
  reportName?: string;
  patientName?: string;
  grantedByAdmin?: boolean;
}

export function AdminHospitalReportAccess() {
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [reports, setReports] = useState<MedicalReport[]>([]);
  const [accessGrants, setAccessGrants] = useState<AccessGrant[]>([]);
  const [loading, setLoading] = useState(true);
  const [showGrantDialog, setShowGrantDialog] = useState(false);
  const [selectedHospital, setSelectedHospital] = useState<string>('');
  const [selectedReport, setSelectedReport] = useState<string>('');
  const [grantNote, setGrantNote] = useState('');
  const [granting, setGranting] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);

      // Load all users for name mapping
      const allUsers = await (blink.db as any).users.list();
      const userMap = new Map(allUsers.map((u: any) => [u.id, u]));

      // Load verified hospitals
      const allHospitals = await (blink.db as any).hospitals.list();
      const verifiedHospitals = allHospitals.filter((h: any) => 
        Number(h.isVerified) > 0 || Number(h.is_verified) > 0
      ).map((h: any) => ({
        id: h.id,
        userId: h.userId || h.user_id,
        hospitalName: h.hospitalName || h.hospital_name,
        location: h.location,
        contactEmail: h.contactEmail || h.contact_email,
        isVerified: h.isVerified || h.is_verified
      }));
      setHospitals(verifiedHospitals);

      // Load all medical reports
      const allReports = await (blink.db as any).medicalReports.list();
      const normalizedReports = allReports
        .filter((r: any) => Number(r.isActive ?? r.is_active ?? 1) > 0)
        .map((r: any) => {
          const userId = r.userId || r.user_id;
          const user: any = userMap.get(userId);
          return {
            id: r.id,
            userId: userId,
            userType: r.userType || r.user_type,
            reportName: r.reportName || r.report_name,
            reportUrl: r.reportUrl || r.report_url,
            fileType: r.fileType || r.file_type,
            fileSize: r.fileSize || r.file_size,
            description: r.description,
            uploadedAt: r.uploadedAt || r.uploaded_at,
            isActive: r.isActive ?? r.is_active ?? 1,
            userName: user?.displayName || user?.display_name || user?.fullName || user?.email || 'Unknown',
            userEmail: user?.email || 'N/A'
          };
        });
      setReports(normalizedReports);

      // Load all access grants/requests
      const allAccessRequests = await (blink.db as any).reportAccessRequests.list();
      const enrichedGrants = allAccessRequests.map((r: any) => {
        const reportId = r.reportId || r.report_id;
        const report = normalizedReports.find((rep: MedicalReport) => rep.id === reportId);
        const patientUserId = r.patientUserId || r.patient_user_id;
        const patient: any = userMap.get(patientUserId);

        return {
          id: r.id,
          reportId: reportId,
          hospitalId: r.hospitalId || r.hospital_id,
          hospitalName: r.hospitalName || r.hospital_name,
          patientUserId: patientUserId,
          patientType: r.patientType || r.patient_type,
          status: r.status,
          requestReason: r.requestReason || r.request_reason || '',
          requestedAt: r.requestedAt || r.requested_at,
          respondedAt: r.respondedAt || r.responded_at,
          responseNote: r.responseNote || r.response_note || '',
          reportName: report?.reportName || 'Unknown Report',
          patientName: patient?.displayName || patient?.display_name || patient?.fullName || patient?.email || 'Unknown',
          grantedByAdmin: r.grantedByAdmin || r.granted_by_admin || false
        };
      });

      // Sort by date descending
      enrichedGrants.sort((a: AccessGrant, b: AccessGrant) => 
        new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime()
      );

      setAccessGrants(enrichedGrants);
    } catch (error) {
      console.error('Error loading data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load data. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGrantAccess = async () => {
    if (!selectedHospital || !selectedReport) {
      toast({
        title: 'Error',
        description: 'Please select both a hospital and a report.',
        variant: 'destructive',
      });
      return;
    }

    // Check if access already exists
    const existingAccess = accessGrants.find(
      g => g.hospitalId === selectedHospital && g.reportId === selectedReport
    );
    if (existingAccess && existingAccess.status === 'approved') {
      toast({
        title: 'Access Already Exists',
        description: 'This hospital already has access to this report.',
        variant: 'destructive',
      });
      return;
    }

    setGranting(true);
    try {
      const hospital = hospitals.find(h => h.id === selectedHospital);
      const report = reports.find(r => r.id === selectedReport);

      if (!hospital || !report) {
        throw new Error('Hospital or report not found');
      }

      if (existingAccess) {
        // Update existing request to approved
        await (blink.db as any).reportAccessRequests.update(existingAccess.id, {
          status: 'approved',
          respondedAt: new Date().toISOString(),
          responseNote: grantNote || 'Access granted by admin'
        });
      } else {
        // Create new access grant
        const grantId = `access_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        await (blink.db as any).reportAccessRequests.create({
          id: grantId,
          reportId: selectedReport,
          hospitalId: selectedHospital,
          hospitalName: hospital.hospitalName,
          patientUserId: report.userId,
          patientType: report.userType,
          status: 'approved',
          requestReason: 'Admin-granted access',
          respondedAt: new Date().toISOString(),
          responseNote: grantNote || 'Access granted by admin'
        });
      }

      // Notify hospital about access grant
      const notifId = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      await (blink.db as any).notifications.create({
        id: notifId,
        userId: hospital.userId,
        title: '🔓 Medical Report Access Granted',
        message: `You have been granted access to view the medical report "${report.reportName}" for patient ${report.userName}.`,
        type: 'report_access_granted',
        relatedId: selectedReport,
        isRead: 0
      });

      // Notify patient about admin granting access
      const patientNotifId = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      await (blink.db as any).notifications.create({
        id: patientNotifId,
        userId: report.userId,
        title: '📋 Report Access Update',
        message: `An administrator has granted ${hospital.hospitalName} access to your medical report "${report.reportName}".`,
        type: 'report_access_admin_granted',
        relatedId: selectedReport,
        isRead: 0
      });

      // Log audit
      const auditId = `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      await (blink.db as any).auditLogs.create({
        id: auditId,
        userId: 'admin',
        action: 'grant_report_access',
        entityType: 'report_access_request',
        entityId: selectedReport,
        timestamp: new Date().toISOString(),
        details: JSON.stringify({
          hospitalId: selectedHospital,
          hospitalName: hospital.hospitalName,
          reportName: report.reportName,
          patientUserId: report.userId,
          note: grantNote
        })
      });

      toast({
        title: 'Access Granted',
        description: `${hospital.hospitalName} now has access to ${report.reportName}.`,
      });

      setShowGrantDialog(false);
      setSelectedHospital('');
      setSelectedReport('');
      setGrantNote('');
      loadData();
    } catch (error: any) {
      console.error('Error granting access:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to grant access.',
        variant: 'destructive',
      });
    } finally {
      setGranting(false);
    }
  };

  const handleRevokeAccess = async (grant: AccessGrant) => {
    try {
      await (blink.db as any).reportAccessRequests.update(grant.id, {
        status: 'denied',
        respondedAt: new Date().toISOString(),
        responseNote: 'Access revoked by admin'
      });

      // Notify hospital
      const hospital = hospitals.find(h => h.id === grant.hospitalId);
      if (hospital) {
        const notifId = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        await (blink.db as any).notifications.create({
          id: notifId,
          userId: hospital.userId,
          title: '🔒 Medical Report Access Revoked',
          message: `Your access to the medical report "${grant.reportName}" has been revoked by an administrator.`,
          type: 'report_access_revoked',
          relatedId: grant.reportId,
          isRead: 0
        });
      }

      // Log audit
      const auditId = `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      await (blink.db as any).auditLogs.create({
        id: auditId,
        userId: 'admin',
        action: 'revoke_report_access',
        entityType: 'report_access_request',
        entityId: grant.reportId,
        timestamp: new Date().toISOString(),
        details: JSON.stringify({
          hospitalId: grant.hospitalId,
          hospitalName: grant.hospitalName,
          reportName: grant.reportName
        })
      });

      toast({
        title: 'Access Revoked',
        description: `${grant.hospitalName}'s access to ${grant.reportName} has been revoked.`,
      });

      loadData();
    } catch (error: any) {
      console.error('Error revoking access:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to revoke access.',
        variant: 'destructive',
      });
    }
  };

  const handleApproveRequest = async (grant: AccessGrant) => {
    try {
      await (blink.db as any).reportAccessRequests.update(grant.id, {
        status: 'approved',
        respondedAt: new Date().toISOString(),
        responseNote: 'Approved by admin'
      });

      // Notify hospital
      const hospital = hospitals.find(h => h.id === grant.hospitalId);
      if (hospital) {
        const notifId = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        await (blink.db as any).notifications.create({
          id: notifId,
          userId: hospital.userId,
          title: '✅ Access Request Approved',
          message: `Your request to access the medical report "${grant.reportName}" has been approved.`,
          type: 'report_access_approved',
          relatedId: grant.reportId,
          isRead: 0
        });
      }

      toast({
        title: 'Request Approved',
        description: `${grant.hospitalName}'s request has been approved.`,
      });

      loadData();
    } catch (error: any) {
      console.error('Error approving request:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to approve request.',
        variant: 'destructive',
      });
    }
  };

  const handleDenyRequest = async (grant: AccessGrant) => {
    try {
      await (blink.db as any).reportAccessRequests.update(grant.id, {
        status: 'denied',
        respondedAt: new Date().toISOString(),
        responseNote: 'Denied by admin'
      });

      // Notify hospital
      const hospital = hospitals.find(h => h.id === grant.hospitalId);
      if (hospital) {
        const notifId = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        await (blink.db as any).notifications.create({
          id: notifId,
          userId: hospital.userId,
          title: '❌ Access Request Denied',
          message: `Your request to access the medical report "${grant.reportName}" has been denied.`,
          type: 'report_access_denied',
          relatedId: grant.reportId,
          isRead: 0
        });
      }

      toast({
        title: 'Request Denied',
        description: `${grant.hospitalName}'s request has been denied.`,
      });

      loadData();
    } catch (error: any) {
      console.error('Error denying request:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to deny request.',
        variant: 'destructive',
      });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <Badge variant="default" className="bg-green-600"><CheckCircle className="h-3 w-3 mr-1" /> Approved</Badge>;
      case 'denied':
        return <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" /> Denied</Badge>;
      case 'pending':
        return <Badge variant="secondary"><Clock className="h-3 w-3 mr-1" /> Pending</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
          <p className="text-muted-foreground mt-2">Loading data...</p>
        </CardContent>
      </Card>
    );
  }

  const pendingRequests = accessGrants.filter(g => g.status === 'pending');
  const approvedAccess = accessGrants.filter(g => g.status === 'approved');

  return (
    <div className="space-y-6">
      {/* Header with Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Shield className="h-6 w-6" />
            Hospital Report Access Management
          </h2>
          <p className="text-muted-foreground">
            Grant or revoke hospital access to patient medical reports
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={loadData}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button onClick={() => setShowGrantDialog(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Grant Access
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Verified Hospitals</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{hospitals.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Medical Reports</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reports.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Pending Requests</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">{pendingRequests.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Active Access</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{approvedAccess.length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Pending Requests Section */}
      {pendingRequests.length > 0 && (
        <Card className="border-amber-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-700">
              <Clock className="h-5 w-5" />
              Pending Access Requests ({pendingRequests.length})
            </CardTitle>
            <CardDescription>
              Review and approve or deny hospital access requests
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Hospital</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Report</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Requested</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pendingRequests.map((grant) => (
                  <TableRow key={grant.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                        {grant.hospitalName}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <div>{grant.patientName}</div>
                          <div className="text-xs text-muted-foreground capitalize">{grant.patientType}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        {grant.reportName}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate">
                      {grant.requestReason || '-'}
                    </TableCell>
                    <TableCell>
                      {new Date(grant.requestedAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="default"
                          onClick={() => handleApproveRequest(grant)}
                        >
                          <CheckCircle className="h-4 w-4 mr-1" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDenyRequest(grant)}
                        >
                          <XCircle className="h-4 w-4 mr-1" />
                          Deny
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Current Access Grants */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-600" />
            Current Access Grants ({approvedAccess.length})
          </CardTitle>
          <CardDescription>
            Hospitals with approved access to medical reports
          </CardDescription>
        </CardHeader>
        <CardContent>
          {approvedAccess.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Shield className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>No access grants have been approved yet.</p>
              <Button 
                variant="outline" 
                className="mt-4"
                onClick={() => setShowGrantDialog(true)}
              >
                <Plus className="h-4 w-4 mr-2" />
                Grant First Access
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Hospital</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Report</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Approved On</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {approvedAccess.map((grant) => (
                  <TableRow key={grant.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                        {grant.hospitalName}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <div>{grant.patientName}</div>
                          <div className="text-xs text-muted-foreground capitalize">{grant.patientType}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        {grant.reportName}
                      </div>
                    </TableCell>
                    <TableCell>{getStatusBadge(grant.status)}</TableCell>
                    <TableCell>
                      {grant.respondedAt 
                        ? new Date(grant.respondedAt).toLocaleDateString()
                        : new Date(grant.requestedAt).toLocaleDateString()
                      }
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleRevokeAccess(grant)}
                      >
                        <Trash2 className="h-4 w-4 mr-1" />
                        Revoke
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* All Access History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Eye className="h-5 w-5" />
            Access History
          </CardTitle>
          <CardDescription>
            Complete history of all access requests and grants
          </CardDescription>
        </CardHeader>
        <CardContent>
          {accessGrants.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>No access requests or grants yet.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Hospital</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Report</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Requested</TableHead>
                  <TableHead>Responded</TableHead>
                  <TableHead>Note</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {accessGrants.map((grant) => (
                  <TableRow key={grant.id}>
                    <TableCell className="font-medium">{grant.hospitalName}</TableCell>
                    <TableCell>
                      <div>
                        <div>{grant.patientName}</div>
                        <div className="text-xs text-muted-foreground capitalize">{grant.patientType}</div>
                      </div>
                    </TableCell>
                    <TableCell>{grant.reportName}</TableCell>
                    <TableCell>{getStatusBadge(grant.status)}</TableCell>
                    <TableCell>
                      {new Date(grant.requestedAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      {grant.respondedAt 
                        ? new Date(grant.respondedAt).toLocaleDateString()
                        : '-'
                      }
                    </TableCell>
                    <TableCell className="max-w-[150px] truncate">
                      {grant.responseNote || grant.requestReason || '-'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Grant Access Dialog */}
      <Dialog open={showGrantDialog} onOpenChange={setShowGrantDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Grant Hospital Access to Medical Report
            </DialogTitle>
            <DialogDescription>
              Select a hospital and a medical report to grant access. The hospital will be notified.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {/* Hospital Selection */}
            <div className="space-y-2">
              <Label htmlFor="hospital">Select Hospital</Label>
              <Select value={selectedHospital} onValueChange={setSelectedHospital}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a verified hospital..." />
                </SelectTrigger>
                <SelectContent>
                  {hospitals.length === 0 ? (
                    <SelectItem value="none" disabled>No verified hospitals</SelectItem>
                  ) : (
                    hospitals.map((hospital) => (
                      <SelectItem key={hospital.id} value={hospital.id}>
                        <div className="flex items-center gap-2">
                          <Building2 className="h-4 w-4" />
                          {hospital.hospitalName} - {hospital.location}
                        </div>
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Report Selection */}
            <div className="space-y-2">
              <Label htmlFor="report">Select Medical Report</Label>
              <Select value={selectedReport} onValueChange={setSelectedReport}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a medical report..." />
                </SelectTrigger>
                <SelectContent>
                  {reports.length === 0 ? (
                    <SelectItem value="none" disabled>No medical reports available</SelectItem>
                  ) : (
                    reports.map((report) => (
                      <SelectItem key={report.id} value={report.id}>
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4" />
                          <span>{report.reportName}</span>
                          <span className="text-muted-foreground">
                            ({report.userName} - {report.userType})
                          </span>
                        </div>
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Note */}
            <div className="space-y-2">
              <Label htmlFor="note">Note (Optional)</Label>
              <Textarea
                id="note"
                placeholder="Reason for granting access..."
                value={grantNote}
                onChange={(e) => setGrantNote(e.target.value)}
                rows={3}
              />
            </div>

            {/* Warning */}
            <div className="flex items-start gap-3 p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg">
              <Shield className="h-5 w-5 text-amber-500 mt-0.5" />
              <div className="text-sm text-amber-700 dark:text-amber-300">
                <span className="font-medium">Privacy Notice:</span> Granting access allows the hospital to view and download the patient's medical report. Both the hospital and patient will be notified.
              </div>
            </div>
          </div>

          <div className="flex gap-3 justify-end pt-2">
            <Button variant="outline" onClick={() => {
              setShowGrantDialog(false);
              setSelectedHospital('');
              setSelectedReport('');
              setGrantNote('');
            }}>
              Cancel
            </Button>
            <Button 
              onClick={handleGrantAccess} 
              disabled={granting || !selectedHospital || !selectedReport}
            >
              {granting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Granting...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Grant Access
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
