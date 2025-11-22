const axios = require('axios');
const xml2js = require('xml2js');

async function fetchAndParseFeed(feedUrl) {
  const response = await axios.get(feedUrl, { responseType: 'text' });
  const xml = response.data;
  const parser = new xml2js.Parser({
    explicitArray: false,
    mergeAttrs: true,
    strict: false, // be more tolerant of minor XML issues in some feeds
  });
  const json = await parser.parseStringPromise(xml);

  // RSS feeds typically have json.rss.channel.item
  let items = [];
  if (json.rss && json.rss.channel && json.rss.channel.item) {
    items = Array.isArray(json.rss.channel.item) ? json.rss.channel.item : [json.rss.channel.item];
  } else if (json.channel && json.channel.item) {
    items = Array.isArray(json.channel.item) ? json.channel.item : [json.channel.item];
  }
  return items;
}

function detectSourceFromUrl(feedUrl) {
  if (feedUrl.includes('jobicy.com')) return 'jobicy';
  if (feedUrl.includes('higheredjobs.com')) return 'higheredjobs';
  return 'unknown';
}

function normalizeJob(item, source) {
  if (source === 'jobicy') {
    const guid = item.guid && (item.guid._ || item.guid);
    return {
      externalId: guid || item.link,
      title: item.title,
      company: item['job:company'] || item.company || '',
      location: item['job:location'] || item.location || '',
      type: item['job:employmentType'] || item['job:type'] || '',
      category: item.category || '',
      url: item.link,
      description: item['content:encoded'] || item.description || '',
      publishedAt: item.pubDate ? new Date(item.pubDate) : undefined,
      raw: item,
    };
  }

  if (source === 'higheredjobs') {
    const guid = item.guid && (item.guid._ || item.guid);
    return {
      externalId: guid || item.link,
      title: item.title,
      company: item['hj:institution'] || item.company || '',
      location: item['hj:location'] || item.location || '',
      type: item['hj:jobtype'] || '',
      category: item.category || '',
      url: item.link,
      description: item.description || '',
      publishedAt: item.pubDate ? new Date(item.pubDate) : undefined,
      raw: item,
    };
  }

  // Fallback
  const guid = item.guid && (item.guid._ || item.guid);
  return {
    externalId: guid || item.link,
    title: item.title,
    company: item.company || '',
    location: item.location || '',
    type: item.type || '',
    category: item.category || '',
    url: item.link,
    description: item.description || '',
    publishedAt: item.pubDate ? new Date(item.pubDate) : undefined,
    raw: item,
  };
}

module.exports = { fetchAndParseFeed, normalizeJob, detectSourceFromUrl };
