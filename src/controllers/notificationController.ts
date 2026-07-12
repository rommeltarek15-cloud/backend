import { Request, Response, NextFunction } from "express";
import {
  getUserNotifications,
  markAsRead,
  markAllAsRead,
  sendNotification,
  broadcastNotification,
  listAllNotificationsAdmin,
} from "../services/notificationService.js";
import { sendSuccess } from "../utils/apiResponse.js";

export const getNotifications = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const data = await getUserNotifications(
      req.user!._id.toString(),
      Number(req.query.page) || 1,
      Number(req.query.limit) || 20,
    );
    sendSuccess(res, data);
  } catch (error) {
    next(error);
  }
};

export const readNotification = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const notification = await markAsRead(
      req.params.id,
      req.user!._id.toString(),
    );
    sendSuccess(res, notification);
  } catch (error) {
    next(error);
  }
};

export const readAllNotifications = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await markAllAsRead(req.user!._id.toString());
    sendSuccess(res, result, "All notifications marked as read");
  } catch (error) {
    next(error);
  }
};

export const createNotification = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const notification = await sendNotification({
      userId: req.body.userId,
      message: req.body.message,
      messageAr: req.body.messageAr,
      sentBy: req.user!._id.toString(),
    });
    sendSuccess(res, notification, "Notification sent", 201);
  } catch (error) {
    next(error);
  }
};

export const broadcast = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await broadcastNotification({
      message: req.body.message,
      messageAr: req.body.messageAr,
      sentBy: req.user!._id.toString(),
      userIds: req.body.userIds,
    });
    sendSuccess(res, result, "Notifications broadcast successfully", 201);
  } catch (error) {
    next(error);
  }
};

export const adminListNotifications = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const data = await listAllNotificationsAdmin(
      Number(req.query.page) || 1,
      Number(req.query.limit) || 50,
    );
    sendSuccess(res, data);
  } catch (error) {
    next(error);
  }
};

export const adminMarkAllRead = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    sendSuccess(res, { success: true }, "All activities marked as seen");
  } catch (error) {
    next(error);
  }
};
