import { motion } from 'framer-motion';

interface Message {
  type: 'system' | 'private' | 'room' | 'chat';
  username?: string;
  message: string;
  room?: string;
}

interface ChatMessageProps {
  message: Message;
  isOwnMessage: boolean;
}

const ChatMessage = ({ message, isOwnMessage }: ChatMessageProps) => {
  if (message.type === 'system') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9 }}
        className="flex justify-center"
      >
        <div className="bg-chat-system px-4 py-2 rounded-full text-xs text-muted-foreground border border-border/50">
          {message.message}
        </div>
      </motion.div>
    );
  }

  if (message.type === 'private') {
    return (
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, scale: 0.9 }}
        className="flex justify-start"
      >
        <div className="max-w-sm bg-destructive/20 border border-destructive/30 px-4 py-3 rounded-2xl rounded-tl-sm">
          <p className="text-sm text-foreground italic">{message.message}</p>
        </div>
      </motion.div>
    );
  }

  const isRoom = message.type === 'room';

  return (
    <motion.div
      initial={{ opacity: 0, x: isOwnMessage ? 20 : -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
    >
      <div className={`max-w-sm ${isOwnMessage ? 'max-w-md' : ''}`}>
        {!isOwnMessage && message.username && (
          <p className="text-xs text-muted-foreground mb-1 ml-3">
            {message.username}
            {isRoom && message.room && (
              <span className="text-primary ml-2">#{message.room}</span>
            )}
          </p>
        )}
        <div
          className={`px-4 py-3 rounded-2xl ${
            isOwnMessage
              ? 'bg-gradient-primary text-primary-foreground rounded-tr-sm'
              : 'bg-chat-received text-foreground rounded-tl-sm border border-border/50'
          }`}
        >
          <p className="text-sm">{message.message}</p>
        </div>
      </div>
    </motion.div>
  );
};

export default ChatMessage;
