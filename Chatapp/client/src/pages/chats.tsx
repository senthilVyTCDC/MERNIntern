import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { ChatList } from "@/components/chat-list";
import { ChatWindow } from "@/components/chat-window";
import { NewChatDialog } from "@/components/new-chat-dialog";
import { FlareBar } from "@/components/flare-bar";
import { FlareViewer } from "@/components/flare-viewer";
import { CreateFlareDialog } from "@/components/create-flare-dialog";
import { ThemeToggle } from "@/components/theme-toggle";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { MessageCircle, User, Flame } from "lucide-react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import type { Chat, Flare, User as UserType } from "@shared/schema";

interface FlareGroup {
  user: UserType;
  flares: Flare[];
  hasUnviewed: boolean;
}

export default function Chats() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [showNewChat, setShowNewChat] = useState(false);
  const [isMobileView, setIsMobileView] = useState(false);
  const [showCreateFlare, setShowCreateFlare] = useState(false);
  const [viewingFlareGroup, setViewingFlareGroup] = useState<FlareGroup | null>(null);

  const { data: flaresData } = useQuery<{ success: boolean; flareGroups: FlareGroup[] }>({
    queryKey: ["/api/flares"],
    refetchInterval: 30000,
    enabled: isAuthenticated,
  });

  const flareGroups = flaresData?.flareGroups || [];

  useEffect(() => {
    const checkMobile = () => {
      setIsMobileView(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      setLocation("/login");
    }
  }, [isAuthenticated, isLoading, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const initials = user?.username
    ?.split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "U";

  function handleSelectChat(chat: Chat) {
    setSelectedChat(chat);
  }

  function handleBack() {
    setSelectedChat(null);
  }

  function handleChatCreated(chat: Chat) {
    setSelectedChat(chat);
    setShowNewChat(false);
  }

  function handleViewFlares(group: FlareGroup) {
    setViewingFlareGroup(group);
  }

  function handleNextFlareGroup() {
    if (!viewingFlareGroup) return;
    const currentIndex = flareGroups.findIndex(
      (g) => g.user._id === viewingFlareGroup.user._id
    );
    if (currentIndex < flareGroups.length - 1) {
      setViewingFlareGroup(flareGroups[currentIndex + 1]);
    } else {
      setViewingFlareGroup(null);
    }
  }

  function handlePrevFlareGroup() {
    if (!viewingFlareGroup) return;
    const currentIndex = flareGroups.findIndex(
      (g) => g.user._id === viewingFlareGroup.user._id
    );
    if (currentIndex > 0) {
      setViewingFlareGroup(flareGroups[currentIndex - 1]);
    }
  }

  const showChatList = !isMobileView || !selectedChat;
  const showChatWindow = !isMobileView || selectedChat;

  return (
    <div className="h-screen flex flex-col bg-background">
      <header className="flex items-center justify-between px-4 h-14 border-b bg-sidebar shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <MessageCircle className="w-4 h-4 text-primary-foreground" />
          </div>
          <span className="font-semibold hidden sm:inline">ChatApp</span>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/profile">
            <Button variant="ghost" size="icon" data-testid="button-profile">
              <Avatar className="h-8 w-8">
                <AvatarImage src={user?.avatar} />
                <AvatarFallback className="text-xs bg-primary text-primary-foreground">
                  {initials}
                </AvatarFallback>
              </Avatar>
            </Button>
          </Link>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {showChatList && (
          <div
            className={`${
              isMobileView ? "w-full" : "w-80 border-r"
            } shrink-0 overflow-hidden flex flex-col`}
          >
            <FlareBar
              onCreateFlare={() => setShowCreateFlare(true)}
              onViewFlares={handleViewFlares}
            />
            <div className="flex-1 overflow-hidden">
              <ChatList
                selectedChatId={selectedChat?._id || null}
                onSelectChat={handleSelectChat}
                onNewChat={() => setShowNewChat(true)}
              />
            </div>
          </div>
        )}

        {showChatWindow && (
          <div className="flex-1 overflow-hidden">
            {selectedChat ? (
              <ChatWindow chat={selectedChat} onBack={handleBack} />
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 bg-muted/30">
                <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-6">
                  <MessageCircle className="w-10 h-10 text-muted-foreground" />
                </div>
                <h2 className="text-xl font-semibold mb-2">Welcome to ChatApp</h2>
                <p className="text-muted-foreground max-w-sm mb-6">
                  Select a conversation from the list or start a new chat to begin
                  messaging.
                </p>
                <Button onClick={() => setShowNewChat(true)} data-testid="button-start-conversation">
                  Start a conversation
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      <NewChatDialog
        open={showNewChat}
        onOpenChange={setShowNewChat}
        onChatCreated={handleChatCreated}
      />

      <CreateFlareDialog
        open={showCreateFlare}
        onOpenChange={setShowCreateFlare}
      />

      {viewingFlareGroup && (
        <FlareViewer
          group={viewingFlareGroup}
          allGroups={flareGroups}
          onClose={() => setViewingFlareGroup(null)}
          onNextGroup={handleNextFlareGroup}
          onPrevGroup={handlePrevFlareGroup}
        />
      )}
    </div>
  );
}
