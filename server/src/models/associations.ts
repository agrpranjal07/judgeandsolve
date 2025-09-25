import {
  User,
  Token,
  Problem,
  Tag,
  ProblemTag,
  Testcase,
  Submission,
  SubmissionTestcaseResult,
  AIReview,
} from './index.js';

/**
 * Define all model associations according to the database schema
 * This ensures proper foreign key relationships and enables eager loading
 */
export const defineAssociations = () => {
  // User relationships
  User.hasMany(Problem, { 
    foreignKey: 'createdBy', 
    as: 'createdProblems' 
  });
  User.hasMany(Submission, { 
    foreignKey: 'userId', 
    as: 'submissions' 
  });
  User.hasMany(Token, { 
    foreignKey: 'userId', 
    as: 'tokens' 
  });
  User.hasMany(AIReview, { 
    foreignKey: 'userId', 
    as: 'aiReviews' 
  });

  // Problem relationships
  Problem.belongsTo(User, { 
    foreignKey: 'createdBy', 
    as: 'creator' 
  });
  Problem.hasMany(Submission, { 
    foreignKey: 'problemId', 
    as: 'submissions' 
  });
  Problem.hasMany(Testcase, { 
    foreignKey: 'problemId', 
    as: 'testcases' 
  });
  Problem.hasMany(AIReview, { 
    foreignKey: 'problemId', 
    as: 'aiReviews' 
  });

  // Many-to-many: Problem <-> Tag through ProblemTag
  Problem.belongsToMany(Tag, {
    through: ProblemTag,
    foreignKey: 'problemId',
    otherKey: 'tagId',
    as: 'tags'
  });
  Tag.belongsToMany(Problem, {
    through: ProblemTag,
    foreignKey: 'tagId',
    otherKey: 'problemId',
    as: 'problems'
  });

  // ProblemTag relationships (explicit for the junction table)
  ProblemTag.belongsTo(Problem, { 
    foreignKey: 'problemId', 
    as: 'problem' 
  });
  ProblemTag.belongsTo(Tag, { 
    foreignKey: 'tagId', 
    as: 'tag' 
  });

  // Submission relationships
  Submission.belongsTo(User, { 
    foreignKey: 'userId', 
    as: 'user' 
  });
  Submission.belongsTo(Problem, { 
    foreignKey: 'problemId', 
    as: 'problem' 
  });
  Submission.hasMany(SubmissionTestcaseResult, {
    foreignKey: 'submissionId',
    as: 'testcaseResults'
  });

  // Testcase relationships
  Testcase.belongsTo(Problem, { 
    foreignKey: 'problemId', 
    as: 'problem' 
  });
  Testcase.hasMany(SubmissionTestcaseResult, {
    foreignKey: 'testcaseId',
    as: 'results'
  });

  // Token relationships
  Token.belongsTo(User, { 
    foreignKey: 'userId', 
    as: 'user' 
  });

  // AIReview relationships
  AIReview.belongsTo(User, { 
    foreignKey: 'userId', 
    as: 'user' 
  });
  AIReview.belongsTo(Problem, { 
    foreignKey: 'problemId', 
    as: 'problem' 
  });

  // SubmissionTestcaseResult relationships
  SubmissionTestcaseResult.belongsTo(Submission, {
    foreignKey: 'submissionId',
    as: 'submission'
  });
  SubmissionTestcaseResult.belongsTo(Testcase, {
    foreignKey: 'testcaseId',
    as: 'testcase'
  });

  console.log('✅ Model associations defined successfully');
};

/**
 * Get models with their associations for repository initialization
 */
export const getModelsWithAssociations = () => {
  return {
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
};
