import Book from "../models/bookModel.js";
import BookNotification from "../models/bookNotificationModel.js";
import notificationController from "../controllers/notificationController.js";

// Process notifications when a book's quantity changes from 0 to > 0
export const processBookAvailabilityChange = async (book, previousQuantity) => {
  try {
    // Only process if quantity changed from 0 to > 0
    if (previousQuantity === 0 && book.quantity > 0) {
      await notificationController.processNotifications(book.id);
    }
  } catch (error) {
    console.error("Error processing book availability change:", error);
  }
};

// Hook to update book model to trigger notifications
export const setupBookNotificationHooks = () => {
  // Add hook to Book model to detect quantity changes
  Book.beforeUpdate(async (book, options) => {
    if (book.changed('quantity')) {
      const previousQuantity = book.previous('quantity');
      options._previousQuantity = previousQuantity;
    }
  });

  Book.afterUpdate(async (book, options) => {
    if (book.changed('quantity') && options._previousQuantity !== undefined) {
      await processBookAvailabilityChange(book, options._previousQuantity);
    }
  });
};

// Clean up notifications when a book is deleted
export const cleanupBookNotifications = async (bookId) => {
  try {
    await BookNotification.destroy({
      where: { bookId }
    });
  } catch (error) {
    console.error("Error cleaning up book notifications:", error);
  }
};