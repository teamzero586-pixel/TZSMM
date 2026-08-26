# TZ SMM Panel

Independent SMM reseller panel — Node.js + Express + MongoDB Atlas (Mongoose). PKR pricing, apna admin panel, apna provider integration. Frontend SMMCheep se design-inspired hai lekin backend mukammal independent hai.

---

## 1. Dependencies Install Karna

```bash
npm install
```

## 2. MongoDB Atlas Setup

1. https://cloud.mongodb.com par account banayein (free tier M0 kaafi hai).
2. Naya Cluster banayein, cluster ka naam kuch bhi ho sakta hai (database ka naam `tzsmmpanel` code mein already set hai).
3. **Database Access** → naya user banayein (username + password), "Read and write to any database" permission dein.
4. **Network Access** → apna IP add karein, ya production ke liye `0.0.0.0/0` (Vercel serverless ke liye zaroori hai kyunki IP fix nahi hota).
5. **Connect** → "Drivers" → connection string copy karein, ye kuch aisi hogi:
   ```
   mongodb+srv://USERNAME:PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
6. Is string ke end mein database ka naam add karein: `.../tzsmmpanel?retryWrites=true...`

## 3. MONGODB_URI Kahan Dalni Hai

- Local development: `.env.example` ko copy karke `.env` banayein, phir `MONGODB_URI` field mein apni real connection string (username/password ke saath) daalein.
- **Kabhi bhi `.env` file ko GitHub par commit na karein** — `.gitignore` mein already add hai.
- Vercel par: Project Settings → Environment Variables → `MONGODB_URI` (aur baaki sab `.env.example` ke variables) add karein.

```bash
cp .env.example .env
# Ab .env file open karke MONGODB_URI, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD fill karein
```

## 4. Pehla Admin Kaise Banayein

`.env` mein `ADMIN_EMAIL` aur `ADMIN_PASSWORD` set karne ke baad seed script chalayein:

```bash
npm run seed
```

Ye pehla admin user, default categories (Instagram/TikTok/YouTube/Facebook), default settings, default profit rules (0-100 PKR cost = 50% profit, 100-500 = 70%, 500-2000 = 50%, 2000+ = 30%), aur default payment methods (Easypaisa/JazzCash/NayaPay/Bank Transfer) bana dega.

Seed script **kabhi bhi existing data ko overwrite nahi karta** — agar admin already exist karta hai to skip kar dega.

Admin panel: `https://yourdomain.com/admin` — same email/password se login karein jo `/login` page se karte hain (jab role `admin` hoga to login ke baad "Admin" link nazar aayega).

## 5. Provider API Kaise Add Karein

1. Admin panel → **Providers** → "Add Provider"
2. Name, API URL (jaise `https://provider.com/api/v2`), aur API Key dalein.
3. API key **encrypted** save hoti hai database mein aur kabhi bhi frontend ko nahi bheji jaati.
4. Provider protocol standard hai: `POST {api_url}` with `{ key, action, ...params }` — jo tarah SMMCheep-style panels kaam karte hain, agar aapka provider is pattern ko follow karta hai to seedha kaam karega.

## 6. Services Kaise Add Karein

Do tareeqe hain:

**A) Manually add karein:**
Admin panel → Services → "Add Service" → category, name, provider cost rate (agar provider hai) ya seedha customer rate dalein.

**B) Provider se sync karein (bulk):**
Admin panel → Services → "Sync From Provider" section → provider aur default category select karke "Sync Services" click karein. Ye provider ke pure catalog ko fetch karega, automatic PKR pricing calculate karega (profit rules ke hisab se), aur **inactive** status mein services create karega — aap review karke activate kar sakte hain.

## 7. Automatic Profit Calculation Kaise Kaam Karta Hai

Har service ka `provider_cost_rate` (per 1000, PKR) hota hai. Jab price calculate hoti hai:

1. System `ProfitRule` collection check karta hai ke cost kis bracket mein aata hai (min_cost - max_cost).
2. Us bracket ka `profit_percent` cost par add hota hai: `customer_rate = cost + (cost × percent / 100)`.
3. Agar admin ne rate manually set ki hai (`manual_price_override = true`), to automatic calculation skip ho jata hai — sirf tab dobara calculate hoga jab cost change ho aur override na ho.

Profit rules Admin panel → Profit Rules se fully configurable hain.

## 8. Order Status Checking Kaise Kaam Karta Hai

- Local/VPS deployment: `node-cron` har 5 minute mein (configurable via `ORDER_STATUS_CRON` in `.env`) active providers ke pending/processing orders ka status provider API se check karta hai aur update karta hai.
- **Vercel deployment (Hobby plan)**: Vercel Hobby plan par Vercel Cron sirf **daily** schedule allow karta hai, har-5-minute cron sirf Pro plan par milta hai. Is liye ye project Vercel Cron use **nahi** karta — iske bajaye `/api/cron/order-sync` ek normal secured HTTP endpoint hai jisay ek **external scheduler (UptimeRobot)** har 5 minute mein hit karta hai. Endpoint wahi kaam karta hai jo local cron karta (provider se status check, MongoDB update) — bas trigger ka tareeqa alag hai.
- Endpoint ek MongoDB-based lock use karta hai (`Setting` collection mein `order_sync_lock_until` key) taake agar UptimeRobot pichla request abhi khatam nahi hua tha aur agla bhej de, to **duplicate processing/duplicate refund na ho** — dusra request "already in progress, skipped" bol kar khaali return kar deta hai.

## 9. Local Server Start Karna

```bash
npm run dev    # nodemon ke saath (auto-restart on changes)
# ya
npm start      # production mode
```

Server `http://localhost:3000` par chalega (ya `.env` mein set PORT par).

## 10. Vercel Par Deploy Karna (Hobby/Free Plan)

