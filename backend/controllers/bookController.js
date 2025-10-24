import User from "../models/userModel.js";
import Book from "../models/bookModel.js";
import ErrorHandler from "../middleware/errorMiddlewares.js";
import { processBookAvailabilityChange, cleanupBookNotifications } from "../services/bookNotificationService.js";

const bookController = {

    addBook : async (req, res) => {
        const { title, author, description , quantity } = req.body;

        if (!title || !author || !description || !quantity) {
            return next(new ErrorHandler("Please enter all fields", 400));
        }  

        const book = await Book.create({
            title,
            author,
            description,
            quantity
        });
        
        res.status(201).json({  
            success: true,
            message: "Book added successfully",
            book
        });
    },
    
    deleteBook : async (req, res) => {
        const { id } = req.params;
        const book = await Book.findByPk(id);

        if (!book) {
            return next(new ErrorHandler("Book not found", 404));
        }

        await book.destroy();

        res.status(200).json({
            success: true,
            message: "Book deleted successfully"
        }); 
    },

    getAllBooks : async (req, res) => {
        const books = await Book.findAll();
        res.status(200).json({
            success: true,
            books
        });
    },

    updateBook: async (req, res, next) => {
        const { id } = req.params;
        const { title, author, description, quantity } = req.body;
        
        try {
            const book = await Book.findByPk(id);
            
            if (!book) {
                return next(new ErrorHandler("Book not found", 404));
            }
            
            const previousQuantity = book.quantity;
            
            // Update book details
            book.title = title || book.title;
            book.author = author || book.author;
            book.description = description || book.description;
            
            // Check if quantity is being updated
            if (quantity !== undefined) {
                book.quantity = quantity;
            }
            
            await book.save();
            
            // Process notifications if quantity changed from 0 to > 0
            if (previousQuantity === 0 && book.quantity > 0) {
                await processBookAvailabilityChange(book, previousQuantity);
            }
            
            res.status(200).json({
                success: true,
                message: "Book updated successfully",
                book
            });
        } catch (error) {
            next(error);
        }
    }

}

export default bookController;