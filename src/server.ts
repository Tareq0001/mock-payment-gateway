import express, { Request, Response } from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const prisma = new PrismaClient();
const app = express();

app.use(cors());
app.use(express.json());

// --- MIDDLEWARE: Auth Check ---
const requireApiKey = async (req: Request, res: Response, next: any) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: { message: 'Unauthorized. Provide a valid Bearer token (API Key).' } });
  }

  const apiKey = authHeader.split(' ')[1];
  const merchant = await prisma.merchant.findUnique({ where: { apiKey } });

  if (!merchant) {
    return res.status(401).json({ error: { message: 'Invalid API Key.' } });
  }

  (req as any).merchant = merchant;
  next();
};

// --- ROUTES ---

// 1. Create a Merchant (For developers to get an API Key)
app.post('/v1/merchants', async (req: Request, res: Response) => {
  const schema = z.object({ name: z.string().min(2) });
  const parseResult = schema.safeParse(req.body);

  if (!parseResult.success) return res.status(400).json({ error: parseResult.error });

  const merchant = await prisma.merchant.create({
    data: { name: parseResult.data.name }
  });

  res.status(201).json({
    message: 'Merchant created. Keep your apiKey safe!',
    apiKey: merchant.apiKey,
    merchant
  });
});

// 2. Create a Charge (Simulate Stripe's POST /v1/charges)
app.post('/v1/charges', requireApiKey, async (req: Request, res: Response) => {
  const schema = z.object({
    amount: z.number().positive(),
    currency: z.string().length(3).default('USD'),
    source: z.string().optional() // E.g., 'tok_visa'
  });

  const parseResult = schema.safeParse(req.body);
  if (!parseResult.success) return res.status(400).json({ error: parseResult.error });

  const merchant = (req as any).merchant;
  const { amount, currency, source } = parseResult.data;

  // Simulate payment failure for testing purposes (e.g. if amount ends in .99)
  const isFailure = amount.toString().endsWith('.99');
  
  const transaction = await prisma.transaction.create({
    data: {
      merchantId: merchant.id,
      amount,
      currency,
      status: isFailure ? 'failed' : 'succeeded',
      cardLast4: source ? source.slice(-4) : '4242',
      receiptUrl: `https://mockpay.test/receipts/${Date.now()}`
    }
  });

  if (!isFailure) {
    // Update merchant balance
    await prisma.merchant.update({
      where: { id: merchant.id },
      data: { balance: { increment: amount } }
    });
  }

  res.status(isFailure ? 402 : 200).json(transaction);
});

// 3. Get a Charge by ID
app.get('/v1/charges/:id', requireApiKey, async (req: Request, res: Response) => {
  const merchant = (req as any).merchant;
  const transaction = await prisma.transaction.findUnique({
    where: { id: req.params.id }
  });

  if (!transaction || transaction.merchantId !== merchant.id) {
    return res.status(404).json({ error: { message: 'Transaction not found.' } });
  }

  res.json(transaction);
});

// 4. Get Merchant Balance
app.get('/v1/balance', requireApiKey, async (req: Request, res: Response) => {
  const merchant = (req as any).merchant;
  const data = await prisma.merchant.findUnique({ where: { id: merchant.id } });
  res.json({ balance: data?.balance, currency: 'USD' });
});

// --- SERVER START ---
const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`💳 Mock Payment Gateway running on http://localhost:${PORT}`);
});
