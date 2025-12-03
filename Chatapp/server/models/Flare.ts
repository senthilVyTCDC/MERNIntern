import mongoose, { Document, Schema } from "mongoose";

export interface IFlare extends Document {
  _id: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  content: string;
  mediaType: "text" | "image" | "video";
  mediaUrl?: string;
  backgroundColor?: string;
  textColor?: string;
  viewedBy: mongoose.Types.ObjectId[];
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const flareSchema = new Schema<IFlare>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    content: {
      type: String,
      default: "",
    },
    mediaType: {
      type: String,
      enum: ["text", "image", "video"],
      default: "text",
    },
    mediaUrl: {
      type: String,
    },
    backgroundColor: {
      type: String,
      default: "#6366f1",
    },
    textColor: {
      type: String,
      default: "#ffffff",
    },
    viewedBy: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    expiresAt: {
      type: Date,
      required: true,
      default: () => new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  },
  {
    timestamps: true,
  }
);

flareSchema.index({ user: 1, createdAt: -1 });
flareSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Flare = mongoose.model<IFlare>("Flare", flareSchema);
