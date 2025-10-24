import Book from "../models/bookModel.js";
import User from "../models/userModel.js";
import BookNotification from "../models/bookNotificationModel.js";
import ErrorHandler from "../middleware/errorMiddlewares.js";
import { Op } from "sequelize";
import sequelize from "../database/db.js";
import { sendEmail } from "../utils/sendEmail.js";

const notificationController = {
    // Add user to notification queue for a book
    addToNotificationQueue: async (req, res, next) => {
        const { id: bookId } = req.params;
        const userId = req.user.id;

        try {
            // Check if book exists
            const book = await Book.findByPk(bookId);
            if (!book) {
                return next(new ErrorHandler("Book not found", 404));
            }

            // Check if book is already available
            if (book.quantity > 0) {
                return next(new ErrorHandler("Book is already available", 400));
            }

            // Check if user is already in queue
            const existingNotification = await BookNotification.findOne({
                where: {
                    bookId,
                    userId
                }
            });

            if (existingNotification) {
                return next(new ErrorHandler("You are already in the notification queue for this book", 400));
            }

            // Add user to notification queue
            const notification = await BookNotification.create({
                bookId,
                userId
            });

            res.status(201).json({
                success: true,
                message: "You will be notified when this book becomes available",
                notification
            });
        } catch (error) {
            next(error);
        }
    },

    // Process notifications when book quantity changes
    processNotifications: async (bookId) => {
        const transaction = await sequelize.transaction();

        try {
            // Find the book with lock for update to prevent race conditions
            const book = await Book.findByPk(bookId, { 
                lock: true,
                transaction 
            });

            if (!book || book.quantity <= 0) {
                await transaction.commit();
                return;
            }

            // Find users waiting for this book (FIFO order)
            const pendingNotifications = await BookNotification.findAll({
                where: {
                    bookId,
                    notificationSent: false
                },
                include: [
                    { model: User },
                    { model: Book }
                ],
                order: [['createdAt', 'ASC']],
                transaction
            });

            // Process notifications while book is available
            let availableQty = book.quantity;
            for (const notification of pendingNotifications) {
                if (availableQty <= 0) break;

                // Mark notification as sent
                notification.notificationSent = true;
                await notification.save({ transaction });

                // Reduce book quantity (reserve for user)
                availableQty--;

                // Send email notification
                const user = notification.User;
                const bookTitle = notification.Book.title;
                
                await sendEmail({
                    email: user.email,
                    subject: "Book Now Available - Digital Library",
                    message: `Your requested book '${bookTitle}' is now available. Please log in to borrow it within 24 hours, after which your reservation will expire.`
                });
            }

            // Update book quantity
            book.quantity = availableQty;
            await book.save({ transaction });

            await transaction.commit();
        } catch (error) {
            await transaction.rollback();
            console.error("Error processing notifications:", error);
        }
    },

    // Check if user is in notification queue for a book
    checkNotificationStatus: async (req, res, next) => {
        const { id: bookId } = req.params;
        const userId = req.user.id;

        try {
            const notification = await BookNotification.findOne({
                where: {
                    bookId,
                    userId,
                    notificationSent: false
                }
            });

            res.status(200).json({
                success: true,
                isInQueue: !!notification
            });
        } catch (error) {
            next(error);
        }
    }
};

export default notificationController;