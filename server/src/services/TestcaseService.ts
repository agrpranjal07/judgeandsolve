import { ITestcaseService } from '../interfaces/ITestcaseService.js';
import TestcaseModel from '../models/testcase.model.js';
import { 
  NotFoundError, 
  ValidationError,
  DatabaseError,
  DomainError
} from '../errors/UnifiedErrors.js';

interface TestcaseData {
  id: string;
  problemId: string;
  input: string;
  output: string;
  isSample: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

interface CreateTestcaseData {
  input: string;
  output: string;
  isSample: boolean;
}

interface UpdateTestcaseData {
  input?: string;
  output?: string;
  isSample?: boolean;
}

export class TestcaseService implements ITestcaseService {
  /**
   * Get public/sample testcases for a problem with proper typing
   */
  async getPublicTestcases(problemId: string): Promise<TestcaseData[]> {
    try {
      if (!problemId) {
        throw new ValidationError('Problem ID is required');
      }

      const testcases = await TestcaseModel.findAll({
        where: {
          problemId,
          isSample: true
        },
        attributes: ['id', 'problemId', 'input', 'output', 'isSample', 'createdAt'],
        order: [['createdAt', 'ASC']]
      });

      return testcases.map(testcase => testcase.toJSON() as TestcaseData);
    } catch (error) {
      if (error instanceof DomainError) {
        throw error;
      }
      throw new DatabaseError('Failed to retrieve public testcases', error as Error);
    }
  }

  /**
   * Get all testcases for a problem (including hidden) with proper typing
   */
  async getAllTestcases(problemId: string): Promise<TestcaseData[]> {
    try {
      if (!problemId) {
        throw new ValidationError('Problem ID is required');
      }

      const testcases = await TestcaseModel.findAll({
        where: {
          problemId
        },
        attributes: ['id', 'problemId', 'input', 'output', 'isSample', 'createdAt'],
        order: [['createdAt', 'ASC']]
      });

      return testcases.map(testcase => testcase.toJSON() as TestcaseData);
    } catch (error) {
      if (error instanceof DomainError) {
        throw error;
      }
      throw new DatabaseError('Failed to retrieve testcases', error as Error);
    }
  }

  /**
   * Create a new testcase for a problem with proper typing
   */
  async createTestcase(problemId: string, data: CreateTestcaseData): Promise<TestcaseData> {
    try {
      if (!problemId) {
        throw new ValidationError('Problem ID is required');
      }

      if (!data.input || !data.output) {
        throw new ValidationError('Input and output are required');
      }

      const testcase = await TestcaseModel.create({
        problemId,
        input: data.input,
        output: data.output,
        isSample: data.isSample || false
      });

      return testcase.toJSON() as TestcaseData;
    } catch (error) {
      if (error instanceof DomainError) {
        throw error;
      }
      throw new DatabaseError('Failed to create testcase', error as Error);
    }
  }

  /**
   * Update an existing testcase with proper typing
   */
  async updateTestcase(testcaseId: string, data: UpdateTestcaseData): Promise<TestcaseData> {
    try {
      if (!testcaseId) {
        throw new ValidationError('Testcase ID is required');
      }

      if (Object.keys(data).length === 0) {
        throw new ValidationError('At least one field must be provided for update');
      }

      const testcase = await TestcaseModel.findByPk(testcaseId);
      if (!testcase) {
        throw new NotFoundError('Testcase not found');
      }

      const updateData: Partial<{
        input: string;
        output: string;
        isSample: boolean;
      }> = {};
      
      if (data.input !== undefined) updateData.input = data.input;
      if (data.output !== undefined) updateData.output = data.output;
      if (data.isSample !== undefined) updateData.isSample = data.isSample;

      await testcase.update(updateData);
      await testcase.reload();

      return testcase.toJSON() as TestcaseData;
    } catch (error) {
      if (error instanceof DomainError) {
        throw error;
      }
      throw new DatabaseError('Failed to update testcase', error as Error);
    }
  }

  /**
   * Delete a testcase
   */
  async deleteTestcase(testcaseId: string): Promise<void> {
    try {
      if (!testcaseId) {
        throw new ValidationError('Testcase ID is required');
      }

      const testcase = await TestcaseModel.findByPk(testcaseId);
      if (!testcase) {
        throw new NotFoundError('Testcase not found');
      }

      await testcase.destroy();
    } catch (error) {
      if (error instanceof DomainError) {
        throw error;
      }
      throw new DatabaseError('Failed to delete testcase', error as Error);
    }
  }

  /**
   * Get testcase by ID with proper typing
   */
  async getTestcaseById(testcaseId: string): Promise<TestcaseData> {
    try {
      if (!testcaseId) {
        throw new ValidationError('Testcase ID is required');
      }

      const testcase = await TestcaseModel.findByPk(testcaseId, {
        attributes: ['id', 'problemId', 'input', 'output', 'isSample', 'createdAt']
      });

      if (!testcase) {
        throw new NotFoundError('Testcase not found');
      }

      return testcase.toJSON() as TestcaseData;
    } catch (error) {
      if (error instanceof DomainError) {
        throw error;
      }
      throw new DatabaseError('Failed to retrieve testcase', error as Error);
    }
  }
}

export default TestcaseService;
