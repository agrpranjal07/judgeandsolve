import { AppError } from '../errors/AppError.js';
import { JudgeServiceClient } from './JudgeServiceClient.js';
import { Redis } from 'ioredis';

export interface QueueJob {
  id: string;
  type: 'submission' | 'test_sample';
  data: any;
  priority: number;
  attempts: number;
  maxAttempts: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  error?: string;
  result?: any;
}

export interface RedisConfig {
  host: string;
  port: number;
  password?: string;
  db: number;
}

export class RedisQueueService {
  private redis: Redis;
  private isProcessing = false;
  private processingInterval: NodeJS.Timeout | null = null;

  constructor(
    private judgeServiceClient: JudgeServiceClient,
    private submissionRepository: any, // ISubmissionRepository
    redisConfig?: RedisConfig
  ) {
    // Initialize Redis client with config or environment variables
    const config = redisConfig || {
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
      password: process.env.REDIS_PASSWORD,
      db: parseInt(process.env.REDIS_DB || '0')
    };

    this.redis = new Redis({
      host: config.host,
      port: config.port,
      password: config.password,
      db: config.db,
      enableReadyCheck: false,
      maxRetriesPerRequest: null,
    });

    this.startProcessing();
  }

  /**
   * Add a job to the queue
   */
  async addJob(job: Omit<QueueJob, 'id' | 'status' | 'createdAt' | 'attempts'>): Promise<string> {
    const jobId = this.generateJobId();
    const queueJob: QueueJob = {
      ...job,
      id: jobId,
      status: 'pending',
      attempts: 0,
      createdAt: new Date()
    };

    // Store job data
    await this.redis.set(`job:${jobId}`, JSON.stringify(queueJob));

    // Add to appropriate queue based on priority
    const queueName = this.getQueueName(job.priority);
    await this.redis.lpush(queueName, jobId);

    console.log(`Job ${jobId} added to queue ${queueName}`);
    return jobId;
  }

  /**
   * Add submission to judge queue
   */
  async queueSubmission(submissionData: {
    submissionId: string;
    code: string;
    language: string;
    problemId: string;
    testcases: any[];
    timeLimit?: number;
    memoryLimit?: number;
  }): Promise<string> {
    return await this.addJob({
      type: 'submission',
      data: submissionData,
      priority: 1, // Normal priority
      maxAttempts: 3
    });
  }

  /**
   * Add sample code test to queue
   */
  async queueSampleTest(testData: {
    code: string;
    language: string;
    input: string;
    expectedOutput?: string;
  }): Promise<string> {
    return await this.addJob({
      type: 'test_sample',
      data: testData,
      priority: 0, // High priority for interactive testing
      maxAttempts: 2
    });
  }

  /**
   * Get job status
   */
  async getJobStatus(jobId: string): Promise<QueueJob | null> {
    const jobData = await this.redis.get(`job:${jobId}`);
    return jobData ? JSON.parse(jobData) : null;
  }

  /**
   * Get queue statistics
   */
  async getQueueStats(): Promise<{
    highPriority: number;
    normalPriority: number;
    lowPriority: number;
    processing: number;
    failed: number;
  }> {
    return {
      highPriority: await this.redis.llen('queue:high'),
      normalPriority: await this.redis.llen('queue:normal'),
      lowPriority: await this.redis.llen('queue:low'),
      processing: await this.redis.llen('processing'),
      failed: await this.redis.llen('failed')
    };
  }

  /**
   * Start processing jobs
   */
  private startProcessing(): void {
    if (this.isProcessing) return;
    
    this.isProcessing = true;
    this.processingInterval = setInterval(async () => {
      await this.processNextJob();
    }, 1000); // Check for jobs every second

    console.log('Redis queue processing started');
  }

  /**
   * Stop processing jobs
   */
  stopProcessing(): void {
    this.isProcessing = false;
    if (this.processingInterval) {
      clearInterval(this.processingInterval);
      this.processingInterval = null;
    }
    console.log('Redis queue processing stopped');
  }

  /**
   * Process the next job in queue
   */
  private async processNextJob(): Promise<void> {
    if (!this.isProcessing) return;

    try {
      // Check queues in priority order
      const queues = ['queue:high', 'queue:normal', 'queue:low'];
      
      for (const queueName of queues) {
        const result = await this.redis.brpop(queueName, 1);
        if (result) {
          const [, jobId] = result;
          await this.processJob(jobId);
          return;
        }
      }
    } catch (error) {
      console.error('Error processing queue:', error);
    }
  }

