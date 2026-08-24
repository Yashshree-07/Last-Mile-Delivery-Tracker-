import { Request, Response, NextFunction } from "express";
import authService from "../services/auth.service";
import { AuthRequest } from "../types";

export class AuthController {
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password, name, phone, role, address } = req.body;

      if (!email || !password || !name) {
        return res.status(400).json({
          success: false,
          error: "Email, password, and name are required",
        });
      }

      const result = await authService.register({
        email,
        password,
        name,
        phone,
        role,
        address,
      });

      res.status(201).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({
          success: false,
          error: "Email and password are required",
        });
      }

      const result = await authService.login({ email, password });

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async getProfile(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: "Not authenticated",
        });
      }

      const profile = await authService.getProfile(req.user.id);

      res.json({
        success: true,
        data: profile,
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new AuthController();
