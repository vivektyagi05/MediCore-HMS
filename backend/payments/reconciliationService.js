import Payment from "../models/Payment.js";
import Invoice from "../models/Invoice.js";
import DoctorPayout from "../models/DoctorPayout.js";
import TransactionLedger from "../models/TransactionLedger.js";
import RefundRequest from "../models/RefundRequest.js";
import Wallet from "../models/Wallet.js";
import { logger } from "../utils/logger.js";

export const RECONCILIATION_BATCH_SIZE = 500;

/** Deterministic _id-ordered batch filter; exported for tests. */
export const buildCursorFilter = (afterId, base = {}) => (afterId ? { ...base, _id: { $gt: afterId } } : { ...base });

/**
 * F-007: walks EVERY matching payment in bounded batches (no 500-row cap, no
 * full load into memory). Resumable: pass the returned cursor back as afterId.
 */
export const forEachPaymentBatch = async (base, { afterId, batchSize = RECONCILIATION_BATCH_SIZE, maxBatches = Infinity }, onBatch) => {
  let cursor = afterId || null;
  let batches = 0;
  for (;;) {
    const batch = await Payment.find(buildCursorFilter(cursor, base)).sort({ _id: 1 }).limit(batchSize).lean();
    if (batch.length === 0) return { cursor, done: true, batches };
    await onBatch(batch);
    cursor = batch[batch.length - 1]._id;
    batches += 1;
    if (batch.length < batchSize) return { cursor, done: true, batches };
    if (batches >= maxBatches) return { cursor, done: false, batches };
  }
};

