import { DataTypes } from "sequelize";
import sequelize from "../database/db.js";
import User from "./userModel.js";
import Book from "./bookModel.js";

const BorrowedBook = sequelize.define(
  "BorrowedBook",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    // User info
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    userName: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    userEmail: {
      type: DataTypes.STRING,
      allowNull: false,
    },

    // Book info
    bookId: {
      type: DataTypes.UUID,
      allowNull: false,
    },

    borrowDate: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    dueDate: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    returnDate: {
      type: DataTypes.DATE,
      defaultValue: null,
    },

    fine: {
      type: DataTypes.FLOAT,
      defaultValue: 0,
    },
    notified: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
  },
  {
    timestamps: true,
    tableName: "borrowed_books", // ✅ Explicit table name
  }
);

// 🔗 Define associations
User.hasMany(BorrowedBook, { foreignKey: "userId", onDelete: "CASCADE" });
Book.hasMany(BorrowedBook, { foreignKey: "bookId", onDelete: "CASCADE" });
BorrowedBook.belongsTo(User, { foreignKey: "userId" });
BorrowedBook.belongsTo(Book, { foreignKey: "bookId" });

export default BorrowedBook;
