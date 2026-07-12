import mongoose from "mongoose";

export interface INotification extends mongoose.Document {
  userId: mongoose.Types.ObjectId;
  title?: string;
  titleAr?: string;
  message: string;
  messageAr?: string;
  isRead: boolean;
  type: 'new_user' | 'payment' | 'profile' | 'security' | 'system' | 'general';
  sentBy?: mongoose.Types.ObjectId;
}

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: {
      type: String,
      maxlength: 200,
      trim: true,
    },
    titleAr: {
      type: String,
      maxlength: 200,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      maxlength: 1000,
      trim: true,
    },
    messageAr: {
      type: String,
      maxlength: 1000,
      trim: true,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    type: {
      type: String,
      enum: ['new_user', 'payment', 'profile', 'security', 'system', 'general'],
      default: 'general',
    },
    sentBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true },
);

notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, isRead: 1 });

export default mongoose.model<INotification>("Notification", notificationSchema);
