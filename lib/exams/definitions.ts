import { z } from "zod";

export const questionInputSchema = z.object({
  prompt: z.string().trim().min(1, { message: "Question text is required." }),
  points: z.coerce.number().int().min(1).max(100),
  options: z
    .array(
      z.object({
        label: z
          .string()
          .trim()
          .min(1, { message: "Every option needs text." }),
        isCorrect: z.boolean(),
      }),
    )
    .min(2, { message: "Each question needs at least two options." })
    .max(6, { message: "Each question can have at most six options." })
    .refine(
      (options) => options.filter((option) => option.isCorrect).length === 1,
      { message: "Mark exactly one correct option per question." },
    ),
});

export const questionsInputSchema = z
  .array(questionInputSchema)
  .min(1, { message: "Add at least one question." })
  .max(100, { message: "An exam can have at most 100 questions." });

export const examBasicsSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, { message: "Title must be at least 2 characters." }),
  subject: z
    .string()
    .trim()
    .min(2, { message: "Subject must be at least 2 characters." }),
  description: z
    .string()
    .trim()
    .max(2000, { message: "Description is too long." })
    .optional(),
  durationMinutes: z.coerce
    .number()
    .int()
    .min(1, { message: "Duration must be at least 1 minute." })
    .max(600, { message: "Duration can be at most 600 minutes." }),
  graceSeconds: z.coerce
    .number()
    .int()
    .min(5, { message: "Grace period must be at least 5 seconds." })
    .max(300, { message: "Grace period can be at most 300 seconds." }),
  lookAwayGraceSeconds: z.coerce
    .number()
    .int()
    .min(5, { message: "Look-away countdown must be at least 5 seconds." })
    .max(60, { message: "Look-away countdown can be at most 60 seconds." }),
  status: z.enum(["draft", "live", "completed"]),
});

export const examInviteInputSchema = z.object({
  examIds: z
    .array(z.uuid())
    .min(1, { message: "Select at least one exam." })
    .max(50, { message: "You can email up to 50 exams at once." }),
  emails: z
    .array(z.email({ message: "One of the email addresses is invalid." }))
    .min(1, { message: "Add at least one recipient." })
    .max(200, { message: "You can email up to 200 recipients at once." }),
  message: z
    .string()
    .trim()
    .max(1000, { message: "The message is too long." })
    .optional(),
});

export const examLoginSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { message: "Please enter your full name." })
    .max(120, { message: "Name is too long." }),
  email: z.string().trim().email({ message: "Please enter a valid email." }),
});

export type ExamLoginInput = z.infer<typeof examLoginSchema>;

export type ExamLoginState =
  | {
      error?: string;
      fieldErrors?: Record<string, string[]>;
    }
  | undefined;

export type ExamInviteInput = z.infer<typeof examInviteInputSchema>;

export type CreateExamState =
  | {
      error?: string;
      fieldErrors?: Record<string, string[]>;
    }
  | undefined;

export type QuestionInput = z.infer<typeof questionInputSchema>;
