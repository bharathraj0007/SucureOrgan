import { useState, useEffect, useCallback, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { ScrollArea } from './ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { blink } from '../lib/blink';
import { useToast } from '../hooks/use-toast';
import { Send, MessageSquare, User, RefreshCw, Shield, Heart, Trash2 } from 'lucide-react';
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

interface RecipientInfo {
  id: string;
  recipientId: string;
  recipientName: string;
  recipientEmail: string;
  location: string;
  organNeeded: string;
  urgencyLevel: string;
}

interface RecipientAdminChatProps {
  userRole: 'admin';
  userId: string;
  userName: string;
}

export function RecipientAdminChat({
  userRole,
  userId,
  userName,
}: RecipientAdminChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [recipientsList, setRecipientsList] = useState<RecipientInfo[]>([]);
  const [activeRecipientUserId, setActiveRecipientUserId] = useState<string>('');
  const [activeRecipientName, setActiveRecipientName] = useState<string>('');
  const { toast } = useToast();
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastMessageCountRef = useRef<number>(0);
  const [clearing, setClearing] = useState(false);

  // Load recipients who have sent messages
  const loadRecipientsWithMessages = useCallback(async () => {
    try {
      // Get all messages
      const allMessages = await blink.db.messages.list();
      
      // Find unique recipient user IDs from messages with conversation patterns:
      // - "conv_recipient_*_admin" (RecipientMessaging format)
      // - "recipient_admin_*" (alternative format)
      const recipientUserIds = new Set<string>();
      allMessages.forEach((msg: any) => {
        const matchId = msg.matchId || msg.match_id;
        if (matchId) {
          // Match pattern: conv_recipient_{recipientId}_admin
          if (matchId.includes('recipient') && matchId.includes('admin')) {
            // Extract recipient ID based on format
            if (matchId.startsWith('conv_recipient_') && matchId.endsWith('_admin')) {
              const recipientId = matchId.replace('conv_recipient_', '').replace('_admin', '');
              recipientUserIds.add(recipientId);
            } else if (matchId.startsWith('recipient_admin_')) {
              const recipientId = matchId.replace('recipient_admin_', '');
              recipientUserIds.add(recipientId);
            }
          }
        }
      });

      // Get recipient and user info
      const [allRecipients, allUsers] = await Promise.all([
        blink.db.recipients.list(),
        blink.db.users.list(),
      ]);

      // Map recipient user IDs to recipient info
      const recipientsWithInfo: RecipientInfo[] = [];
      recipientUserIds.forEach((recipientUserId) => {
        const recipient: any = allRecipients.find((r: any) => 
          r.userId === recipientUserId || r.user_id === recipientUserId || r.id === recipientUserId
        );
        const user: any = allUsers.find((u: any) => u.id === recipientUserId);
        
        if (user || recipient) {
          recipientsWithInfo.push({
            id: recipientUserId,
            recipientId: recipient?.id || recipientUserId,
            recipientName: user?.displayName || user?.display_name || user?.fullName || user?.email || 'Unknown Recipient',
            recipientEmail: user?.email || '',
            location: recipient?.location || 'N/A',
            organNeeded: recipient?.organNeeded || recipient?.organ_needed || 'N/A',
            urgencyLevel: recipient?.urgencyLevel || recipient?.urgency_level || 'N/A',
          });
        }
      });

      setRecipientsList(recipientsWithInfo);
      console.log('✅ Recipients with messages loaded:', recipientsWithInfo.length);
    } catch (error) {
      console.error('Error loading recipients:', error);
      toast({
        title: 'Error',
        description: 'Failed to load recipients list',
        variant: 'destructive',
      });
    }
  }, [toast]);

  const loadMessages = useCallback(async (showRefreshIndicator = false) => {
    if (!activeRecipientUserId) {
      console.log('⚠️ No active recipient selected');
      return;
    }

    try {
      if (showRefreshIndicator) {
        setRefreshing(true);
      } else if (messages.length === 0) {
        setLoading(true);
      }
      
      // Try both conversation ID formats
      const conversationIdFormat1 = `conv_recipient_${activeRecipientUserId}_admin`;
      const conversationIdFormat2 = `recipient_admin_${activeRecipientUserId}`;
      
      const allMessages = await blink.db.messages.list();
      
      // Filter messages for this conversation (check both formats)
      const conversationMessages = allMessages.filter((msg: any) => {
        const msgMatchId = msg.matchId || msg.match_id;
        return msgMatchId === conversationIdFormat1 || msgMatchId === conversationIdFormat2;
      });
      
      console.log(`📨 Loaded ${conversationMessages.length} messages for recipient conversation`);
      
      // Sort by date
      conversationMessages.sort((a: any, b: any) => {
        const dateA = new Date(a.createdAt || a.created_at).getTime();
        const dateB = new Date(b.createdAt || b.created_at).getTime();
        return dateA - dateB;
      });
      
      // Normalize field names to camelCase for display
      const normalizedMessages = conversationMessages.map((msg: any) => ({
        id: msg.id,
        matchId: msg.matchId || msg.match_id,
        senderId: msg.senderId || msg.sender_id,
        senderRole: msg.senderRole || msg.sender_role,
        message: msg.message,
        createdAt: msg.createdAt || msg.created_at,
        isRead: msg.isRead ?? msg.is_read ?? 0,
      }));
      
      // Only update if messages changed to prevent unnecessary re-renders
      if (normalizedMessages.length !== lastMessageCountRef.current) {
        lastMessageCountRef.current = normalizedMessages.length;
        setMessages(normalizedMessages);
        
        // Scroll to bottom when new messages arrive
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
        console.log(`📝 Marking ${unreadMessages.length} messages as read`);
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
  }, [activeRecipientUserId, userId, toast, messages.length]);

  useEffect(() => {
    loadRecipientsWithMessages();
  }, [loadRecipientsWithMessages]);

  useEffect(() => {
    if (activeRecipientUserId) {
      loadMessages();
    }
  }, [activeRecipientUserId, loadMessages]);

  // Manual refresh function
  const handleManualRefresh = useCallback(() => {
    loadMessages(true);
  }, [loadMessages]);

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !activeRecipientUserId) return;

    try {
      const messageId = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      // Use the same conversation ID format that RecipientMessaging uses
      const conversationId = `conv_recipient_${activeRecipientUserId}_admin`;
      const messageText = newMessage.trim();

      console.log('📤 Sending message to recipient:', { messageId, conversationId, userId, userRole });

      // Optimistic update - add message to UI immediately
      const optimisticMessage: Message = {
        id: messageId,
        matchId: conversationId,
        senderId: userId,
        senderRole: 'admin',
        message: messageText,
        createdAt: new Date().toISOString(),
        isRead: 0,
      };
      
      setMessages(prev => [...prev, optimisticMessage]);
      setNewMessage('');
      
      // Scroll to bottom
      setTimeout(() => {
        if (scrollRef.current) {
          scrollRef.current.scrollIntoView({ behavior: 'smooth' });
        }
      }, 50);

      // Use Blink SDK with camelCase field names (SDK converts to snake_case)
      await blink.db.messages.create({
        id: messageId,
        matchId: conversationId,
        senderId: userId,
        senderRole: 'admin',
        message: messageText,
        isRead: 0,
      });
      
      console.log('✅ Admin message to recipient saved successfully');

      console.log('✅ Message sent to recipient:', messageId);
      lastMessageCountRef.current += 1;

      // Create notification for the recipient
      const notifId = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      await blink.db.notifications.create({
        id: notifId,
        userId: activeRecipientUserId,
        title: 'New Message from Admin',
        message: 'You have a new message from the system administrator.',
        type: 'message',
        relatedId: conversationId,
        isRead: 0,
      });

      toast({
        title: 'Message Sent',
        description: 'Your message has been delivered to the recipient.',
      });
    } catch (error: any) {
      console.error('Error sending message:', error);
      // Remove optimistic message on failure
      setMessages(prev => prev.filter(m => !m.id.startsWith('msg_' + Date.now().toString().slice(0, 8))));
      toast({
        title: 'Error',
        description: error.message || 'Failed to send message.',
        variant: 'destructive',
      });
    }
  };

  if (recipientsList.length === 0 && !loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Recipient Messages
          </CardTitle>
          <CardDescription>No recipient messages yet</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12">
            <Heart className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
            <p className="text-muted-foreground mb-4">No recipients have sent messages yet.</p>
            <p className="text-sm text-muted-foreground">
              When recipients contact you through their dashboard, their messages will appear here.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!activeRecipientUserId) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Recipient Messages
          </CardTitle>
          <CardDescription>Select a recipient to view conversation</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Select Recipient</label>
              <Select value={activeRecipientUserId} onValueChange={(value) => {
                setActiveRecipientUserId(value);
                const selected = recipientsList.find(r => r.id === value);
                setActiveRecipientName(selected?.recipientName || '');
                setMessages([]);
                lastMessageCountRef.current = 0;
              }}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a recipient to chat with..." />
                </SelectTrigger>
                <SelectContent>
                  {recipientsList.map((recipient) => (
                    <SelectItem key={recipient.id} value={recipient.id}>
                      <div className="flex items-center gap-2">
                        <Heart className="h-4 w-4" />
                        <span>{recipient.recipientName}</span>
                        <span className="text-xs text-muted-foreground">
                          (Needs: {recipient.organNeeded} - {recipient.urgencyLevel})
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <p className="text-xs text-muted-foreground">
              Select a recipient from the list to view and respond to their messages.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full h-full flex flex-col">
      <CardHeader className="pb-3 border-b">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              Chat with {activeRecipientName}
            </CardTitle>
            <CardDescription>
              Direct communication with recipient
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
                setActiveRecipientUserId('');
                setActiveRecipientName('');
                setMessages([]);
                lastMessageCountRef.current = 0;
              }}
            >
              ← Change Recipient
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col overflow-hidden space-y-4 p-4">
        <ScrollArea className="flex-1 border rounded-lg p-4 bg-secondary/30">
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
                        {msg.senderRole === 'admin' ? (
                          <span className="flex items-center gap-1">
                            <Shield className="h-3 w-3" /> Admin
                          </span>
                        ) : (
                          <span className="flex items-center gap-1">
                            <Heart className="h-3 w-3" /> {activeRecipientName || 'Recipient'}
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
            placeholder="Type your message to the recipient..."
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
