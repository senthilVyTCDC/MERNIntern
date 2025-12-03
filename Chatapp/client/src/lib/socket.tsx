import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { io, Socket } from "socket.io-client";
import { useAuth } from "./auth";

interface TypingUser {
  chatId: string;
  userId: string;
  username: string;
}

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
  joinChat: (chatId: string) => void;
  leaveChat: (chatId: string) => void;
  sendTyping: (chatId: string) => void;
  stopTyping: (chatId: string) => void;
  typingUsers: TypingUser[];
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);
  const { user, token, isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isAuthenticated || !user || !token) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
        setIsConnected(false);
      }
      return;
    }

    const newSocket = io(window.location.origin, {
      transports: ["websocket", "polling"],
      auth: {
        token: token,
      },
    });

    newSocket.on("connect", () => {
      console.log("Socket connected with authentication");
    });

    newSocket.on("connected", () => {
      setIsConnected(true);
      console.log("Socket setup complete");
    });
    
    newSocket.on("connect_error", (error) => {
      console.error("Socket connection error:", error.message);
      setIsConnected(false);
    });

    newSocket.on("disconnect", () => {
      setIsConnected(false);
      console.log("Socket disconnected");
    });

    newSocket.on("typing", (data: TypingUser) => {
      setTypingUsers((prev) => {
        const exists = prev.some(
          (t) => t.chatId === data.chatId && t.userId === data.userId
        );
        if (exists) return prev;
        return [...prev, data];
      });
    });

    newSocket.on("stopTyping", (data: { chatId: string; userId: string }) => {
      setTypingUsers((prev) =>
        prev.filter(
          (t) => !(t.chatId === data.chatId && t.userId === data.userId)
        )
      );
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [isAuthenticated, user, token]);

  const joinChat = useCallback(
    (chatId: string) => {
      if (socket && isConnected) {
        socket.emit("joinChat", chatId);
      }
    },
    [socket, isConnected]
  );

  const leaveChat = useCallback(
    (chatId: string) => {
      if (socket && isConnected) {
        socket.emit("leaveChat", chatId);
      }
    },
    [socket, isConnected]
  );

  const sendTyping = useCallback(
    (chatId: string) => {
      if (socket && isConnected && user) {
        socket.emit("typing", {
          chatId,
          userId: user._id,
          username: user.username,
        });
      }
    },
    [socket, isConnected, user]
  );

  const stopTyping = useCallback(
    (chatId: string) => {
      if (socket && isConnected && user) {
        socket.emit("stopTyping", {
          chatId,
          userId: user._id,
        });
      }
    },
    [socket, isConnected, user]
  );

  return (
    <SocketContext.Provider
      value={{
        socket,
        isConnected,
        joinChat,
        leaveChat,
        sendTyping,
        stopTyping,
        typingUsers,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (context === undefined) {
    throw new Error("useSocket must be used within a SocketProvider");
  }
  return context;
}
