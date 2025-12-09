import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { blink } from '../lib/blink';
import { useToast } from '../hooks/use-toast';
import { FileText, Eye, Download, Loader2, User, Shield, CheckCircle, XCircle, Clock, RefreshCw } from 'lucide-react';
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
  userEmail?: string;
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
  reportName?: string;
  patientName?: string;
}

export function AdminMedicalReports() {
  const [reports, setReports] = useState<MedicalReport[]>([]);
  const [accessRequests, setAccessRequests] = useState<AccessRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState<'reports' | 'requests'>('reports');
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

      // Load all medical reports
      const allReports = await (blink.db as any).medicalReports.list();
      
      // Normalize and enrich reports
      const normalizedReports = allReports.map((r: any) => {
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

      setReports(normalizedReports.filter((r: MedicalReport) => Number(r.isActive) > 0));

      // Load all access requests
      const allRequests = await (blink.db as any).reportAccessRequests.list();
      
      // Create report map for enrichment
      const reportMap = new Map(normalizedReports.map((r: MedicalReport) => [r.id, r]));
      
      const normalizedRequests = allRequests.map((r: any) => {
        const reportId = r.reportId || r.report_id;
        const report = reportMap.get(reportId);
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
          requestReason: r.requestReason || r.request_reason,
          requestedAt: r.requestedAt || r.requested_at,
          respondedAt: r.respondedAt || r.responded_at,
          responseNote: r.responseNote || r.response_note,
          reportName: report?.reportName || 'Unknown Report',
          patientName: patient?.displayName || patient?.display_name || patient?.fullName || patient?.email || 'Unknown'
        };
      });

      // Sort by date descending
      normalizedRequests.sort((a: AccessRequest, b: AccessRequest) => 
        new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime()
      );

      setAccessRequests(normalizedRequests);
    } catch (error) {
      console.error('Error loading data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load medical reports data.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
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
        return <Badge variant="outline">{status}</Badge>;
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
    <div className="space-y-4">
      {/* Toggle View */}
      <div className="flex gap-2">
        <Button
          variant={activeView === 'reports' ? 'default' : 'outline'}
          onClick={() => setActiveView('reports')}
        >
          <FileText className="h-4 w-4 mr-2" />
          All Reports ({reports.length})
        </Button>
        <Button
          variant={activeView === 'requests' ? 'default' : 'outline'}
          onClick={() => setActiveView('requests')}
        >
          <Shield className="h-4 w-4 mr-2" />
          Access Requests ({accessRequests.length})
        </Button>
        <Button variant="outline" onClick={loadData}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {activeView === 'reports' ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              All Medical Reports
            </CardTitle>
            <CardDescription>
              View all uploaded medical reports from donors and recipients
            </CardDescription>
          </CardHeader>
          <CardContent>
            {reports.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <FileText className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p>No medical reports have been uploaded yet.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Patient</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Report Name</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Size</TableHead>
                    <TableHead>Uploaded</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reports.map((report) => (
                    <TableRow key={report.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <div className="font-medium">{report.userName}</div>
                            <div className="text-xs text-muted-foreground">{report.userEmail}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">
                          {report.userType}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-medium">{report.reportName}</TableCell>
                      <TableCell className="max-w-[200px] truncate">
                        {report.description || '-'}
                      </TableCell>
                      <TableCell>{formatFileSize(report.fileSize)}</TableCell>
                      <TableCell>
                        {new Date(report.uploadedAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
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
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Access Requests
            </CardTitle>
            <CardDescription>
              View all hospital requests for accessing patient medical reports
            </CardDescription>
          </CardHeader>
          <CardContent>
            {accessRequests.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Shield className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p>No access requests have been made yet.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Hospital</TableHead>
                    <TableHead>Patient</TableHead>
                    <TableHead>Report</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Requested</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Responded</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {accessRequests.map((request) => (
                    <TableRow key={request.id}>
                      <TableCell className="font-medium">{request.hospitalName}</TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{request.patientName}</div>
                          <div className="text-xs text-muted-foreground capitalize">{request.patientType}</div>
                        </div>
                      </TableCell>
                      <TableCell>{request.reportName}</TableCell>
                      <TableCell className="max-w-[200px] truncate">
                        {request.requestReason || '-'}
                      </TableCell>
                      <TableCell>
                        {new Date(request.requestedAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell>{getStatusBadge(request.status)}</TableCell>
                      <TableCell>
                        {request.respondedAt 
                          ? new Date(request.respondedAt).toLocaleDateString()
                          : '-'
                        }
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
