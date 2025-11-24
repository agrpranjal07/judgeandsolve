// Zod schemas for problem, tag, and submission forms (frontend)
import { z } from 'zod';

export const problemSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(100, 'Title must be at most 100 characters'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']).refine(
    (val) => ['Easy', 'Medium', 'Hard'].includes(val),
    { message: 'Difficulty must be one of Easy, Medium, Hard' }
  ),
  timeLimit: z.number().min(1, 'Time limit must be at least 1ms').max(10000, 'Time limit must be at most 10000ms'),
  memoryLimit: z.number().min(1, 'Memory limit must be at least 1MB').max(1024, 'Memory limit must be at most 1024MB'),
  tags: z.array(z.string().min(1, 'Tag name required').max(30, 'Tag name too long')).max(5, 'Maximum 5 tags allowed'),
  sampleInput: z.string().optional(),
  sampleOutput: z.string().optional(),
});

export const tagSchema = z.object({
  name: z.string().min(1, 'Tag name required').max(30, 'Tag name too long'),
});

export const submissionSchema = z.object({
  code: z.string().min(1, 'Code cannot be empty'),
  language: z.enum(['python', 'cpp', 'javascript']).refine(
    (val) => ['python', 'cpp', 'javascript'].includes(val),
    { message: 'Language must be one of python, cpp, javascript' }
  ),
  problemId: z.string().min(1, 'Problem ID required'),
});

export type ProblemForm = z.infer<typeof problemSchema>;
export type TagForm = z.infer<typeof tagSchema>;
export type SubmissionForm = z.infer<typeof submissionSchema>;
