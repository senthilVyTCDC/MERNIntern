import { useState, useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { apiRequest } from "@/lib/api";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { X, ChevronLeft, ChevronRight, Trash2, Eye } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import type { Flare, User } from "@shared/schema";

interface FlareGroup {
  user: User;
  flares: Flare[];
  hasUnviewed: boolean;
}

interface FlareViewerProps {
  group: FlareGroup;
  allGroups: FlareGroup[];
  onClose: () => void;
  onNextGroup: () => void;
  onPrevGroup: () => void;
}

const FLARE_DURATION = 5000;

export function FlareViewer({
  group,
  allGroups,
  onClose,
  onNextGroup,
  onPrevGroup,
}: FlareViewerProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const progressRef = useRef<NodeJS.Timeout | null>(null);

  const currentFlare = group.flares[currentIndex];
  const isOwnFlare = group.user._id === user?._id;
  const groupIndex = allGroups.findIndex((g) => g.user._id === group.user._id);
  const hasPrevGroup = groupIndex > 0;
  const hasNextGroup = groupIndex < allGroups.length - 1;

  useEffect(() => {
    if (!currentFlare) return;

    const viewedByUser = currentFlare.viewedBy?.some(
      (id) => id === user?._id || id.toString() === user?._id
    );

    if (!viewedByUser && !isOwnFlare) {
      apiRequest("POST", `/flares/${currentFlare._id}/view`).catch(console.error);
    }
  }, [currentFlare, user?._id, isOwnFlare]);

  useEffect(() => {
    if (isPaused) {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (progressRef.current) clearInterval(progressRef.current);
      return;
    }

    setProgress(0);
    const startTime = Date.now();

    progressRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const newProgress = (elapsed / FLARE_DURATION) * 100;
      setProgress(Math.min(newProgress, 100));
    }, 50);

    timerRef.current = setTimeout(() => {
      if (currentIndex < group.flares.length - 1) {
        setCurrentIndex(currentIndex + 1);
      } else if (hasNextGroup) {
        queryClient.invalidateQueries({ queryKey: ["/api/flares"] });
        onNextGroup();
      } else {
        queryClient.invalidateQueries({ queryKey: ["/api/flares"] });
        onClose();
      }
    }, FLARE_DURATION);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (progressRef.current) clearInterval(progressRef.current);
    };
  }, [currentIndex, isPaused, group.flares.length, hasNextGroup, onNextGroup, onClose, queryClient]);

  function handlePrev() {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    } else if (hasPrevGroup) {
      onPrevGroup();
    }
  }

  function handleNext() {
    if (currentIndex < group.flares.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else if (hasNextGroup) {
      queryClient.invalidateQueries({ queryKey: ["/api/flares"] });
      onNextGroup();
    } else {
      queryClient.invalidateQueries({ queryKey: ["/api/flares"] });
      onClose();
    }
  }

  async function handleDelete() {
    try {
      await apiRequest("DELETE", `/flares/${currentFlare._id}`);
      queryClient.invalidateQueries({ queryKey: ["/api/flares"] });
      
      if (group.flares.length === 1) {
        onClose();
      } else if (currentIndex >= group.flares.length - 1) {
        setCurrentIndex(currentIndex - 1);
      }
    } catch (error) {
      console.error("Failed to delete flare:", error);
    }
  }

  if (!currentFlare) return null;

  const viewCount = currentFlare.viewedBy?.length || 0;

  return (
    <div className="fixed inset-0 z-50 bg-black flex items-center justify-center">
      <div
        className="relative w-full h-full max-w-md mx-auto flex flex-col"
        onMouseDown={() => setIsPaused(true)}
        onMouseUp={() => setIsPaused(false)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
      >
        <div className="absolute top-0 left-0 right-0 z-20 p-2">
          <div className="flex gap-1 mb-2">
            {group.flares.map((_, i) => (
              <div key={i} className="flex-1 h-1 bg-white/30 rounded-full overflow-hidden">
                {i === currentIndex ? (
                  <div
                    className="h-full bg-white transition-all"
                    style={{ width: `${progress}%` }}
                  />
                ) : i < currentIndex ? (
                  <div className="h-full bg-white w-full" />
                ) : null}
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Avatar className="h-8 w-8 border border-white/50">
                <AvatarImage src={group.user.avatar} />
                <AvatarFallback className="text-xs">
                  {group.user.username?.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-white text-sm font-medium">
                  {group.user.username}
                </p>
                <p className="text-white/60 text-xs">
                  {formatDistanceToNow(new Date(currentFlare.createdAt || ""), {
                    addSuffix: true,
                  })}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {isOwnFlare && (
                <>
                  <div className="flex items-center gap-1 text-white/80 text-sm">
                    <Eye className="h-4 w-4" />
                    <span>{viewCount}</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-white hover:bg-white/20"
                    onClick={handleDelete}
                  >
                    <Trash2 className="h-5 w-5" />
                  </Button>
                </>
              )}
              <Button
                variant="ghost"
                size="icon"
                className="text-white hover:bg-white/20"
                onClick={onClose}
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center">
          {currentFlare.mediaType === "text" ? (
            <div
              className="w-full h-full flex items-center justify-center p-8"
              style={{ backgroundColor: currentFlare.backgroundColor }}
            >
              <p
                className="text-2xl font-semibold text-center break-words max-w-full"
                style={{ color: currentFlare.textColor }}
              >
                {currentFlare.content}
              </p>
            </div>
          ) : currentFlare.mediaType === "image" ? (
            <img
              src={currentFlare.mediaUrl}
              alt="Flare"
              className="max-w-full max-h-full object-contain"
            />
          ) : currentFlare.mediaType === "video" ? (
            <video
              src={currentFlare.mediaUrl}
              className="max-w-full max-h-full object-contain"
              autoPlay
              muted
              loop
            />
          ) : null}
        </div>

        <button
          className="absolute left-0 top-16 bottom-0 w-1/3 z-10"
          onClick={handlePrev}
        />
        <button
          className="absolute right-0 top-16 bottom-0 w-1/3 z-10"
          onClick={handleNext}
        />

        {(hasPrevGroup || currentIndex > 0) && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute left-2 top-1/2 -translate-y-1/2 text-white hover:bg-white/20 z-20"
            onClick={handlePrev}
          >
            <ChevronLeft className="h-8 w-8" />
          </Button>
        )}

        {(hasNextGroup || currentIndex < group.flares.length - 1) && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-2 top-1/2 -translate-y-1/2 text-white hover:bg-white/20 z-20"
            onClick={handleNext}
          >
            <ChevronRight className="h-8 w-8" />
          </Button>
        )}
      </div>
    </div>
  );
}
