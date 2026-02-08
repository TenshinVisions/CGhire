import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { ScrollArea } from '../components/ui/scroll-area';
import { Avatar, AvatarFallback } from '../components/ui/avatar';
import { Badge } from '../components/ui/badge';
import { toast } from 'sonner';
import { Send, MessageCircle, Loader2 } from 'lucide-react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

export function MessagingPage() {
  const { user, getAuthHeader } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [selectedConv, setSelectedConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (user) {
      fetchConversations();
    }
  }, [user]);

  useEffect(() => {
    if (selectedConv) {
      fetchMessages(selectedConv.id);
    }
  }, [selectedConv]);

  const fetchConversations = async () => {
    try {
      const response = await axios.get(`${API_URL}/conversations`, {
        headers: getAuthHeader()
      });
      setConversations(response.data);
    } catch (error) {
      toast.error('Failed to load conversations');
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (conversationId) => {
    try {
      const response = await axios.get(`${API_URL}/messages/${conversationId}`, {
        headers: getAuthHeader()
      });
      setMessages(response.data);
    } catch (error) {
      toast.error('Failed to load messages');
    }
  };

  const handleSend = async () => {
    if (!newMessage.trim() || !selectedConv) return;

    setSending(true);
    try {
      const receiverId = selectedConv.participants.find(p => p !== user.id);
      await axios.post(
        `${API_URL}/messages`,
        {
          receiver_id: receiverId,
          message: newMessage
        },
        { headers: getAuthHeader() }
      );

      setNewMessage('');
      fetchMessages(selectedConv.id);
      fetchConversations();
    } catch (error) {
      toast.error('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  if (!user) {
    return (
      <div className=\"min-h-screen flex items-center justify-center\">
        <p className=\"text-muted-foreground\">Please login to access messages</p>
      </div>
    );
  }

  return (
    <div className=\"min-h-screen py-12 px-4\" data-testid=\"messaging-page\">
      <div className=\"container mx-auto px-4 md:px-8 max-w-7xl\">
        <div className=\"mb-8\">
          <h1 className=\"text-4xl md:text-5xl font-bold mb-2\">
            <span className=\"neon-text\">Messages</span>
          </h1>
          <p className=\"text-muted-foreground\">Communicate with clients and artists</p>
        </div>

        <div className=\"grid grid-cols-1 md:grid-cols-3 gap-6 h-[600px]\">
          {/* Conversations List */}
          <Card className=\"neon-border bg-zinc-900/50\">
            <CardHeader>
              <CardTitle className=\"text-primary flex items-center gap-2\">
                <MessageCircle className=\"h-5 w-5\" />
                Conversations
              </CardTitle>
            </CardHeader>
            <CardContent className=\"p-0\">
              <ScrollArea className=\"h-[500px]\">
                {loading ? (
                  <div className=\"flex justify-center py-8\">
                    <Loader2 className=\"h-6 w-6 animate-spin text-primary\" />
                  </div>
                ) : conversations.length === 0 ? (
                  <div className=\"text-center py-8 text-muted-foreground\">
                    No conversations yet
                  </div>
                ) : (
                  <div className=\"space-y-2 p-4\">
                    {conversations.map((conv) => (
                      <div
                        key={conv.id}
                        onClick={() => setSelectedConv(conv)}
                        className={`p-4 rounded-lg cursor-pointer transition-all ${ 
                          selectedConv?.id === conv.id
                            ? 'bg-primary/20 border border-primary'
                            : 'bg-zinc-900/30 hover:bg-zinc-900/50 border border-transparent'
                        }`}
                        data-testid={`conversation-${conv.id}`}
                      >
                        <div className=\"flex justify-between items-start mb-2\">
                          <div className=\"font-semibold\">
                            {conv.participants.find(p => p !== user.id)}
                          </div>
                          {conv.unread_count > 0 && (
                            <Badge className=\"bg-primary text-primary-foreground\">
                              {conv.unread_count}
                            </Badge>
                          )}
                        </div>
                        <p className=\"text-sm text-muted-foreground line-clamp-1\">
                          {conv.last_message}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>

          {/* Messages Area */}
          <Card className=\"md:col-span-2 neon-border bg-zinc-900/50\">
            <CardHeader>
              <CardTitle className=\"text-primary\">
                {selectedConv ? 'Chat' : 'Select a conversation'}
              </CardTitle>
            </CardHeader>
            <CardContent className=\"flex flex-col h-[500px]\">
              {!selectedConv ? (
                <div className=\"flex-1 flex items-center justify-center text-muted-foreground\">
                  Select a conversation to start messaging
                </div>
              ) : (
                <>
                  <ScrollArea className=\"flex-1 pr-4 mb-4\">
                    <div className=\"space-y-4\">
                      {messages.map((msg) => (
                        <div
                          key={msg.id}
                          className={`flex ${
                            msg.sender_id === user.id ? 'justify-end' : 'justify-start'
                          }`}
                          data-testid={`message-${msg.id}`}
                        >
                          <div
                            className={`max-w-[70%] rounded-lg p-3 ${
                              msg.sender_id === user.id
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-zinc-900 border border-border'
                            }`}
                          >
                            <div className=\"text-xs opacity-70 mb-1\">
                              {msg.sender_name}
                            </div>
                            <p className=\"text-sm\">{msg.message}</p>
                            <div className=\"text-xs opacity-70 mt-1\">
                              {new Date(msg.created_at).toLocaleTimeString()}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>

                  <div className=\"flex gap-2\">
                    <Input
                      placeholder=\"Type your message...\"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                      className=\"bg-zinc-900/50 border-border flex-1\"
                      data-testid=\"message-input\"
                    />
                    <Button
                      onClick={handleSend}
                      disabled={sending || !newMessage.trim()}
                      className=\"neon-button\"
                      data-testid=\"send-button\"
                    >
                      {sending ? (
                        <Loader2 className=\"h-4 w-4 animate-spin\" />
                      ) : (
                        <Send className=\"h-4 w-4\" />
                      )}
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
