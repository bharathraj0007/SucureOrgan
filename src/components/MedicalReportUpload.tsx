import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Badge } from './ui/badge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle } from './ui/alert-dialog';
import { blink } from '../lib/blink';
import { useToast } from '../hooks/use-toast';
import { FileText, Upload, Trash2, Download, Eye, Shield, Clock, CheckCircle, XCircle, Loader2 } from 'lucide-react';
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

interface MedicalReportUploadProps {
  userId: string;
  userType: 'donor' | 'recipient';
}

export function MedicalReportUpload({ userId, userType }: MedicalReportUploadProps) {
  const [reports, setReports] = useState<MedicalReport[]>([]);
  const [accessRequests, setAccessRequests] = useState<AccessRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [reportToDelete, setReportToDelete] = useState<MedicalReport | null>(null);
  const [requestToRespond, setRequestToRespond] = useState<AccessRequest | null>(null);
  const [responseAction, setResponseAction] = useState<'approve' | 'deny' | null>(null);
  const [responseNote, setResponseNote] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [description, setDescription] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    loadReports();
    loadAccessRequests();
  }, [userId]);

  const loadReports = async () => {
    try {
      const allReports = await (blink.db as any).medicalReports.list();
      const userReports = allReports.filter((r: any) => 
        r.userId === userId || r.user_id === userId
      );
      
      // Normalize field names
      const normalizedReports = userReports.map((r: any) => ({
        id: r.id,
        userId: r.userId || r.user_id,
        userType: r.userType || r.user_type,
        reportName: r.reportName || r.report_name,
        reportUrl: r.reportUrl || r.report_url,
        fileType: r.fileType || r.file_type,
        fileSize: r.fileSize || r.file_size,
        description: r.description,
        uploadedAt: r.uploadedAt || r.uploaded_at,
        isActive: r.isActive ?? r.is_active ?? 1
      }));
      
      setReports(normalizedReports.filter((r: MedicalReport) => Number(r.isActive) > 0));
    } catch (error) {
      console.error('Error loading reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadAccessRequests = async () => {
    try {
      const allRequests = await (blink.db as any).reportAccessRequests.list();
      const userRequests = allRequests.filter((r: any) => 
        (r.patientUserId === userId || r.patient_user_id === userId) &&
        (r.status === 'pending')
      );
      
      // Normalize field names
      const normalizedRequests = userRequests.map((r: any) => ({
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
      console.error('Error loading access requests:', error);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    if (!allowedTypes.includes(file.type)) {
      toast({
        title: 'Invalid File Type',
        description: 'Please upload a PDF, JPG, or PNG file.',
        variant: 'destructive',
      });
      return;
    }

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      toast({
        title: 'File Too Large',
        description: 'Maximum file size is 10MB.',
        variant: 'destructive',
      });
      return;
    }

    setUploading(true);

    try {
      // Upload file using Blink Storage
      const extension = file.name.split('.').pop();
      const timestamp = Date.now();
      const filePath = `medical-reports/${userId}/${timestamp}.${extension}`;
      
      const { publicUrl } = await blink.storage.upload(file, filePath, {
        upsert: true,
        onProgress: (percent) => {
          console.log(`Upload progress: ${percent}%`);
        }
      });

      // Save report metadata to database
      const reportId = `report_${timestamp}_${Math.random().toString(36).substr(2, 9)}`;
      await (blink.db as any).medicalReports.create({
        id: reportId,
        userId: userId,
        userType: userType,
        reportName: file.name,
        reportUrl: publicUrl,
        fileType: file.type,
        fileSize: file.size,
        description: description || '',
        isActive: 1
      });

      toast({
        title: 'Report Uploaded',
        description: 'Your medical report has been uploaded successfully.',
      });

      setDescription('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      loadReports();
    } catch (error: any) {
      console.error('Error uploading report:', error);
      toast({
        title: 'Upload Failed',
        description: error.message || 'Failed to upload report. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteReport = async (report: MedicalReport) => {
    try {
      // Soft delete - mark as inactive
      await (blink.db as any).medicalReports.update(report.id, {
        isActive: 0
      });

      toast({
        title: 'Report Deleted',
        description: 'Your medical report has been removed.',
      });

      setReportToDelete(null);
      loadReports();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete report.',
        variant: 'destructive',
      });
    }
  };

  const handleAccessResponse = async (request: AccessRequest, action: 'approve' | 'deny') => {
    try {
      await (blink.db as any).reportAccessRequests.update(request.id, {
        status: action === 'approve' ? 'approved' : 'denied',
        respondedAt: new Date().toISOString(),
        responseNote: responseNote || ''
      });

      // Notify hospital about the response
      const notifId = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Get hospital user ID
      const hospitals = await (blink.db as any).hospitals.list();
      const hospital = hospitals.find((h: any) => h.id === request.hospitalId);
      
      if (hospital) {
        await (blink.db as any).notifications.create({
          id: notifId,
          userId: hospital.userId || hospital.user_id,
          title: action === 'approve' ? '✅ Report Access Approved' : '❌ Report Access Denied',
          message: `Your request to access medical report has been ${action === 'approve' ? 'approved' : 'denied'}.`,
          type: 'report_access_response',
          relatedId: request.reportId,
          isRead: 0
        });
      }

      toast({
        title: action === 'approve' ? 'Access Approved' : 'Access Denied',
        description: `Hospital access has been ${action === 'approve' ? 'granted' : 'denied'}.`,
      });

      setRequestToRespond(null);
      setResponseAction(null);
      setResponseNote('');
      loadAccessRequests();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to respond to request.',
        variant: 'destructive',
      });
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
          <p className="text-muted-foreground mt-2">Loading reports...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Pending Access Requests */}
      {accessRequests.length > 0 && (
        <Card className="border-amber-500/50 bg-amber-500/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-600">
              <Shield className="h-5 w-5" />
              Pending Access Requests ({accessRequests.length})
            </CardTitle>
            <CardDescription>
              Hospitals are requesting access to view your medical reports
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {accessRequests.map((request) => {
              const report = reports.find(r => r.id === request.reportId);
              return (
                <div
                  key={request.id}
                  className="flex items-center justify-between p-4 border rounded-lg bg-background"
                >
                  <div className="space-y-1">
                    <div className="font-medium">{request.hospitalName}</div>
                    <div className="text-sm text-muted-foreground">
                      Requesting access to: {report?.reportName || 'Medical Report'}
                    </div>
                    {request.requestReason && (
                      <div className="text-sm text-muted-foreground">
                        Reason: {request.requestReason}
                      </div>
                    )}
                    <div className="text-xs text-muted-foreground">
                      Requested: {new Date(request.requestedAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="default"
                      onClick={() => {
                        setRequestToRespond(request);
                        setResponseAction('approve');
                      }}
                    >
                      <CheckCircle className="h-4 w-4 mr-1" />
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => {
                        setRequestToRespond(request);
                        setResponseAction('deny');
                      }}
                    >
                      <XCircle className="h-4 w-4 mr-1" />
                      Deny
                    </Button>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Upload Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Medical Reports
          </CardTitle>
          <CardDescription>
            Upload your medical reports for verification. Hospitals must request permission to view these documents.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Upload Form */}
          <div className="border-2 border-dashed rounded-lg p-6 text-center space-y-4">
            <div className="flex flex-col items-center gap-2">
              <Upload className="h-10 w-10 text-muted-foreground" />
              <div className="text-sm text-muted-foreground">
                <span className="font-medium text-primary">Click to upload</span> or drag and drop
              </div>
              <p className="text-xs text-muted-foreground">
                PDF, JPG, PNG up to 10MB
              </p>
            </div>
            
            <div className="space-y-3">
              <div className="max-w-md mx-auto">
                <Label htmlFor="description">Report Description (Optional)</Label>
                <Textarea
                  id="description"
                  placeholder="e.g., Blood test results, X-ray report, etc."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  className="mt-1"
                />
              </div>
              
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={handleFileSelect}
                className="hidden"
                id="report-upload"
              />
              <Button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4 mr-2" />
                    Select File
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Privacy Notice */}
          <div className="flex items-start gap-3 p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
            <Shield className="h-5 w-5 text-blue-500 mt-0.5" />
            <div className="text-sm text-blue-700 dark:text-blue-300">
              <span className="font-medium">Privacy Protected:</span> Your medical reports are securely stored. 
              Hospitals must request permission before viewing any documents, and you can approve or deny each request.
            </div>
          </div>

          {/* Uploaded Reports List */}
          {reports.length > 0 && (
            <div className="space-y-3 mt-6">
              <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
                Uploaded Reports ({reports.length})
              </h4>
              {reports.map((report) => (
                <div
                  key={report.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-secondary/30 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <FileText className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <div className="font-medium">{report.reportName}</div>
                      {report.description && (
                        <div className="text-sm text-muted-foreground">{report.description}</div>
                      )}
                      <div className="text-xs text-muted-foreground flex items-center gap-2 mt-1">
                        <span>{formatFileSize(report.fileSize)}</span>
                        <span>•</span>
                        <span>{new Date(report.uploadedAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => window.open(report.reportUrl, '_blank')}
                    >
                      <Eye className="h-4 w-4" />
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
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => setReportToDelete(report)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {reports.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>No medical reports uploaded yet.</p>
              <p className="text-sm">Upload your reports to share with hospitals when needed.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!reportToDelete} onOpenChange={() => setReportToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Report</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{reportToDelete?.reportName}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex gap-3 justify-end pt-4">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => reportToDelete && handleDeleteReport(reportToDelete)}
              className="bg-destructive hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>

      {/* Access Response Dialog */}
      <AlertDialog open={!!requestToRespond} onOpenChange={() => {
        setRequestToRespond(null);
        setResponseAction(null);
        setResponseNote('');
      }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {responseAction === 'approve' ? 'Approve Access Request' : 'Deny Access Request'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {responseAction === 'approve' 
                ? `You are about to grant ${requestToRespond?.hospitalName} access to view your medical report.`
                : `You are about to deny ${requestToRespond?.hospitalName}'s request to view your medical report.`
              }
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-3">
            <div>
              <Label htmlFor="response-note">Add a Note (Optional)</Label>
              <Textarea
                id="response-note"
                placeholder={responseAction === 'approve' 
                  ? "e.g., Please contact me before any procedures..."
                  : "e.g., Please provide more details about why you need access..."
                }
                value={responseNote}
                onChange={(e) => setResponseNote(e.target.value)}
                rows={2}
                className="mt-1"
              />
            </div>
          </div>
          <div className="flex gap-3 justify-end pt-4">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => requestToRespond && responseAction && handleAccessResponse(requestToRespond, responseAction)}
              className={responseAction === 'approve' ? '' : 'bg-destructive hover:bg-destructive/90'}
            >
              {responseAction === 'approve' ? 'Approve' : 'Deny'}
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
