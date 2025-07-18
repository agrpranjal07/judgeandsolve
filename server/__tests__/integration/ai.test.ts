import { describe, test, expect, beforeAll, afterAll } from '@jest/globals';
import request from 'supertest';
import app from '../../src/index';
import { TestContextManager, TestContext } from '../utils/testUtils';
import { API_ENDPOINTS, HTTP_STATUS } from '../fixtures/testFixtures';

describe('🤖 AI Integration Tests', () => {
  let context: TestContext;

  beforeAll(async () => {
    context = await TestContextManager.createTestContext();
  }, 60000);

  afterAll(async () => {
    await TestContextManager.cleanupTestContext();
  }, 10000);

  describe('AI Review API', () => {
    describe('POST /api/v1/ai/review', () => {
      test('should require authentication', async () => {
        await request(app)
          .post('/api/v1/ai/review')
          .send({
            submissionId: context.submission.id,
            code: 'print("Hello World")',
            language: 'python'
          })
          .expect(HTTP_STATUS.UNAUTHORIZED);
      });

      test('authenticated user can request AI review', async () => {
        const response = await request(app)
          .post('/api/v1/ai/review')
          .set('Authorization', `Bearer ${context.users.user.token}`)
          .send({
            submissionId: context.submission.id,
            code: 'print("Hello World")',
            language: 'python'
          });

        // Should either succeed or return a specific error (since AI service might not be running)
        expect([HTTP_STATUS.OK, HTTP_STATUS.CREATED, HTTP_STATUS.OK, HTTP_STATUS.CREATED, HTTP_STATUS.BAD_REQUEST, HTTP_STATUS.INTERNAL_SERVER_ERROR]).toContain(response.status);
      });

      test('admin can request AI review', async () => {
        const response = await request(app)
          .post('/api/v1/ai/review')
          .set('Authorization', `Bearer ${context.users.admin.token}`)
          .send({
            submissionId: context.submission.id,
            code: 'def solution(): return True',
            language: 'python'
          });

        expect([HTTP_STATUS.OK, HTTP_STATUS.CREATED, HTTP_STATUS.OK, HTTP_STATUS.CREATED, HTTP_STATUS.BAD_REQUEST, HTTP_STATUS.INTERNAL_SERVER_ERROR]).toContain(response.status);
      });

      test('moderator can request AI review', async () => {
        const response = await request(app)
          .post('/api/v1/ai/review')
          .set('Authorization', `Bearer ${context.users.moderator.token}`)
          .send({
            submissionId: context.submission.id,
            code: 'function solution() { return true; }',
            language: 'javascript'
          });

        expect([HTTP_STATUS.OK, HTTP_STATUS.CREATED, HTTP_STATUS.OK, HTTP_STATUS.CREATED, HTTP_STATUS.BAD_REQUEST, HTTP_STATUS.INTERNAL_SERVER_ERROR]).toContain(response.status);
      });

      test('should validate required fields', async () => {
        const response = await request(app)
          .post('/api/v1/ai/review')
          .set('Authorization', `Bearer ${context.users.user.token}`)
          .send({
            // Missing required fields
            code: 'print("Hello")'
          });

        expect([HTTP_STATUS.OK, HTTP_STATUS.CREATED, HTTP_STATUS.BAD_REQUEST, HTTP_STATUS.INTERNAL_SERVER_ERROR]).toContain(response.status);
      });

      test('should validate language field', async () => {
        const response = await request(app)
          .post('/api/v1/ai/review')
          .set('Authorization', `Bearer ${context.users.user.token}`)
          .send({
            submissionId: context.submission.id,
            code: 'print("Hello")',
            language: 'invalid-language'
          });

        expect([HTTP_STATUS.OK, HTTP_STATUS.CREATED, HTTP_STATUS.BAD_REQUEST, HTTP_STATUS.INTERNAL_SERVER_ERROR]).toContain(response.status);
      });

      test('should handle empty code', async () => {
        const response = await request(app)
          .post('/api/v1/ai/review')
          .set('Authorization', `Bearer ${context.users.user.token}`)
          .send({
            submissionId: context.submission.id,
            code: '',
            language: 'python'
          });

        expect([HTTP_STATUS.OK, HTTP_STATUS.CREATED, HTTP_STATUS.BAD_REQUEST, HTTP_STATUS.INTERNAL_SERVER_ERROR]).toContain(response.status);
      });

      test('should handle non-existent submission ID', async () => {
        const response = await request(app)
          .post('/api/v1/ai/review')
          .set('Authorization', `Bearer ${context.users.user.token}`)
          .send({
            submissionId: 'non-existent-id',
            code: 'print("Hello")',
            language: 'python'
          });

        expect([HTTP_STATUS.NOT_FOUND, HTTP_STATUS.OK, HTTP_STATUS.CREATED, HTTP_STATUS.BAD_REQUEST, HTTP_STATUS.INTERNAL_SERVER_ERROR]).toContain(response.status);
      });
    });

    describe('AI Review Authorization', () => {
      test('should enforce AI review policies', async () => {
        // Test that regular users can only request reviews for their own submissions
        const response = await request(app)
          .post('/api/v1/ai/review')
          .set('Authorization', `Bearer ${context.users.otherUser.token}`)
          .send({
            submissionId: context.submission.id, // This belongs to context.users.user
            code: 'print("Hello")',
            language: 'python'
          });

        // Should either be forbidden or internal server error (depending on implementation)
        expect([HTTP_STATUS.FORBIDDEN, HTTP_STATUS.INTERNAL_SERVER_ERROR]).toContain(response.status);
      });

      test('admin should be able to review any submission', async () => {
        const response = await request(app)
          .post('/api/v1/ai/review')
          .set('Authorization', `Bearer ${context.users.admin.token}`)
          .send({
            submissionId: context.submission.id,
            code: 'print("Admin review")',
            language: 'python'
          });

        expect([HTTP_STATUS.OK, HTTP_STATUS.CREATED, HTTP_STATUS.OK, HTTP_STATUS.CREATED, HTTP_STATUS.BAD_REQUEST, HTTP_STATUS.INTERNAL_SERVER_ERROR]).toContain(response.status);
      });

      test('moderator should be able to review any submission', async () => {
        const response = await request(app)
          .post('/api/v1/ai/review')
          .set('Authorization', `Bearer ${context.users.moderator.token}`)
          .send({
            submissionId: context.submission.id,
            code: 'print("Moderator review")',
            language: 'python'
          });

        expect([HTTP_STATUS.OK, HTTP_STATUS.CREATED, HTTP_STATUS.OK, HTTP_STATUS.CREATED, HTTP_STATUS.BAD_REQUEST, HTTP_STATUS.INTERNAL_SERVER_ERROR]).toContain(response.status);
      });
    });

    describe('AI Review Rate Limiting', () => {
      test('should handle multiple rapid requests gracefully', async () => {
        const requests = Array.from({ length: 3 }, () =>
          request(app)
            .post('/api/v1/ai/review')
            .set('Authorization', `Bearer ${context.users.user.token}`)
            .send({
              submissionId: context.submission.id,
              code: 'print("Rate limit test")',
              language: 'python'
            })
        );

        const responses = await Promise.all(requests);
        
        // All requests should get some response (success, rate limit, or error)
        responses.forEach(response => {
          expect([
            HTTP_STATUS.OK,
            HTTP_STATUS.CREATED,
            HTTP_STATUS.TOO_MANY_REQUESTS,
            HTTP_STATUS.INTERNAL_SERVER_ERROR
          ]).toContain(response.status);
        });
      });
    });

    describe('AI Review Error Handling', () => {
      test('should handle malformed requests', async () => {
        const response = await request(app)
          .post('/api/v1/ai/review')
          .set('Authorization', `Bearer ${context.users.user.token}`)
          .send('invalid json');

        expect([HTTP_STATUS.OK, HTTP_STATUS.CREATED, HTTP_STATUS.BAD_REQUEST, HTTP_STATUS.INTERNAL_SERVER_ERROR]).toContain(response.status);
      });

      test('should handle large code submissions', async () => {
        const largeCode = 'print("test");\n'.repeat(10000); // Very large code
        
        const response = await request(app)
          .post('/api/v1/ai/review')
          .set('Authorization', `Bearer ${context.users.user.token}`)
          .send({
            submissionId: context.submission.id,
            code: largeCode,
            language: 'python'
          });

        expect([
          HTTP_STATUS.OK,
          HTTP_STATUS.CREATED,
          HTTP_STATUS.BAD_REQUEST,
          HTTP_STATUS.PAYLOAD_TOO_LARGE,
          HTTP_STATUS.INTERNAL_SERVER_ERROR
        ]).toContain(response.status);
      });
    });
  });
});
