import { sequelize } from '../../src/config/database.js';
import { QueryTypes } from 'sequelize';
import '../../src/models/index.js';

export class TestSetup {
  static async setupDatabase(): Promise<void> {
    try {
      // Authenticate connection
      await sequelize.authenticate();
      console.log('Test database connected successfully');

      // Sync database with force: true to recreate tables
      await sequelize.sync({ force: true });
      console.log('Test database synced successfully');
    } catch (error) {
      console.error('Test database setup failed:', error);
      throw error;
    }
  }

  static async teardownDatabase(): Promise<void> {
    try {
      // Drop all tables
      await sequelize.drop();
      console.log('Test database cleaned up');
      
      // Close connection
      await sequelize.close();
      console.log('Test database connection closed');
    } catch (error) {
      console.error('Test database teardown failed:', error);
      throw error;
    }
  }

  static async cleanDatabase() {
    try {
      // Get all table names from the current database
      const [results] = await sequelize.query(`
        SELECT tablename FROM pg_tables 
        WHERE schemaname = 'public' 
        AND tablename NOT LIKE 'pg_%' 
        AND tablename != 'information_schema'
      `, { type: QueryTypes.SELECT });
      
      const tableNames = (results as Array<{ tablename: string }>).map(table => table.tablename);
      
      // Truncate all tables with CASCADE to handle foreign keys
      for (const tableName of tableNames) {
        await sequelize.query(`TRUNCATE TABLE "${tableName}" RESTART IDENTITY CASCADE`, { raw: true });
      }
      
      console.log('Test database cleaned');
    } catch (error) {
      console.error('Test database cleanup failed:', error);
      // Don't throw error to allow tests to continue
    }
  }

  static async createTestUser(userData: any = {}) {
    const User = sequelize.models.User;
    const defaultUser = {
      username: 'testuser',
      email: 'test@example.com',
      password: 'Test123!@#',
      usertype: 'User',
      ...userData
    };
    
    return await User.create(defaultUser);
  }

  static async createTestProblem(problemData: any = {}, userId?: string) {
    const Problem = sequelize.models.Problem;
    let user = userId;
    
    if (!user) {
      const testUser = await TestSetup.createTestUser();
      user = (testUser as any).id;
    }
    
    const defaultProblem = {
      title: 'Test Problem',
      description: 'This is a test problem for testing purposes',
      difficulty: 'easy',
      category: 'array',
      timeLimit: 1000,
      memoryLimit: 256,
      tags: ['test', 'array'],
      createdBy: user,
      ...problemData
    };
    
    return await Problem.create(defaultProblem);
  }
}
