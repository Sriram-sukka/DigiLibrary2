import User from "../models/userModel.js";
import Book from "../models/bookModel.js";
import Borrow from "../models/borrowedBookModel.js";
import BorrowRequest from "../models/borrowRequestModel.js";
import ErrorHandler from "../middleware/errorMiddlewares.js";
import { calculateFine } from "../utils/fineCalculator.js";

const borrowController = {
  borrowedBooks: async (req, res, next) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return next(new ErrorHandler("User not found", 404));
      }

      const borrowedBooks = await Borrow.findAll({
        where: { userId },
        include: [{ model: Book }],
        order: [["borrowDate", "DESC"]],
      });

      res.status(200).json({
        success: true,
        borrowedBooks,
      });
    } catch (error) {
      next(error);
    }
  },

  recordBorrowedBooks: async (req, res, next) => {
    try {
      const { id } = req.params; // book ID
      const { email } = req.body; // user email

      if (!email) {
        return next(new ErrorHandler("Please provide user email", 400));
      }

      // ✅ Find the book by ID
      const book = await Book.findByPk(id);
      if (!book) return next(new ErrorHandler("Book not found", 404));

      // ✅ Find the user by email
      const user = await User.findOne({ where: { email } });
      if (!user) return next(new ErrorHandler("User not found", 404));

      // ✅ Check if user already borrowed this book and not yet returned
      const alreadyBorrowed = await Borrow.findOne({
        where: {
          userId: user.id,
          bookId: book.id,
          returnDate: null,
        },
      });

      if (alreadyBorrowed) {
        return next(
          new ErrorHandler("User has already borrowed this book", 400)
        );
      }

      // ✅ Check book quantity
      if (book.quantity <= 0) {
        return next(new ErrorHandler("Book is currently unavailable", 400));
      }

      // ✅ Update quantity and availability
      book.quantity -= 1;
      book.availability = book.quantity > 0;
      await book.save();

      // ✅ Record the borrowing
      const dueDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
      const borrowRecord = await Borrow.create({
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        bookId: book.id,
        borrowDate: new Date(),
        dueDate,
        returnDate: null,
      });

      // ✅ Send success response
      res.status(200).json({
        success: true,
        message: `Book "${book.title}" has been borrowed by ${user.name}`,
        borrowRecord,
      });
    } catch (error) {
      next(error);
    }
  },

  getBorrowedBooksForAdmin: async (req, res, next) => {
    try {
      const borrowRecords = await Borrow.findAll({
        include: [{ model: User }, { model: Book }],
        order: [["createdAt", "DESC"]],
      });

      res.status(200).json({
        success: true,
        borrowRecords,
      });
    } catch (error) {
      next(error);
    }
  },

  returnBorrowedBook: async (req, res, next) => {
    const { bookId } = req.params;
    const { email } = req.body;

    // Validate inputs
    if (!email) {
      return next(new ErrorHandler("Please provide user email", 400));
    }

    // Ensure book exists
    const book = await Book.findByPk(bookId);
    if (!book) return next(new ErrorHandler("Book not found", 404));

    // Ensure user exists and is verified
    const user = await User.findOne({
      where: { email, accountVerified: true },
    });
    if (!user) return next(new ErrorHandler("User not found", 404));

    // Find active borrow record
    const borrow = await Borrow.findOne({
      where: { userId: user.id, bookId: book.id, returnDate: null },
    });

    if (!borrow) {
      return next(new ErrorHandler("You have not borrowed this book", 404));
    }

    // Update book stock
    book.quantity += 1;
    book.availability = book.quantity > 0;
    await book.save();

    // Close borrow record and compute fine
    const returnDate = new Date();
    borrow.returnDate = returnDate;
    // Keep legacy boolean in sync (model uses `retuned`)
    borrow.retuned = true;
    const fine = calculateFine(borrow.dueDate, returnDate);
    borrow.fine = fine;
    await borrow.save();

    res.status(200).json({
      success: true,
      message:
        fine === 0
          ? "Book returned successfully with no fine"
          : `Book returned successfully, your fine is $${fine.toFixed(2)}`,
      borrowRecord: borrow,
    });
  },

  // New borrow request methods
  createBorrowRequest: async (req, res, next) => {
    try {
      const { bookId } = req.params;
      const userId = req.user?.id;

      if (!userId) {
        return next(new ErrorHandler("User not found", 404));
      }

      // Find the book
      const book = await Book.findByPk(bookId);
      if (!book) return next(new ErrorHandler("Book not found", 404));

      // Check if book is available
      if (!book.availability || book.quantity <= 0) {
        return next(new ErrorHandler("Book is currently unavailable", 400));
      }

      // Check if user already has a pending request for this book
      const existingRequest = await BorrowRequest.findOne({
        where: {
          userId,
          bookId,
          status: 'pending',
        },
      });

      if (existingRequest) {
        return next(new ErrorHandler("You already have a pending request for this book", 400));
      }

      // Check if user already borrowed this book and not yet returned
      const alreadyBorrowed = await Borrow.findOne({
        where: {
          userId,
          bookId,
          returnDate: null,
        },
      });

      if (alreadyBorrowed) {
        return next(new ErrorHandler("You have already borrowed this book", 400));
      }

      // Get user details
      const user = await User.findByPk(userId);

      // Create borrow request
      const borrowRequest = await BorrowRequest.create({
        userId,
        userName: user.name,
        userEmail: user.email,
        bookId,
        status: 'pending',
      });

      res.status(201).json({
        success: true,
        message: "Borrow request submitted successfully",
        borrowRequest,
      });
    } catch (error) {
      next(error);
    }
  },

  getBorrowRequests: async (req, res, next) => {
    try {
      const { status } = req.query;
      
      let whereClause = {};
      if (status && ['pending', 'approved', 'rejected'].includes(status)) {
        whereClause.status = status;
      }

      const borrowRequests = await BorrowRequest.findAll({
        where: whereClause,
        include: [
          { model: User, attributes: ['id', 'name', 'email'] },
          { model: Book, attributes: ['id', 'title', 'author', 'quantity', 'availability'] }
        ],
        order: [['requestDate', 'DESC']],
      });

      res.status(200).json({
        success: true,
        borrowRequests,
      });
    } catch (error) {
      next(error);
    }
  },

  respondToBorrowRequest: async (req, res, next) => {
    try {
      const { requestId } = req.params;
      const { action, adminResponse } = req.body; // action: 'approve' or 'reject'
      const adminId = req.user?.id;

      if (!['approve', 'reject'].includes(action)) {
        return next(new ErrorHandler("Invalid action. Use 'approve' or 'reject'", 400));
      }

      // Find the borrow request
      const borrowRequest = await BorrowRequest.findByPk(requestId, {
        include: [
          { model: User },
          { model: Book }
        ]
      });

      if (!borrowRequest) {
        return next(new ErrorHandler("Borrow request not found", 404));
      }

      if (borrowRequest.status !== 'pending') {
        return next(new ErrorHandler("This request has already been processed", 400));
      }

      // Update request status
      borrowRequest.status = action === 'approve' ? 'approved' : 'rejected';
      borrowRequest.adminResponse = adminResponse || null;
      borrowRequest.respondedAt = new Date();
      borrowRequest.respondedBy = adminId;

      await borrowRequest.save();

      // If approved, create the actual borrow record
      if (action === 'approve') {
        // Check book availability again
        if (!borrowRequest.Book.availability || borrowRequest.Book.quantity <= 0) {
          return next(new ErrorHandler("Book is no longer available", 400));
        }

        // Update book quantity
        const book = await Book.findByPk(borrowRequest.bookId);
        book.quantity -= 1;
        book.availability = book.quantity > 0;
        await book.save();

        // Create borrow record
        const dueDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
        await Borrow.create({
          userId: borrowRequest.userId,
          userName: borrowRequest.userName,
          userEmail: borrowRequest.userEmail,
          bookId: borrowRequest.bookId,
          borrowDate: new Date(),
          dueDate,
          returnDate: null,
        });
      }

      res.status(200).json({
        success: true,
        message: `Borrow request ${action}d successfully`,
        borrowRequest,
      });
    } catch (error) {
      next(error);
    }
  },

  getUserBorrowRequests: async (req, res, next) => {
    try {
      const userId = req.user?.id;

      if (!userId) {
        return next(new ErrorHandler("User not found", 404));
      }

      const borrowRequests = await BorrowRequest.findAll({
        where: { userId },
        include: [{ model: Book }],
        order: [['requestDate', 'DESC']],
      });

      res.status(200).json({
        success: true,
        borrowRequests,
      });
    } catch (error) {
      next(error);
    }
  },
};

export default borrowController;
