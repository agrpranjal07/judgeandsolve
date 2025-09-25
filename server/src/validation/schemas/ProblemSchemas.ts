import { z } from 'zod';

// Problem validation schemas
export const CreateProblemSchema = z.object({
  title: z.string()
    .min(5, 'Title must be at least 5 characters')
    .max(200, 'Title must be less than 200 characters'),
  description: z.string()
    .min(50, 'Description must be at least 50 characters')
    .max(10000, 'Description must be less than 10000 characters'),
  difficulty: z.enum(['Easy', 'Medium', 'Hard'], {
    required_error: 'Difficulty is required',
    invalid_type_error: 'Difficulty must be Easy, Medium, or Hard'
  }),
  timeLimit: z.number()
    .min(1, 'Time limit must be at least 1 second')
    .max(10, 'Time limit cannot exceed 10 seconds'),
  memoryLimit: z.number()
    .min(1, 'Memory limit must be at least 1 MB')
    .max(512, 'Memory limit cannot exceed 512 MB'),
  tags: z.array(z.string().uuid('Invalid tag ID')).optional(),
  testcases: z.array(z.object({
    input: z.string(),
    expectedOutput: z.string(),
    isExample: z.boolean().default(false)
  })).optional()
});

export const UpdateProblemSchema = z.object({
  title: z.string()
    .min(5, 'Title must be at least 5 characters')
    .max(200, 'Title must be less than 200 characters')
    .optional(),
  description: z.string()
    .min(50, 'Description must be at least 50 characters')
    .max(10000, 'Description must be less than 10000 characters')
    .optional(),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']).optional(),
  timeLimit: z.number()
    .min(1, 'Time limit must be at least 1 second')
    .max(10, 'Time limit cannot exceed 10 seconds')
    .optional(),
  memoryLimit: z.number()
    .min(1, 'Memory limit must be at least 1 MB')
    .max(512, 'Memory limit cannot exceed 512 MB')
    .optional(),
  tags: z.array(z.string().uuid('Invalid tag ID')).optional()
});

export const GetProblemsQuerySchema = z.object({
  page: z.coerce.number().min(1, 'Page must be at least 1').default(1),
  limit: z.coerce.number().min(1, 'Limit must be at least 1').max(100, 'Limit cannot exceed 100').default(20),
  search: z.string().max(200, 'Search term must be less than 200 characters').optional(),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']).optional(),
  tags: z.array(z.string()).optional(),
  createdBy: z.string().uuid('Invalid creator ID').optional(),
  status: z.enum(['draft', 'published', 'rejected']).optional(),
  sortBy: z.enum(['title', 'difficulty', 'createdAt', 'updatedAt', 'solvedCount']).default('createdAt'),
  sortOrder: z.enum(['ASC', 'DESC']).default('DESC')
});

export const ProblemIdParamSchema = z.object({
  problemId: z.string().uuid('Invalid problem ID format')
});

// Tag validation schemas
export const CreateTagSchema = z.object({
  name: z.string()
    .min(2, 'Tag name must be at least 2 characters')
    .max(50, 'Tag name must be less than 50 characters')
    .regex(/^[a-zA-Z0-9\-_\s]+$/, 'Tag name can only contain letters, numbers, hyphens, underscores, and spaces'),
  description: z.string()
    .max(500, 'Description must be less than 500 characters')
    .optional(),
  color: z.string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be a valid hex color')
    .optional()
});

export const UpdateTagSchema = z.object({
  name: z.string()
    .min(2, 'Tag name must be at least 2 characters')
    .max(50, 'Tag name must be less than 50 characters')
    .regex(/^[a-zA-Z0-9\-_\s]+$/, 'Tag name can only contain letters, numbers, hyphens, underscores, and spaces')
    .optional(),
  description: z.string()
    .max(500, 'Description must be less than 500 characters')
    .optional(),
  color: z.string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be a valid hex color')
    .optional()
});

export const SetTagsSchema = z.object({
  tagIds: z.array(z.string().uuid('Invalid tag ID'))
    .min(1, 'At least one tag must be provided')
    .max(10, 'Cannot assign more than 10 tags')
});

export const TagIdParamSchema = z.object({
  tagId: z.string().uuid('Invalid tag ID format')
});

// Testcase validation schemas
export const CreateTestcaseSchema = z.object({
  input: z.string()
    .max(10000, 'Input must be less than 10000 characters'),
  expectedOutput: z.string()
    .max(10000, 'Expected output must be less than 10000 characters'),
  isExample: z.boolean().default(false),
  timeLimit: z.number()
    .min(1, 'Time limit must be at least 1 second')
    .max(10, 'Time limit cannot exceed 10 seconds')
    .optional(),
  memoryLimit: z.number()
    .min(1, 'Memory limit must be at least 1 MB')
    .max(512, 'Memory limit cannot exceed 512 MB')
    .optional()
});

export const UpdateTestcaseSchema = z.object({
  input: z.string()
    .max(10000, 'Input must be less than 10000 characters')
    .optional(),
  expectedOutput: z.string()
    .max(10000, 'Expected output must be less than 10000 characters')
    .optional(),
  isExample: z.boolean().optional(),
  timeLimit: z.number()
    .min(1, 'Time limit must be at least 1 second')
    .max(10, 'Time limit cannot exceed 10 seconds')
    .optional(),
  memoryLimit: z.number()
    .min(1, 'Memory limit must be at least 1 MB')
    .max(512, 'Memory limit cannot exceed 512 MB')
    .optional()
});

export const TestcaseIdParamSchema = z.object({
  testcaseId: z.string().uuid('Invalid testcase ID format')
});

export const BulkTestcasesSchema = z.object({
  testcases: z.array(CreateTestcaseSchema)
    .min(1, 'At least one testcase must be provided')
    .max(100, 'Cannot create more than 100 testcases at once')
});

export type CreateProblemInput = z.infer<typeof CreateProblemSchema>;
export type UpdateProblemInput = z.infer<typeof UpdateProblemSchema>;
export type GetProblemsQueryInput = z.infer<typeof GetProblemsQuerySchema>;
export type ProblemIdParamInput = z.infer<typeof ProblemIdParamSchema>;
export type CreateTagInput = z.infer<typeof CreateTagSchema>;
export type UpdateTagInput = z.infer<typeof UpdateTagSchema>;
export type SetTagsInput = z.infer<typeof SetTagsSchema>;
export type TagIdParamInput = z.infer<typeof TagIdParamSchema>;
export type CreateTestcaseInput = z.infer<typeof CreateTestcaseSchema>;
export type UpdateTestcaseInput = z.infer<typeof UpdateTestcaseSchema>;
export type TestcaseIdParamInput = z.infer<typeof TestcaseIdParamSchema>;
export type BulkTestcasesInput = z.infer<typeof BulkTestcasesSchema>;
