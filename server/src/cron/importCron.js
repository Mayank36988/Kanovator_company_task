const cron = require('node-cron');
const ImportLog = require('../models/ImportLog');
const { fetchAndParseFeed, normalizeJob, detectSourceFromUrl } = require('../services/jobSourceService');
const { enqueueJob } = require('../queue/jobQueue');

const DEFAULT_FEEDS = [
  'https://jobicy.com/?feed=job_feed',
  'https://jobicy.com/?feed=job_feed&job_categories=smm&job_types=full-time',
  'https://jobicy.com/?feed=job_feed&job_categories=seller&job_types=full-time&search_region=france',
  'https://jobicy.com/?feed=job_feed&job_categories=design-multimedia',
  'https://jobicy.com/?feed=job_feed&job_categories=data-science',
  'https://jobicy.com/?feed=job_feed&job_categories=copywriting',
  'https://jobicy.com/?feed=job_feed&job_categories=business',
  'https://jobicy.com/?feed=job_feed&job_categories=management',
  'https://www.higheredjobs.com/rss/articleFeed.cfm',
];

function getFeedUrls() {
  const envFeeds = process.env.JOB_FEED_URLS;
  if (envFeeds && envFeeds.trim().length > 0) {
    return envFeeds.split(',').map((s) => s.trim());
  }
  return DEFAULT_FEEDS;
}

async function runImportForFeed(feedUrl) {
  const source = detectSourceFromUrl(feedUrl);
  const importLog = await ImportLog.create({
    feedUrl,
    source,
    status: 'running',
    startedAt: new Date(),
  });

  try {
    const items = await fetchAndParseFeed(feedUrl);
    const totalFetched = items.length;

    await ImportLog.findByIdAndUpdate(importLog._id, {
      totalFetched,
      totalEnqueued: totalFetched,
    });

    for (const item of items) {
      const normalized = normalizeJob(item, source);
      await enqueueJob(importLog._id, feedUrl, source, normalized);
    }
  } catch (err) {
    console.error('Import run failed for feed', feedUrl, err.message);
    await ImportLog.findByIdAndUpdate(importLog._id, {
      status: 'failed',
      finishedAt: new Date(),
    });
  }
}

function startImportCron() {
  const cronExp = process.env.IMPORT_CRON || '0 * * * *'; // every hour
  console.log('Starting import cron with expression', cronExp);

  cron.schedule(cronExp, async () => {
    const feeds = getFeedUrls();
    console.log('Running scheduled import for feeds:', feeds.length);
    for (const feedUrl of feeds) {
      await runImportForFeed(feedUrl);
    }
  });
}

module.exports = { startImportCron, runImportForFeed };
