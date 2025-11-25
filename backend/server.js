const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

// Middleware - Authentication example
io.use((socket, next) => {
  const username = socket.handshake.auth.username;
  if (!username) {
    return next(new Error("Invalid username"));
  }
  socket.username = username;
  next();
});

// Main namespace connection
io.on('connection', (socket) => {
  console.log(`User connected: ${socket.username} (${socket.id})`);

  // Broadcast user joined to all except sender
  socket.broadcast.emit('user-joined', {
    userId: socket.id,
    username: socket.username
  });

  // Listen for chat messages
  socket.on('chat-message', (data) => {
    // Emit to all including sender
    io.emit('chat-message', {
      id: Date.now(),
      username: socket.username,
      message: data.message,
      timestamp: new Date().toISOString()
    });
  });

  // Private message
  socket.on('private-message', ({ to, message }) => {
    io.to(to).emit('private-message', {
      from: socket.username,
      message: message
    });
  });

  // Join room
  socket.on('join-room', (room) => {
    socket.join(room);
    socket.emit('joined-room', room);
    // Notify others in room
    socket.to(room).emit('user-joined-room', {
      username: socket.username,
      room: room
    });
  });

  // Leave room
  socket.on('leave-room', (room) => {
    socket.leave(room);
    socket.to(room).emit('user-left-room', {
      username: socket.username,
      room: room
    });
  });

  // Room message
  socket.on('room-message', ({ room, message }) => {
    io.to(room).emit('room-message', {
      username: socket.username,
      message: message,
      room: room
    });
  });

  // Acknowledgment example
  socket.on('ping', (data, callback) => {
    console.log('Received ping:', data);
    callback({ status: 'ok', serverTime: Date.now() });
  });

  // Typing indicator
  socket.on('typing', (isTyping) => {
    socket.broadcast.emit('user-typing', {
      username: socket.username,
      isTyping: isTyping
    });
  });

  // Disconnect
  socket.on('disconnect', (reason) => {
    console.log(`User disconnected: ${socket.username} - ${reason}`);
    io.emit('user-left', {
      userId: socket.id,
      username: socket.username
    });
  });
});

// Admin namespace example
const adminNamespace = io.of('/admin');
adminNamespace.on('connection', (socket) => {
  console.log('Admin connected:', socket.id);
  
  socket.on('admin-broadcast', (message) => {
    io.emit('admin-message', message); // Broadcast to main namespace
  });
});

const PORT = 4000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});