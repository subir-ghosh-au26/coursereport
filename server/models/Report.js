const mongoose = require("mongoose");

const reportSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Please add a course title"],
      trim: true,
    },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    isPublished: { type: Boolean, default: true },
    filename: {
      type: String,
      required: true,
    },
    fileUrl: { type: String, required: true },
    originalName: String,
    mimeType: String,
    size: Number,
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("Report", reportSchema);
