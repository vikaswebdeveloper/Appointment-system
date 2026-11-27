import { z } from "zod";
import { isStrongPassword, PASSWORD_RULES } from "./security";

export const emailField = z.string().trim().toLowerCase().max(254).email("Enter a valid email");
export const nameField = z.string().trim().min(2, "Name is too short").max(80).regex(/^[^<>{}]*$/, "Name contains invalid characters");
export const phoneField = z.string().trim().max(20).regex(/^[+\d\s()-]*$/, "Enter a valid phone number");
export const passwordField = z.string().refine(isStrongPassword, PASSWORD_RULES.message);
