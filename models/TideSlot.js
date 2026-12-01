const mongoose = require('mongoose');

const tideSlotSchema = new mongoose.Schema(
  {
    tideName: { type: String, required: true, trim: true },
    moonPhase: {
      type: String,
      enum: ['Full Moon Spring', 'New Moon Spring'],
      required: true,
    },
    beachingDate: { type: Date, required: true },
    highTideTime: { type: String, required: true },
    tideHeightMeters: { type: Number, required: true },
    windKnots: { type: Number, default: 11 },
    maxSafeDraftMeters: { type: Number, default: 11.5 },
    plotNumber: { type: String, default: 'Open Alang Plot Slot' },
    vessel: { type: mongoose.Schema.Types.ObjectId, ref: 'Vessel', default: null },
    reservedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    status: {
      type: String,
      enum: ['Open', 'Reserved', 'Completed'],
      default: 'Open',
    },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('TideSlot', tideSlotSchema);
