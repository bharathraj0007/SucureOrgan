import { useState, useEffect, useCallback, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { ScrollArea } from './ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Badge } from './ui/badge';
import { blink } from '../lib/blink';
import { useToast } from '../hooks/use-toast';
import { OrganMatch } from '../types';
import { Send, MessageSquare, Shield, Building2, RefreshCw, AlertCircle, User, Trash2 } from 'lucide-react';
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
  matchId: string;
  senderId: string;
  senderRole: string;
  message: string;
  createdAt: string;
  isRead: number | string;
}

interface Hospital {
  id: string;
  userId: string;
  hospitalName: string;
  location: string;
  contactPerson: string;
  contactEmail: string;
  contactPhone: string;
}

interface RecipientMessagingProps {
  userId: string;
  recipientId: string;
  matches: OrganMatch[];
}

type ChatTarget = 'admin' | string; // 'admin' or hospital ID

export function RecipientMessaging({ userId, recipientId, matches }: RecipientMessagingProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [chatTarget, setChatTarget] = useState<ChatTarget>('');
  const [linkedHospitals, setLinkedHospitals] = useState<Hospital[]>([]);
  const [hasMatchNotification, setHasMatchNotification] = useState(false);
  const { toast } = useToast();
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastMessageCountRef = useRef<number>(0);
  const [clearing, setClearing] = useState(false);

  // Check if recipient has received a match notification
  const checkMatchNotification = useCallback(async () => {
    try {
      const allNotifications = await blink.db.notifications.list();
      const matchNotifications = allNotifications.filter((n: any) => 
        n.userId === userId && 
        (n.type === 'match' || n.type === 'organ_match' || n.title?.toLowerCase().includes('match'))
      );
      setHasMatchNotification(matchNotifications.length > 0 || matches.length > 0);
    } catch (error) {
      console.error('Error checking match notifications:', error);
      // Default to allowing messaging if matches exist
      setHasMatchNotification(matches.length > 0);
    }
  }, [userId, matches.length]);

  // Load hospitals linked to the recipient's matches
  const loadLinkedHospitals = useCallback(async () => {
    try {
      // Get all hospitals
      const allHospitals = await blink.db.hospitals.list();
      
      // For now, show all verified hospitals since organ_matches doesn't have a direct hospital link
      // In a production system, you'd track which hospital is handling each match
      const verifiedHospitals = allHospitals.filter((h: any) => Number(h.isVerified) === 1);
      
      setLinkedHospitals(verifiedHospitals);
      console.log('✅ Loaded linked hospitals:', verifiedHospitals.length);
    } catch (error) {
      console.error('Error loading linked hospitals:', error);
    }
  }, []);

  useEffect(() => {
    checkMatchNotification();
    loadLinkedHospitals();
  }, [checkMatchNotification, loadLinkedHospitals]);

  const getConversationId = (target: ChatTarget) => {
    if (target === 'admin') {
      return `conv_recipient_${recipientId}_admin`;
    }
    return `conv_recipient_${recipientId}_hospital_${target}`;
  };

  const loadMessages = useCallback(async (showRefreshIndicator = false) => {
    if (!chatTarget) return;

    try {
      if (showRefreshIndicator) {
        setRefreshing(true);
      } else if (messages.length === 0) {
        setLoading(true);
      }

      const conversationId = getConversationId(chatTarget);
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
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [chatTarget, userId, recipientId, messages.length]);

  useEffect(() => {
    if (chatTarget) {
      loadMessages();
    }
  }, [chatTarget, loadMessages]);

  const handleManualRefresh = useCallback(() => {
    loadMessages(true);
  }, [loadMessages]);

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !chatTarget) return;

    try {
      const messageId = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const conversationId = getConversationId(chatTarget);
      const messageText = newMessage.trim();

      // Optimistic update
      const optimisticMessage: Message = {
        id: messageId,
        matchId: conversationId,
        senderId: userId,
        senderRole: 'recipient',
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

      await blink.db.messages.create({
        id: messageId,
        matchId: conversationId,
        senderId: userId,
        senderRole: 'recipient',
        message: messageText,
        isRead: 0,
      });

      console.log('✅ Message sent:', messageId);
      lastMessageCountRef.current += 1;

      toast({
        title: 'Message Sent',
        description: chatTarget === 'admin' ? 'Your message has been sent to the administrator.' : 'Your message has been sent to the hospital.',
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

  // Allow messaging even without match - recipients can contact admin anytime

  // If no chat target selected, show selection
  if (!chatTarget) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Messages
          </CardTitle>
          <CardDescription>Contact administrators or hospitals regarding your match</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
              <div className="flex items-start gap-3">
                <Shield className="h-5 w-5 text-blue-500 mt-0.5" />
                <div>
                  <div className="font-medium text-blue-700 dark:text-blue-400">
                    Secure Communication
                  </div>
                  <div className="text-sm text-blue-600 dark:text-blue-500 mt-1">
                    As a matched recipient, you can only communicate with administrators and your assigned hospitals for privacy and security.
                  </div>
                </div>
              </div>
            </div>

            <div className="grid gap-3">
              {/* Admin Contact Option */}
              <Button
                variant="outline"
                className="w-full justify-start h-auto p-4"
                onClick={() => setChatTarget('admin')}
              >
                <div className="flex items-center gap-3 w-full">
                  <div className="p-2 bg-primary/10 rounded-full">
                    <User className="h-5 w-5 text-primary" />
                  </div>
                  <div className="text-left flex-1">
                    <div className="font-medium flex items-center gap-2">
                      Contact Administrator
                      <MessageSquare className="h-4 w-4 text-primary" />
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Get help with your match, ask questions, or report issues
                    </div>
                  </div>
                </div>
              </Button>

              {/* Hospital Contact Options */}
              {linkedHospitals.length > 0 && (
                <>
                  <div className="text-sm font-medium text-muted-foreground mt-2">
                    Available Hospitals
                  </div>
                  {linkedHospitals.map((hospital) => (
                    <Button
                      key={hospital.id}
                      variant="outline"
                      className="w-full justify-start h-auto p-4"
                      onClick={() => setChatTarget(hospital.id)}
                    >
                      <div className="flex items-center gap-3 w-full">
                        <div className="p-2 bg-blue-500/10 rounded-full">
                          <Building2 className="h-5 w-5 text-blue-500" />
                        </div>
                        <div className="text-left flex-1">
                          <div className="font-medium flex items-center gap-2">
                            {hospital.hospitalName}
                            <MessageSquare className="h-4 w-4 text-blue-500" />
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {hospital.location} • {hospital.contactPerson}
                          </div>
                        </div>
                      </div>
                    </Button>
                  ))}
                </>
              )}

              {linkedHospitals.length === 0 && (
                <div className="text-center py-4 text-muted-foreground">
                  <Building2 className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No verified hospitals available at this time.</p>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const currentTarget = chatTarget === 'admin' 
    ? { name: 'Administrator', icon: User, color: 'text-primary' }
    : { 
        name: linkedHospitals.find(h => h.id === chatTarget)?.hospitalName || 'Hospital',
        icon: Building2,
        color: 'text-blue-500'
      };

  return (
    <Card className="w-full h-full flex flex-col">
      <CardHeader className="pb-3 border-b">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <currentTarget.icon className={`h-5 w-5 ${currentTarget.color}`} />
              Chat with {currentTarget.name}
            </CardTitle>
            <CardDescription>
              {chatTarget === 'admin' 
                ? 'Direct communication with system administrators'
                : 'Contact this hospital regarding your organ match'
              }
            </CardDescription>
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
                setChatTarget('');
                setMessages([]);
                lastMessageCountRef.current = 0;
              }}
            >
              ← Back
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col overflow-hidden space-y-4 p-4">
        <ScrollArea className="flex-1 border rounded-lg p-4 bg-secondary/30 min-h-[300px]">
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
                        {msg.senderRole === 'recipient' 
                          ? '👤 You' 
                          : msg.senderRole === 'admin' 
                            ? '👨‍💼 Admin' 
                            : '🏥 Hospital'
                        }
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
            disabled={!newMessage.trim()}
            className="shrink-0 h-auto"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
