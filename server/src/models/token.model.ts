import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database.js";

class Token extends Model {
  declare id: string;
  declare userId: string;
  declare refreshToken: string;
  declare userAgent: string | null;
  declare ipAddress: string | null;
  declare expiresAt: Date;

  // timestamps!
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

Token.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users', // Use table name instead of model reference
        key: "id",
      },
    },
    refreshToken: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    userAgent: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    ipAddress: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
  },
  {
    tableName: "tokens",
    sequelize,
  }
);

export default Token;
