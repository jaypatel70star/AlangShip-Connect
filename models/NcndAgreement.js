const mongoose = require('mongoose');

const ncndAgreementSchema = new mongoose.Schema(
  {
    referenceCode: {
      type: String,
      required: true,
      unique: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    vessel: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vessel',
      required: true,
    },
    signerName: {
      type: String,
      required: true,
    },
    companyName: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      required: true,
    },
    commissionRatePct: {
      type: Number,
      default: 1.5,
    },
    nonCircumventionMonths: {
      type: Number,
      default: 12,
    },
    signedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

ncndAgreementSchema.index({ user: 1, vessel: 1 }, { unique: true });

module.exports = mongoose.model('NcndAgreement', ncndAgreementSchema);
