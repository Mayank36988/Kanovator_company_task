require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { connectDb } = require('./lib/db');
const { initQueues } = require('./queue/jobQueue');
const { startImportCron } = require('./cron/importCron');

const importLogsRouter = require('./routes/importLogs');
const healthRouter = require('./routes/health');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/import-logs', importLogsRouter);
app.use('/api/health', healthRouter);

const PORT = process.env.PORT || 4000;

async function bootstrap() {
  await connectDb();
  await initQueues();
  startImportCron();

  app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server', err);
  process.exit(1);
});
