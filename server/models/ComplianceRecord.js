const mongoose = require('mongoose');

const certItemSchema = new mongoose.Schema(
  {
    verified: { type: Boolean, default: false },
    certNumber: { type: String, default: '' },
    verifiedBy: { type: String, default: '' },
    verifiedAt: { type: Date, default: null },
    notes: { type: String, default: '' },
  },
  { _id: false }
);

const complianceRecordSchema = new mongoose.Schema(
  {
    vessel: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vessel',
      required: true,
      unique: true,
    },
    ihmPartOne: { type: certItemSchema, default: () => ({}) },
    gasFreeHotWork: { type: certItemSchema, default: () => ({}) },
    gmbPlotNoc: { type: certItemSchema, default: () => ({}) },
    customsArrivalNoc: { type: certItemSchema, default: () => ({}) },
    gpcbEnvironmentNoc: { type: certItemSchema, default: () => ({}) },
    asbestosFreeCert: { type: certItemSchema, default: () => ({}) },
    sludgeDisposalPlan: { type: certItemSchema, default: () => ({}) },
    readinessScore: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const CERT_KEYS = [
  'ihmPartOne',
  'gasFreeHotWork',
  'gmbPlotNoc',
  'customsArrivalNoc',
  'gpcbEnvironmentNoc',
  'asbestosFreeCert',
  'sludgeDisposalPlan',
];

complianceRecordSchema.pre('save', function (next) {
  const verifiedCount = CERT_KEYS.filter((k) => this[k] && this[k].verified).length;
  this.readinessScore = Math.round((verifiedCount / CERT_KEYS.length) * 100);
  next();
});

module.exports = mongoose.model('ComplianceRecord', complianceRecordSchema);
