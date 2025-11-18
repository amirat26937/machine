# Alibaba-style B2B Marketplace (MVP)

This repository contains a minimal B2B marketplace MVP built with Node.js, Express and MongoDB. It provides user auth (buyer/supplier/admin), product listing with image uploads (Cloudinary), and an admin approval flow.

## Quick setup

1. Copy `.env.example` to `.env` and fill values:

```ini
PORT=5000
MONGODB_URI=mongodb+srv://USER:PASS@cluster0.mongodb.net/alibaba?retryWrites=true&w=majority
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

2. Install deps (already done in this workspace):

```powershell
cd C:\Users\IT DOCTOR\Desktop\allibaba\alibaba-marketplace
npm install
```

3. Start server (development):

```powershell
npm run dev
# or directly
node server.js
```

> If PowerShell blocks scripts, run:
>
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
> ```

## What works in this MVP

- User registration & login (`/api/auth/register`, `/api/auth/login`) — returns JWT
- Product listing and search (`/api/products`) — only `approved` products returned publicly
- Supplier product management (`/api/products` POST, `/api/products/my-products`) — suppliers can create products (uploads to Cloudinary)
- Admin approval endpoints (`/api/admin/pending`, `/api/admin/approve/:id`)

## Important notes

- You must provide a valid `MONGODB_URI` in `.env` to connect to your MongoDB cluster. Without it the server will run but DB operations will fail.
- Cloudinary credentials are required to upload images. If you do not provide them, product image uploads will fail.
- The code uses ES modules (`type: module` in `package.json`).

## API summary

- POST `/api/auth/register` — body: `{ email, password, role, companyName }` — returns `{ token, user }`
- POST `/api/auth/login` — body: `{ email, password }` — returns `{ token, user }`
- GET `/api/products` — query: `page`, `limit`, `search`, `category`
- POST `/api/products` — protected supplier route, multipart images `images` (up to 5)
- GET `/api/products/my-products` — protected supplier route
- GET `/api/admin/pending` — admin only
- PATCH `/api/admin/approve/:id` — admin only

## Local testing tips

- Use Postman or Insomnia. For protected routes, add header `Authorization: Bearer <token>`.
- To test uploads without Cloudinary, you can adapt `middleware/upload.js` to use local `multer.diskStorage`.

## Next steps / Improvements

- Add input validation (Joi or express-validator)
- Add pagination metadata & total counts
- Implement product images fallback when Cloudinary not configured
- Add unit/integration tests

---

If you'd like, I can:
- Add local storage fallback for uploads
- Wire up a Docker Compose file with a local MongoDB for easier local testing
- Add API example requests (curl / Postman collection)

