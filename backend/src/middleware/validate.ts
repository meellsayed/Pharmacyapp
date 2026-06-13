import express from "express";
import { ZodError, type ZodTypeAny } from "zod";

export const validate = (schema: ZodTypeAny) => {
  return async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
      await schema.parseAsync(req.body);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(422).json({
          success: false,
          message: "Validation failed",
          errors: error.issues,
        });
      }
      next(error);
    }
  };
};
