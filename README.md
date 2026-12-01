# AlangShip Connect

**Category:** Maritime Marketplace / Ship Broking & Contract Management System  
**Target Location:** Alang-Sosiya, Bhavnagar, Gujarat, India  
**Tech Stack:** MERN Stack (MongoDB, Express.js, React.js + Custom CSS + Framer Motion, Node.js)

## Features
- **Ship Marketplace (`/vessels`)**: Browse, search, and filter vessels by Class, Status, HKC Green Passport, LDT tonnage, and $/LDT rate.
- **Vessel Listing Desk (`/list-vessel`)**: Ship Owners and Brokers publish vessels with LDT, DWT, IMO number, machinery/steel specs, and live USD/INR valuation.
- **Live Negotiation Room (`/negotiations`)**: Buyers submit $/LDT purchase offers with Alang plot allocation & L/C payment terms; parties counter-offer or accept to auto-generate an official Memorandum of Agreement (MoA).
- **Contracts & Alang Beaching Tracker (`/contracts`)**: Digital sign-off by Seller, Buyer, and Broker, 6-stage compliance progress (`MoA Signed` -> `GMB Plot Clearance` -> `Customs NoC` -> `Gas-Free Cert` -> `Beached at Alang` -> `Final Payout`), and Printable MoA view.
- **Brokerage Calculator & Transaction Ledger (`/transactions`)**: Interactive LDT valuation, brokerage commission %, GST, USD/INR converter, steel recovery breakdown, and escrow/L/C payment tracking.

## MongoDB Setup
Edit `server/.env`:
1. **MongoDB Atlas (Cloud):** Set `MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/alangship_connect`
2. **Local MongoDB Community Server:** Keep `MONGODB_URI=mongodb://127.0.0.1:27017/alangship_connect`
3. **Standalone Preview (no local MongoDB installed):** Set `USE_MEMORY_DB=true` in `server/.env` to auto-start an in-memory MongoDB seeded with Alang sample data.

## Running the Project (Easy 1-Step Launch)

**Option 1 (Windows Double-Click):**
Double-click **`Start-AlangShipConnect.bat`** in `d:\AlangShipConnect`.

**Option 2 (Single Terminal Command):**
```bash
npm start
```
This automatically starts both the **Express API (`http://localhost:5000`)** and **React Frontend (`http://localhost:5173`)**, seeds sample Alang vessels if the database is empty, and opens your browser.

> If local MongoDB is not running yet, the server automatically falls back to an in-memory MongoDB preview instance so the website still works immediately. To persist data permanently, set `MONGODB_URI` in `server/.env` (MongoDB Atlas or local MongoDB).

## Sample Seeded Accounts (for testing)
All seeded accounts use password `password123`:
- **Ship Owner:** `owner@oceanguard.com`
- **Alang Yard Buyer (Plot V-7 Sosiya):** `buyer@shreejiyard.com`
- **Alang Yard Buyer (Plot 84 Alang):** `buyer2@bhavnagarsteel.com`
- **Ship Broker:** `broker@gujaratshipbrokers.com`
- **Admin:** `admin@alangshipconnect.in`
