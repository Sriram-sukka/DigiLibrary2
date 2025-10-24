import { DataTypes } from "sequelize";
import sequelize from "../database/db.js";
import User from "./userModel.js";
import Book from "./bookModel.js";

const BorrowRequest = sequelize.define(
  "BorrowRequest",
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
      references: {
        model: User,
        key: "id",
      },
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
      references: {
        model: Book,
        key: "id",
      },
    },

    // Request details
    requestDate: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    
    status: {
      type: DataTypes.ENUM('pending', 'approved', 'rejected'),
      defaultValue: 'pending',
    },

    // Admin response
    adminResponse: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    respondedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    respondedBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: User,
        key: "id",
      },
    },
  },
  {
    timestamps: true,
    tableName: "borrow_requests",
  }
);

// 🔗 Define associations
User.hasMany(BorrowRequest, { foreignKey: "userId" });
Book.hasMany(BorrowRequest, { foreignKey: "bookId" });
BorrowRequest.belongsTo(User, { foreignKey: "userId" });
BorrowRequest.belongsTo(Book, { foreignKey: "bookId" });

export default BorrowRequest;
