const mongoose = require('mongoose');

const rentalSchema = new mongoose.Schema(
  {
    bookingRef: {
      type: String,
      unique: true,
      required: true,
    },
    vessel: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vessel',
      required: true,
    },
    renter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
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
    startDate: {
      type: Date,
      required: [true, 'Charter start date is required'],
    },
    durationDays: {
      type: Number,
      required: [true, 'Rental duration in days is required'],
      min: 1,
    },
    endDate: {
      type: Date,
      required: true,
    },
    dailyRateInr: {
      type: Number,
      required: true,
      min: 1,
    },
    totalRentInr: {
      type: Number,
      required: true,
    },
    securityDepositInr: {
      type: Number,
      default: 0,
    },
    grandTotalInr: {
      type: Number,
      required: true,
    },
    originPort: {
      type: String,
      default: 'Alang / Bhavnagar Port, Gujarat',
      trim: true,
    },
    destinationRoute: {
      type: String,
      required: [true, 'Destination port or operating route is required'],
      trim: true,
    },
    cargoOrPurpose: {
      type: String,
      default: 'Coastal Maritime Operations',
      trim: true,
    },
    notes: {
      type: String,
      default: '',
    },
    ownerRemark: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Active', 'Completed', 'Rejected', 'Cancelled'],
      default: 'Pending',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Rental', rentalSchema);
