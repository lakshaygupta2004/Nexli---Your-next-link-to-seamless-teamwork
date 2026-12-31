<h1 align="center">✨ Nexli – Your next link to seamless teamwork. ✨</h1>


![Demo App](/frontend/public/screenshot-for-readme.png)

<p align="center"><b>Your next link to seamless teamwork.</b></p>


Highlights:

- 💬 Real-time Messaging with Threads, Reactions & Pinned Messages
- 📂 File Sharing (Images, PDFs, ZIPs & more)
- 📊 Polls with Multiple Options, Anonymous Mode, Suggestions & Comments
- 🔐 Clerk Authentication with Secure User Management
- � Direct Messages & Private Channels
- 📹 1-on-1 and Group Video Calls with Screen Sharing & Recording
- 🎉 Real-time Reactions during Calls
- �️ Background Jobs powered by Inngest
- 🚨 Production-grade Error Monitoring with Sentry
- 🤖 AI-powered Code Suggestions with CodeRabbit
- 🚀 Free Deployment Setup
- 🎯 Built with Scalable Technologies like Stream
- ⏳ And much more!

---

## 🧪 .env Setup

### Backend (`/backend`)

```
PORT=5001
MONGO_URI=your_mongo_uri_here

NODE_ENV=development

CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key_here
CLERK_SECRET_KEY=your_clerk_secret_key_here

STREAM_API_KEY=your_stream_api_key_here
STREAM_API_SECRET=your_stream_api_secret_here

SENTRY_DSN=your_sentry_dsn_here

CLERK_WEBHOOK_SIGNING_SECRET=your_clerk_webhook_signing_secret_here


CLIENT_URL=http://localhost:5173
```

### Frontend (`/frontend`)

```
VITE_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key_here
VITE_STREAM_API_KEY=your_stream_api_key_here
VITE_SENTRY_DSN=your_sentry_dsn_here
VITE_API_BASE_URL=http://localhost:5001/api
```

---

## 🔧 Run the Backend

```bash
cd backend
npm install
npm run dev
```

## 💻 Run the Frontend

```bash
cd frontend
npm install
npm run dev
```

---

## 🌐 Deployment


- [Frontend Vite + React ](https://nexli-your-next-link-to-seamless-te.vercel.app/)  
- [Backend Express ](https://nexli-your-next-link-to-seamless-teamwork.onrender.com/)  


Make sure to set environment variables in both platforms.

---

⚡ Built with passion by Lakshay Gupta for seamless collaboration.

---

### Backend migration (required before production cutover)

This branch replaces the vulnerable Inngest SDK with Clerk’s signed user webhook. In the Clerk dashboard, create a webhook at the deployed backend URL plus `/api/webhooks/clerk`, subscribe to `user.created`, `user.updated` and `user.deleted`, and enter its signing secret as `CLERK_WEBHOOK_SIGNING_SECRET` in Render. Retire the old Inngest forwarding configuration only after successful test delivery. Existing MongoDB and Stream data are preserved. Set `CLIENT_URL` to the precise allowed frontend origin(s), comma separated. Set the Render health check to `/ready` only after MongoDB connectivity is restored; `/health` checks process liveness while `/ready` returns 503 when MongoDB is disconnected.
