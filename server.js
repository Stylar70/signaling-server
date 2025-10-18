const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();

// Optional: serve a test page if needed
app.get("/", (req, res) => res.send("Signaling server is running"));

const httpServer = http.createServer(app);

// Socket.IO setup
const io = new Server(httpServer, {
  cors: { origin: "*" } // allow all origins; adjust if needed
});

// Rooms structure: roomName -> { userId: { socketId, display } }
const rooms = {};

io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);

  // User joins a room
  socket.on("join", ({ room, userId, display }) => {
    socket.join(room);
    socket.data.userId = userId;
    socket.data.display = display;

    if (!rooms[room]) rooms[room] = {};
    rooms[room][userId] = { socketId: socket.id, display };

    // Notify other users in the room
    socket.to(room).emit("peer-joined", { userId, display });

    // Send existing participants to the joining user
    const existing = Object.keys(rooms[room])
      .filter((id) => id !== userId)
      .map((id) => ({ userId: id, display: rooms[room][id].display }));
    socket.emit("existing-peers", existing);

    console.log(`${display} joined ${room}`);
  });

  // User leaves a room
  socket.on("leave", ({ room, userId }) => {
    socket.leave(room);
    if (rooms[room] && rooms[room][userId]) {
      const display = rooms[room][userId].display;
      delete rooms[room][userId];
      socket.to(room).emit("peer-left", { userId, display });
      console.log(`${display} left ${room}`);

      // Cleanup empty rooms
      if (Object.keys(rooms[room]).length === 0) delete rooms[room];
    }
  });

  // WebRTC signaling
  socket.on("signal", ({ to, from, data }) => {
    for (const roomName in rooms) {
      if (rooms[roomName][to]) {
        const sid = rooms[roomName][to].socketId;
        io.to(sid).emit("signal", { from, data });
        break;
      }
    }
  });

  // Chat messages
  socket.on("chatMessage", ({ room, user, text }) => {
    io.to(room).emit("chatMessage", { user, text });
  });

  // Disconnect handler
  socket.on("disconnect", () => {
    for (const room in rooms) {
      for (const uid in rooms[room]) {
        if (rooms[room][uid].socketId === socket.id) {
          const display = rooms[room][uid].display;
          delete rooms[room][uid];
          socket.to(room).emit("peer-left", { userId: uid, display });
          console.log(`${display} disconnected from ${room}`);

          // Cleanup empty rooms
          if (Object.keys(rooms[room]).length === 0) delete rooms[room];
        }
      }
    }
  });
});

// Use Render dynamic port
const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => console.log("Signaling server listening on", PORT));
