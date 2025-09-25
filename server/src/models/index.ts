import User from "./user.model.js";
import Token from "./token.model.js";
import Problem from "./problem.model.js";
import Tag from "./tag.model.js";
import ProblemTag from "./problem_tag.model.js";
import Testcase from "./testcase.model.js";
import Submission from "./submission.model.js";
import SubmissionTestcaseResult from "./submission_testcase_result.model.js";
import AIReview from "./ai_review.model.js";

// Define associations to avoid circular dependencies
User.hasMany(Token, {
  foreignKey: "userId",
  as: "tokens",
});

Token.belongsTo(User, {
  foreignKey: "userId",
  as: "user",
});

// Export all models for use elsewhere
export {
  User,
  Token,
  Problem,
  Tag,
  ProblemTag,
  Testcase,
  Submission,
  SubmissionTestcaseResult,
  AIReview,
};
