import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { apiRequest } from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Search, Users, Loader2, X } from "lucide-react";
import type { Chat, User } from "@shared/schema";

interface NewChatDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChatCreated: (chat: Chat) => void;
}

export function NewChatDialog({ open, onOpenChange, onChatCreated }: NewChatDialogProps) {
  const { user: currentUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUsers, setSelectedUsers] = useState<User[]>([]);
  const [groupName, setGroupName] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [isGroupMode, setIsGroupMode] = useState(false);

  const { data, isLoading } = useQuery<{ success: boolean; users: User[] }>({
    queryKey: ["/api/users", searchQuery],
    queryFn: async () => {
      const res = await fetch(`/api/users${searchQuery ? `?search=${encodeURIComponent(searchQuery)}` : ""}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      return res.json();
    },
    enabled: open,
  });

  const users = data?.users || [];

  function toggleUser(user: User) {
    setSelectedUsers((prev) => {
      const exists = prev.some((u) => u._id === user._id);
      if (exists) {
        return prev.filter((u) => u._id !== user._id);
      }
      return [...prev, user];
    });
  }

  function isSelected(userId: string): boolean {
    return selectedUsers.some((u) => u._id === userId);
  }

  async function createChat() {
    if (selectedUsers.length === 0) return;

    setIsCreating(true);
    try {
      const isGroup = isGroupMode && selectedUsers.length > 1;
      
      const response = await apiRequest<{ success: boolean; chat: Chat }>(
        "POST",
        "/chats",
        {
          members: selectedUsers.map((u) => u._id),
          isGroup,
          name: isGroup ? groupName || `Group with ${selectedUsers.length + 1} members` : undefined,
        }
      );

      if (response.success) {
        queryClient.invalidateQueries({ queryKey: ["/api/chats"] });
        onChatCreated(response.chat);
        resetDialog();
      }
    } catch (error: any) {
      toast({
        title: "Failed to create chat",
        description: error.message || "Could not create chat",
        variant: "destructive",
      });
    } finally {
      setIsCreating(false);
    }
  }

  function resetDialog() {
    setSearchQuery("");
    setSelectedUsers([]);
    setGroupName("");
    setIsGroupMode(false);
    onOpenChange(false);
  }

  async function startDirectChat(user: User) {
    if (isGroupMode) {
      toggleUser(user);
      return;
    }

    setIsCreating(true);
    try {
      const response = await apiRequest<{ success: boolean; chat: Chat }>(
        "POST",
        "/chats",
        {
          members: [user._id],
          isGroup: false,
        }
      );

      if (response.success) {
        queryClient.invalidateQueries({ queryKey: ["/api/chats"] });
        onChatCreated(response.chat);
        resetDialog();
      }
    } catch (error: any) {
      toast({
        title: "Failed to create chat",
        description: error.message || "Could not create chat",
        variant: "destructive",
      });
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New Conversation</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Button
              variant={isGroupMode ? "default" : "outline"}
              size="sm"
              onClick={() => setIsGroupMode(!isGroupMode)}
              data-testid="button-toggle-group"
            >
              <Users className="h-4 w-4 mr-2" />
              {isGroupMode ? "Creating Group" : "Create Group"}
            </Button>
          </div>

          {isGroupMode && selectedUsers.length > 0 && (
            <div className="space-y-2">
              <Input
                placeholder="Group name (optional)"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                data-testid="input-group-name"
              />
              <div className="flex flex-wrap gap-2">
                {selectedUsers.map((user) => (
                  <Badge
                    key={user._id}
                    variant="secondary"
                    className="flex items-center gap-1"
                  >
                    {user.username}
                    <button
                      onClick={() => toggleUser(user)}
                      className="ml-1 hover:text-destructive"
                      data-testid={`button-remove-user-${user._id}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search users..."
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              data-testid="input-search-users"
            />
          </div>

          <ScrollArea className="h-64">
            {isLoading ? (
              <div className="space-y-2">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="flex items-center gap-3 p-2">
                    <div className="h-10 w-10 rounded-full bg-muted animate-pulse" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-24 bg-muted animate-pulse rounded" />
                      <div className="h-3 w-32 bg-muted animate-pulse rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : users.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                {searchQuery ? "No users found" : "Search for users to start chatting"}
              </div>
            ) : (
              <div className="space-y-1">
                {users.map((user) => (
                  <button
                    key={user._id}
                    onClick={() => startDirectChat(user)}
                    className={`w-full flex items-center gap-3 p-2 rounded-lg transition-colors hover-elevate ${
                      isSelected(user._id) ? "bg-accent" : ""
                    }`}
                    disabled={isCreating}
                    data-testid={`user-item-${user._id}`}
                  >
                    {isGroupMode && (
                      <Checkbox
                        checked={isSelected(user._id)}
                        onCheckedChange={() => toggleUser(user)}
                        className="mr-1"
                      />
                    )}
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={user.avatar} />
                      <AvatarFallback>
                        {user.username?.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 text-left">
                      <p className="font-medium">{user.username}</p>
                      <p className="text-sm text-muted-foreground">{user.email}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </ScrollArea>

          {isGroupMode && selectedUsers.length > 0 && (
            <Button
              className="w-full"
              onClick={createChat}
              disabled={isCreating || selectedUsers.length === 0}
              data-testid="button-create-group"
            >
              {isCreating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                `Create Group (${selectedUsers.length} members)`
              )}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
