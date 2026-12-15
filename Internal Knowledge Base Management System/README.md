# 📚 Internal Knowledge Base Management System (FSD-21)

A full-stack app where **contributors write knowledge articles** and **admins approve or reject them**.
An article is **never visible to other users until an admin approves it** – this rule is enforced on the
server (database queries + role checks), not just in the UI.

- **Live frontend:** `<https://internal-knowledge-base-management.vercel.app>'
- **Live backend:** `<https://internal-knowledge-base-management-system.onrender.com>'

---

## 1. Tech stack

| Layer     | Technology |
|-----------|------------|
| Frontend  | React 18, React Router 6, Vite |
| Backend   | Node.js, Express 4 |
| Database  | **MongoDB** (Atlas) with Mongoose |
| Auth      | JWT (`jsonwebtoken`), passwords hashed with `bcryptjs` |
| Security  | `helmet`, CORS allow-list, input validation, env-based secrets |
| Testing   | Node built-in test runner (12 end-to-end API tests) |

## 2. Roles & permissions

| Action | CONTRIBUTOR | ADMIN |
|---|:---:|:---:|
| Register (public sign-up) | ✅ | ❌ (admin is created from `.env`) |
| Log in | ✅ | ✅ |
| Create article (title + content) → saved as `PENDING` | ✅ | ❌ |
| View **own** articles and their status | ✅ | ❌ |
| Edit & resubmit own `PENDING`/`REJECTED` article | ✅ | ❌ |
| See review queue (pending / approved / rejected) | ❌ | ✅ |
| Approve or reject a pending article | ❌ | ✅ |
| Read **published** (approved) articles | ✅ | ✅ |
| Read someone else's unapproved article | ❌ (404) | ✅ |

### Approval workflow (critical business rule)

```
Contributor submits ──▶ PENDING ──┬─▶ Admin approves ──▶ APPROVED  (published, visible to everyone)
                          ▲       └─▶ Admin rejects  ──▶ REJECTED  (hidden, reason shown to author)
                          └───────────── author edits & resubmits ◀──────┘
```

How it is enforced:
1. `status` is **never** read from the request – the server always saves new articles as `PENDING`.
2. `GET /api/articles/published` queries `WHERE status = 'APPROVED'` only.
3. `GET /api/articles/:id` returns **404** for non-approved articles unless you are the author or an admin.
4. Approve/reject routes are admin-only and only work on `PENDING` articles (a second review returns `409`).
5. Approved articles are locked – they cannot be edited.
6. Public registration always creates a `CONTRIBUTOR` (a `role` in the body is ignored). The role is read from the database on every request, not trusted from the token.

## 3. API endpoints

Base URL: `http://localhost:5000/api` – **every route except `register`, `login` and `health` needs** `Authorization: Bearer <token>`.

| Method | Endpoint | Role | Description |
|---|---|---|---|
| GET | `/health` | public | API + database connectivity check |
| POST | `/auth/register` | public | Sign up (always a CONTRIBUTOR) → `{ token, user }` |
| POST | `/auth/login` | public | Log in (CONTRIBUTOR or ADMIN) → `{ token, user }` |
| GET | `/auth/me` | any | Current user (used to restore sessions) |
| POST | `/articles` | CONTRIBUTOR | Create article `{ title, content }` → status `PENDING` |
| GET | `/articles/mine` | CONTRIBUTOR | My articles with status |
| PUT | `/articles/:id` | CONTRIBUTOR (owner) | Edit & resubmit (not allowed once approved) |
| GET | `/articles/review?status=PENDING\|APPROVED\|REJECTED\|ALL` | ADMIN | Review queue |
| PATCH | `/articles/:id/approve` | ADMIN | Approve → publishes the article |
| PATCH | `/articles/:id/reject` | ADMIN | Reject with optional `{ reason }` |
| GET | `/articles/published` | any logged-in | Approved articles only |
| GET | `/articles/:id` | any logged-in | Approved → anyone; otherwise author/admin only |

Status codes: `400` validation · `401` no/invalid token · `403` wrong role · `404` not found / hidden · `409` conflict (already reviewed, approved is locked).

## 4. Database collections (MongoDB)

**users**: `_id`, `name`, `email` (unique, lowercase), `passwordHash`, `role` (`CONTRIBUTOR` | `ADMIN`), `createdAt`, `updatedAt`

