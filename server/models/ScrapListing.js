const mongoose = require('mongoose');

const inquirySchema = new mongoose.Schema(
  {
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    buyerName: { type: String, required: true },
    companyName: { type: String, default: '' },
    offerPriceInr: { type: Number, required: true },
    message: { type: String, default: '' },
  },
  { timestamps: true }
);

const scrapListingSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: [
        'Re-rollable Steel Plates',
        'Main Engine & Machinery',
        'Propeller & Shaft',
        'Generators & Electrical',
        'Anchors & Chains',
        'Valves & Piping',
      ],
      required: true,
    },
    sourceVessel: { type: mongoose.Schema.Types.ObjectId, ref: 'Vessel', default: null },
    sourceVesselName: { type: String, default: 'Alang Yard Stock' },
    alangPlotNumber: { type: String, default: 'Plot No. 84, Alang' },
    quantityLabel: { type: String, required: true },
    weightMt: { type: Number, default: 0 },
    priceInr: { type: Number, required: true, min: 1 },
    unitLabel: {
      type: String,
      enum: ['Per MT', 'Per Unit', 'Lot Price'],
      default: 'Lot Price',
    },
    conditionGrade: { type: String, default: 'Grade-A Tested' },
    description: { type: String, default: '' },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: ['Available', 'Reserved', 'Sold'],
      default: 'Available',
    },
    inquiries: [inquirySchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model('ScrapListing', scrapListingSchema);
