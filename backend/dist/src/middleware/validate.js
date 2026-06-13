import express from "express";
import { ZodError } from "zod";
export const validate = (schema) => {
    return async (req, res, next) => {
        try {
            await schema.parseAsync(req.body);
            next();
        }
        catch (error) {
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
