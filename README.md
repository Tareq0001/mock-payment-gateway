# 💳 Mock Payment Gateway (API)

A robust, local payment gateway API built with Node.js, Express, and Prisma (SQLite). It simulates the behavior of real payment gateways like Stripe, allowing developers to test e-commerce workflows without using real credit cards or external networks.

## ✨ Features
- **API Key Authentication**: Secure routes using Bearer tokens.
- **Transactions Management**: Create simulated charges (`succeeded` or `failed`).
- **Balance Tracking**: Keeps track of the merchant's simulated earnings.
- **SQLite Database**: Zero configuration needed; runs purely on file storage.

## 🚀 Getting Started

### 1. Install Dependencies
```bash
npm install
npm install -D prisma ts-node-dev typescript
npm install @prisma/client express cors dotenv zod
npm install -D @types/express @types/cors @types/node
```

### 2. Initialize Database
```bash
npx prisma db push
```

### 3. Start the Server
```bash
npm run dev
```
The server will start on `http://localhost:8080`.

## 📡 API Reference

### 1. Create a Merchant (Get an API Key)
```http
POST /v1/merchants
Content-Type: application/json

{
  "name": "My Dev Store"
}
```

### 2. Create a Charge (Requires API Key)
Use the `apiKey` received from the previous step. Note: If you pass an amount ending in `.99`, the charge will simulate a **failure**.
```http
POST /v1/charges
Authorization: Bearer YOUR_API_KEY
Content-Type: application/json

{
  "amount": 50.00,
  "currency": "USD",
  "source": "tok_visa"
}
```

### 3. Check Merchant Balance
```http
GET /v1/balance
Authorization: Bearer YOUR_API_KEY
```
