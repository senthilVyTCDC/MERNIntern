import { useState, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { apiRequest, uploadFile } from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Image, Type, Loader2, X } from "lucide-react";

interface CreateFlareDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const BACKGROUND_COLORS = [
  "#6366f1",
  "#ec4899",
  "#f59e0b",
  "#10b981",
  "#3b82f6",
  "#8b5cf6",
  "#ef4444",
  "#14b8a6",
  "#f97316",
  "#06b6d4",
];

export function CreateFlareDialog({ open, onOpenChange }: CreateFlareDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<"text" | "media">("text");
  const [content, setContent] = useState("");
  const [backgroundColor, setBackgroundColor] = useState(BACKGROUND_COLORS[0]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function resetForm() {
    setMode("text");
    setContent("");
    setBackgroundColor(BACKGROUND_COLORS[0]);
    setSelectedFile(null);
    setPreviewUrl(null);
  }

  function handleClose() {
    resetForm();
    onOpenChange(false);
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 20 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Maximum file size is 20MB",
        variant: "destructive",
      });
      return;
    }

    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
      toast({
        title: "Invalid file type",
        description: "Please select an image or video",
        variant: "destructive",
      });
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setMode("media");
  }

  async function handleSubmit() {
    if (mode === "text" && !content.trim()) {
      toast({
        title: "Empty content",
        description: "Please write something for your Flare",
        variant: "destructive",
      });
      return;
    }

    if (mode === "media" && !selectedFile) {
      toast({
        title: "No file selected",
        description: "Please select an image or video",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      if (mode === "text") {
        await apiRequest("POST", "/flares", {
          content: content.trim(),
          mediaType: "text",
          backgroundColor,
          textColor: "#ffffff",
        });
      } else if (selectedFile) {
        const formData = new FormData();
        formData.append("media", selectedFile);
        formData.append("content", content.trim());
        formData.append("backgroundColor", backgroundColor);
        formData.append("textColor", "#ffffff");
        await uploadFile("/flares/upload", formData);
      }

      queryClient.invalidateQueries({ queryKey: ["/api/flares"] });
      toast({ title: "Flare created!" });
      handleClose();
    } catch (error: any) {
      toast({
        title: "Failed to create Flare",
        description: error.message || "Something went wrong",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create Flare</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex gap-2">
            <Button
              variant={mode === "text" ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setMode("text");
                setSelectedFile(null);
                setPreviewUrl(null);
              }}
            >
              <Type className="h-4 w-4 mr-2" />
              Text
            </Button>
            <Button
              variant={mode === "media" ? "default" : "outline"}
              size="sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Image className="h-4 w-4 mr-2" />
              Photo/Video
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept="image/*,video/*"
              onChange={handleFileSelect}
            />
          </div>

          {mode === "text" ? (
            <>
              <div
                className="relative rounded-lg overflow-hidden h-64 flex items-center justify-center p-6"
                style={{ backgroundColor }}
              >
                <Textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="What's on your mind?"
                  className="bg-transparent border-0 text-white text-xl text-center resize-none focus-visible:ring-0 placeholder:text-white/50"
                  maxLength={500}
                />
              </div>

              <div className="flex gap-2 flex-wrap">
                {BACKGROUND_COLORS.map((color) => (
                  <button
                    key={color}
                    className={`h-8 w-8 rounded-full transition-transform ${
                      backgroundColor === color
                        ? "ring-2 ring-offset-2 ring-primary scale-110"
                        : ""
                    }`}
                    style={{ backgroundColor: color }}
                    onClick={() => setBackgroundColor(color)}
                  />
                ))}
              </div>
            </>
          ) : (
            <div className="relative rounded-lg overflow-hidden h-64 bg-muted flex items-center justify-center">
              {previewUrl ? (
                <>
                  {selectedFile?.type.startsWith("image/") ? (
                    <img
                      src={previewUrl}
                      alt="Preview"
                      className="max-w-full max-h-full object-contain"
                    />
                  ) : (
                    <video
                      src={previewUrl}
                      className="max-w-full max-h-full object-contain"
                      controls
                    />
                  )}
                  <Button
                    variant="destructive"
                    size="icon"
                    className="absolute top-2 right-2"
                    onClick={() => {
                      setSelectedFile(null);
                      setPreviewUrl(null);
                      setMode("text");
                    }}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </>
              ) : (
                <p className="text-muted-foreground">
                  Select a photo or video
                </p>
              )}
            </div>
          )}

          {mode === "media" && previewUrl && (
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Add a caption (optional)"
              className="resize-none"
              maxLength={500}
            />
          )}

          <Button
            onClick={handleSubmit}
            disabled={isSubmitting || (mode === "text" && !content.trim()) || (mode === "media" && !selectedFile)}
            className="w-full"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Posting...
              </>
            ) : (
              "Post Flare"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
