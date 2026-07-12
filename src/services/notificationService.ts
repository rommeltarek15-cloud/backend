import Notification, { INotification } from "../models/Notification.js";
import User from "../models/User.js";
import { AppError } from "../middleware/errorHandler.js";

export const getUserNotifications = async (
  userId: string,
  page = 1,
  limit = 20,
) => {
  const skip = (page - 1) * limit;

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find({ userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Notification.countDocuments({ userId }),
    Notification.countDocuments({ userId, isRead: false }),
  ]);

  return {
    notifications,
    unreadCount,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
};

export const markAsRead = async (
  notificationId: string,
  userId: string,
) => {
  const notification = await Notification.findOne({
    _id: notificationId,
    userId,
  });

  if (!notification) throw new AppError("Notification not found", 404);

  notification.isRead = true;
  await notification.save();
  return notification;
};

export const markAllAsRead = async (userId: string) => {
  await Notification.updateMany({ userId, isRead: false }, { isRead: true });
  return { success: true };
};

export const sendNotification = async (data: {
  userId: string;
  title?: string;
  titleAr?: string;
  message: string;
  messageAr?: string;
  type?: 'new_user' | 'payment' | 'profile' | 'security' | 'system' | 'general';
  sentBy?: string;
}) => {
  const user = await User.findById(data.userId);
  if (!user) throw new AppError("User not found", 404);

  return Notification.create({
    userId: data.userId,
    title: data.title,
    titleAr: data.titleAr,
    message: data.message,
    messageAr: data.messageAr,
    type: data.type || 'general',
    sentBy: data.sentBy,
  });
};

export const broadcastNotification = async (data: {
  title?: string;
  titleAr?: string;
  message: string;
  messageAr?: string;
  sentBy?: string;
  userIds?: string[];
}) => {
  let targetUserIds: string[];

  if (data.userIds?.length) {
    targetUserIds = data.userIds;
  } else {
    const users = await User.find({ role: "user", isActive: true }).select(
      "_id",
    );
    targetUserIds = users.map((u) => u._id.toString());
  }

  const notifications = await Notification.insertMany(
    targetUserIds.map((userId) => ({
      userId,
      title: data.title,
      titleAr: data.titleAr,
      message: data.message,
      messageAr: data.messageAr,
      sentBy: data.sentBy,
    })),
  );

  return { count: notifications.length, notifications };
};

export const notifyAdmins = async (data: {
  title?: string;
  titleAr?: string;
  message: string;
  messageAr?: string;
  type?: INotification["type"];
  sentBy?: string;
}) => {
  const admins = await User.find({ role: "admin" }).select("_id");
  
  if (admins.length === 0) return;

  const notifications = await Notification.insertMany(
    admins.map((admin) => ({
      userId: admin._id,
      title: data.title,
      titleAr: data.titleAr,
      message: data.message,
      messageAr: data.messageAr,
      type: data.type || "system",
      sentBy: data.sentBy,
    })),
  );

  return notifications;
};

export const listAllNotificationsAdmin = async (page = 1, limit = 50) => {
  const skip = (page - 1) * limit;

  // Fetch all admins to filter notifications
  const admins = await User.find({ role: "admin" }).select("_id");
  const adminIds = admins.map((admin) => admin._id);

  const [notifications, total] = await Promise.all([
    Notification.find({ userId: { $in: adminIds } })
      .populate("userId", "name email")
      .populate("sentBy", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Notification.countDocuments({ userId: { $in: adminIds } }),
  ]);

  return {
    notifications,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
};
