import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Plus, MessageCircle, Users } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import type { Chat } from "@shared/schema";

interface ChatListProps {
  selectedChatId: string | null;
  onSelectChat: (chat: Chat) => void;
  onNewChat: () => void;
}

export function ChatList({ selectedChatId, onSelectChat, onNewChat }: ChatListProps) {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");

  const { data, isLoading } = useQuery<{ success: boolean; chats: Chat[] }>({
    queryKey: ["/api/chats"],
  });

  const chats = data?.chats || [];

  const filteredChats = chats.filter((chat) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();

    if (chat.isGroup && chat.name) {
      return chat.name.toLowerCase().includes(query);
    }

    const otherMember = chat.members.find((m: any) => m._id !== user?._id);
    return otherMember?.username?.toLowerCase().includes(query);
  });

  function getChatName(chat: Chat): string {
    if (chat.isGroup && chat.name) return chat.name;
    const otherMember = chat.members.find((m: any) => m._id !== user?._id);
    return otherMember?.username || "Unknown";
  }

  function getChatAvatar(chat: Chat): string | undefined {
    if (chat.isGroup) return undefined;
    const otherMember = chat.members.find((m: any) => m._id !== user?._id);
    return otherMember?.avatar;
  }

  function getChatInitials(chat: Chat): string {
    const name = getChatName(chat);
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  }

  function getLastMessagePreview(chat: Chat): string {
    if (!chat.lastMessage) return "No messages yet";
    const msg = chat.lastMessage as any;
    if (msg.attachment) {
      const type = msg.attachment.type;
      if (type === "img") return "Sent an image";
      if (type === "video") return "Sent a video";
      return "Sent a file";
    }
    return msg.messageContent || "No messages yet";
  }

  function getLastMessageTime(chat: Chat): string {
    if (!chat.lastMessage) return "";
    const msg = chat.lastMessage as any;
    if (!msg.createdAt) return "";
    try {
      return formatDistanceToNow(new Date(msg.createdAt), { addSuffix: false });
    } catch {
      return "";
    }
  }

  function isOnline(chat: Chat): boolean {
    if (chat.isGroup) return false;
    const otherMember = chat.members.find((m: any) => m._id !== user?._id) as any;
    if (!otherMember?.lastSeen) return false;
    const lastSeen = new Date(otherMember.lastSeen);
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    return lastSeen > fiveMinutesAgo;
  }

  return (
    <div className="flex flex-col h-full bg-sidebar">
      <div className="p-4 border-b border-sidebar-border">
        <div className="flex items-center gap-2 mb-4">
          <h2 className="text-lg font-semibold flex-1">Chats</h2>
          <Button size="icon" variant="ghost" onClick={onNewChat} data-testid="button-new-chat">
            <Plus className="h-5 w-5" />
          </Button>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search chats..."
            className="pl-9 h-10 bg-sidebar-accent border-0"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            data-testid="input-search-chats"
          />
        </div>
      </div>

      <ScrollArea className="flex-1">
        {isLoading ? (
          <div className="p-4 space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center gap-3 p-3">
                <Skeleton className="h-12 w-12 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-48" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredChats.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <MessageCircle className="h-8 w-8 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground text-sm">
              {searchQuery ? "No chats found" : "No conversations yet"}
            </p>
            {!searchQuery && (
              <Button variant="ghost" className="mt-2" onClick={onNewChat} data-testid="button-start-chat">
                Start a new chat
              </Button>
            )}
          </div>
        ) : (
          <div className="p-2">
            {filteredChats.map((chat) => (
              <button
                key={chat._id}
                onClick={() => onSelectChat(chat)}
                className={`w-full flex items-center gap-3 p-3 rounded-lg transition-colors hover-elevate ${
                  selectedChatId === chat._id
                    ? "bg-sidebar-accent"
                    : ""
                }`}
                data-testid={`chat-item-${chat._id}`}
              >
                <div className="relative">
                  <Avatar className="h-12 w-12">
                    <AvatarImage src={getChatAvatar(chat)} />
                    <AvatarFallback className={chat.isGroup ? "bg-primary text-primary-foreground" : "bg-muted"}>
                      {chat.isGroup ? <Users className="h-5 w-5" /> : getChatInitials(chat)}
                    </AvatarFallback>
                  </Avatar>
                  {isOnline(chat) && (
                    <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-status-online border-2 border-sidebar" />
                  )}
                </div>
                <div className="flex-1 min-w-0 text-left">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium truncate">{getChatName(chat)}</span>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {getLastMessageTime(chat)}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground truncate">
                    {getLastMessagePreview(chat)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
