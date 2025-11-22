const mongoose = require('mongoose');

const FailureSchema = new mongoose.Schema(
  {
    jobExternalId: String,
    reason: String,
  },
  { _id: false }
);

const ImportLogSchema = new mongoose.Schema(
  {
    feedUrl: { type: String, required: true },
    source: { type: String, required: true },
    status: {
      type: String,
      enum: ['pending', 'running', 'completed', 'failed'],
      default: 'pending',
    },
    startedAt: { type: Date, default: Date.now },
    finishedAt: { type: Date },
    totalFetched: { type: Number, default: 0 },
    totalEnqueued: { type: Number, default: 0 },
    totalImported: { type: Number, default: 0 },
    newJobs: { type: Number, default: 0 },
    updatedJobs: { type: Number, default: 0 },
    failedJobs: { type: Number, default: 0 },
    failures: [FailureSchema],
  },
  { timestamps: true }
);

ImportLogSchema.index({ startedAt: -1 });

module.exports = mongoose.model('ImportLog', ImportLogSchema);
