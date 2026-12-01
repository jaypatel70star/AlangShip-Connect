const mongoose = require('mongoose');

const alangPlotSchema = new mongoose.Schema(
  {
    plotNumber: { type: String, required: true, unique: true, trim: true },
    zone: {
      type: String,
      enum: ['Alang Sector', 'Sosiya Sector'],
      required: true,
    },
    yardCompany: { type: String, required: true, trim: true },
    maxLdtCapacity: { type: Number, default: 25000 },
    frontageMeters: { type: Number, default: 85 },
    maxDraftMeters: { type: Number, default: 11.5 },
    craneCapacityTons: { type: Number, default: 65 },
    plotAreaSqM: { type: Number, default: 4200 },
    imperviousFloor: { type: Boolean, default: true },
    beachSlopeRatio: { type: String, default: '1:32 Firm Sand' },
    hkcCertified: { type: Boolean, default: true },
    gmbPermitStatus: {
      type: String,
      enum: ['Active', 'Inspection Due', 'Suspended'],
      default: 'Active',
    },
    coordinates: {
      x: { type: Number, required: true },
      y: { type: Number, required: true },
      lat: { type: Number, default: 21.415 },
      lng: { type: Number, default: 72.198 },
    },
    occupancyStatus: {
      type: String,
      enum: ['Available', 'Occupied', 'Under Prep'],
      default: 'Available',
    },
    currentVessel: { type: mongoose.Schema.Types.ObjectId, ref: 'Vessel', default: null },
    lastBeachedName: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('AlangPlot', alangPlotSchema);
