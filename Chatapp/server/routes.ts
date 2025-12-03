import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import bcrypt from "bcryptjs";
import path from "path";
import express from "express";
import { User, Chat, Message, Flare } from "./models";
import { authMiddleware, generateToken, AuthRequest } from "./middleware/auth";
import { upload, getFileType } from "./upload";
import { initializeSocket } from "./socket";
import {
  insertUserSchema,
  loginSchema,
  updateProfileSchema,
  createChatSchema,
  sendMessageSchema,
  createFlareSchema,
} from "@shared/schema";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  const uploadsPath = path.join(process.cwd(), "server", "uploads");
  app.use("/uploads", express.static(uploadsPath));

  initializeSocket(httpServer);

  app.post("/api/auth/register", async (req: Request, res: Response) => {
    try {
      const validation = insertUserSchema.safeParse(req.body);
      if (!validation.success) {
        res.status(400).json({
          success: false,
          message: validation.error.errors[0].message,
        });
        return;
      }

      const { username, email, password } = validation.data;

      const existingUser = await User.findOne({
        $or: [{ email }, { username }],
      });

      if (existingUser) {
        res.status(400).json({
          success: false,
          message:
            existingUser.email === email
              ? "Email already registered"
              : "Username already taken",
        });
        return;
      }

      const hashedPassword = await bcrypt.hash(password, 12);

      const user = await User.create({
        username,
        email,
        password: hashedPassword,
      });

      const token = generateToken(user._id.toString());

      res.status(201).json({
        success: true,
        token,
        user: {
          _id: user._id,
          username: user.username,
          email: user.email,
          avatar: user.avatar,
          bio: user.bio,
        },
      });
    } catch (error) {
      console.error("Register error:", error);
      res.status(500).json({ success: false, message: "Server error" });
    }
  });

  app.post("/api/auth/login", async (req: Request, res: Response) => {
    try {
      const validation = loginSchema.safeParse(req.body);
      if (!validation.success) {
        res.status(400).json({
          success: false,
          message: validation.error.errors[0].message,
        });
        return;
      }

      const { email, password } = validation.data;

      const user = await User.findOne({ email });
      if (!user) {
        res.status(401).json({
          success: false,
          message: "Invalid email or password",
        });
        return;
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        res.status(401).json({
          success: false,
          message: "Invalid email or password",
        });
        return;
      }

      await User.findByIdAndUpdate(user._id, { lastSeen: new Date() });

      const token = generateToken(user._id.toString());

      res.json({
        success: true,
        token,
        user: {
          _id: user._id,
          username: user.username,
          email: user.email,
          avatar: user.avatar,
          bio: user.bio,
        },
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ success: false, message: "Server error" });
    }
  });

  app.get(
    "/api/profile",
    authMiddleware,
    async (req: AuthRequest, res: Response) => {
      try {
        const user = await User.findById(req.user?._id).select("-password");
        if (!user) {
          res.status(404).json({ success: false, message: "User not found" });
          return;
        }
        res.json({ success: true, user });
      } catch (error) {
        console.error("Get profile error:", error);
        res.status(500).json({ success: false, message: "Server error" });
      }
    }
  );

  app.put(
    "/api/profile",
    authMiddleware,
    async (req: AuthRequest, res: Response) => {
      try {
        const validation = updateProfileSchema.safeParse(req.body);
        if (!validation.success) {
          res.status(400).json({
            success: false,
            message: validation.error.errors[0].message,
          });
          return;
        }

        const updates = validation.data;

        if (updates.email) {
          const existing = await User.findOne({
            email: updates.email,
            _id: { $ne: req.user?._id },
          });
          if (existing) {
            res.status(400).json({
              success: false,
              message: "Email already in use",
            });
            return;
          }
        }

        if (updates.username) {
          const existing = await User.findOne({
            username: updates.username,
            _id: { $ne: req.user?._id },
          });
          if (existing) {
            res.status(400).json({
              success: false,
              message: "Username already in use",
            });
            return;
          }
        }

        const user = await User.findByIdAndUpdate(
          req.user?._id,
          { $set: updates },
          { new: true }
        ).select("-password");

        res.json({ success: true, user });
      } catch (error) {
        console.error("Update profile error:", error);
        res.status(500).json({ success: false, message: "Server error" });
      }
    }
  );

  app.post(
    "/api/profile/avatar",
    authMiddleware,
    upload.single("avatar"),
    async (req: AuthRequest, res: Response) => {
      try {
        if (!req.file) {
          res.status(400).json({ success: false, message: "No file uploaded" });
          return;
        }

        const avatarUrl = `/uploads/${req.file.filename}`;

        const user = await User.findByIdAndUpdate(
          req.user?._id,
          { avatar: avatarUrl },
          { new: true }
        ).select("-password");

        res.json({ success: true, user });
      } catch (error) {
        console.error("Avatar upload error:", error);
        res.status(500).json({ success: false, message: "Server error" });
      }
    }
  );

  app.get(
    "/api/users",
    authMiddleware,
    async (req: AuthRequest, res: Response) => {
      try {
        const search = req.query.search as string;
        let query: any = { _id: { $ne: req.user?._id } };

        if (search) {
          query.$or = [
            { username: { $regex: search, $options: "i" } },
            { email: { $regex: search, $options: "i" } },
          ];
        }

        const users = await User.find(query)
          .select("-password")
          .limit(20)
          .lean();

        res.json({ success: true, users });
      } catch (error) {
        console.error("Get users error:", error);
        res.status(500).json({ success: false, message: "Server error" });
      }
    }
  );

  app.post(
    "/api/chats",
    authMiddleware,
    async (req: AuthRequest, res: Response) => {
      try {
        const validation = createChatSchema.safeParse(req.body);
        if (!validation.success) {
          res.status(400).json({
            success: false,
            message: validation.error.errors[0].message,
          });
          return;
        }

        const { members, name, isGroup } = validation.data;

        const allMembers = [...new Set([req.user?._id, ...members])];

        if (!isGroup && allMembers.length === 2) {
          const existingChat = await Chat.findOne({
            isGroup: false,
            members: { $all: allMembers, $size: 2 },
          });

          if (existingChat) {
            const populatedChat = await Chat.findById(existingChat._id)
              .populate("members", "username avatar email lastSeen")
              .populate({
                path: "lastMessage",
                populate: { path: "user", select: "username avatar" },
              })
              .lean();

            res.json({ success: true, chat: populatedChat });
            return;
          }
        }

        const chat = await Chat.create({
          isGroup: isGroup || allMembers.length > 2,
          name: isGroup ? name : undefined,
          members: allMembers,
        });

        const populatedChat = await Chat.findById(chat._id)
          .populate("members", "username avatar email lastSeen")
          .lean();

        res.status(201).json({ success: true, chat: populatedChat });
      } catch (error) {
        console.error("Create chat error:", error);
        res.status(500).json({ success: false, message: "Server error" });
      }
    }
  );

  app.get(
    "/api/chats",
    authMiddleware,
    async (req: AuthRequest, res: Response) => {
      try {
        const chats = await Chat.find({ members: req.user?._id })
          .populate("members", "username avatar email lastSeen")
          .populate({
            path: "lastMessage",
            populate: { path: "user", select: "username avatar" },
          })
          .sort({ updatedAt: -1 })
          .lean();

        res.json({ success: true, chats });
      } catch (error) {
        console.error("Get chats error:", error);
        res.status(500).json({ success: false, message: "Server error" });
      }
    }
  );

  app.post(
    "/api/messages",
    authMiddleware,
    async (req: AuthRequest, res: Response) => {
      try {
        const validation = sendMessageSchema.safeParse(req.body);
        if (!validation.success) {
          res.status(400).json({
            success: false,
            message: validation.error.errors[0].message,
          });
          return;
        }

        const { chatId, messageContent } = validation.data;

        const chat = await Chat.findOne({
          _id: chatId,
          members: req.user?._id,
        });

        if (!chat) {
          res.status(404).json({
            success: false,
            message: "Chat not found or access denied",
          });
          return;
        }

        const message = await Message.create({
          user: req.user?._id,
          chatId,
          messageContent,
          readBy: [req.user?._id],
        });

        await Chat.findByIdAndUpdate(chatId, {
          lastMessage: message._id,
        });

        const populatedMessage = await Message.findById(message._id)
          .populate("user", "username avatar")
          .lean();

        res.status(201).json({ success: true, message: populatedMessage });
      } catch (error) {
        console.error("Send message error:", error);
        res.status(500).json({ success: false, message: "Server error" });
      }
    }
  );

  app.post(
    "/api/messages/upload",
    authMiddleware,
    upload.single("file"),
    async (req: AuthRequest, res: Response) => {
      try {
        if (!req.file) {
          res.status(400).json({ success: false, message: "No file uploaded" });
          return;
        }

        const { chatId } = req.body;
        if (!chatId) {
          res.status(400).json({ success: false, message: "Chat ID required" });
          return;
        }

        const chat = await Chat.findOne({
          _id: chatId,
          members: req.user?._id,
        });

        if (!chat) {
          res.status(404).json({
            success: false,
            message: "Chat not found or access denied",
          });
          return;
        }

        const fileUrl = `/uploads/${req.file.filename}`;
        const fileType = getFileType(req.file.mimetype);

        const message = await Message.create({
          user: req.user?._id,
          chatId,
          messageContent: req.body.messageContent || "",
          attachment: {
            type: fileType,
            url: fileUrl,
            filename: req.file.originalname,
            mimeType: req.file.mimetype,
          },
          readBy: [req.user?._id],
        });

        await Chat.findByIdAndUpdate(chatId, {
          lastMessage: message._id,
        });

        const populatedMessage = await Message.findById(message._id)
          .populate("user", "username avatar")
          .lean();

        res.status(201).json({ success: true, message: populatedMessage });
      } catch (error) {
        console.error("Upload message error:", error);
        res.status(500).json({ success: false, message: "Server error" });
      }
    }
  );

  app.get(
    "/api/messages/:chatId",
    authMiddleware,
    async (req: AuthRequest, res: Response) => {
      try {
        const { chatId } = req.params;
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 50;
        const skip = (page - 1) * limit;

        const chat = await Chat.findOne({
          _id: chatId,
          members: req.user?._id,
        });

        if (!chat) {
          res.status(404).json({
            success: false,
            message: "Chat not found or access denied",
          });
          return;
        }

        const messages = await Message.find({ chatId })
          .populate("user", "username avatar")
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean();

        const total = await Message.countDocuments({ chatId });

        res.json({
          success: true,
          messages: messages.reverse(),
          pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit),
          },
        });
      } catch (error) {
        console.error("Get messages error:", error);
        res.status(500).json({ success: false, message: "Server error" });
      }
    }
  );

  app.delete(
    "/api/messages/:id",
    authMiddleware,
    async (req: AuthRequest, res: Response) => {
      try {
        const { id } = req.params;

        const message = await Message.findOne({
          _id: id,
          user: req.user?._id,
        });

        if (!message) {
          res.status(404).json({
            success: false,
            message: "Message not found or not authorized",
          });
          return;
        }

        await Message.findByIdAndDelete(id);

        res.json({ success: true, message: "Message deleted" });
      } catch (error) {
        console.error("Delete message error:", error);
        res.status(500).json({ success: false, message: "Server error" });
      }
    }
  );

  app.post(
    "/api/flares",
    authMiddleware,
    async (req: AuthRequest, res: Response) => {
      try {
        const validation = createFlareSchema.safeParse(req.body);
        if (!validation.success) {
          res.status(400).json({
            success: false,
            message: validation.error.errors[0].message,
          });
          return;
        }

        const { content, mediaType, backgroundColor, textColor } = validation.data;

        const flare = await Flare.create({
          user: req.user?._id,
          content,
          mediaType,
          backgroundColor,
          textColor,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        });

        const populatedFlare = await Flare.findById(flare._id)
          .populate("user", "username avatar")
          .lean();

        res.status(201).json({ success: true, flare: populatedFlare });
      } catch (error) {
        console.error("Create flare error:", error);
        res.status(500).json({ success: false, message: "Server error" });
      }
    }
  );

  app.post(
    "/api/flares/upload",
    authMiddleware,
    upload.single("media"),
    async (req: AuthRequest, res: Response) => {
      try {
        if (!req.file) {
          res.status(400).json({ success: false, message: "No file uploaded" });
          return;
        }

        const mediaUrl = `/uploads/${req.file.filename}`;
        const mediaType = req.file.mimetype.startsWith("image/") ? "image" : "video";

        const flare = await Flare.create({
          user: req.user?._id,
          content: req.body.content || "",
          mediaType,
          mediaUrl,
          backgroundColor: req.body.backgroundColor || "#6366f1",
          textColor: req.body.textColor || "#ffffff",
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        });

        const populatedFlare = await Flare.findById(flare._id)
          .populate("user", "username avatar")
          .lean();

        res.status(201).json({ success: true, flare: populatedFlare });
      } catch (error) {
        console.error("Upload flare error:", error);
        res.status(500).json({ success: false, message: "Server error" });
      }
    }
  );

  app.get(
    "/api/flares",
    authMiddleware,
    async (req: AuthRequest, res: Response) => {
      try {
        const userChats = await Chat.find({ members: req.user?._id }).select("members");
        const contactIds = new Set<string>();
        
        userChats.forEach((chat) => {
          chat.members.forEach((memberId) => {
            if (memberId.toString() !== req.user?._id.toString()) {
              contactIds.add(memberId.toString());
            }
          });
        });

        contactIds.add(req.user?._id.toString() as string);

        const flares = await Flare.find({
          user: { $in: Array.from(contactIds) },
          expiresAt: { $gt: new Date() },
        })
          .populate("user", "username avatar")
          .sort({ createdAt: -1 })
          .lean();

        const groupedFlares = flares.reduce((acc: any, flare: any) => {
          const odId = flare.user._id.toString();
          if (!acc[odId]) {
            acc[odId] = {
              user: flare.user,
              flares: [],
              hasUnviewed: false,
            };
          }
          acc[odId].flares.push(flare);
          const viewedByArray = flare.viewedBy || [];
          if (!viewedByArray.some((id: any) => id.toString() === req.user?._id.toString())) {
            acc[odId].hasUnviewed = true;
          }
          return acc;
        }, {});

        const sortedGroups = Object.values(groupedFlares).sort((a: any, b: any) => {
          if (a.user._id.toString() === req.user?._id.toString()) return -1;
          if (b.user._id.toString() === req.user?._id.toString()) return 1;
          if (a.hasUnviewed && !b.hasUnviewed) return -1;
          if (!a.hasUnviewed && b.hasUnviewed) return 1;
          return new Date(b.flares[0].createdAt).getTime() - new Date(a.flares[0].createdAt).getTime();
        });

        res.json({ success: true, flareGroups: sortedGroups });
      } catch (error) {
        console.error("Get flares error:", error);
        res.status(500).json({ success: false, message: "Server error" });
      }
    }
  );

  app.post(
    "/api/flares/:id/view",
    authMiddleware,
    async (req: AuthRequest, res: Response) => {
      try {
        const { id } = req.params;

        await Flare.findByIdAndUpdate(id, {
          $addToSet: { viewedBy: req.user?._id },
        });

        res.json({ success: true });
      } catch (error) {
        console.error("View flare error:", error);
        res.status(500).json({ success: false, message: "Server error" });
      }
    }
  );

  app.delete(
    "/api/flares/:id",
    authMiddleware,
    async (req: AuthRequest, res: Response) => {
      try {
        const { id } = req.params;

        const flare = await Flare.findOne({
          _id: id,
          user: req.user?._id,
        });

        if (!flare) {
          res.status(404).json({
            success: false,
            message: "Flare not found or not authorized",
          });
          return;
        }

        await Flare.findByIdAndDelete(id);

        res.json({ success: true, message: "Flare deleted" });
      } catch (error) {
        console.error("Delete flare error:", error);
        res.status(500).json({ success: false, message: "Server error" });
      }
    }
  );

  return httpServer;
}
