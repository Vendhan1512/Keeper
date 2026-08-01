import { Request, Response, NextFunction } from 'express';
import { z, AnyZodObject } from 'zod';

/**
 * Generic Zod Validation Middleware
 * Wraps any endpoint and validates req.body, req.query, or req.params
 * against the provided Zod schema.
 */
export const validateSchema = (schema: AnyZodObject) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      return next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          error: "Validation failed",
          details: error.errors
        });
      }
      return res.status(500).json({ success: false, error: "Internal Server Error" });
    }
  };
};

export const executionRequestSchema = z.object({
  body: z.object({
    action: z.string().min(1, "Action is required"),
    parameters: z.record(z.any()).optional(),
    wallet: z.string().startsWith("0x", "Invalid wallet address").optional(),
    userId: z.string().optional()
  })
});
