const Bull = require('bull');

let monitorQueue;

/**
 * Initialize and return the monitor Bull queue.
 * Called once from server.js after env is loaded.
 */
const getQueue = () => {
  if (!monitorQueue) {
    monitorQueue = new Bull('monitor-jobs', {
      redis: {
        host: process.env.REDIS_HOST || '127.0.0.1',
        port: parseInt(process.env.REDIS_PORT) || 6379,
      },
      defaultJobOptions: {
        removeOnComplete: 100, // keep last 100 completed jobs
        removeOnFail: 50,
      },
    });

    monitorQueue.on('error', (err) => {
      console.error(`❌ Bull queue error: ${err.message}`);
    });

    monitorQueue.on('failed', (job, err) => {
      console.error(`❌ Job ${job.id} failed: ${err.message}`);
    });

    console.log('✅ Monitor queue initialized');
  }
  return monitorQueue;
};

/**
 * Add a repeating ping job for a monitor.
 * @param {Object} monitor - Mongoose Monitor document
 */
const addMonitorJob = async (monitor) => {
  const queue = getQueue();
  const jobId = monitor._id.toString();
  const repeatEvery = monitor.interval * 60 * 1000; // convert minutes to ms

  // Remove existing job for this monitor if any
  await removeMonitorJob(jobId);

  await queue.add(
    { monitorId: jobId },
    {
      jobId,
      repeat: { every: repeatEvery },
      attempts: 1,
    }
  );

  console.log(`📡 Scheduled monitor job: ${monitor.name} every ${monitor.interval} min`);
};

/**
 * Remove a repeating ping job by monitor ID.
 * @param {string} monitorId - Monitor document ID as string
 */
const removeMonitorJob = async (monitorId) => {
  const queue = getQueue();

  // Remove repeatable jobs matching this ID
  const repeatableJobs = await queue.getRepeatableJobs();
  for (const job of repeatableJobs) {
    if (job.id === monitorId) {
      await queue.removeRepeatableByKey(job.key);
      console.log(`🗑️  Removed monitor job: ${monitorId}`);
    }
  }

  // Also remove any pending/delayed jobs with this jobId
  const job = await queue.getJob(monitorId);
  if (job) await job.remove();
};

/**
 * Restart all active monitor jobs on server startup.
 * Reads from DB and re-queues every active monitor.
 */
const restartAllJobs = async () => {
  const Monitor = require('../models/Monitor');
  const queue = getQueue();

  // Clear all existing repeatable jobs to start fresh
  const existing = await queue.getRepeatableJobs();
  for (const job of existing) {
    await queue.removeRepeatableByKey(job.key);
  }

  const activeMonitors = await Monitor.find({ isActive: true });
  console.log(`🔄 Restarting ${activeMonitors.length} monitor jobs...`);

  for (const monitor of activeMonitors) {
    await addMonitorJob(monitor);
  }

  console.log('✅ All monitor jobs restarted');
};

module.exports = { getQueue, addMonitorJob, removeMonitorJob, restartAllJobs };
