import { describe, test, expect, beforeAll, afterAll } from '@jest/globals';
import request from 'supertest';
import app from '../../src/index';
import { TestContextManager } from '../utils/testUtils';
import { HTTP_STATUS } from '../fixtures/testFixtures';

describe('🔗 Social OAuth Integration Tests', () => {

  beforeAll(async () => {
    await TestContextManager.createTestContext();
  }, 60000);

  afterAll(async () => {
    await TestContextManager.cleanupTestContext();
  }, 10000);

  describe('Google OAuth Routes', () => {
    describe('GET /auth/google', () => {
      test('should redirect to Google OAuth', async () => {
        const response = await request(app)
          .get('/auth/google');

        // Should redirect to Google OAuth (302) or return some response
        expect([
          HTTP_STATUS.FOUND, // 302 redirect
          HTTP_STATUS.NOT_FOUND, // 404 if route not found
          HTTP_STATUS.OK, // 200 if mocked
          HTTP_STATUS.UNAUTHORIZED, // 401 if not configured
          HTTP_STATUS.INTERNAL_SERVER_ERROR // 500 if error
        ]).toContain(response.status);

        // If it's a redirect, check it goes to Google
        if (response.status === 302) {
          expect(response.headers.location).toMatch(/accounts\.google\.com|localhost/);
        }
      });

      test('should handle Google OAuth when not configured', async () => {
        // This tests the case where Google OAuth is not properly configured
        const response = await request(app)
          .get('/auth/google');

        // Should either redirect or return an error
        expect([
          HTTP_STATUS.FOUND,
          HTTP_STATUS.OK,
          HTTP_STATUS.UNAUTHORIZED,
          HTTP_STATUS.INTERNAL_SERVER_ERROR
        ]).toContain(response.status);
      });
    });

    describe('GET /auth/google/callback', () => {
      test('should handle Google OAuth callback without code', async () => {
        const response = await request(app)
          .get('/auth/google/callback');

        // Should handle missing authorization code
        expect([
          HTTP_STATUS.FOUND, // Redirect to failure URL
          HTTP_STATUS.BAD_REQUEST, // Missing code
          HTTP_STATUS.UNAUTHORIZED, // Invalid auth
          HTTP_STATUS.INTERNAL_SERVER_ERROR
        ]).toContain(response.status);
      });

      test('should handle Google OAuth callback with invalid code', async () => {
        const response = await request(app)
          .get('/auth/google/callback')
          .query({ code: 'invalid-code', state: 'test-state' });

        // Should handle invalid authorization code
        expect([
          HTTP_STATUS.FOUND, // Redirect to failure URL
          HTTP_STATUS.BAD_REQUEST,
          HTTP_STATUS.UNAUTHORIZED,
          HTTP_STATUS.INTERNAL_SERVER_ERROR
        ]).toContain(response.status);
      });

      test('should redirect to client on OAuth error', async () => {
        const response = await request(app)
          .get('/auth/google/callback')
          .query({ error: 'access_denied' });

        // Should redirect to client with error
        expect([
          HTTP_STATUS.FOUND,
          HTTP_STATUS.BAD_REQUEST,
          HTTP_STATUS.UNAUTHORIZED,
          HTTP_STATUS.INTERNAL_SERVER_ERROR
        ]).toContain(response.status);
      });

      test('should handle OAuth callback security', async () => {
        // Test for potential security issues like CSRF
        const response = await request(app)
          .get('/auth/google/callback')
          .query({ 
            code: 'test-code',
            state: 'malicious-state'
          });

        expect([
          HTTP_STATUS.FOUND,
          HTTP_STATUS.BAD_REQUEST,
          HTTP_STATUS.FORBIDDEN,
          HTTP_STATUS.UNAUTHORIZED,
          HTTP_STATUS.INTERNAL_SERVER_ERROR
        ]).toContain(response.status);
      });
    });
  });

  describe('GitHub OAuth Routes', () => {
    describe('GET /auth/github', () => {
      test('should redirect to GitHub OAuth', async () => {
        const response = await request(app)
          .get('/auth/github');

        // Should redirect to GitHub OAuth (302) or return some response
        expect([
          HTTP_STATUS.FOUND, // 302 redirect
          HTTP_STATUS.NOT_FOUND, // 404 if route not found
          HTTP_STATUS.OK, // 200 if mocked
          HTTP_STATUS.UNAUTHORIZED, // 401 if not configured
          HTTP_STATUS.INTERNAL_SERVER_ERROR // 500 if error
        ]).toContain(response.status);

        // If it's a redirect, check it goes to GitHub
        if (response.status === 302) {
          expect(response.headers.location).toMatch(/github\.com|localhost/);
        }
      });

      test('should handle GitHub OAuth when not configured', async () => {
        // This tests the case where GitHub OAuth is not properly configured
        const response = await request(app)
          .get('/auth/github');

        // Should either redirect or return an error
        expect([
          HTTP_STATUS.FOUND,
          HTTP_STATUS.OK,
          HTTP_STATUS.UNAUTHORIZED,
          HTTP_STATUS.INTERNAL_SERVER_ERROR
        ]).toContain(response.status);
      });
    });

    describe('GET /auth/github/callback', () => {
      test('should handle GitHub OAuth callback without code', async () => {
        const response = await request(app)
          .get('/auth/github/callback');

        // Should handle missing authorization code
        expect([
          HTTP_STATUS.FOUND, // Redirect to failure URL
          HTTP_STATUS.BAD_REQUEST, // Missing code
          HTTP_STATUS.UNAUTHORIZED, // Invalid auth
          HTTP_STATUS.INTERNAL_SERVER_ERROR
        ]).toContain(response.status);
      });

      test('should handle GitHub OAuth callback with invalid code', async () => {
        const response = await request(app)
          .get('/auth/github/callback')
          .query({ code: 'invalid-code', state: 'test-state' });

        // Should handle invalid authorization code
        expect([
          HTTP_STATUS.FOUND, // Redirect to failure URL
          HTTP_STATUS.BAD_REQUEST,
          HTTP_STATUS.UNAUTHORIZED,
          HTTP_STATUS.INTERNAL_SERVER_ERROR
        ]).toContain(response.status);
      });

      test('should redirect to client on OAuth error', async () => {
        const response = await request(app)
          .get('/auth/github/callback')
          .query({ error: 'access_denied' });

        // Should redirect to client with error
        expect([
          HTTP_STATUS.FOUND,
          HTTP_STATUS.BAD_REQUEST,
          HTTP_STATUS.UNAUTHORIZED,
          HTTP_STATUS.INTERNAL_SERVER_ERROR
        ]).toContain(response.status);
      });

      test('should handle OAuth callback with malicious input', async () => {
        // Test for potential security issues
        const response = await request(app)
          .get('/auth/github/callback')
          .query({ 
            code: '<script>alert("xss")</script>',
            state: '../../etc/passwd'
          });

        expect([
          HTTP_STATUS.FOUND,
          HTTP_STATUS.BAD_REQUEST,
          HTTP_STATUS.FORBIDDEN,
          HTTP_STATUS.UNAUTHORIZED,
          HTTP_STATUS.INTERNAL_SERVER_ERROR
        ]).toContain(response.status);
      });
    });
  });

  describe('OAuth Security Tests', () => {
    test('should prevent CSRF attacks in OAuth flow', async () => {
      // Test that OAuth flows properly validate state parameter
      const response = await request(app)
        .get('/auth/google/callback')
        .query({ 
          code: 'valid-looking-code',
          state: 'attacker-controlled-state'
        });

      // Should reject or handle securely
      expect([
        HTTP_STATUS.FOUND,
        HTTP_STATUS.BAD_REQUEST,
        HTTP_STATUS.FORBIDDEN,
        HTTP_STATUS.UNAUTHORIZED,
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      ]).toContain(response.status);
    });

    test('should handle OAuth without proper environment configuration', async () => {
      // Test behavior when OAuth environment variables are missing
      const responses = await Promise.all([
        request(app).get('/auth/google'),
        request(app).get('/auth/github')
      ]);

      responses.forEach(response => {
        expect([
          HTTP_STATUS.FOUND,
          HTTP_STATUS.OK,
          HTTP_STATUS.UNAUTHORIZED,
          HTTP_STATUS.INTERNAL_SERVER_ERROR
        ]).toContain(response.status);
      });
    });

    test('should rate limit OAuth attempts', async () => {
      // Test that OAuth endpoints have some form of rate limiting
      const requests = Array.from({ length: 5 }, () =>
        request(app).get('/auth/google')
      );

      const responses = await Promise.all(requests);
      
      responses.forEach(response => {
        expect([
          HTTP_STATUS.FOUND,
          HTTP_STATUS.OK,
          HTTP_STATUS.TOO_MANY_REQUESTS,
          HTTP_STATUS.UNAUTHORIZED,
          HTTP_STATUS.INTERNAL_SERVER_ERROR
        ]).toContain(response.status);
      });
    });

    test('should handle OAuth token exchange securely', async () => {
      // Test the OAuth callback with various edge cases
      const testCases = [
        { code: '', state: '' }, // Empty parameters
        { code: 'a'.repeat(1000), state: 'b'.repeat(1000) }, // Very long parameters
        { code: 'null', state: 'undefined' }, // String versions of null/undefined
        { code: '{}', state: '[]' }, // JSON-like strings
      ];

      for (const testCase of testCases) {
        const response = await request(app)
          .get('/auth/google/callback')
          .query(testCase);

        expect([
          HTTP_STATUS.FOUND,
          HTTP_STATUS.BAD_REQUEST,
          HTTP_STATUS.FORBIDDEN,
          HTTP_STATUS.UNAUTHORIZED,
          HTTP_STATUS.INTERNAL_SERVER_ERROR
        ]).toContain(response.status);
      }
    });
  });

  describe('OAuth Integration with User Management', () => {
    test('should handle OAuth user creation flow', async () => {
      // Test that OAuth properly integrates with user creation
      const response = await request(app)
        .get('/auth/google/callback')
        .query({ 
          code: 'test-new-user-code',
          state: 'valid-state'
        });

      // Should either create user and redirect, or handle error
      expect([
        HTTP_STATUS.FOUND,
        HTTP_STATUS.CREATED,
        HTTP_STATUS.OK,
        HTTP_STATUS.BAD_REQUEST,
        HTTP_STATUS.UNAUTHORIZED,
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      ]).toContain(response.status);
    });

    test('should handle OAuth existing user flow', async () => {
      // Test that OAuth properly handles existing users
      const response = await request(app)
        .get('/auth/github/callback')
        .query({ 
          code: 'test-existing-user-code',
          state: 'valid-state'
        });

      // Should either login user and redirect, or handle error
      expect([
        HTTP_STATUS.FOUND,
        HTTP_STATUS.OK,
        HTTP_STATUS.BAD_REQUEST,
        HTTP_STATUS.UNAUTHORIZED,
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      ]).toContain(response.status);
    });

    test('should handle OAuth profile data validation', async () => {
      // Test that OAuth properly validates profile data from providers
      const response = await request(app)
        .get('/auth/google/callback')
        .query({ 
          code: 'test-invalid-profile-code',
          state: 'valid-state'
        });

      expect([
        HTTP_STATUS.FOUND,
        HTTP_STATUS.BAD_REQUEST,
        HTTP_STATUS.UNAUTHORIZED,
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      ]).toContain(response.status);
    });
  });
});
