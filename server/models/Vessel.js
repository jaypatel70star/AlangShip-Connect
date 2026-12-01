const mongoose = require('mongoose');

const vesselSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Vessel name is required'],
      trim: true,
    },
    imoNumber: {
      type: String,
      required: [true, 'IMO number is required'],
      unique: true,
      trim: true,
    },
    vesselType: {
      type: String,
      required: true,
      enum: [
        'Bulk Carrier',
        'Oil Tanker',
        'Container Ship',
        'General Cargo',
        'Ro-Ro / Car Carrier',
        'LPG / LNG Carrier',
        'Offshore Supply',
      ],
    },
    flag: {
      type: String,
      default: 'Panama',
      trim: true,
    },
    buildYear: {
      type: Number,
      required: true,
      min: 1960,
      max: 2026,
    },
    builder: {
      type: String,
      default: 'Hyundai Heavy Industries',
      trim: true,
    },
    ldt: {
      type: Number,
      required: [true, 'Light Displacement Tonnage (LDT) is required'],
      min: 500,
    },
    dwt: {
      type: Number,
      required: [true, 'Deadweight Tonnage (DWT) is required'],
      min: 500,
    },
    lengthOverall: {
      type: Number,
      default: 185,
    },
    beam: {
      type: Number,
      default: 30,
    },
    draft: {
      type: Number,
      default: 10.2,
    },
    askingPricePerLdt: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalAskingPrice: {
      type: Number,
      default: 0,
    },
    listingCategory: {
      type: String,
      enum: ['For Sale', 'For Rent', 'Sale & Rent'],
      default: 'For Sale',
    },
    rentalDetails: {
      availableForRent: { type: Boolean, default: false },
      charterType: {
        type: String,
        enum: [
          'Time Charter (With Crew)',
          'Bareboat Charter',
          'Tug & Towing Charter',
          'Voyage Charter',
        ],
        default: 'Time Charter (With Crew)',
      },
      dailyRateInr: { type: Number, default: 0, min: 0 },
      monthlyRateInr: { type: Number, default: 0, min: 0 },
      securityDepositInr: { type: Number, default: 0, min: 0 },
      minRentalDays: { type: Number, default: 15, min: 1 },
      crewIncluded: { type: Boolean, default: true },
      homePort: { type: String, default: 'Alang / Bhavnagar Anchorage', trim: true },
    },
    currentLocation: {
      type: String,
      default: 'Alang Outer Anchorage, Bhavnagar',
      trim: true,
    },
    deliveryPort: {
      type: String,
      default: 'Alang-Sosiya, Gujarat, India',
      trim: true,
    },
    condition: {
      type: String,
      enum: ['As-Is Where-Is', 'Gas Free for Hot Work', 'Cold Lay-Up', 'Under Tow'],
      default: 'Gas Free for Hot Work',
    },
    greenPassport: {
      type: Boolean,
      default: true,
    },
    status: {
      type: String,
      enum: ['Available', 'Under Negotiation', 'Contracted', 'Beached', 'Completed'],
      default: 'Available',
    },
    imageTheme: {
      type: String,
      default: 'bulk',
    },
    imageUrl: {
      type: String,
      default: '',
    },
    description: {
      type: String,
      default: '',
    },
    specifications: {
      mainEngine: { type: String, default: 'MAN B&W 6S50MC-C' },
      propeller: { type: String, default: 'Ni-Al Bronze (4-Blade Fixed Pitch)' },
      steelGrade: { type: String, default: 'High-Tensile Marine Grade A/AH36' },
      generators: { type: String, default: '3 x Daihatsu 6DL-20 (600 kW)' },
    },
    materialBreakdown: {
      rerollablePlatesPct: { type: Number, min: 0, max: 100 },
      stainlessAlloyPct: { type: Number, min: 0, max: 100 },
      meltingScrapPct: { type: Number, min: 0, max: 100 },
      nonFerrousPct: { type: Number, min: 0, max: 100 },
      weightLossPct: { type: Number, min: 0, max: 40 },
      machineryLotValueInr: { type: Number, default: 0, min: 0 },
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    broker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    viewsCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

function computeDefaultMaterialBreakdown(doc) {
  const ldt = doc.ldt || 5000;
  const descAndGrade = `${doc.description || ''} ${doc.specifications?.steelGrade || ''}`.toLowerCase();

  if (doc.vesselType === 'Oil Tanker' && /(stainless|duplex|chemical)/.test(descAndGrade)) {
    return {
      rerollablePlatesPct: 61,
      stainlessAlloyPct: 18,
      meltingScrapPct: 9.5,
      nonFerrousPct: 1.5,
      weightLossPct: 10,
      machineryLotValueInr: Math.round(ldt * 3200),
    };
  }

  const presets = {
    'Bulk Carrier': {
      rerollablePlatesPct: 73,
      stainlessAlloyPct: 1,
      meltingScrapPct: 14,
      nonFerrousPct: 1.5,
      weightLossPct: 10.5,
      machineryPerLdt: 1850,
    },
    'Oil Tanker': {
      rerollablePlatesPct: 70,
      stainlessAlloyPct: 3,
      meltingScrapPct: 14,
      nonFerrousPct: 2,
      weightLossPct: 11,
      machineryPerLdt: 2100,
    },
    'Container Ship': {
      rerollablePlatesPct: 66,
      stainlessAlloyPct: 2,
      meltingScrapPct: 17,
      nonFerrousPct: 4,
      weightLossPct: 11,
      machineryPerLdt: 2600,
    },
    'LPG / LNG Carrier': {
      rerollablePlatesPct: 56,
      stainlessAlloyPct: 20,
      meltingScrapPct: 11,
      nonFerrousPct: 3,
      weightLossPct: 10,
      machineryPerLdt: 3600,
    },
    'Ro-Ro / Car Carrier': {
      rerollablePlatesPct: 64,
      stainlessAlloyPct: 2,
      meltingScrapPct: 19,
      nonFerrousPct: 3,
      weightLossPct: 12,
      machineryPerLdt: 2400,
    },
    'General Cargo': {
      rerollablePlatesPct: 65,
      stainlessAlloyPct: 3,
      meltingScrapPct: 18,
      nonFerrousPct: 3,
      weightLossPct: 11,
      machineryPerLdt: 2500,
    },
    'Offshore Supply': {
      rerollablePlatesPct: 60,
      stainlessAlloyPct: 5,
      meltingScrapPct: 19,
      nonFerrousPct: 4,
      weightLossPct: 12,
      machineryPerLdt: 3100,
    },
  };

  const preset = presets[doc.vesselType] || presets['General Cargo'];
  return {
    rerollablePlatesPct: preset.rerollablePlatesPct,
    stainlessAlloyPct: preset.stainlessAlloyPct,
    meltingScrapPct: preset.meltingScrapPct,
    nonFerrousPct: preset.nonFerrousPct,
    weightLossPct: preset.weightLossPct,
    machineryLotValueInr: Math.round(ldt * preset.machineryPerLdt),
  };
}

vesselSchema.pre('save', function (next) {
  this.totalAskingPrice = Math.round((this.ldt || 0) * (this.askingPricePerLdt || 0));
  if (
    !this.materialBreakdown ||
    this.materialBreakdown.rerollablePlatesPct == null
  ) {
    this.materialBreakdown = computeDefaultMaterialBreakdown(this);
  }
  if (this.listingCategory === 'For Rent' || this.listingCategory === 'Sale & Rent') {
    this.rentalDetails = this.rentalDetails || {};
    this.rentalDetails.availableForRent = true;
    if (!this.rentalDetails.monthlyRateInr && this.rentalDetails.dailyRateInr) {
      this.rentalDetails.monthlyRateInr = Math.round(this.rentalDetails.dailyRateInr * 26);
    }
  }
  next();
});

module.exports = mongoose.model('Vessel', vesselSchema);
