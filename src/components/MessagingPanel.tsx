import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Badge } from './ui/badge';
import { ScrollArea } from './ui/scroll-area';
import { blink } from '../lib/blink';
import { db } from '../lib/dataService';
import { useToast } from '../hooks/use-toast';
import { OrganMatch } from '../types';
import { Send, MessageSquare, AlertCircle, Shield, Building2, Trash2 } from 'lucide-react';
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
  senderName?: string;
  message: string;
  createdAt: string;
  isRead: number;
}

interface EnrichedMatch extends OrganMatch {
  donorName?: string;
  recipientName?: string;
}

interface MessagingPanelProps {
  userId: string;
  userRole: 'donor' | 'recipient';
  matches: EnrichedMatch[];
}

export function MessagingPanel({ userId, userRole, matches }: MessagingPanelProps) {
  const [selectedMatch, setSelectedMatch] = useState<EnrichedMatch | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [userMap, setUserMap] = useState<Map<string, any>>(new Map());
  const [clearing, setClearing] = useState(false);
  const { toast } = useToast();

  // Load user data for name display
  useEffect(() => {
    const loadUsers = async () => {
      try {
        const allUsers = await db.users.list();
        const map = new Map(allUsers.map((u: any) => [u.id, u]));
        setUserMap(map);
      } catch (error) {
        console.error('Error loading users:', error);
      }
    };
    loadUsers();
  }, []);

  useEffect(() => {
    if (matches.length > 0 && !selectedMatch) {
      setSelectedMatch(matches[0]);
    }
  }, [matches, selectedMatch]);

  const loadMessages = useCallback(async (matchId: string) => {
    try {
      setLoading(true);
      // List all messages and filter client-side by matchId
      const allMessages = await db.messages.list();
      const messagesData = allMessages.filter((msg: any) => msg.matchId === matchId);
      
      // Sort by createdAt ascending
      messagesData.sort((a: any, b: any) => 
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
      
      setMessages(messagesData);

      // Mark messages as read
      const unreadMessages = messagesData.filter(
        (msg: any) => msg.isRead === 0 && msg.senderId !== userId
      );

      for (const msg of unreadMessages) {
        await db.messages.update(msg.id, { isRead: 1 });
      }
    } catch (error) {
      console.error('Error loading messages:', error);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (selectedMatch) {
      loadMessages(selectedMatch.id);
    }
  }, [selectedMatch, loadMessages]);

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedMatch) return;

    try {
      const messageId = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      await db.messages.create({
        id: messageId,
        matchId: selectedMatch.id,
        senderId: userId,
        senderRole: userRole,
        message: newMessage.trim(),
        createdAt: new Date().toISOString(),
        isRead: 0
      });

      // Create notification for the other party
      const allDonors = await db.donors.list();
      const allRecipients = await db.recipients.list();
      
      const recipientUserId = userRole === 'donor'
        ? allRecipients.find((r: any) => r.id === selectedMatch.recipientId)?.userId
        : allDonors.find((d: any) => d.id === selectedMatch.donorId)?.userId;

      if (recipientUserId) {
        const notifId = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        await db.notifications.create({
          id: notifId,
          userId: recipientUserId,
          title: 'New Message',
          message: `You have a new message regarding match #${selectedMatch.id.slice(-8)}`,
          type: 'message',
          relatedId: selectedMatch.id,
          isRead: 0
        });
      }

      setNewMessage('');
      await loadMessages(selectedMatch.id);

      toast({
        title: 'Message Sent',
        description: 'Your message has been delivered.',
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to send message.',
        variant: 'destructive',
      });
    }
  };

  // If user is a donor, show restriction notice
  if (userRole === 'donor') {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Messages</CardTitle>
          <CardDescription>Communication Center</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Notice about messaging restriction */}
            <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-lg">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-amber-500 mt-0.5" />
                <div>
                  <div className="font-medium text-amber-700 dark:text-amber-400">Messaging Restriction</div>
                  <div className="text-sm text-amber-600 dark:text-amber-500 mt-1">
                    For privacy and security reasons, donors cannot message recipients directly. 
                    Please use the "Contact Support" section on your dashboard to message administrators or hospitals.
                  </div>
                </div>
              </div>
            </div>

            <div className="text-center py-6 text-muted-foreground">
              <div className="flex justify-center gap-4 mb-4">
                <div className="p-3 bg-primary/10 rounded-full">
                  <Shield className="h-6 w-6 text-primary" />
                </div>
                <div className="p-3 bg-blue-500/10 rounded-full">
                  <Building2 className="h-6 w-6 text-blue-500" />
                </div>
              </div>
              <p className="font-medium">Contact Admin or Hospital</p>
              <p className="text-sm mt-1">Use the Contact Support section to communicate about your donation</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (matches.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Messages</CardTitle>
          <CardDescription>Communicate with matched donors</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <MessageSquare className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>No matches yet. Messages will appear here once you're matched.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Messages</CardTitle>
        <CardDescription>Communicate with matched donors</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Match Selector */}
        {matches.length > 1 && (
          <div className="flex gap-2 flex-wrap">
            {matches.map((match) => (
              <Button
                key={match.id}
                variant={selectedMatch?.id === match.id ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedMatch(match)}
              >
                {match.donorName || match.recipientName || `Match #${match.id.slice(-8)}`}
              </Button>
            ))}
          </div>
        )}

        {selectedMatch && (
          <>
            {/* Match Info */}
            <div className="p-3 bg-secondary/50 rounded-lg">
              <div className="text-sm font-medium">
                Match #{selectedMatch.id.slice(-8)}
              </div>
              <div className="text-xs text-muted-foreground">
                {selectedMatch.organType} • Compatibility: {selectedMatch.compatibilityScore || 'N/A'}%
              </div>
              <Badge variant="secondary" className="mt-2">
                {selectedMatch.status}
              </Badge>
            </div>

            {/* Messages Header with Clear Button */}
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Messages</span>
              {messages.length > 0 && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      disabled={clearing}
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      Clear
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
                              await db.messages.delete(msg.id);
                            }
                            setMessages([]);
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
            </div>

            {/* Messages */}
            <ScrollArea className="h-[300px] border rounded-lg p-4">
              {loading ? (
                <div className="text-center text-muted-foreground">Loading messages...</div>
              ) : messages.length === 0 ? (
                <div className="text-center text-muted-foreground">
                  No messages yet. Start the conversation!
                </div>
              ) : (
                <div className="space-y-3">
                  {messages.map((msg: any) => {
                  const isOwnMessage = msg.senderId === userId;
                  // Get sender name from userMap
                  const senderUser = userMap.get(msg.senderId);
                  const senderName = senderUser?.displayName || senderUser?.display_name || senderUser?.fullName || senderUser?.email || 
                    (msg.senderRole === 'donor' ? (selectedMatch?.donorName || 'Donor') : (selectedMatch?.recipientName || 'Recipient'));
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[70%] rounded-lg p-3 ${
                          isOwnMessage
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-secondary'
                        }`}
                      >
                        <div className="text-xs opacity-70 mb-1">
                          {isOwnMessage ? 'You' : senderName}
                        </div>
                        <div className="text-sm">{msg.message}</div>
                        <div className="text-xs opacity-70 mt-1">
                          {new Date(msg.createdAt).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  );
                  })}
                </div>
              )}
            </ScrollArea>

            {/* Message Input */}
            <div className="flex gap-2">
              <Textarea
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type your message..."
                rows={2}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
              />
              <Button onClick={handleSendMessage} className="shrink-0">
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}