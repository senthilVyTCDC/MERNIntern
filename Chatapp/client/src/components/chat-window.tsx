import { useState, useEffect, useRef, useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { useSocket } from "@/lib/socket";
import { apiRequest, uploadFile } from "@/lib/api";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft,
  Send,
  Paperclip,
  Image,
  File,
  X,
  Loader2,
  Users,
  MoreVertical,
  Check,
  CheckCheck,
} from "lucide-react";
import { format, isToday, isYesterday, isSameDay } from "date-fns";
import type { Chat, Message } from "@shared/schema";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ChatWindowProps {
  chat: Chat;
  onBack: () => void;
}

export function ChatWindow({ chat, onBack }: ChatWindowProps) {
  const { user } = useAuth();
  const { socket, joinChat, leaveChat, sendTyping, stopTyping, typingUsers } = useSocket();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [messageInput, setMessageInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastTypingRef = useRef<number>(0);

  const { data, isLoading } = useQuery<{
    success: boolean;
    messages: Message[];
    pagination: any;
  }>({
    queryKey: ["/api/messages", chat._id],
  });

  const messages = data?.messages || [];

  useEffect(() => {
    joinChat(chat._id);
    return () => {
      leaveChat(chat._id);
    };
  }, [chat._id, joinChat, leaveChat]);

  useEffect(() => {
    if (socket) {
      const handleNewMessage = (newMessage: Message) => {
        if (newMessage.chatId === chat._id) {
          queryClient.setQueryData<any>(
            ["/api/messages", chat._id],
            (old: any) => {
              if (!old) return { success: true, messages: [newMessage] };
              const exists = old.messages.some((m: Message) => m._id === newMessage._id);
              if (exists) return old;
              return {
                ...old,
                messages: [...old.messages, newMessage],
              };
            }
          );
          queryClient.invalidateQueries({ queryKey: ["/api/chats"] });
          setTimeout(() => {
            scrollRef.current?.scrollTo({
              top: scrollRef.current.scrollHeight,
              behavior: "smooth",
            });
          }, 100);
        }
      };

      socket.on("messageReceived", handleNewMessage);
      return () => {
        socket.off("messageReceived", handleNewMessage);
      };
    }
  }, [socket, chat._id, queryClient]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length]);

  const handleTyping = useCallback(() => {
    const now = Date.now();
    if (now - lastTypingRef.current > 2000) {
      sendTyping(chat._id);
      lastTypingRef.current = now;
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      stopTyping(chat._id);
    }, 3000);
  }, [chat._id, sendTyping, stopTyping]);

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    setMessageInput(e.target.value);
    handleTyping();
  }

  async function sendMessage() {
    if ((!messageInput.trim() && !selectedFile) || isSending) return;

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    stopTyping(chat._id);

    if (selectedFile) {
      setIsUploading(true);
      try {
        const formData = new FormData();
        formData.append("file", selectedFile);
        formData.append("chatId", chat._id);
        if (messageInput.trim()) {
          formData.append("messageContent", messageInput.trim());
        }

        const response = await uploadFile("/messages/upload", formData);
        setMessageInput("");
        setSelectedFile(null);
        
        if (response.success && response.message) {
          queryClient.setQueryData<any>(
            ["/api/messages", chat._id],
            (old: any) => {
              if (!old) return { success: true, messages: [response.message] };
              const exists = old.messages.some((m: Message) => m._id === response.message._id);
              if (exists) return old;
              return {
                ...old,
                messages: [...old.messages, response.message],
              };
            }
          );
          
          setTimeout(() => {
            scrollRef.current?.scrollTo({
              top: scrollRef.current.scrollHeight,
              behavior: "smooth",
            });
          }, 100);
        }
        
        queryClient.invalidateQueries({ queryKey: ["/api/chats"] });
      } catch (error: any) {
        toast({
          title: "Failed to send",
          description: error.message || "Could not send file",
          variant: "destructive",
        });
      } finally {
        setIsUploading(false);
      }
      return;
    }

    setIsSending(true);
    try {
      const response = await apiRequest("POST", "/messages", {
        chatId: chat._id,
        messageContent: messageInput.trim(),
      }) as { success: boolean; message: Message };
      
      setMessageInput("");
      
      if (response.success && response.message) {
        queryClient.setQueryData<any>(
          ["/api/messages", chat._id],
          (old: any) => {
            if (!old) return { success: true, messages: [response.message] };
            const exists = old.messages.some((m: Message) => m._id === response.message._id);
            if (exists) return old;
            return {
              ...old,
              messages: [...old.messages, response.message],
            };
          }
        );
        
        setTimeout(() => {
          scrollRef.current?.scrollTo({
            top: scrollRef.current.scrollHeight,
            behavior: "smooth",
          });
        }, 100);
      }
      
      queryClient.invalidateQueries({ queryKey: ["/api/chats"] });
    } catch (error: any) {
      toast({
        title: "Failed to send",
        description: error.message || "Could not send message",
        variant: "destructive",
      });
    } finally {
      setIsSending(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Maximum file size is 10MB",
          variant: "destructive",
        });
        return;
      }
      setSelectedFile(file);
    }
  }

  async function deleteMessage(messageId: string) {
    try {
      await apiRequest("DELETE", `/messages/${messageId}`);
      queryClient.invalidateQueries({ queryKey: ["/api/messages", chat._id] });
      toast({ title: "Message deleted" });
    } catch (error: any) {
      toast({
        title: "Failed to delete",
        description: error.message,
        variant: "destructive",
      });
    }
  }

  function getChatName(): string {
    if (chat.isGroup && chat.name) return chat.name;
    const otherMember = chat.members.find((m: any) => m._id !== user?._id) as any;
    return otherMember?.username || "Unknown";
  }

  function getChatAvatar(): string | undefined {
    if (chat.isGroup) return undefined;
    const otherMember = chat.members.find((m: any) => m._id !== user?._id) as any;
    return otherMember?.avatar;
  }

  function getChatStatus(): string {
    if (chat.isGroup) {
      return `${chat.members.length} members`;
    }
    const otherMember = chat.members.find((m: any) => m._id !== user?._id) as any;
    if (!otherMember?.lastSeen) return "Offline";
    const lastSeen = new Date(otherMember.lastSeen);
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    if (lastSeen > fiveMinutesAgo) return "Online";
    return `Last seen ${format(lastSeen, "MMM d, h:mm a")}`;
  }

  function formatMessageDate(date: string): string {
    const d = new Date(date);
    if (isToday(d)) return format(d, "h:mm a");
    if (isYesterday(d)) return `Yesterday ${format(d, "h:mm a")}`;
    return format(d, "MMM d, h:mm a");
  }

  function shouldShowDateDivider(index: number): boolean {
    if (index === 0) return true;
    const currentDate = new Date(messages[index].createdAt || "");
    const previousDate = new Date(messages[index - 1].createdAt || "");
    return !isSameDay(currentDate, previousDate);
  }

  function formatDateDivider(date: string): string {
    const d = new Date(date);
    if (isToday(d)) return "Today";
    if (isYesterday(d)) return "Yesterday";
    return format(d, "MMMM d, yyyy");
  }

  const chatTypingUsers = typingUsers.filter(
    (t) => t.chatId === chat._id && t.userId !== user?._id
  );

  return (
    <div className="flex flex-col h-full bg-background">
      <header className="flex items-center gap-3 p-4 border-b bg-background/95 backdrop-blur sticky top-0 z-10">
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={onBack}
          data-testid="button-back-chat"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <Avatar className="h-10 w-10">
          <AvatarImage src={getChatAvatar()} />
          <AvatarFallback className={chat.isGroup ? "bg-primary text-primary-foreground" : "bg-muted"}>
            {chat.isGroup ? <Users className="h-5 w-5" /> : getChatName().charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <h2 className="font-semibold truncate">{getChatName()}</h2>
          <p className="text-xs text-muted-foreground truncate">{getChatStatus()}</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" data-testid="button-chat-menu">
              <MoreVertical className="h-5 w-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem>View profile</DropdownMenuItem>
            {chat.isGroup && <DropdownMenuItem>Group info</DropdownMenuItem>}
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        {isLoading ? (
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div
                key={i}
                className={`flex gap-3 ${i % 2 === 0 ? "" : "flex-row-reverse"}`}
              >
                <Skeleton className="h-8 w-8 rounded-full shrink-0" />
                <Skeleton className={`h-16 ${i % 2 === 0 ? "w-48" : "w-64"} rounded-2xl`} />
              </div>
            ))}
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full py-12 text-center">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <Send className="h-8 w-8 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground">No messages yet</p>
            <p className="text-sm text-muted-foreground mt-1">
              Start the conversation!
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((message, index) => {
              const isOwn = (message.user as any)?._id === user?._id;
              const sender = message.user as any;

              return (
                <div key={message._id}>
                  {shouldShowDateDivider(index) && (
                    <div className="flex items-center gap-4 my-6">
                      <div className="flex-1 h-px bg-border" />
                      <span className="text-xs text-muted-foreground font-medium">
                        {formatDateDivider(message.createdAt || "")}
                      </span>
                      <div className="flex-1 h-px bg-border" />
                    </div>
                  )}
                  <div
                    className={`flex gap-3 group ${isOwn ? "flex-row-reverse" : ""}`}
                  >
                    {!isOwn && (
                      <Avatar className="h-8 w-8 shrink-0">
                        <AvatarImage src={sender?.avatar} />
                        <AvatarFallback className="text-xs">
                          {sender?.username?.charAt(0).toUpperCase() || "?"}
                        </AvatarFallback>
                      </Avatar>
                    )}
                    <div
                      className={`max-w-[70%] ${isOwn ? "items-end" : "items-start"}`}
                    >
                      {!isOwn && chat.isGroup && (
                        <span className="text-xs text-muted-foreground ml-1 mb-1 block">
                          {sender?.username}
                        </span>
                      )}
                      <div
                        className={`relative rounded-2xl px-4 py-2 ${
                          isOwn
                            ? "bg-primary text-primary-foreground rounded-br-md"
                            : "bg-muted rounded-bl-md"
                        }`}
                      >
                        {message.attachment && (
                          <div className="mb-2">
                            {message.attachment.type === "img" ? (
                              <img
                                src={message.attachment.url}
                                alt={message.attachment.filename || "Image"}
                                className="rounded-lg max-w-full max-h-64 object-cover"
                              />
                            ) : message.attachment.type === "video" ? (
                              <video
                                src={message.attachment.url}
                                controls
                                className="rounded-lg max-w-full max-h-64"
                              />
                            ) : (
                              <a
                                href={message.attachment.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-2 p-2 bg-background/10 rounded-lg"
                              >
                                <File className="h-5 w-5" />
                                <span className="text-sm truncate">
                                  {message.attachment.filename || "File"}
                                </span>
                              </a>
                            )}
                          </div>
                        )}
                        {message.messageContent && (
                          <p className="text-sm whitespace-pre-wrap break-words">
                            {message.messageContent}
                          </p>
                        )}
                        {isOwn && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button className="absolute -right-8 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-muted">
                                <MoreVertical className="h-4 w-4 text-muted-foreground" />
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={() => deleteMessage(message._id)}
                              >
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </div>
                      <div
                        className={`flex items-center gap-1 mt-1 ${
                          isOwn ? "justify-end" : ""
                        }`}
                      >
                        <span className="text-[10px] text-muted-foreground">
                          {formatMessageDate(message.createdAt || "")}
                        </span>
                        {isOwn && (
                          <span className="text-muted-foreground">
                            {message.readBy && message.readBy.length > 1 ? (
                              <CheckCheck className="h-3 w-3 text-primary" />
                            ) : (
                              <Check className="h-3 w-3" />
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
            {chatTypingUsers.length > 0 && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <div className="flex gap-1">
                  <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                  <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
                <span>
                  {chatTypingUsers.map((t) => t.username).join(", ")} is typing...
                </span>
              </div>
            )}
          </div>
        )}
      </ScrollArea>

      <div className="p-4 border-t bg-background/95 backdrop-blur">
        {selectedFile && (
          <div className="flex items-center gap-2 mb-3 p-2 bg-muted rounded-lg">
            {selectedFile.type.startsWith("image/") ? (
              <Image className="h-5 w-5 text-muted-foreground" />
            ) : (
              <File className="h-5 w-5 text-muted-foreground" />
            )}
            <span className="text-sm flex-1 truncate">{selectedFile.name}</span>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => setSelectedFile(null)}
              data-testid="button-remove-file"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        )}
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={handleFileSelect}
            accept="image/*,video/*,.pdf,.doc,.docx,.txt"
            data-testid="input-file-upload"
          />
          <Button
            variant="ghost"
            size="icon"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            data-testid="button-attach-file"
          >
            <Paperclip className="h-5 w-5" />
          </Button>
          <Input
            placeholder="Type a message..."
            value={messageInput}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            disabled={isSending || isUploading}
            className="flex-1 h-12"
            data-testid="input-message"
          />
          <Button
            size="icon"
            onClick={sendMessage}
            disabled={(!messageInput.trim() && !selectedFile) || isSending || isUploading}
            data-testid="button-send-message"
          >
            {isSending || isUploading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Send className="h-5 w-5" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
