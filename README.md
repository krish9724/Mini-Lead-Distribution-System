# Prowider Mini Lead Distribution System

This is a production-ready, full stack implementation of a **Mini Lead Distribution System** built with **Next.js (App Router)**, **MongoDB** (with Mongoose), and **Vanilla CSS**. It simulates real-time service enquiry and provider allocation logic similar to platforms like Prowider.

---

## 🌟 Key Features

1. **Public Customer Form (`/request-service`)**
   - Submit service enquiries (Name, Phone, City, Service Type, Description).
   - **Database-Level Duplicate Check**: Enforces that the same phone number cannot submit multiple leads for the *same* service. This is secured via a compound unique index on `{ phone, service }` in MongoDB.

2. **Lead Allocation Engine (Core Logic)**
   - Distributes every lead to exactly **3 providers** total.
   - **Mandatory Assignment Rules**:
     - `Service 1` -> Provider 1 must always receive (if quota > 0).
     - `Service 2` -> Provider 5 must always receive (if quota > 0).
     - `Service 3` -> Providers 1 and 4 must always receive (if quota > 0).
   - **Fair Pool Rotation**:
     - Remaining slots are filled from service-specific pools:
       - `Service 1 Pool`: Providers `[2, 3, 4]`
       - `Service 2 Pool`: Providers `[6, 7, 8]`
       - `Service 3 Pool`: Providers `[2, 3, 5, 6, 7, 8]`
     - Rotation state (using the `lastAssignedIndex` pointer) is persisted in the database per service. Slots rotate circularly over time, ensuring no bias.
   - **Quota Checking**: Respects a monthly quota of 10 leads per provider. If a provider's quota is exhausted, they are bypassed, and slot distribution shifts dynamically.

3. **Provider Dashboard (`/dashboard`)**
   - Shows remaining quotas, total received lead counters, and lists of assigned enquiries for all 8 providers in real-time.
   - Includes visual warnings (red indicators) when a provider's quota is full.

4. **Real-Time Live Syncing**
   - Active client-side polling every 2 seconds syncs the dashboard with the latest database state without page refreshes.

5. **Developer & Testing Tools (`/test-tools`)**
   - **Reset Database**: Wipes transaction logs and restores the seed state.
   - **Reset Quotas (Single Webhook)**: Fires a payment confirmation webhook to reset quotas.
   - **Webhook Idempotency Test**: Fires 5 identical webhook calls concurrently. Validates that only one is executed and 4 are flagged as duplicates.
   - **Concurrency Test**: Fires 10 lead submissions concurrently (8 unique, 2 duplicates). Validates that locks serialize execution, quotas decrement accurately, and duplicates are safely rejected.

---

## 🛠️ Technical Design & Explanations

### 1. Allocation Algorithm
Implemented in `src/lib/allocation.ts`. It resolves mandatory assignments first. If slots are still open, it queries the `RotationState` collection for the service. It iterates through the pool circularly starting from `(lastAssignedIndex + 1) % poolSize` until it has filled all 3 slots with eligible providers who have remaining quota. Finally, it decrements their quotas, updates their received counters, saves the providers, and updates the rotation index.

### 2. Concurrency Control (Safe Locks)
Since local MongoDB services typically run standalone (where standard multi-document transactions are not supported), we implement a **database-backed distributed lock** in `src/lib/lock.ts`.
- It executes an atomic `updateOne` query requiring `{ locked: { $ne: true } }` on a `Lock` document.
- It includes a **10-second expiration threshold** to handle crash recovery and prevent permanent deadlocks.
- The entire process (checking duplicates + allocating slots + updating DB states) runs inside this lock.

### 3. Webhook Idempotency
Implemented in `src/app/api/webhooks/payment/route.ts`.
- The webhook logs the received `eventId` to the `ProcessedWebhook` collection, which has a unique index on `eventId`.
- If a webhook with the same `eventId` is triggered again, MongoDB throws a duplicate key error (code `11000`), which is caught by the API to skip duplicate quota resets and return `200 OK` safely.

---

## 🚀 Local Installation & Setup

### 1. Prerequisites
- **Node.js**: Version 20.x or higher.
- **MongoDB**: A running instance (local or MongoDB Atlas).

### 2. Environment Configuration
Create a `.env` file in the root directory:
```env
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/lead_distribution
```
*(If `.env` is omitted, it falls back to a local MongoDB instance running on `mongodb://127.0.0.1:27017/lead_distribution`).*

### 3. Install Dependencies
```bash
npm install
```

### 4. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser. Seeding happens automatically on startup!

---

## 📁 Directory Structure
```
├── src
│   ├── app
│   │   ├── api
│   │   │   ├── leads/route.ts              # Lead submission API
│   │   │   ├── providers/route.ts          # Dashboard metrics query API
│   │   │   ├── webhooks/payment/route.ts   # Payment Webhook (Quota Reset)
│   │   │   └── test-tools/reset-all/route.ts
│   │   ├── dashboard/page.tsx              # Provider Dashboard UI (polls API)
│   │   ├── request-service/page.tsx        # Customer enquiry form
│   │   ├── test-tools/page.tsx            # Test simulator panel
│   │   ├── globals.css                     # Premium Vanilla Dark CSS
│   │   ├── layout.tsx                      # Main wrapper with Nav Header
│   │   └── page.tsx                        # Portal Hub Landing page
│   ├── lib
│   │   ├── db.ts                           # MongoDB connector & seeding
│   │   ├── lock.ts                         # Concurrency distributed lock
│   │   └── allocation.ts                   # Allocation algorithm
│   └── models
│       ├── Lead.ts
│       ├── Lock.ts
│       ├── ProcessedWebhook.ts
│       ├── Provider.ts
│       └── RotationState.ts
```

---
**Submitted by:** Krish Gupta
