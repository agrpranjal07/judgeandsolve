import { PermissionService, UserRole, Permission } from './PermissionService.js';
import { AppError } from '../errors/AppError.js';
import { GoogleGenerativeAI } from '@google/generative-ai';

// Initialize Gemini client
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY as string);

export interface AIReviewRequest {
  problemId: string;
  code: string;
  language: string;
}

export interface AIReviewResponse {
  id: string;
  userId: string;
  problemId: string;
  reviewText: string;
  rating: number;
  createdAt: Date;
  updatedAt: Date;
}

export class AIService {
  constructor(
    private aiReviewRepository: any, // IAIReviewRepository
    private problemRepository: any, // IProblemRepository
    private permissionService: PermissionService
  ) {}

  /**
   * Generate AI review for user's code submission
   * Follows the same pattern as the ai.controller.ts
   */
  async generateReview(
    userId: string, 
    request: AIReviewRequest
  ): Promise<AIReviewResponse> {
    try {
      const { problemId, code, language } = request;

      if (!problemId || !code) {
        throw new AppError('problemId and code are required', 400);
      }

      // Load problem for context
      const problem = await this.problemRepository.findById(problemId);
      if (!problem) {
        throw new AppError('Problem not found', 404);
      }

      // Build prompt that forces rating onto its own last line
      const prompt = `
You are a professional code reviewer who will help user improve his skill by giving feedback without providing direct solutions. Analyze the following user‐submitted code for a programming problem titled "${problem.title}" with this description:

"${problem.description}"

Review the submitted ${language} code:

--- USER CODE START ---
${code}
--- USER CODE END ---

Provide a structured review with these clearly labeled sections:

1. **Code Correctness** – Does it solve the problem? Mention any bugs or missing logic.
2. **Code Style and Readability** – Is the code clean, well‐structured, and easy to read?
3. **Optimization** – Suggest how to improve time or memory complexity. State the current complexity.
4. **Edge Case Handling** – Does it handle all edge cases given the problem constraints?
5. **Suggestions for Improvement** – Summarize areas to improve (e.g., comments, function structure).
6. **Rating** – On its own line at the very end, output only an integer from 1 to 5 (no text around it).

IMPORTANT:  
• Do NOT output any extra text on the final line—only the integer.  
• Do NOT repeat "Rating:" or any label around that integer.  

Example last line:  
4`;

      // Ask Gemini for review
      const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-lite" });
      const generation = await model.generateContent(prompt);
      const fullResponse = (await generation.response.text()).trim();

      // Split into lines and extract the last numeric rating
      const lines = fullResponse.split("\n").map((ln) => ln.trimEnd());
      const lastLine = lines[lines.length - 1].trim();
      const rating = /^[1-5]$/.test(lastLine) ? parseInt(lastLine) : 3;

      // Remove the rating line from reviewText
      const reviewLinesWithoutRating = lines.slice(0, -2);
      const reviewText = reviewLinesWithoutRating.join("\n").trim();

      // Upsert review (one per user per problem)
      const savedReview = await this.aiReviewRepository.upsert({
        userId,
        problemId,
        reviewText,
        rating,
      });

      return savedReview;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      console.error('AI Review Service Error:', error);
      throw new AppError('Failed to generate AI review', 500);
    }
  }

  /**
   * Get existing AI review for a user's problem
   */
  async getReview(userId: string, problemId: string): Promise<AIReviewResponse | null> {
    try {
      return await this.aiReviewRepository.findByUserAndProblem(userId, problemId);
    } catch (error) {
      throw new AppError('Failed to get AI review', 500);
    }
  }

  /**
   * Get user's recent AI reviews
   */
  async getUserReviews(userId: string, limit: number = 10): Promise<AIReviewResponse[]> {
    try {
      return await this.aiReviewRepository.findByUser(userId, limit);
    } catch (error) {
      throw new AppError('Failed to get user reviews', 500);
    }
  }
}
