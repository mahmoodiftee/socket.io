import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import io, { Socket } from 'socket.io-client';
import { MessageCircle, Send, Users, Hash, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import LoginScreen from '@/components/chat/LoginScreen';
import ChatMessage from '@/components/chat/ChatMessage';
import UsersList from '@/components/chat/UsersList';
import TypingIndicator from '@/components/chat/TypingIndicator';

interface Message {
  type: 'system' | 'private' | 'room' | 'chat';
  username?: string;
  message: string;
  room?: string;
  from?: string;
}

const Index = () => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [username, setUsername] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [room, setRoom] = useState('');
  const [currentRoom, setCurrentRoom] = useState<string | null>(null);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [onlineUsers] = useState<string[]>([]);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const connectSocket = (user: string) => {
    if (!user.trim()) return;

    const newSocket = io('http://localhost:4000', {
      auth: { username: user.trim() },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5
    });

    newSocket.on('connect', () => {
      console.log('Connected:', newSocket.id);
      setIsConnected(true);
      setUsername(user);
    });

    newSocket.on('disconnect', () => {
      console.log('Disconnected');
      setIsConnected(false);
    });

    newSocket.on('user-joined', (data) => {
      setMessages(prev => [...prev, {
        type: 'system',
        message: `${data.username} joined the chat`
      }]);
    });

    newSocket.on('user-left', (data) => {
      setMessages(prev => [...prev, {
        type: 'system',
        message: `${data.username} left the chat`
      }]);
    });

    newSocket.on('chat-message', (data) => {
      setMessages(prev => [...prev, { ...data, type: 'chat' }]);
    });

    newSocket.on('joined-room', (roomName) => {
      setCurrentRoom(roomName);
      setMessages(prev => [...prev, {
        type: 'system',
        message: `You joined room: ${roomName}`
      }]);
    });

    newSocket.on('user-joined-room', (data) => {
      setMessages(prev => [...prev, {
        type: 'system',
        message: `${data.username} joined room: ${data.room}`
      }]);
    });

    newSocket.on('room-message', (data) => {
      setMessages(prev => [...prev, {
        ...data,
        type: 'room'
      }]);
    });

    newSocket.on('private-message', (data) => {
      setMessages(prev => [...prev, {
        type: 'private',
        message: `Private from ${data.from}: ${data.message}`
      }]);
    });

    newSocket.on('user-typing', (data) => {
      if (data.isTyping) {
        setTypingUsers(prev => [...new Set([...prev, data.username])]);
      } else {
        setTypingUsers(prev => prev.filter(u => u !== data.username));
      }
    });

    setSocket(newSocket);
  };

  useEffect(() => {
    return () => {
      if (socket) {
        socket.disconnect();
      }
    };
  }, [socket]);

  const sendMessage = () => {
    if (!messageInput.trim() || !socket) return;

    if (currentRoom) {
      socket.emit('room-message', {
        room: currentRoom,
        message: messageInput
      });
    } else {
      socket.emit('chat-message', { message: messageInput });
    }

    setMessageInput('');
    socket.emit('typing', false);
  };

  const joinRoom = () => {
    if (!room.trim() || !socket) return;
    socket.emit('join-room', room.trim());
    setRoom('');
  };

  const leaveRoom = () => {
    if (!currentRoom || !socket) return;
    socket.emit('leave-room', currentRoom);
    setCurrentRoom(null);
  };

  const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMessageInput(e.target.value);
    
    if (!socket) return;

    socket.emit('typing', true);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('typing', false);
    }, 1000);
  };

  const disconnect = () => {
    if (socket) {
      socket.disconnect();
      setSocket(null);
      setIsConnected(false);
      setMessages([]);
      setCurrentRoom(null);
    }
  };

  if (!isConnected) {
    return <LoginScreen onConnect={connectSocket} />;
  }

  return (
    <div className="flex h-screen bg-gradient-to-br from-background to-background/95">
      {/* Sidebar */}
      <motion.aside
        initial={{ x: -300, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="w-72 bg-card/50 backdrop-blur-sm border-r border-border flex flex-col"
      >
        <div className="p-6 border-b border-border">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-gradient-primary flex items-center justify-center">
              <MessageCircle className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h2 className="font-semibold text-foreground">{username}</h2>
              <p className="text-xs text-muted-foreground">Online</p>
            </div>
          </div>
          <Button 
            onClick={disconnect}
            variant="outline"
            size="sm"
            className="w-full"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Disconnect
          </Button>
        </div>

        {/* Room Management */}
        <div className="p-4 border-b border-border">
          <h3 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
            <Hash className="w-4 h-4" />
            Rooms
          </h3>
          {currentRoom && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-3 p-3 bg-primary/10 rounded-lg border border-primary/20"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-foreground">#{currentRoom}</span>
                <Button
                  onClick={leaveRoom}
                  variant="ghost"
                  size="sm"
                  className="h-6 text-xs"
                >
                  Leave
                </Button>
              </div>
            </motion.div>
          )}
          <div className="flex gap-2">
            <Input
              placeholder="Room name..."
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && joinRoom()}
              className="h-9"
            />
            <Button onClick={joinRoom} size="sm" className="h-9">
              Join
            </Button>
          </div>
        </div>

        {/* Online Users */}
        <UsersList users={onlineUsers} />
      </motion.aside>

      {/* Main Chat Area */}
      <main className="flex-1 flex flex-col">
        {/* Header */}
        <motion.header
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="h-16 border-b border-border bg-card/30 backdrop-blur-sm flex items-center px-6"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
              {currentRoom ? (
                <Hash className="w-4 h-4 text-primary" />
              ) : (
                <MessageCircle className="w-4 h-4 text-primary" />
              )}
            </div>
            <div>
              <h1 className="font-semibold text-foreground">
                {currentRoom ? `#${currentRoom}` : 'Global Chat'}
              </h1>
              <p className="text-xs text-muted-foreground">
                {onlineUsers.length} members online
              </p>
            </div>
          </div>
        </motion.header>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <AnimatePresence mode="popLayout">
            {messages.map((msg, idx) => (
              <ChatMessage
                key={idx}
                message={msg}
                isOwnMessage={msg.username === username}
              />
            ))}
          </AnimatePresence>
          <div ref={messagesEndRef} />
        </div>

        {/* Typing Indicator */}
        {typingUsers.length > 0 && (
          <TypingIndicator users={typingUsers} />
        )}

        {/* Input Area */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="p-4 border-t border-border bg-card/30 backdrop-blur-sm"
        >
          <div className="flex gap-3 max-w-4xl mx-auto">
            <Input
              placeholder="Type a message..."
              value={messageInput}
              onChange={handleTyping}
              onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
              className="flex-1 bg-background/50"
            />
            <Button
              onClick={sendMessage}
              disabled={!messageInput.trim()}
              className="bg-gradient-primary"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </motion.div>
      </main>
    </div>
  );
};

export default Index;
