import { z } from "zod";

const email = z.email();
const password = z.string().min(8);

export function createSignUpSchema() {
  return z.object({
    email,
    password,
    userName: z.string().min(3),
  });
}
export function createLoginSchema() {
  return z.object({
    email,
    password,
  });
}

export type SignupRequest = z.infer<ReturnType<typeof createSignUpSchema>>;
export type LoginRequest = z.infer<ReturnType<typeof createLoginSchema>>;

export type SignUpResponse = {
  id: string;
  email: string;
  userName: string;
};