1. Project ko GitHub par push karein (`.env` push mat karein — already `.gitignore` mein hai).
2. https://vercel.com par New Project → apna GitHub repo import karein.
3. **Environment Variables** section mein sab `.env.example` ke variables add karein (real values ke saath):
   - `MONGODB_URI`
   - `JWT_SECRET` (koi bhi long random string)
   - `JWT_EXPIRES_IN` (e.g. `7d`)
   - `ADMIN_EMAIL`, `ADMIN_NAME`, `ADMIN_PASSWORD`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `CRON_SECRET` (naya, long random secret — neeche generate karne ka tareeqa hai)
   - `NODE_ENV=production`
4. Deploy click karein. Vercel `vercel.json` ko automatically detect karke sab traffic ko `api/index.js` (Express app) par route karega. **`vercel.json` mein ab koi `crons` config nahi hai** — is liye Hobby plan par "Hobby accounts are limited to daily cron jobs" wala error nahi aayega.
5. Deploy hone ke baad, **pehli dafa admin banane ke liye** aapko `npm run seed` ko apne local machine se run karna hoga (usi `.env` MongoDB URI ke against) — kyunki Vercel par seed script khud se run nahi hoti.

### 🔁 UptimeRobot Se Order Status Sync Setup Karna (Vercel Hobby ke liye)

Chunke Vercel Hobby par har-5-minute cron nahi milta, is project mein `/api/cron/order-sync` ek plain secured HTTP endpoint hai jisay UptimeRobot (ya koi bhi external scheduler) periodically call karega.

**Step 1 — `CRON_SECRET` generate karein:**
```bash
openssl rand -hex 32
```
Is value ko `.env` (local) aur Vercel Environment Variables (production) dono mein `CRON_SECRET` ke naam se add karein. Ye kabhi bhi frontend code ya GitHub mein commit nahi honi chahiye.

**Step 2 — UptimeRobot par monitor banayein:**

| Setting | Value |
|---|---|
| Monitor Type | HTTP(s) |
| Friendly Name | jo bhi naam chahein, e.g. "SMM Panel Order Sync" |
| URL | `https://MY-VERCEL-DOMAIN.vercel.app/api/cron/order-sync?secret=YOUR_CRON_SECRET` |
| Monitoring Interval | 5 minutes |

Agar aapke UptimeRobot plan mein **custom HTTP headers** ka option available hai (HTTP(s) monitor → "Advanced" settings), to header-based auth zyada secure hai:

| Header Name | Header Value |
|---|---|
| `Authorization` | `Bearer YOUR_CRON_SECRET` |

Is case mein URL mein `?secret=...` add karne ki zaroorat nahi — endpoint dono tareeqe support karta hai (header ya query param, jo bhi available ho). Query param bhi HTTPS ke zariye encrypted travel karta hai, is liye ye bhi safe hai jab tak koi header option na ho.

**Step 3 — Verify karein:**
- Sahi secret ke bagair request bhejein → `401 Unauthorized` milna chahiye.
- Sahi secret ke saath request bhejein → `{"success": true, "message": "Order status sync complete"}` (ya agar pehla sync already chal raha ho to "Sync already in progress - skipped") milna chahiye.

Agar `CRON_SECRET` `.env`/Vercel mein set hi na ho, to endpoint **hamesha 401 dega** (fail-closed by design) — koi bhi request public tor par process nahi hogi.

### ✅ File Uploads: Cloudinary (Vercel-compatible)

Deposit proof screenshots ab **Cloudinary** par upload hote hain — `middleware/upload.js` multer ki `memoryStorage` use karta hai (file disk par kabhi save nahi hoti), aur `controllers/depositController.js` buffer ko `utils/cloudinaryUpload.js` ke zariye Cloudinary par stream karta hai. Cloudinary ka returned `secure_url` seedha `Deposit.proof` field mein save hota hai (schema/field change nahi hui).

Required `.env` variables (Vercel Environment Variables mein bhi same add karein):
```
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

Files Cloudinary par `smm-panel/deposit-proofs` folder mein unique names ke saath store hoti hain (kabhi overwrite nahi hoti). Agar Cloudinary upload fail ho jaye to deposit record bilkul create nahi hota — user ko error milta hai aur dobara try karna padta hai.

---

## Project Structure

```
tzsmmpanel/
├── server.js              # local dev entry point
├── app.js                 # main Express app (shared)
├── api/index.js           # Vercel serverless entry
├── api/cron/order-sync.js # Secured HTTP endpoint for external scheduler (UptimeRobot) - Vercel Hobby compatible
├── vercel.json
├── seed.js
├── config/database.js
├── models/                # 13 Mongoose models
├── middleware/             # auth, rate limiting, upload, error handling
├── services/               # provider API client, order/deposit business logic
├── jobs/                   # cron job for order status sync
├── controllers/            # user-facing + admin/ controllers
├── routes/                 # auth, api, admin/, pages (EJS)
├── views/                  # EJS templates (dark theme, SMMCheep-inspired)
└── public/                 # CSS, client-side JS, uploads
```

## Security Notes

- Passwords: bcrypt hashed, never stored plain text.
- Provider API keys: AES-256 encrypted at rest, never sent to frontend.
- JWT auth via httpOnly cookies (+ Bearer token support for API clients).
- Rate limiting on auth routes and the public User API.
- MongoDB injection protection via `express-mongo-sanitize`.
- Helmet + CORS configured.
- Admin routes require `role: admin` — enforced server-side on every request.
- Users can only access their own orders/transactions/deposits/tickets (filtered by `user_id` in every query).
- Order placement uses atomic `findOneAndUpdate` balance checks to prevent negative balances / double-spending.
- Deposit approval uses atomic status-guarded updates to prevent double-approval.
