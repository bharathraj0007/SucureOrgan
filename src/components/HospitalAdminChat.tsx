import { useState, useEffect, useCallback, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { ScrollArea } from './ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { blink } from '../lib/blink';
import { useToast } from '../hooks/use-toast';
import { Send, MessageSquare, Building2, RefreshCw, Trash2 } from 'lucide-react';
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

interface Message {
  id: string;
  match_id: string;
  sender_id: string;
  sender_role: string;
  message: string;
  created_at: string;
  is_read: number | string;
}

interface HospitalAdminChatProps {
  userRole: 'admin' | 'hospital';
  userId: string;
  userName: string;
  hospitalId?: string;
  hospitalName?: string;
}

export function HospitalAdminChat({
  userRole,
  userId,
  userName,
  hospitalId,
  hospitalName,
}: HospitalAdminChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [hospitalsList, setHospitalsList] = useState<any[]>([]);
  const [activeHospitalId, setActiveHospitalId] = useState<string>(hospitalId || '');
  const [activeHospitalName, setActiveHospitalName] = useState<string>(hospitalName || '');
  const { toast } = useToast();
  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const prevMessageCountRef = useRef<number>(0);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const [clearing, setClearing] = useState(false);

  // Load hospitals list for admin
  const loadHospitals = useCallback(async () => {
    if (userRole !== 'admin') return;
    
    try {
      const list = await blink.db.hospitals.list();
      setHospitalsList(list || []);
      console.log('✅ Hospitals loaded:', list?.length || 0);
    } catch (error) {
      console.error('Error loading hospitals:', error);
    }
  }, [userRole]);

  // Load messages for the current conversation
  const loadMessages = useCallback(async (showLoading = false) => {
    if (!activeHospitalId) {
      return;
    }

    try {
      if (showLoading) {
        setLoading(true);
      }
      
      // Conversation ID format: conv_{hospitalId}
      const conversationId = `conv_${activeHospitalId}`;
      
      // Fetch all messages and filter client-side
      const allMessages = await blink.db.messages.list();
      
      // Filter messages for this conversation
      const conversationMessages = allMessages.filter((msg: any) => {
        const msgMatchId = msg.match_id || msg.matchId;
        return msgMatchId === conversationId;
      });
      
      // Sort by created_at ascending (oldest first)
      conversationMessages.sort((a: any, b: any) => {
        const dateA = new Date(a.created_at || a.createdAt).getTime();
        const dateB = new Date(b.created_at || b.createdAt).getTime();
        return dateA - dateB;
      });
      
      // Normalize messages to consistent format
      const normalizedMessages: Message[] = conversationMessages.map((msg: any) => ({
        id: msg.id,
        match_id: msg.match_id || msg.matchId,
        sender_id: msg.sender_id || msg.senderId,
        sender_role: msg.sender_role || msg.senderRole,
        message: msg.message,
        created_at: msg.created_at || msg.createdAt,
        is_read: msg.is_read ?? msg.isRead ?? 0,
      }));
      
      // Only scroll to bottom if there are new messages (not on every poll)
      const hasNewMessages = normalizedMessages.length > prevMessageCountRef.current;
      prevMessageCountRef.current = normalizedMessages.length;
      
      setMessages(normalizedMessages);
      
      // Scroll to bottom only when new messages arrive
      if (hasNewMessages && scrollAreaRef.current) {
        setTimeout(() => {
          const scrollContainer = scrollAreaRef.current?.querySelector('[data-radix-scroll-area-viewport]');
          if (scrollContainer) {
            scrollContainer.scrollTop = scrollContainer.scrollHeight;
          }
        }, 100);
      }

      // Mark unread messages as read
      const unreadMessages = normalizedMessages.filter(
        (msg) => Number(msg.is_read) === 0 && msg.sender_id !== userId
      );

      if (unreadMessages.length > 0) {
        for (const msg of unreadMessages) {
          try {
            await blink.db.messages.update(msg.id, { is_read: 1 });
          } catch (err) {
            console.warn(`Failed to mark message ${msg.id} as read:`, err);
          }
        }
      }
    } catch (error) {
      console.error('Error loading messages:', error);
    } finally {
      setLoading(false);
    }
  }, [activeHospitalId, userId]);

  // Initialize hospitals list on mount
  useEffect(() => {
    loadHospitals();
  }, [loadHospitals]);

  // Set up polling for new messages when hospital is selected
  useEffect(() => {
    if (!activeHospitalId) {
      return;
    }

    // Load messages initially
    loadMessages(true);

    // Set up polling every 3 seconds
    pollIntervalRef.current = setInterval(() => {
      loadMessages(false);
    }, 3000);

    // Cleanup on unmount or when hospital changes
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    };
  }, [activeHospitalId, loadMessages]);

  // Send a new message
  const handleSendMessage = async () => {
    if (!newMessage.trim() || !activeHospitalId || sending) return;

    setSending(true);
    
    try {
      const messageId = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const conversationId = `conv_${activeHospitalId}`;
      const messageText = newMessage.trim();
      const timestamp = new Date().toISOString();

      // Optimistic update - add message to UI immediately
      const optimisticMessage: Message = {
        id: messageId,
        match_id: conversationId,
        sender_id: userId,
        sender_role: userRole,
        message: messageText,
        created_at: timestamp,
        is_read: 0,
      };
      
      setMessages(prev => [...prev, optimisticMessage]);
      setNewMessage('');
      prevMessageCountRef.current += 1;
      
      // Scroll to bottom within chat container only
      setTimeout(() => {
        const scrollContainer = scrollAreaRef.current?.querySelector('[data-radix-scroll-area-viewport]');
        if (scrollContainer) {
          scrollContainer.scrollTop = scrollContainer.scrollHeight;
        }
      }, 50);

      // Create message in database using snake_case field names
      await blink.db.messages.create({
        id: messageId,
        match_id: conversationId,
        sender_id: userId,
        sender_role: userRole,
        message: messageText,
        created_at: timestamp,
        is_read: 0,
      });

      console.log('✅ Message sent:', messageId);

      // Send notification to the other party
      try {
        const notifId = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        if (userRole === 'admin') {
          // Admin is sending - notify hospital
          const hospital = hospitalsList.find((h: any) => h.id === activeHospitalId);
          if (hospital && (hospital.userId || hospital.user_id)) {
            await blink.db.notifications.create({
              id: notifId,
              user_id: hospital.userId || hospital.user_id,
              title: '💬 New Message from Admin',
              message: `You have a new message from the administrator.`,
              type: 'message',
              related_id: conversationId,
              is_read: 0,
              created_at: timestamp
            });
            console.log('✅ Notification sent to hospital');
          }
        } else {
          // Hospital is sending - notify all admins
          const users = await blink.db.users.list();
          const admins = users.filter((u: any) => u.role === 'admin');
          for (const admin of admins) {
            await blink.db.notifications.create({
              id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
              user_id: admin.id,
              title: `💬 New Message from ${activeHospitalName || 'Hospital'}`,
              message: `A hospital has sent you a message.`,
              type: 'message',
              related_id: conversationId,
              is_read: 0,
              created_at: new Date().toISOString()
            });
          }
          console.log('✅ Notification sent to admins');
        }
      } catch (notifError) {
        console.warn('⚠️ Failed to send notification:', notifError);
      }

      toast({
        title: 'Message Sent',
        description: 'Your message has been delivered.',
      });
    } catch (error: any) {
      console.error('Error sending message:', error);
      // Remove optimistic message on failure
      setMessages(prev => prev.filter(m => m.sender_id !== userId || m.message !== newMessage.trim()));
      toast({
        title: 'Error',
        description: error.message || 'Failed to send message.',
        variant: 'destructive',
      });
    } finally {
      setSending(false);
    }
  };

  // Hospital selection screen for admin
  if (userRole === 'admin' && !activeHospitalId) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Hospital & Admin Chat
          </CardTitle>
          <CardDescription>Select a hospital to begin chatting</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {hospitalsList.length === 0 ? (
              <div className="text-center py-12">
                <Building2 className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                <p className="text-muted-foreground mb-4">No hospitals registered yet</p>
                <Button variant="outline" onClick={loadHospitals}>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh
                </Button>
              </div>
            ) : (
              <>
                <div>
                  <label className="text-sm font-medium mb-2 block">Select Hospital</label>
                  <Select value={activeHospitalId} onValueChange={(value) => {
                    setActiveHospitalId(value);
                    const selected = hospitalsList.find(h => h.id === value);
                    setActiveHospitalName(selected?.hospitalName || selected?.hospital_name || '');
                    setMessages([]);
                  }}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a hospital..." />
                    </SelectTrigger>
                    <SelectContent>
                      {hospitalsList.map((hospital) => (
                        <SelectItem key={hospital.id} value={hospital.id}>
                          <div className="flex items-center gap-2">
                            <Building2 className="h-4 w-4" />
                            {hospital.hospitalName || hospital.hospital_name}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <p className="text-xs text-muted-foreground">
                  Select a hospital to start a direct conversation.
                </p>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="flex flex-col h-[600px]">
      <CardHeader className="pb-3 border-b shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              Chat with {userRole === 'admin' ? activeHospitalName : 'Administrator'}
            </CardTitle>
            <CardDescription>
              {userRole === 'admin' 
                ? `Direct communication with ${activeHospitalName}`
                : 'Contact administrators for support and updates'
              }
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadMessages(false)}
            >
              <RefreshCw className="h-4 w-4" />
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
                          const conversationId = `conv_${activeHospitalId}`;
                          for (const msg of messages) {
                            await blink.db.messages.delete(msg.id);
                          }
                          setMessages([]);
                          prevMessageCountRef.current = 0;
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
            {userRole === 'admin' && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setActiveHospitalId('');
                  setActiveHospitalName('');
                  setMessages([]);
                  if (pollIntervalRef.current) {
                    clearInterval(pollIntervalRef.current);
                    pollIntervalRef.current = null;
                  }
                }}
              >
                ← Change Hospital
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col overflow-hidden p-4 space-y-4">
        <ScrollArea ref={scrollAreaRef} className="flex-1 border rounded-lg p-4 bg-secondary/30">
          {loading && messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-2"></div>
              <p className="text-muted-foreground">Loading messages...</p>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full py-8">
              <MessageSquare className="h-12 w-12 text-muted-foreground opacity-50 mb-3" />
              <p className="text-muted-foreground">No messages yet</p>
              <p className="text-sm text-muted-foreground">Start the conversation!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {messages.map((msg) => {
                const isOwnMessage = msg.sender_id === userId;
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
                        {msg.sender_role === 'admin' ? '👨‍💼 Admin' : '🏥 ' + (activeHospitalName || 'Hospital')}
                      </div>
                      <div className="text-sm break-words whitespace-pre-wrap">{msg.message}</div>
                      <div className="text-xs opacity-70 mt-1">
                        {new Date(msg.created_at).toLocaleTimeString([], {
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

        <div className="flex gap-2 shrink-0">
          <Textarea
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type your message..."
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
            disabled={!newMessage.trim() || sending}
            className="shrink-0 h-auto"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
