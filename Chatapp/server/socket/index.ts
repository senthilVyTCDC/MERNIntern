import { Server as HTTPServer } from "http";
import { Server, Socket } from "socket.io";
import jwt from "jsonwebtoken";
import { Message, Chat, User } from "../models";

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET environment variable is required for security");
}

interface AuthenticatedSocket extends Socket {
  userId?: string;
  username?: string;
}

export function initializeSocket(httpServer: HTTPServer): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
    pingTimeout: 60000,
  });

  io.use(async (socket: AuthenticatedSocket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.query.token;
      
      if (!token) {
        return next(new Error("Authentication required"));
      }

      const decoded = jwt.verify(token as string, JWT_SECRET) as { userId: string };
      
      const user = await User.findById(decoded.userId).select("username");
      if (!user) {
        return next(new Error("User not found"));
      }

      socket.userId = decoded.userId;
      socket.username = user.username;
      next();
    } catch (error) {
      next(new Error("Invalid token"));
    }
  });

  io.on("connection", (socket: AuthenticatedSocket) => {
    console.log("Authenticated socket connection:", socket.id, "User:", socket.userId);

    socket.join(socket.userId!);
    
    User.findByIdAndUpdate(socket.userId, { lastSeen: new Date() }).catch(console.error);
    
    socket.emit("connected");

    socket.on("joinChat", async (chatId: string) => {
      const chat = await Chat.findOne({
        _id: chatId,
        members: socket.userId,
      });
      
      if (chat) {
        socket.join(chatId);
        console.log(`Socket ${socket.id} joined chat ${chatId}`);
      } else {
        socket.emit("error", { message: "Not authorized to join this chat" });
      }
    });

    socket.on("leaveChat", (chatId: string) => {
      socket.leave(chatId);
      console.log(`Socket ${socket.id} left chat ${chatId}`);
    });

    socket.on("typing", (data: { chatId: string }) => {
      socket.to(data.chatId).emit("typing", {
        chatId: data.chatId,
        userId: socket.userId,
        username: socket.username,
      });
    });

    socket.on("stopTyping", (data: { chatId: string }) => {
      socket.to(data.chatId).emit("stopTyping", {
        chatId: data.chatId,
        userId: socket.userId,
      });
    });

    socket.on("sendMessage", async (data: {
      chatId: string;
      messageContent: string;
      attachment?: {
        type: "img" | "video" | "text" | "url";
        url: string;
        filename?: string;
        mimeType?: string;
      };
    }) => {
      try {
        const chat = await Chat.findOne({
          _id: data.chatId,
          members: socket.userId,
        });

        if (!chat) {
          socket.emit("messageError", { error: "Not authorized to send to this chat" });
          return;
        }

        const message = await Message.create({
          user: socket.userId,
          chatId: data.chatId,
          messageContent: data.messageContent,
          attachment: data.attachment,
          readBy: [socket.userId],
        });

        await Chat.findByIdAndUpdate(data.chatId, {
          lastMessage: message._id,
        });

        const populatedMessage = await Message.findById(message._id)
          .populate("user", "username avatar")
          .lean();

        io.to(data.chatId).emit("messageReceived", populatedMessage);
      } catch (error) {
        console.error("Error sending message via socket:", error);
        socket.emit("messageError", { error: "Failed to send message" });
      }
    });

    socket.on("markAsRead", async (data: { messageId: string }) => {
      try {
        await Message.findByIdAndUpdate(data.messageId, {
          $addToSet: { readBy: socket.userId },
        });
      } catch (error) {
        console.error("Error marking message as read:", error);
      }
    });

    socket.on("disconnect", async () => {
      if (socket.userId) {
        await User.findByIdAndUpdate(socket.userId, { lastSeen: new Date() });
      }
      console.log("Socket disconnected:", socket.id);
    });
  });

  console.log("Socket.IO initialized with authentication");
  return io;
}
