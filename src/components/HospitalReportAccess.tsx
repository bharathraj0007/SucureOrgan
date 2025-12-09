import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Badge } from './ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import { blink } from '../lib/blink';
import { useToast } from '../hooks/use-toast';
import { FileText, Eye, Shield, Clock, CheckCircle, XCircle, Loader2, Download, Lock, Send } from 'lucide-react';
import { downloadFile } from '../lib/utils';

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
}

interface AccessRequest {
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
}

interface HospitalReportAccessProps {
  hospitalId: string;
  hospitalName: string;
  location: string;
}

export function HospitalReportAccess({ hospitalId, hospitalName, location }: HospitalReportAccessProps) {
  const [reports, setReports] = useState<MedicalReport[]>([]);
  const [accessRequests, setAccessRequests] = useState<AccessRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState<MedicalReport | null>(null);
  const [requestReason, setRequestReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadData();
  }, [hospitalId, location]);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Load all users for name mapping
      const allUsers = await (blink.db as any).users.list();
      const userMap = new Map(allUsers.map((u: any) => [u.id, u]));

      // Load donors and recipients from this location
      const allDonors = await (blink.db as any).donors.list();
      const allRecipients = await (blink.db as any).recipients.list();
      
      const locationDonors = allDonors.filter((d: any) => 
        (d.location || '').toLowerCase().trim() === location.toLowerCase().trim()
      );
      const locationRecipients = allRecipients.filter((r: any) => 
        (r.location || '').toLowerCase().trim() === location.toLowerCase().trim()
      );

      // Get user IDs from location
      const donorUserIds = locationDonors.map((d: any) => d.userId || d.user_id);
      const recipientUserIds = locationRecipients.map((r: any) => r.userId || r.user_id);
      const locationUserIds = [...new Set([...donorUserIds, ...recipientUserIds])];

      // Load medical reports from users in this location
      const allReports = await (blink.db as any).medicalReports.list();
      const locationReports = allReports.filter((r: any) => {
        const userId = r.userId || r.user_id;
        const isActive = Number(r.isActive ?? r.is_active ?? 1) > 0;
        return locationUserIds.includes(userId) && isActive;
      });

      // Normalize and enrich reports with user names
      const normalizedReports = locationReports.map((r: any) => {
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
          userName: user?.displayName || user?.display_name || user?.fullName || user?.email || 'Unknown'
        };
      });

      setReports(normalizedReports);

      // Load access requests made by this hospital
      const allRequests = await (blink.db as any).reportAccessRequests.list();
      const hospitalRequests = allRequests.filter((req: any) => 
        (req.hospitalId === hospitalId || req.hospital_id === hospitalId)
      );

      const normalizedRequests = hospitalRequests.map((r: any) => ({
        id: r.id,
        reportId: r.reportId || r.report_id,
        hospitalId: r.hospitalId || r.hospital_id,
        hospitalName: r.hospitalName || r.hospital_name,
        patientUserId: r.patientUserId || r.patient_user_id,
        patientType: r.patientType || r.patient_type,
        status: r.status,
        requestReason: r.requestReason || r.request_reason,
        requestedAt: r.requestedAt || r.requested_at,
        respondedAt: r.respondedAt || r.responded_at,
        responseNote: r.responseNote || r.response_note
      }));

      setAccessRequests(normalizedRequests);
    } catch (error) {
      console.error('Error loading reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const getRequestStatus = (reportId: string) => {
    const request = accessRequests.find(r => r.reportId === reportId);
    return request;
  };

  const handleRequestAccess = async () => {
    if (!selectedReport) return;

    setSubmitting(true);
    try {
      const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      await (blink.db as any).reportAccessRequests.create({
        id: requestId,
        reportId: selectedReport.id,
        hospitalId: hospitalId,
        hospitalName: hospitalName,
        patientUserId: selectedReport.userId,
        patientType: selectedReport.userType,
        status: 'pending',
        requestReason: requestReason || ''
      });

      // Notify the patient about the access request
      const notifId = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      await (blink.db as any).notifications.create({
        id: notifId,
        userId: selectedReport.userId,
        title: '🔐 Medical Report Access Request',
        message: `${hospitalName} is requesting access to view your medical report: "${selectedReport.reportName}". Please review and respond.`,
        type: 'report_access_request',
        relatedId: requestId,
        isRead: 0
      });

      toast({
        title: 'Access Requested',
        description: 'Your request has been sent. The patient will be notified to approve or deny access.',
      });

      setSelectedReport(null);
      setRequestReason('');
      loadData();
    } catch (error: any) {
      console.error('Error requesting access:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to request access.',
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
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
        return null;
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
          <p className="text-muted-foreground mt-2">Loading medical reports...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Patient Medical Reports
        </CardTitle>
        <CardDescription>
          View medical reports from donors and recipients in {location}. Permission is required to access each report.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Privacy Notice */}
        <div className="flex items-start gap-3 p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
          <Shield className="h-5 w-5 text-blue-500 mt-0.5" />
          <div className="text-sm text-blue-700 dark:text-blue-300">
            <span className="font-medium">Privacy Protected:</span> You must request permission before viewing any patient's medical report. 
            The patient will receive a notification and can approve or deny your request.
          </div>
        </div>

        {/* Reports List */}
        {reports.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <FileText className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>No medical reports available in {location}.</p>
            <p className="text-sm">Reports will appear here when patients upload them.</p>
          </div>
        ) : (
          <div className="space-y-3">
            <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
              Available Reports ({reports.length})
            </h4>
            {reports.map((report) => {
              const request = getRequestStatus(report.id);
              const canView = request?.status === 'approved';
              
              return (
                <div
                  key={report.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-secondary/30 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${canView ? 'bg-green-500/10' : 'bg-muted'}`}>
                      {canView ? (
                        <FileText className="h-5 w-5 text-green-500" />
                      ) : (
                        <Lock className="h-5 w-5 text-muted-foreground" />
                      )}
                    </div>
                    <div>
                      <div className="font-medium flex items-center gap-2">
                        {report.userName}
                        <Badge variant="outline" className="text-xs capitalize">
                          {report.userType}
                        </Badge>
                      </div>
                      <div className="text-sm text-muted-foreground">{report.reportName}</div>
                      {report.description && (
                        <div className="text-xs text-muted-foreground">{report.description}</div>
                      )}
                      <div className="text-xs text-muted-foreground flex items-center gap-2 mt-1">
                        <span>{formatFileSize(report.fileSize)}</span>
                        <span>•</span>
                        <span>{new Date(report.uploadedAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {request && getStatusBadge(request.status)}
                    
                    {canView ? (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => window.open(report.reportUrl, '_blank')}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={async () => {
                            try {
                              await downloadFile(report.reportUrl, report.reportName);
                              toast({
                                title: 'Download Started',
                                description: `Downloading ${report.reportName}...`,
                              });
                            } catch (error) {
                              toast({
                                title: 'Download Info',
                                description: 'File opened in new tab. Right-click to save.',
                              });
                            }
                          }}
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : request?.status === 'pending' ? (
                      <Button size="sm" variant="outline" disabled>
                        <Clock className="h-4 w-4 mr-1" />
                        Awaiting Response
                      </Button>
                    ) : request?.status === 'denied' ? (
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => setSelectedReport(report)}
                      >
                        <Send className="h-4 w-4 mr-1" />
                        Request Again
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        onClick={() => setSelectedReport(report)}
                      >
                        <Send className="h-4 w-4 mr-1" />
                        Request Access
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>

      {/* Request Access Dialog */}
      <Dialog open={!!selectedReport} onOpenChange={() => {
        setSelectedReport(null);
        setRequestReason('');
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Request Report Access
            </DialogTitle>
            <DialogDescription>
              Request permission to view {selectedReport?.userName}'s medical report.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="p-3 bg-muted rounded-lg">
              <div className="text-sm font-medium">{selectedReport?.reportName}</div>
              <div className="text-xs text-muted-foreground mt-1">
                Patient: {selectedReport?.userName} ({selectedReport?.userType})
              </div>
            </div>
            
            <div>
              <Label htmlFor="request-reason">Reason for Request</Label>
              <Textarea
                id="request-reason"
                placeholder="e.g., Required for organ compatibility assessment, pre-operative evaluation, etc."
                value={requestReason}
                onChange={(e) => setRequestReason(e.target.value)}
                rows={3}
                className="mt-1"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Providing a clear reason increases the likelihood of approval.
              </p>
            </div>

            <div className="flex items-start gap-2 p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg">
              <Clock className="h-4 w-4 text-amber-500 mt-0.5" />
              <div className="text-sm text-amber-700 dark:text-amber-300">
                The patient will receive a notification and must approve your request before you can view the report.
              </div>
            </div>
          </div>
          <div className="flex gap-3 justify-end pt-4">
            <Button variant="outline" onClick={() => setSelectedReport(null)}>
              Cancel
            </Button>
            <Button onClick={handleRequestAccess} disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Requesting...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Send Request
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
