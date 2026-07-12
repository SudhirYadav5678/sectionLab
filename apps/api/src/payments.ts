import Stripe from "stripe";
import { prisma } from "@sectionlab/database";
import { env } from "./config.js";
import { HttpError } from "./errors.js";

export interface PaymentProvider {
  createCheckoutSession(input: {
    orderId: string;
    userId: string;
    lineItems: Array<{ name: string; priceMinor: number; currency: string; quantity: number }>;
  }): Promise<{ id: string; url: string }>;
  constructWebhookEvent(payload: Buffer, signature: string | undefined): Stripe.Event;
}

export class StripePaymentProvider implements PaymentProvider {
  private stripe: Stripe;

  constructor() {
    if (!env.STRIPE_SECRET_KEY) {
      throw new HttpError(500, "INTERNAL_ERROR", "Stripe is not configured.");
    }
    this.stripe = new Stripe(env.STRIPE_SECRET_KEY, { apiVersion: "2025-02-24.acacia" });
  }

  async createCheckoutSession(input: {
    orderId: string;
    userId: string;
    lineItems: Array<{ name: string; priceMinor: number; currency: string; quantity: number }>;
  }) {
    const session = await this.stripe.checkout.sessions.create({
      mode: "payment",
      success_url: `${env.APP_URL}/account/purchases?checkout=success&order=${input.orderId}`,
      cancel_url: `${env.APP_URL}/cart?checkout=cancelled`,
      client_reference_id: input.userId,
      metadata: {
        orderId: input.orderId,
        userId: input.userId
      },
      line_items: input.lineItems.map((item) => ({
        quantity: item.quantity,
        price_data: {
          currency: item.currency.toLowerCase(),
          product_data: { name: item.name },
          unit_amount: item.priceMinor
        }
      }))
    });

    if (!session.url) {
      throw new HttpError(500, "INTERNAL_ERROR", "Stripe did not return a checkout URL.");
    }

    await prisma.order.update({
      where: { id: input.orderId },
      data: { paymentProviderSessionId: session.id }
    });

    return { id: session.id, url: session.url };
  }

  constructWebhookEvent(payload: Buffer, signature: string | undefined) {
    if (!env.STRIPE_WEBHOOK_SECRET) {
      throw new HttpError(500, "INTERNAL_ERROR", "Stripe webhook secret is not configured.");
    }
    if (!signature) {
      throw new HttpError(400, "BAD_REQUEST", "Missing Stripe signature.");
    }
    return this.stripe.webhooks.constructEvent(payload, signature, env.STRIPE_WEBHOOK_SECRET);
  }
}

export async function fulfillPaidOrder(orderId: string, paymentProviderPaymentId?: string | null) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true }
    });
    if (!order) throw new HttpError(404, "NOT_FOUND", "Order not found.");
    if (order.status === "PAID") return order;

    const paid = await tx.order.update({
      where: { id: orderId },
      data: {
        status: "PAID",
        paidAt: new Date(),
        paymentProviderPaymentId: paymentProviderPaymentId ?? undefined
      }
    });

    for (const item of order.items) {
      await tx.entitlement.upsert({
        where: { orderItemId: item.id },
        update: { active: true, revokedAt: null, revocationReason: null },
        create: {
          userId: order.userId,
          orderItemId: item.id,
          sectionId: item.sectionId,
          grantsFutureVersions: true
        }
      });
    }

    return paid;
  });
}
