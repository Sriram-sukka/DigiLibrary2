import { DataTypes } from "sequelize";
import sequelize from "../database/db.js";
import Book from "./bookModel.js";
import User from "./userModel.js";

const BookNotification = sequelize.define(
  "BookNotification",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    bookId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    notificationSent: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    }
  },
  {
    timestamps: true,
    tableName: "book_notifications",
    indexes: [
      // Create a unique index to prevent duplicate entries
      {
        unique: true,
        fields: ['bookId', 'userId']
      },
      // Create an index for faster queue processing
      {
        fields: ['bookId', 'notificationSent', 'createdAt']
      }
    ]
  }
);

// Define associations
BookNotification.belongsTo(Book, { 
  foreignKey: 'bookId',
  onDelete: 'CASCADE' // Remove notifications if book is deleted
});
BookNotification.belongsTo(User, { 
  foreignKey: 'userId',
  onDelete: 'CASCADE' // Remove notifications if user is deleted
});

export default BookNotification;