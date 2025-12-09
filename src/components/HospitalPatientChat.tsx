import { useState, useEffect, useCallback, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { ScrollArea } from './ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { blink } from '../lib/blink';
import { useToast } from '../hooks/use-toast';
import { Send, MessageSquare, User, RefreshCw, Heart, Building2, Trash2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from './ui/alert-dialog';
import { Badge } from './ui/badge';

interface Message {
  id: string;
  matchId: string;
  senderId: string;
  senderRole: string;
  message: string;
  createdAt: string;
  isRead: number | string;
}

interface PatientInfo {
  id: string;
  name: string;
  email: string;
  type: 'donor' | 'recipient';
  organType: string;
  bloodType?: string;
  location: string;
  urgencyLevel?: string;
}

interface HospitalPatientChatProps {
  hospitalId: string;
  hospitalName: string;
  userId: string;
  location: string;
}

export function HospitalPatientChat({
  hospitalId,
  hospitalName,
  userId,
  location,
}: HospitalPatientChatProps) {
  const [chatType, setChatType] = useState<'donors' | 'recipients'>('donors');
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [donorsList, setDonorsList] = useState<PatientInfo[]>([]);
  const [recipientsList, setRecipientsList] = useState<PatientInfo[]>([]);
  const [activePatientId, setActivePatientId] = useState<string>('');
  const [activePatientName, setActivePatientName] = useState<string>('');
  const [activePatientType, setActivePatientType] = useState<'donor' | 'recipient'>('donor');
  const { toast } = useToast();
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastMessageCountRef = useRef<number>(0);
  const [clearing, setClearing] = useState(false);

  // Load donors from hospital location
  const loadDonors = useCallback(async () => {
    try {
      const [allDonors, allUsers] = await Promise.all([
        blink.db.donors.list(),
        blink.db.users.list(),
      ]);

      // Filter donors by location
      const locationDonors = allDonors.filter((d: any) => {
        const donorLoc = (d.location || '').toLowerCase();
        return donorLoc.includes(location.toLowerCase()) || location.toLowerCase().includes(donorLoc);
      });

      const donorsWithInfo: PatientInfo[] = locationDonors.map((donor: any) => {
        const user = allUsers.find((u: any) => u.id === (donor.userId || donor.user_id));
        return {
          id: donor.userId || donor.user_id,
          name: user?.displayName || user?.display_name || user?.email || `Donor ${donor.id.substring(0, 8)}`,
          email: user?.email || '',
          type: 'donor' as const,
          organType: donor.organType || donor.organ_type || 'N/A',
          bloodType: donor.bloodType || donor.blood_type || 'N/A',
          location: donor.location || 'N/A',
        };
      });

      setDonorsList(donorsWithInfo);
      console.log('✅ Donors loaded for hospital:', donorsWithInfo.length);
    } catch (error) {
      console.error('Error loading donors:', error);
    }
  }, [location]);

  // Load recipients from hospital location
  const loadRecipients = useCallback(async () => {
    try {
      const [allRecipients, allUsers] = await Promise.all([
        blink.db.recipients.list(),
        blink.db.users.list(),
      ]);

      // Filter recipients by location
      const locationRecipients = allRecipients.filter((r: any) => {
        const recipientLoc = (r.location || '').toLowerCase();
        return recipientLoc.includes(location.toLowerCase()) || location.toLowerCase().includes(recipientLoc);
      });

      const recipientsWithInfo: PatientInfo[] = locationRecipients.map((recipient: any) => {
        const user = allUsers.find((u: any) => u.id === (recipient.userId || recipient.user_id));
        return {
          id: recipient.userId || recipient.user_id,
          name: user?.displayName || user?.display_name || user?.email || `Recipient ${recipient.id.substring(0, 8)}`,
          email: user?.email || '',
          type: 'recipient' as const,
          organType: recipient.organNeeded || recipient.organ_needed || 'N/A',
          bloodType: recipient.bloodType || recipient.blood_type || 'N/A',
          location: recipient.location || 'N/A',
          urgencyLevel: recipient.urgencyLevel || recipient.urgency_level || 'N/A',
        };
      });

      setRecipientsList(recipientsWithInfo);
      console.log('✅ Recipients loaded for hospital:', recipientsWithInfo.length);
    } catch (error) {
      console.error('Error loading recipients:', error);
    }
  }, [location]);

  const loadMessages = useCallback(async (showRefreshIndicator = false) => {
    if (!activePatientId) {
      console.log('⚠️ No active patient selected');
      return;
    }

    try {
      if (showRefreshIndicator) {
        setRefreshing(true);
      } else if (messages.length === 0) {
        setLoading(true);
      }

      // Conversation ID format: {patientType}_hospital_{patientUserId}_{hospitalId}
      // This matches the pattern used by donors/recipients when messaging hospitals
      const conversationId = `${activePatientType}_hospital_${activePatientId}_${hospitalId}`;

      const allMessages = await blink.db.messages.list();

      // Filter messages for this conversation
      const conversationMessages = allMessages.filter((msg: any) => {
        const msgMatchId = msg.matchId || msg.match_id;
        return msgMatchId === conversationId;
      });

      console.log(`📨 Loaded ${conversationMessages.length} messages for conversation ${conversationId}`);

      // Sort by date
      conversationMessages.sort((a: any, b: any) => {
        const dateA = new Date(a.createdAt || a.created_at).getTime();
        const dateB = new Date(b.createdAt || b.created_at).getTime();
        return dateA - dateB;
      });

      // Normalize field names
      const normalizedMessages = conversationMessages.map((msg: any) => ({
        id: msg.id,
        matchId: msg.matchId || msg.match_id,
        senderId: msg.senderId || msg.sender_id,
        senderRole: msg.senderRole || msg.sender_role,
        message: msg.message,
        createdAt: msg.createdAt || msg.created_at,
        isRead: msg.isRead ?? msg.is_read ?? 0,
      }));

      if (normalizedMessages.length !== lastMessageCountRef.current) {
        lastMessageCountRef.current = normalizedMessages.length;
        setMessages(normalizedMessages);

        setTimeout(() => {
          if (scrollRef.current) {
            scrollRef.current.scrollIntoView({ behavior: 'smooth' });
          }
        }, 100);
      } else {
        setMessages(normalizedMessages);
      }

      // Mark unread messages as read
      const unreadMessages = normalizedMessages.filter(
        (msg: Message) => Number(msg.isRead) === 0 && msg.senderId !== userId
      );

      if (unreadMessages.length > 0) {
        unreadMessages.forEach((msg: Message) => {
          blink.db.messages.update(msg.id, { isRead: 1 }).catch((err) => {
            console.warn(`Failed to mark message ${msg.id} as read:`, err);
          });
        });
      }
    } catch (error) {
      console.error('Error loading messages:', error);
      if (messages.length === 0) {
        toast({
          title: 'Error',
          description: 'Failed to load messages. Please try again.',
          variant: 'destructive',
        });
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activePatientId, activePatientType, hospitalId, userId, toast, messages.length]);

  useEffect(() => {
    loadDonors();
    loadRecipients();
  }, [loadDonors, loadRecipients]);

  useEffect(() => {
    if (activePatientId) {
      loadMessages();
    }
  }, [activePatientId, loadMessages]);

  const handleManualRefresh = useCallback(() => {
    loadMessages(true);
  }, [loadMessages]);

  const handleSelectPatient = (patient: PatientInfo) => {
    setActivePatientId(patient.id);
    setActivePatientName(patient.name);
    setActivePatientType(patient.type);
    setMessages([]);
    lastMessageCountRef.current = 0;
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !activePatientId) return;

    try {
      const messageId = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      // Same conversation ID format for consistency
      const conversationId = `${activePatientType}_hospital_${activePatientId}_${hospitalId}`;
      const messageText = newMessage.trim();

      console.log('📤 Hospital sending message:', { messageId, conversationId, userId });

      // Optimistic update
      const optimisticMessage: Message = {
        id: messageId,
        matchId: conversationId,
        senderId: userId,
        senderRole: 'hospital',
        message: messageText,
        createdAt: new Date().toISOString(),
        isRead: 0,
      };

      setMessages(prev => [...prev, optimisticMessage]);
      setNewMessage('');

      setTimeout(() => {
        if (scrollRef.current) {
          scrollRef.current.scrollIntoView({ behavior: 'smooth' });
        }
      }, 50);

      // Save message to DB
      await blink.db.messages.create({
        id: messageId,
        matchId: conversationId,
        senderId: userId,
        senderRole: 'hospital',
        message: messageText,
        isRead: 0,
      });

      console.log('✅ Hospital message sent:', messageId);
      lastMessageCountRef.current += 1;

      // Create notification for the patient
      const notifId = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      await blink.db.notifications.create({
        id: notifId,
        userId: activePatientId,
        title: `New Message from ${hospitalName}`,
        message: `${hospitalName} has sent you a message.`,
        type: 'message',
        relatedId: conversationId,
        isRead: 0,
      });

      toast({
        title: 'Message Sent',
        description: `Your message has been delivered to the ${activePatientType}.`,
      });
    } catch (error: any) {
      console.error('Error sending message:', error);
      setMessages(prev => prev.filter(m => !m.id.startsWith('msg_')));
      toast({
        title: 'Error',
        description: error.message || 'Failed to send message.',
        variant: 'destructive',
      });
    }
  };

  const currentList = chatType === 'donors' ? donorsList : recipientsList;

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5" />
          Chat with Patients
        </CardTitle>
        <CardDescription>
          Communicate with donors and recipients in {location}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={chatType} onValueChange={(v) => {
          setChatType(v as 'donors' | 'recipients');
          setActivePatientId('');
          setActivePatientName('');
          setMessages([]);
          lastMessageCountRef.current = 0;
        }}>
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="donors" className="flex items-center gap-2">
              <Heart className="h-4 w-4" />
              Donors ({donorsList.length})
            </TabsTrigger>
            <TabsTrigger value="recipients" className="flex items-center gap-2">
              <User className="h-4 w-4" />
              Recipients ({recipientsList.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="donors" className="space-y-4">
            {!activePatientId ? (
              <div className="space-y-4">
                {donorsList.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Heart className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>No donors found in {location}</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground mb-3">Select a donor to start chatting:</p>
                    {donorsList.map((donor) => (
                      <div
                        key={donor.id}
                        className="flex items-center justify-between p-3 border rounded-lg hover:bg-secondary/50 cursor-pointer transition-colors"
                        onClick={() => handleSelectPatient(donor)}
                      >
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                            <Heart className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <p className="font-medium">{donor.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {donor.organType} • {donor.bloodType}
                            </p>
                          </div>
                        </div>
                        <Button size="sm" variant="outline">
                          <MessageSquare className="h-4 w-4 mr-1" /> Chat
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              renderChatInterface()
            )}
          </TabsContent>

          <TabsContent value="recipients" className="space-y-4">
            {!activePatientId ? (
              <div className="space-y-4">
                {recipientsList.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <User className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>No recipients found in {location}</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground mb-3">Select a recipient to start chatting:</p>
                    {recipientsList.map((recipient) => (
                      <div
                        key={recipient.id}
                        className="flex items-center justify-between p-3 border rounded-lg hover:bg-secondary/50 cursor-pointer transition-colors"
                        onClick={() => handleSelectPatient(recipient)}
                      >
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-destructive/10 flex items-center justify-center">
                            <User className="h-5 w-5 text-destructive" />
                          </div>
                          <div>
                            <p className="font-medium">{recipient.name}</p>
                            <p className="text-xs text-muted-foreground">
                              Needs: {recipient.organType} • {recipient.bloodType}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={
                            recipient.urgencyLevel === 'critical' ? 'destructive' :
                            recipient.urgencyLevel === 'high' ? 'default' : 'secondary'
                          }>
                            {recipient.urgencyLevel}
                          </Badge>
                          <Button size="sm" variant="outline">
                            <MessageSquare className="h-4 w-4 mr-1" /> Chat
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              renderChatInterface()
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );

  function renderChatInterface() {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-3 border-b">
          <div>
            <h3 className="font-semibold flex items-center gap-2">
              {activePatientType === 'donor' ? (
                <Heart className="h-4 w-4 text-primary" />
              ) : (
                <User className="h-4 w-4 text-destructive" />
              )}
              {activePatientName}
            </h3>
            <p className="text-xs text-muted-foreground">
              {activePatientType === 'donor' ? 'Organ Donor' : 'Organ Recipient'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleManualRefresh}
              disabled={refreshing}
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            </Button>
            {messages.length > 0 && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    disabled={clearing}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Clear Chat History</AlertDialogTitle>
                    <AlertDialogDescription>
                      Are you sure you want to clear all messages in this conversation? This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={async () => {
                        setClearing(true);
                        try {
                          for (const msg of messages) {
                            await blink.db.messages.delete(msg.id);
                          }
                          setMessages([]);
                          lastMessageCountRef.current = 0;
                          toast({
                            title: 'Chat Cleared',
                            description: 'All messages have been deleted.',
                          });
                        } catch (error: any) {
                          console.error('Error clearing chat:', error);
                          toast({
                            title: 'Error',
                            description: 'Failed to clear chat. Please try again.',
                            variant: 'destructive',
                          });
                        } finally {
                          setClearing(false);
                        }
                      }}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      Clear Chat
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setActivePatientId('');
                setActivePatientName('');
                setMessages([]);
                lastMessageCountRef.current = 0;
              }}
            >
              ← Back
            </Button>
          </div>
        </div>

        <ScrollArea className="h-[300px] border rounded-lg p-4 bg-secondary/30">
          {loading && messages.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
              <p>Loading messages...</p>
            </div>
          ) : messages.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              <MessageSquare className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>No messages yet. Start the conversation!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {messages.map((msg) => {
                const isOwnMessage = msg.senderId === userId;
                return (
                  <div key={msg.id} className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[70%] rounded-lg p-3 ${
                        isOwnMessage
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-secondary'
                      }`}
                    >
                      <div className="text-xs opacity-70 font-medium mb-1">
                        {msg.senderRole === 'hospital' ? (
                          <span className="flex items-center gap-1">
                            <Building2 className="h-3 w-3" /> {hospitalName}
                          </span>
                        ) : (
                          <span className="flex items-center gap-1">
                            {activePatientType === 'donor' ? (
                              <Heart className="h-3 w-3" />
                            ) : (
                              <User className="h-3 w-3" />
                            )}
                            {activePatientName}
                          </span>
                        )}
                      </div>
                      <div className="text-sm break-words">{msg.message}</div>
                      <div className="text-xs opacity-70 mt-1">
                        {new Date(msg.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={scrollRef} />
            </div>
          )}
        </ScrollArea>

        <div className="flex gap-2">
          <Textarea
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder={`Type your message to ${activePatientName}...`}
            rows={2}
            className="resize-none"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
          />
          <Button
            onClick={handleSendMessage}
            disabled={!newMessage.trim()}
            className="shrink-0 h-auto"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    );
  }
}
