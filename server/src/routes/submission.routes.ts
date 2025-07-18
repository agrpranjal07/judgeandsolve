import express from "express";
import { authenticateJWT } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/authorize.js";
import { loadProblemData, loadSubmissionData } from "../middleware/loadResource.js";
import {
  submitCode,
  listUserSubmissions,
  getSubmissionById,
  getProblemSubmissions,
  getRecentSubmissions,
  getUserSolvedProblems,
  testSampleCode,
  setSubmissionReviewNote,
} from "../controllers/submission.controller.js";

const submissionRouter = express.Router();

submissionRouter.post("/submissions", authenticateJWT, submitCode);
submissionRouter.get("/submissions", authenticateJWT, listUserSubmissions);
submissionRouter.get("/submissions/:id", authenticateJWT, loadSubmissionData, authorize('submission', 'can_view'), getSubmissionById);
submissionRouter.post("/submissions/review/:id", authenticateJWT, loadSubmissionData, authorize('submission', 'can_edit'), setSubmissionReviewNote);
submissionRouter.get("/problems/:problemId/submissions", authenticateJWT, loadProblemData, authorize('problem', 'can_view'), getProblemSubmissions);
submissionRouter.post("/submissions/testcases", authenticateJWT, testSampleCode);
submissionRouter.get("/recentSubmissions", authenticateJWT, getRecentSubmissions);
submissionRouter.get("/users/solved-problems", authenticateJWT, getUserSolvedProblems);
export default submissionRouter; 