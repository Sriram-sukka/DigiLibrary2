// backend/server.js
import { app } from "./app.js";
import { v2 as cloudinary } from "cloudinary";
import { initDB } from "./database/db.js";

// Import all models to ensure they are registered with Sequelize
import "./models/userModel.js";
import "./models/bookModel.js";
import "./models/borrowedBookModel.js";
import "./models/borrowRequestModel.js";
import "./models/bookNotificationModel.js";
import { setupBookNotificationHooks } from "./services/bookNotificationService.js";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLIENT_NAME,
  api_key: process.env.CLOUDINARY_CLIENT_API,
  api_secret: process.env.CLOUDINARY_CLIENT_SECRET,
})

const PORT = process.env.PORT || 4000;

// Initialize database connection
initDB().then(() => {
  // Setup notification hooks for book availability changes
  setupBookNotificationHooks();
  console.log("✅ Book notification hooks initialized");
  
  app.listen(PORT, () => {
    console.log(`🚀 Server is running on port ${PORT}`);
  });
}).catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