  /**
   * Process a specific job
   */
  private async processJob(jobId: string): Promise<void> {
    const jobData = await this.redis.get(`job:${jobId}`);
    if (!jobData) return;

    const job: QueueJob = JSON.parse(jobData);
    
    try {
      // Update job status
      job.status = 'processing';
      job.startedAt = new Date();
      job.attempts++;
      await this.redis.set(`job:${jobId}`, JSON.stringify(job));

      // Add to processing queue
      await this.redis.lpush('processing', jobId);

      // Process based on job type
      let result: any;
      switch (job.type) {
        case 'submission':
          result = await this.processSubmissionJob(job);
          break;
        case 'test_sample':
          result = await this.processSampleTestJob(job);
          break;
        default:
          throw new Error(`Unknown job type: ${job.type}`);
      }

      // Job completed successfully
      job.status = 'completed';
      job.completedAt = new Date();
      job.result = result;
      await this.redis.set(`job:${jobId}`, JSON.stringify(job));

      console.log(`Job ${jobId} completed successfully`);

    } catch (error) {
      // Job failed
      job.status = 'failed';
      job.error = error instanceof Error ? error.message : 'Unknown error';
      
      if (job.attempts < job.maxAttempts) {
        // Retry the job
        job.status = 'pending';
        const queueName = this.getQueueName(job.priority);
        await this.redis.lpush(queueName, jobId);
        console.log(`Job ${jobId} failed, retrying (attempt ${job.attempts}/${job.maxAttempts})`);
      } else {
        // Max attempts reached
        await this.redis.lpush('failed', jobId);
        console.log(`Job ${jobId} failed permanently after ${job.attempts} attempts`);
      }

      await this.redis.set(`job:${jobId}`, JSON.stringify(job));
    } finally {
      // Remove from processing queue
      // In real Redis, would use LREM
    }
  }

  /**
   * Process submission job
   */
  private async processSubmissionJob(job: QueueJob): Promise<any> {
    const { submissionId, code, language, problemId, testcases, timeLimit, memoryLimit } = job.data;

    console.log(`Processing submission ${submissionId} for problem ${problemId}`);

    // Submit to judge service
    const judgeResult = await this.judgeServiceClient.submitForJudging({
      submissionId,
      code,
      language,
      testcases,
      timeLimit,
      memoryLimit
    });

    // Update submission in database
    await this.submissionRepository.update(submissionId, {
      verdict: judgeResult.verdict,
      executionTime: judgeResult.overallRuntime,
      memoryUsed: judgeResult.overallMemory,
      testcasesPassed: judgeResult.testcaseResults.filter(tc => tc.passed).length,
      totalTestcases: testcases.length,
      judgedAt: new Date(),
      status: 'completed',
      testcaseResults: judgeResult.testcaseResults,
      compilationError: judgeResult.compilationError
    });

    return judgeResult;
  }

  /**
   * Process sample test job
   */
  private async processSampleTestJob(job: QueueJob): Promise<any> {
    const { code, language, input, expectedOutput } = job.data;

    console.log(`Processing sample test for ${language} code`);

    // Test sample code
    const testResult = await this.judgeServiceClient.testSampleCode({
      code,
      language,
      input,
      expectedOutput
    });

    return testResult;
  }

  /**
   * Generate unique job ID
   */
  private generateJobId(): string {
    return `job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get queue name based on priority
   */
  private getQueueName(priority: number): string {
    if (priority <= 0) return 'queue:high';
    if (priority <= 1) return 'queue:normal';
    return 'queue:low';
  }

  /**
   * Health check for queue service
   */
  async healthCheck(): Promise<{
    status: 'healthy' | 'unhealthy';
    queueStats: any;
    judgeServiceStatus: string;
  }> {
    try {
      const queueStats = await this.getQueueStats();
      
      let judgeServiceStatus = 'healthy';
      try {
        await this.judgeServiceClient.healthCheck();
      } catch (error) {
        judgeServiceStatus = 'unhealthy';
      }

      return {
        status: 'healthy',
        queueStats,
        judgeServiceStatus
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        queueStats: null,
        judgeServiceStatus: 'unknown'
      };
    }
  }

  /**
   * Clear failed jobs (admin function)
   */
  async clearFailedJobs(): Promise<number> {
    const failedCount = await this.redis.llen('failed');
    await this.redis.del('failed');
    return failedCount;
  }

  /**
   * Retry failed jobs
   */
  async retryFailedJobs(maxJobs = 10): Promise<number> {
    let retried = 0;
    
    for (let i = 0; i < maxJobs; i++) {
      const result = await this.redis.brpop('failed', 1);
      if (!result) break;
      
      const [, jobId] = result;
      const jobData = await this.redis.get(`job:${jobId}`);
      if (!jobData) continue;
      
      const job: QueueJob = JSON.parse(jobData);
      
      // Reset job for retry
      job.status = 'pending';
      job.attempts = 0;
      job.error = undefined;
      job.startedAt = undefined;
      job.completedAt = undefined;
      
      await this.redis.set(`job:${jobId}`, JSON.stringify(job));
      
      const queueName = this.getQueueName(job.priority);
      await this.redis.lpush(queueName, jobId);
      
      retried++;
    }
    
    return retried;
  }
}
