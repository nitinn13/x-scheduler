import jwt from "jsonwebtoken";
import { type Request, type Response, type NextFunction } from "express";


declare global {
  namespace Express {
    interface Request {
      user?: string | jwt.JwtPayload;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies.auth;
  
  if (!token) {
    res.sendStatus(401);
    return; 
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET!);
    
    req.user = payload;
    
    next();
  } catch (error) {
    res.sendStatus(401);
  }
}
export default requireAuth;