export const reconciliationService = {
  /** Full pass over all payments, or one resumable slice when maxBatches/afterId are given. */
  async generateReport({ afterId, batchSize, maxBatches } = {}) {
    const issues = [];
    let checked = 0;
    const progress = await forEachPaymentBatch({}, { afterId, batchSize, maxBatches }, async (payments) => {
      checked += payments.length;
      issues.push(...(await this.checkPayments(payments)));
    });
    return { checked, issues, generatedAt: new Date(), nextCursor: progress.done ? null : progress.cursor, done: progress.done, batches: progress.batches };
  },

  async checkPayments(payments) {
    if (!payments?.length) return [];
    const paymentIds = payments.map((p) => p._id);
    const [invoices, payouts, ledgers, refunds] = await Promise.all([
      Invoice.find({ paymentId: { $in: paymentIds } }).select("paymentId").lean(),
      DoctorPayout.find({ paymentId: { $in: paymentIds } }).select("paymentId").lean(),
      TransactionLedger.find({
        paymentId: { $in: paymentIds },
        status: { $in: ["posted", "pending"] },
      })
        .select("paymentId type referenceId")
        .lean(),
      RefundRequest.find({ paymentId: { $in: paymentIds }, status: "processed" })
        .select("paymentId amount gatewayRefundId razorpayRefundId")
        .lean(),
    ]);

    const invoiceSet = new Set(invoices.map((d) => String(d.paymentId)));
    const payoutSet = new Set(payouts.map((d) => String(d.paymentId)));
    const paymentLedgerSet = new Set(
      ledgers.filter((l) => l.type === "payment").map((l) => String(l.paymentId)),
    );
    const refundLedgerKeys = new Set(
      ledgers.filter((l) => l.type === "refund" && l.referenceId).map((l) => `${l.paymentId}:${l.referenceId}`),
    );
    const refundsByPayment = new Map();
    for (const r of refunds) {
      const k = String(r.paymentId);
      if (!refundsByPayment.has(k)) refundsByPayment.set(k, []);
      refundsByPayment.get(k).push(r);
    }

    const issues = [];
    for (const payment of payments) {
      const pid = String(payment._id);
      if (!payment.razorpayOrderId) issues.push({ type: "missing_gateway_order", paymentId: payment._id });
      if (payment.status === "captured" || payment.status === "completed") {
        if (!payment.paymentId) issues.push({ type: "missing_capture_reference", paymentId: payment._id });
        if (!invoiceSet.has(pid)) issues.push({ type: "captured_missing_invoice", paymentId: payment._id });
        if (!payoutSet.has(pid)) issues.push({ type: "captured_missing_payout", paymentId: payment._id });
        if (!paymentLedgerSet.has(pid)) issues.push({ type: "captured_missing_ledger", paymentId: payment._id });
      }
      if (Number(payment.refundedAmount || 0) > Number(payment.totalAmount || 0)) {
        issues.push({ type: "refund_exceeds_payment", paymentId: payment._id });
      }
      if (payment.refundStatus !== "none") {
        const payRefunds = refundsByPayment.get(pid) || [];
        const processedRefundTotal = payRefunds.reduce((sum, refund) => sum + Number(refund.amount || 0), 0);
        if (Math.abs(processedRefundTotal - Number(payment.refundedAmount || 0)) > 0.01) {
          issues.push({
            type: "refund_amount_mismatch",
            paymentId: payment._id,
            paymentRefundedAmount: payment.refundedAmount,
            processedRefundTotal,
          });
        }
        for (const refund of payRefunds) {
          const refKey = refund.gatewayRefundId || refund.razorpayRefundId;
          if (!refKey) {
            issues.push({ type: "processed_refund_missing_gateway_reference", refundRequestId: refund._id });
          } else if (!refundLedgerKeys.has(`${pid}:${refKey}`)) {
            issues.push({ type: "refund_missing_ledger", refundRequestId: refund._id });
          }
        }
      }
      if (payment.reconciliationState === "required" || payment.paymentState === "reconciliation_required") {
        issues.push({ type: "payment_requires_reconciliation", paymentId: payment._id });
      }
    }
    return issues;
  },

  // Finds payments that reached "captured" (money already taken) but never
  // finished the post-processing chain (verifyPayment's downstream steps
  // failed after capture — see completePaymentPostProcessing). Detected by
  // absence of an Invoice or DoctorPayout for a captured payment.
  async findIncompletePayments({ afterId, batchSize, maxBatches } = {}) {
    const incomplete = [];
    await forEachPaymentBatch({ status: "captured" }, { afterId, batchSize, maxBatches }, async (capturedPayments) => {
      if (!capturedPayments.length) return;
      const ids = capturedPayments.map((p) => p._id);
      const [invoices, payouts, ledgers] = await Promise.all([
        Invoice.find({ paymentId: { $in: ids } }).select("paymentId").lean(),
        DoctorPayout.find({ paymentId: { $in: ids } }).select("paymentId").lean(),
        TransactionLedger.find({
          paymentId: { $in: ids },
          type: "payment",
          status: { $in: ["posted", "pending"] },
        })
          .select("paymentId")
          .lean(),
      ]);
      const invoiceSet = new Set(invoices.map((d) => String(d.paymentId)));
      const payoutSet = new Set(payouts.map((d) => String(d.paymentId)));
      const ledgerSet = new Set(ledgers.map((d) => String(d.paymentId)));

      for (const payment of capturedPayments) {
        const pid = String(payment._id);
        const missingInvoice = !invoiceSet.has(pid);
        const missingPayout = !payoutSet.has(pid);
        const missingLedger = !ledgerSet.has(pid);
        const postProcessingIncomplete = payment.postProcessingState !== "complete";
        if (missingInvoice || missingPayout || missingLedger || postProcessingIncomplete) {
          incomplete.push({
            paymentId: payment._id,
            missingInvoice,
            missingPayout,
            missingLedger,
            postProcessingIncomplete,
          });
        }
      }
    });
    return incomplete;
  },

  // Re-runs the idempotent post-processing chain for every incomplete
  // captured payment found above. Safe to run repeatedly — every step inside
  // completePaymentPostProcessing checks-before-writing.
  async repairIncompletePayments() {
    // Imported lazily to avoid a circular import (paymentController already
    // imports models this service also touches).
    const { completePaymentPostProcessing } = await import("../controllers/paymentController.js");
    const incomplete = await this.findIncompletePayments();
    const results = [];
    for (const item of incomplete) {
      try {
        const payment = await Payment.findById(item.paymentId);
        await completePaymentPostProcessing(payment);
        results.push({ paymentId: item.paymentId, repaired: true });
      } catch (error) {
        logger.error("Reconciliation repair failed for payment", {
          paymentId: item.paymentId.toString(),
          error: error.message,
        });
        results.push({ paymentId: item.paymentId, repaired: false, error: error.message });
      }
    }
    return results;
  },
};
