const { Queue, Worker, QueueEvents, JobsOptions } = require('bullmq');
const IORedis = require('ioredis');
const Job = require('../models/Job');
const ImportLog = require('../models/ImportLog');

const connection = new IORedis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
});

const JOB_QUEUE_NAME = 'job-import-queue';

let jobQueue;
let queueEvents;

function getJobQueue() {
  if (!jobQueue) {
    jobQueue = new Queue(JOB_QUEUE_NAME, { connection });
  }
  return jobQueue;
}

async function initQueues() {
  jobQueue = new Queue(JOB_QUEUE_NAME, { connection });
  queueEvents = new QueueEvents(JOB_QUEUE_NAME, { connection });

  const concurrency = Number(process.env.JOB_IMPORT_CONCURRENCY || 5);
  const attempts = Number(process.env.IMPORT_MAX_RETRIES || 3);
  const backoffDelay = Number(process.env.IMPORT_BACKOFF_MS || 2000);

  const worker = new Worker(
    JOB_QUEUE_NAME,
    async (job) => {
      const { importLogId, feedUrl, source, normalizedJob } = job.data;

      try {
        const filter = { externalId: normalizedJob.externalId, source };
        const update = {
          ...normalizedJob,
          source,
          raw: normalizedJob.raw,
        };

        const options = { upsert: true, new: true, setDefaultsOnInsert: true }; // new isn't used with updateOne but harmless

        const result = await Job.updateOne(filter, { $set: update }, options);

        let isNew = false;
        let isUpdated = false;

        if (result.upsertedCount && result.upsertedCount > 0) {
          isNew = true;
        } else if (result.modifiedCount && result.modifiedCount > 0) {
          isUpdated = true;
        }

        const inc = { totalImported: 1 };
        if (isNew) inc.newJobs = 1;
        if (isUpdated) inc.updatedJobs = 1;

        await ImportLog.findByIdAndUpdate(importLogId, { $inc: inc });
      } catch (err) {
        console.error('Job processing failed', err.message);
        await ImportLog.findByIdAndUpdate(importLogId, {
          $inc: { failedJobs: 1 },
          $push: { failures: { jobExternalId: normalizedJob.externalId, reason: err.message } },
        });
        throw err; // to trigger retry/backoff
      }
    },
    {
      connection,
      concurrency,
      settings: {
        backoffStrategies: {},
      },
    }
  );

  worker.on('completed', async (job) => {
    const { importLogId } = job.data;
    await maybeMarkImportComplete(importLogId);
  });

  worker.on('failed', async (job, err) => {
    const { importLogId } = job.data;
    console.error('Worker failed for job', job.id, err.message);
    await maybeMarkImportComplete(importLogId);
  });

  console.log('BullMQ queue and worker initialized');
}

async function maybeMarkImportComplete(importLogId) {
  const log = await ImportLog.findById(importLogId).lean();
  if (!log) return;
  const processed = (log.newJobs || 0) + (log.updatedJobs || 0) + (log.failedJobs || 0);
  if (log.totalEnqueued && processed >= log.totalEnqueued && log.status !== 'completed') {
    await ImportLog.findByIdAndUpdate(importLogId, {
      status: 'completed',
      finishedAt: new Date(),
    });
  }
}

async function enqueueJob(importLogId, feedUrl, source, normalizedJob) {
  const queue = getJobQueue();

  const attempts = Number(process.env.IMPORT_MAX_RETRIES || 3);
  const backoffDelay = Number(process.env.IMPORT_BACKOFF_MS || 2000);

  const options = {
    attempts,
    backoff: { type: 'exponential', delay: backoffDelay },
    removeOnComplete: true,
    removeOnFail: false,
  };

  await queue.add('import-job', { importLogId, feedUrl, source, normalizedJob }, options);
}

module.exports = { initQueues, enqueueJob };
