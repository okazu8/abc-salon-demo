import { JwtPayload } from 'jsonwebtoken';

// Express の Request 型に user プロパティを追加
declare global {
  namespace Express {
    interface Request {
      user?: string | JwtPayload;
    }
  }
}

export interface User {
  id: string;
  username: string;
  password: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Reservation {
  id: string;
  userId: string;
  menuId: string;
  date: Date;
  time: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Menu {
  id: string;
  name: string;
  description: string;
  price: number;
  createdAt: Date;
  updatedAt: Date;
}