**articles**: `_id`, `title`, `content`, `status` (`PENDING` | `APPROVED` | `REJECTED`, default `PENDING`), `rejectionReason`,
`author` (ref users), `reviewedBy` (ref users), `reviewedAt`, `publishedAt`, `createdAt`, `updatedAt`

Collections and indexes are created automatically on first start.

## 5. Run locally

**Prerequisites:** Node.js 18 or newer and a MongoDB database (free **MongoDB Atlas** cluster, or a local MongoDB).

### MongoDB Atlas (one-time)
1. Atlas -> create a free **M0** cluster.
2. **Database Access** -> add a database user (username + password).
3. **Network Access** -> add IP `0.0.0.0/0`.
4. **Connect -> Drivers** -> copy the connection string. It looks like
   `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/knowledge_base?retryWrites=true&w=majority`
   (keep a database name such as `knowledge_base` before the `?`; URL-encode special characters in the password).

### Commands
```bash
npm run setup     # installs everything + creates .env files (JWT secret generated)
# open backend/.env and paste your connection string into MONGODB_URI
npm run seed      # optional demo data
npm run dev       # backend (5000) + frontend (5173)
```

Open **http://localhost:5173**

| Account | Email | Password |
|---|---|---|
| Admin (auto-created) | `admin@kb.com` | `Admin@123` |
| Demo contributor (after `npm run seed`) | `contributor@kb.com` | `Contrib@123` |
| New contributors | use the **Register** page | |

`npm test` runs 12 API tests (needs MongoDB on `127.0.0.1:27017`, or set `TEST_MONGODB_URI` to your Atlas string **without a database name**; a temporary database is created and deleted).

### Environment variables

`backend/.env`

| Variable | Purpose |
|---|---|
| `PORT` | API port (default 5000) |
| `CLIENT_URL` | Frontend origin(s) allowed by CORS |
| `JWT_SECRET` | Secret used to sign tokens (**required**) |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `1d` |
| `MONGODB_URI` | MongoDB connection string (**required**) |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Admin account created on first start |

`frontend/.env` -> `VITE_API_URL` (e.g. `http://localhost:5000/api`)

## 6. Deploy (free tier)

### Backend on Render (database: MongoDB Atlas)
1. Push this repo to GitHub. Make sure Atlas **Network Access** allows `0.0.0.0/0`.
2. Render -> **New -> Web Service** -> pick the repo:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`  |  **Start Command:** `npm start`
   - **Environment:** `NODE_ENV=production`, `MONGODB_URI=<Atlas string>`, `JWT_SECRET=<long random string>`,
     `CLIENT_URL=<frontend URL>`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`
3. Open `https://<your-service>.onrender.com/api/health` -> should show `"database":"connected"`.

### Frontend on Vercel (or Netlify)
1. New project -> import the repo -> **Root Directory:** `frontend`.
2. Environment variable: `VITE_API_URL=https://<your-service>.onrender.com/api`
3. Deploy, then set `CLIENT_URL` on Render to the Vercel URL (no trailing slash) and redeploy the backend.

> Free Render services sleep after inactivity - the first request can take ~30-60 s.

## 7. Folder structure

```
knowledge-base-system/
├── backend/
│   ├── src/
│   │   ├── config/db.js            # MongoDB connection
│   │   ├── models/                 # User, Article + associations
│   │   ├── middleware/             # auth (JWT) + authorize (RBAC) + error handler
│   │   ├── controllers/            # authController, articleController (business rules)
│   │   ├── routes/                 # authRoutes, articleRoutes
│   │   ├── app.js  server.js       # Express app / bootstrap
│   │   ├── bootstrap.js  seed.js   # DB connect, default admin, demo data
│   └── tests/workflow.test.js      # 12 end-to-end tests
├── frontend/
│   └── src/ (api.js, context/, components/, pages/)
├── scripts/setup-env.js
└── README.md
```

## 8. Troubleshooting

| Problem | Fix |
|---|---|
| `JWT_SECRET is missing` | Run `npm run setup` (or copy `backend/.env.example` to `backend/.env`) |
| `Failed to start server` / cannot connect to MongoDB | Check `MONGODB_URI`, the Atlas user/password, and that Network Access allows your IP (`0.0.0.0/0`) |
| Frontend says "Cannot reach the server" | Backend not running, or `VITE_API_URL` wrong |
| CORS error in browser | Add your frontend URL to `CLIENT_URL` in the backend env |
| Port already in use | Change `PORT` in `backend/.env` and `VITE_API_URL` in `frontend/.env` |
