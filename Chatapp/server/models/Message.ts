import mongoose, { Document, Schema } from "mongoose";

export interface IAttachment {
  type?: "img" | "video" | "text" | "url";
  url?: string;
  filename?: string;
  mimeType?: string;
}

export interface IMessage extends Document {
  _id: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  chatId: mongoose.Types.ObjectId;
  messageContent?: string;
  attachment?: IAttachment;
  readBy: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const attachmentSchema = new Schema<IAttachment>(
  {
    type: {
      type: String,
      enum: ["img", "video", "text", "url"],
    },
    url: String,
    filename: String,
    mimeType: String,
  },
  { _id: false }
);

const messageSchema = new Schema<IMessage>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    chatId: {
      type: Schema.Types.ObjectId,
      ref: "Chat",
      required: true,
    },
    messageContent: {
      type: String,
      trim: true,
    },
    attachment: attachmentSchema,
    readBy: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    ],
  },
  {
    timestamps: true,
  }
);

messageSchema.index({ chatId: 1, createdAt: -1 });
messageSchema.index({ user: 1 });

export const Message = mongoose.model<IMessage>("Message", messageSchema);
