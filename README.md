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
- **Vercel deployment**: chunke serverless functions persistent process nahi rakhte, `node-cron` kaam nahi karega. Iske bajaye `vercel.json` mein Vercel Cron configure hai jo har 5 minute mein `/api/cron/order-sync` endpoint ko hit karta hai — ye hi kaam karta hai jo local cron karta.

## 9. Local Server Start Karna

```bash
npm run dev    # nodemon ke saath (auto-restart on changes)
# ya
npm start      # production mode
```

Server `http://localhost:3000` par chalega (ya `.env` mein set PORT par).

## 10. Vercel Par Deploy Karna

1. Project ko GitHub par push karein (`.env` push mat karein — already `.gitignore` mein hai).
2. https://vercel.com par New Project → apna GitHub repo import karein.
3. **Environment Variables** section mein sab `.env.example` ke variables add karein (real values ke saath):
   - `MONGODB_URI`
   - `JWT_SECRET` (koi bhi long random string)
   - `JWT_EXPIRES_IN` (e.g. `7d`)
   - `ADMIN_EMAIL`, `ADMIN_NAME`, `ADMIN_PASSWORD`
   - `NODE_ENV=production`
4. Deploy click karein. Vercel `vercel.json` ko automatically detect karke sab traffic ko `api/index.js` (Express app) par route karega.
5. Deploy hone ke baad, **pehli dafa admin banane ke liye** aapko `npm run seed` ko apne local machine se run karna hoga (usi `.env` MongoDB URI ke against) — kyunki Vercel par seed script khud se run nahi hoti.
6. Vercel Cron automatically `vercel.json` ke `crons` config se activate ho jayega (Vercel Pro plan required for cron, Hobby plan par limited cron support hai — Vercel docs check karein apne plan ke mutabiq).

### ⚠️ Important: File Uploads on Vercel

Deposit proof screenshots is waqt local disk (`public/uploads/`) par save hote hain multer se. **Vercel ka filesystem read-only hai** (sirf `/tmp` likha ja sakta hai, wo bhi request ke baad delete ho jata hai) — is liye disk uploads Vercel par persist nahi honge.

Production Vercel deployment ke liye, `middleware/upload.js` ko update karke ek cloud storage (jaise Cloudinary, AWS S3, ya Vercel Blob) use karna hoga. Baqi sara code (deposit controller) sirf ek URL string expect karta hai, is liye sirf `middleware/upload.js` file change karni hogi.

---

## Project Structure

```
tzsmmpanel/
├── server.js              # local dev entry point
├── app.js                 # main Express app (shared)
├── api/index.js           # Vercel serverless entry
├── api/cron/order-sync.js # Vercel Cron endpoint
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
