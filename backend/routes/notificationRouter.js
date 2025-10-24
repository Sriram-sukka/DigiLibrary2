import express from "express";
import notificationController from "../controllers/notificationController.js";
import { isAuthenticated } from "../middleware/authMiddleware.js";

const router = express.Router();

// Route to add user to notification queue
router.post("/books/:id/notify", isAuthenticated, notificationController.addToNotificationQueue);

// Route to check if user is in notification queue
router.get("/books/:id/notify", isAuthenticated, notificationController.checkNotificationStatus);

export default router;