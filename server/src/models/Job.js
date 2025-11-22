const mongoose = require('mongoose');

const JobSchema = new mongoose.Schema(
  {
    externalId: { type: String, required: true },
    source: { type: String, required: true },
    title: String,
    company: String,
    location: String,
    type: String,
    category: String,
    url: String,
    description: String,
    publishedAt: Date,
    raw: { type: Object },
  },
  { timestamps: true }
);

JobSchema.index({ externalId: 1, source: 1 }, { unique: true });

module.exports = mongoose.model('Job', JobSchema);
