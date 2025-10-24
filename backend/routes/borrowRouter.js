import express from 'express';
import borrowController from '../controllers/borrowController.js';
import { isAuthenticated,isAuthorized } from "../middleware/authMiddleware.js";


const router = express.Router();

// Existing routes
router.post('/record-borrow-book/:id',isAuthenticated,isAuthorized("Admin"),borrowController.recordBorrowedBooks);

router.get('/borrowed-books-by-users',isAuthenticated,isAuthorized("Admin"), borrowController.getBorrowedBooksForAdmin);
 
router.get('/my-borrowed-books',isAuthenticated, borrowController.borrowedBooks);

router.put(
  "/return-borrowed-book/:bookId",isAuthenticated,isAuthorized("Admin"),borrowController.returnBorrowedBook);

// New borrow request routes
router.post('/request/:bookId', isAuthenticated, borrowController.createBorrowRequest);

router.get('/requests', isAuthenticated, isAuthorized("Admin"), borrowController.getBorrowRequests);

router.put('/request/:requestId/respond', isAuthenticated, isAuthorized("Admin"), borrowController.respondToBorrowRequest);

router.get('/my-requests', isAuthenticated, borrowController.getUserBorrowRequests);

export default router;