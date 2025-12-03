import { z } from "zod";

export const userSchema = z.object({
  _id: z.string(),
  username: z.string().min(3, "Username must be at least 3 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  avatar: z.string().optional(),
  bio: z.string().optional(),
  lastSeen: z.string().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export const insertUserSchema = userSchema.pick({
  username: true,
  email: true,
  password: true,
});

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export const updateProfileSchema = z.object({
  username: z.string().min(3).optional(),
  email: z.string().email().optional(),
  bio: z.string().optional(),
  avatar: z.string().optional(),
});

export const chatSchema = z.object({
  _id: z.string(),
  isGroup: z.boolean().default(false),
  name: z.string().optional(),
  members: z.array(z.any()),
  lastMessage: z.any().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export const createChatSchema = z.object({
  members: z.array(z.string()).min(1, "At least one member is required"),
  name: z.string().optional(),
  isGroup: z.boolean().default(false),
});

export const messageSchema = z.object({
  _id: z.string(),
  user: z.any(),
  chatId: z.string(),
  messageContent: z.string().optional(),
  attachment: z.object({
    type: z.enum(["img", "video", "text", "url"]).optional(),
    url: z.string().optional(),
    filename: z.string().optional(),
    mimeType: z.string().optional(),
  }).optional(),
  readBy: z.array(z.string()).default([]),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export const sendMessageSchema = z.object({
  chatId: z.string(),
  messageContent: z.string().min(1, "Message cannot be empty"),
});

export type User = z.infer<typeof userSchema>;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateProfile = z.infer<typeof updateProfileSchema>;
export type Chat = z.infer<typeof chatSchema>;
export type CreateChat = z.infer<typeof createChatSchema>;
export type Message = z.infer<typeof messageSchema>;
export type SendMessage = z.infer<typeof sendMessageSchema>;
