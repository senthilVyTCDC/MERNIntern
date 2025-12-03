import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus } from "lucide-react";
import type { Flare, User } from "@shared/schema";

interface FlareGroup {
  user: User;
  flares: Flare[];
  hasUnviewed: boolean;
}

interface FlareBarProps {
  onCreateFlare: () => void;
  onViewFlares: (group: FlareGroup) => void;
}

export function FlareBar({ onCreateFlare, onViewFlares }: FlareBarProps) {
  const { user } = useAuth();

  const { data, isLoading } = useQuery<{ success: boolean; flareGroups: FlareGroup[] }>({
    queryKey: ["/api/flares"],
    refetchInterval: 30000,
  });

  const flareGroups = data?.flareGroups || [];
  const myFlares = flareGroups.find((g) => g.user._id === user?._id);
  const otherFlares = flareGroups.filter((g) => g.user._id !== user?._id);

  if (isLoading) {
    return (
      <div className="flex gap-3 p-3 border-b">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            <Skeleton className="h-16 w-16 rounded-full" />
            <Skeleton className="h-3 w-12" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <ScrollArea className="w-full border-b">
      <div className="flex gap-3 p-3">
        <button
          onClick={myFlares ? () => onViewFlares(myFlares) : onCreateFlare}
          className="flex flex-col items-center gap-1 min-w-[72px] group"
        >
          <div className="relative">
            <div
              className={`p-[2px] rounded-full ${
                myFlares && myFlares.hasUnviewed
                  ? "bg-gradient-to-tr from-amber-500 to-pink-500"
                  : myFlares
                  ? "bg-muted"
                  : "bg-transparent"
              }`}
            >
              <Avatar className="h-16 w-16 border-2 border-background">
                <AvatarImage src={user?.avatar} />
                <AvatarFallback className="bg-muted text-lg">
                  {user?.username?.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </div>
            {!myFlares && (
              <div className="absolute bottom-0 right-0 h-6 w-6 rounded-full bg-primary flex items-center justify-center border-2 border-background">
                <Plus className="h-4 w-4 text-primary-foreground" />
              </div>
            )}
          </div>
          <span className="text-xs text-muted-foreground truncate max-w-[72px]">
            {myFlares ? "Your Flare" : "Add Flare"}
          </span>
        </button>

        {otherFlares.map((group) => (
          <button
            key={group.user._id}
            onClick={() => onViewFlares(group)}
            className="flex flex-col items-center gap-1 min-w-[72px] group"
          >
            <div
              className={`p-[2px] rounded-full ${
                group.hasUnviewed
                  ? "bg-gradient-to-tr from-amber-500 to-pink-500"
                  : "bg-muted"
              }`}
            >
              <Avatar className="h-16 w-16 border-2 border-background">
                <AvatarImage src={group.user.avatar} />
                <AvatarFallback className="bg-muted text-lg">
                  {group.user.username?.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </div>
            <span className="text-xs text-muted-foreground truncate max-w-[72px]">
              {group.user.username}
            </span>
          </button>
        ))}
      </div>
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  );
}
