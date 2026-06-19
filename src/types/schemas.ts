// src/types/schemas.ts
// Centralized Zod validation schemas organized by domain

import { z } from "zod";
import { AgentAccessEnum } from ".";

// ─────────────────────────────────────────────────────────────────────────
// Auth Schemas
// ─────────────────────────────────────────────────────────────────────────

export const authSchemas = {
  login: z.object({
    email: z.string().email("Enter a valid email"),
    password: z.string().min(1, "Password is required"),
  }),

  register: z
    .object({
      name: z.string().min(2, "Organisation name must be at least 2 characters"),
      email: z.string().email("Enter a valid email"),
      password: z.string().min(8, "Password must be at least 8 characters"),
      confirmPassword: z.string(),
    })
    .refine((d) => d.password === d.confirmPassword, {
      message: "Passwords don't match",
      path: ["confirmPassword"],
    }),
};

export type LoginFormData = z.infer<typeof authSchemas.login>;
export type RegisterFormData = z.infer<typeof authSchemas.register>;

// ─────────────────────────────────────────────────────────────────────────
// Agent Schemas
// ─────────────────────────────────────────────────────────────────────────

export const agentSchemas = {
  create: z.object({
    name: z.string().min(2, "At least 2 characters").max(60),
    systemPrompt: z.string().min(10, "At least 10 characters"),
    welcomeMessage: z.string().min(1, "Required"),
    primaryColor: z
      .string()
      .regex(/^#[0-9A-Fa-f]{6}$/, "Enter a valid hex colour e.g. #f59e0b"),
    accessType: z.enum(AgentAccessEnum),
    position: z.enum(["bottom-right", "bottom-left"]),
    allowedDomains: z.string().optional(),
    llmProvider: z.enum(["openai", "anthropic", "google"]),
    llmModel: z.string().min(1, "Select a model"),
  }),
};

export type AgentCreateFormData = z.infer<typeof agentSchemas.create>;

// ─────────────────────────────────────────────────────────────────────────
// Tool Schemas
// ─────────────────────────────────────────────────────────────────────────

export const toolSchemas = {
  create: z.object({
    name: z
      .string()
      .min(1, "Required")
      .max(64)
      .regex(
        /^[a-z][a-z0-9_]*$/,
        "Lowercase letters, digits, underscores. Must start with a letter."
      ),
    description: z
      .string()
      .min(10, "At least 10 characters — the LLM reads this to decide when to call the tool"),
    httpMethod: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]),
    endpointUrl: z.string().url("Enter a valid URL"),
    headers: z.array(z.object({ key: z.string().min(1), value: z.string().min(1) })),
    parametersSchema: z
      .string()
      .refine(
        (v) => {
          try {
            JSON.parse(v);
            return true;
          } catch {
            return false;
          }
        },
        "Must be valid JSON"
      ),
    isActive: z.boolean(),
  }),
};

export type ToolCreateFormData = z.infer<typeof toolSchemas.create>;

// ─────────────────────────────────────────────────────────────────────────
// Validation Response Types
// ─────────────────────────────────────────────────────────────────────────

/**
 * Validates an API response against a Zod schema.
 * Use this to ensure API contracts match expected types at runtime.
 */
export function validateApiResponse<T>(data: unknown, schema: z.ZodSchema<T>): T {
  return schema.parse(data);
}