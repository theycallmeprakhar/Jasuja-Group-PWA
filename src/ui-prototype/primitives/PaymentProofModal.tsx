import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ImagePlus, Receipt, ShieldCheck, Sparkles, Upload, X } from 'lucide-react';
import { PaymentBillType, PaymentMode, UserRecord } from '../../mock/types';
import { useJasujaStore } from '../../state/JasujaStore';
import { uploadDocument } from '../../services/backendApi';
import {
  buildSampleReceiptImageUrl,
  readFileAsDataUrl,
} from '../../utils/documentHelpers';
import { Button } from './Button';
import { Input, Select } from './Input';

export interface PaymentProofTarget {
  propertyId: string;
  subPropertyId: string | null;
  billType: PaymentBillType;
  linkedRecordId: string;
  billLabel: string;
  amount: number;
}

export interface PaymentProofModalProps {
  target: PaymentProofTarget | null;
  activeUser: UserRecord;
  onSubmitted: (title: string, detail: string) => void;
  onClose: () => void;
}

export function PaymentProofModal({
  target,
  activeUser,
  onSubmitted,
  onClose,
}: PaymentProofModalProps) {
  const { submitPaymentProof, paymentSettings } = useJasujaStore();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI');
  const [transactionId, setTransactionId] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [proofImageName, setProofImageName] = useState('');
  const [proofImageUrl, setProofImageUrl] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!target) return;
    setPaymentMode('UPI');
    setTransactionId('');
    setAmount(String(target.amount));
    setPaymentDate(new Date().toISOString().slice(0, 10));
    setNotes('');
    setProofImageName('');
    setProofImageUrl('');
    setProofFile(null);
    setError(null);
  }, [target]);

  if (!target) return null;

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, WEBP) of your payment receipt.');
      return;
    }
    setError(null);
    try {
      const url = await readFileAsDataUrl(file);
      setProofImageName(file.name);
      setProofImageUrl(url);
      setProofFile(file);
    } catch {
      setError('Could not read the selected image file.');
    }
  };

  const handleAttachSampleReceipt = () => {
    const refId =
      transactionId.trim() ||
      `UPI/${Math.floor(400000000000 + Math.random() * 500000000000)}`;
    if (!transactionId.trim()) {
      setTransactionId(refId);
    }
    const sampleUrl = buildSampleReceiptImageUrl({
      payerName: activeUser.displayName,
      amount: Number(amount) || target.amount,
      mode: paymentMode,
      transactionId: refId,
      date: paymentDate,
      billLabel: target.billLabel,
    });
    setProofImageName(`receipt_${target.linkedRecordId.toLowerCase()}.svg`);
    setProofImageUrl(sampleUrl);
    setProofFile(null);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!proofFile) {
      setError('Please upload the actual PNG, JPG, or WEBP receipt before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const uploaded = await uploadDocument(proofFile, 'payment-receipt');

      const res = await submitPaymentProof({
      propertyId: target.propertyId,
      subPropertyId: target.subPropertyId,
      submittedByUserId: activeUser.id,
      submittedByName: activeUser.displayName,
      occupantType: activeUser.occupantType ?? 'tenant',
      billType: target.billType,
      linkedRecordId: target.linkedRecordId,
      billLabel: target.billLabel,
      amount: Number(amount),
      paymentMode,
      transactionId,
      paymentDate,
      notes: notes.trim() || undefined,
      proofImageName: proofImageName || 'payment_receipt.png',
        proofImageUrl: uploaded.url,
        proofDocumentId: uploaded.id,
      });

      if (!res.ok) {
        setError(res.error);
        return;
      }

      onSubmitted(
        'Payment proof uploaded for verification',
        `${target.billLabel} (₹${Number(amount).toLocaleString('en-IN')}) sent to your Property Manager with Ref ${res.data.transactionId}.`
      );
      onClose();
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Unable to upload receipt');
    } finally {
      setSubmitting(false);
    }
  };

  const billCategoryLabel =
    target.billType === 'electricity'
      ? 'Electricity Bill'
      : target.billType === 'property-tax'
        ? 'Property Tax'
        : 'Monthly Rent';

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-proof-modal-title"
    >
      <div className="w-full max-w-xl max-h-[92vh] rounded-[16px] bg-white border border-[#E2E8F0] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3 bg-[#F8FAFC]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="p-2.5 rounded-[10px] bg-[#ECFDF5] text-[#047857] shrink-0">
              <Receipt className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="payment-proof-modal-title"
                className="font-display text-base sm:text-lg font-semibold text-[#0F172A] truncate"
              >
                Submit Payment Proof · {billCategoryLabel}
              </h2>
              <p className="text-xs text-[#64748B] truncate">{target.billLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close payment proof modal"
            className="p-2 rounded-lg text-[#64748B] hover:bg-[#E2E8F0]/60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Manual payment instruction banner */}
          <div className="rounded-[12px] bg-[#F0FDF4] border border-[#BBF7D0] px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#166534]">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#047857]" aria-hidden="true" />
            <p className="leading-relaxed">
              Transfer directly to Jasuja Group accounts via UPI, NEFT/IMPS, Bank Transfer, or
              Cheque, then upload your payment receipt image and UTR/Transaction ID below. Your
              Property Manager will verify and mark the bill paid.
            </p>
          </div>

          {(paymentSettings.qrImageUrl ||
            paymentSettings.upiId ||
            paymentSettings.accountNumber ||
            paymentSettings.beneficiaryName) && (
            <div className="rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 flex flex-col sm:flex-row gap-3.5 items-start">
              {paymentSettings.qrImageUrl && (
                <img
                  src={paymentSettings.qrImageUrl}
                  alt="Scan & Pay QR Code"
                  className="w-28 h-28 rounded-[10px] object-contain bg-white border border-[#E2E8F0] p-1 shrink-0"
                />
              )}
              <div className="flex-1 min-w-0 text-xs space-y-1">
                <p className="font-semibold text-[#0F172A]">Payee Account &amp; UPI Details</p>
                {paymentSettings.beneficiaryName && (
                  <p className="text-[#334155]">
                    <span className="text-[#64748B]">Account Name:</span>{' '}
                    <span className="font-medium text-[#0F172A]">{paymentSettings.beneficiaryName}</span>
                  </p>
                )}
                {paymentSettings.upiId && (
                  <p className="text-[#334155]">
                    <span className="text-[#64748B]">UPI ID:</span>{' '}
                    <span className="font-mono-num font-semibold text-[#047857]">{paymentSettings.upiId}</span>
                  </p>
                )}
                {(paymentSettings.bankName || paymentSettings.accountNumber) && (
                  <p className="text-[#334155]">
                    <span className="text-[#64748B]">Bank / A/C:</span>{' '}
                    <span className="font-mono-num font-medium text-[#0F172A]">
                      {[paymentSettings.bankName, paymentSettings.accountNumber].filter(Boolean).join(' · ')}
                    </span>
                  </p>
                )}
                {paymentSettings.ifscCode && (
                  <p className="text-[#334155]">
                    <span className="text-[#64748B]">IFSC:</span>{' '}
                    <span className="font-mono-num font-medium text-[#0F172A]">{paymentSettings.ifscCode}</span>
                  </p>
                )}
                {paymentSettings.instructions && (
                  <p className="text-[11px] text-[#64748B] pt-1">{paymentSettings.instructions}</p>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Select
              label="Payment Mode"
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
              options={[
                { value: 'UPI', label: 'UPI (GPay / PhonePe / BHIM)' },
                { value: 'NEFT / IMPS', label: 'NEFT / IMPS' },
                { value: 'Bank Transfer', label: 'Direct Bank Transfer' },
                { value: 'Cheque', label: 'Cheque Deposit' },
              ]}
            />
            <Input
              label="Transaction / UTR ID"
              placeholder="e.g. UPI/434198201144"
              value={transactionId}
              onChange={(e) => setTransactionId(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Input
              label="Amount Paid (₹)"
              type="number"
              min={1}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
            <Input
              label="Payment Date"
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              required
            />
          </div>

          <Input
            label="Remarks / Notes (Optional)"
            placeholder="e.g. Paid via HDFC UPI from registered account"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />

          {/* Receipt Image Upload */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-sm font-medium text-[#0F172A]">
                Payment Receipt / Screenshot Image
              </label>
              <button
                type="button"
                onClick={handleAttachSampleReceipt}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#047857] hover:text-[#065F46] hover:underline cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Generate Demo Receipt Image</span>
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageChange}
            />

            {proofImageUrl ? (
              <div className="rounded-[12px] border border-[#CBD5E1] bg-[#F8FAFC] p-3 space-y-2.5">
                <img
                  src={proofImageUrl}
                  alt="Uploaded payment receipt preview"
                  className="w-full max-h-52 object-contain rounded-[8px] border border-[#E2E8F0] bg-white"
                />
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-[#334155] truncate">{proofImageName}</span>
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={<Upload className="w-3.5 h-3.5" />}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Replace Image
                  </Button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full rounded-[12px] border-2 border-dashed border-[#CBD5E1] hover:border-[#047857] bg-[#F8FAFC] hover:bg-[#ECFDF5]/40 p-6 flex flex-col items-center justify-center gap-2 text-center transition-colors cursor-pointer"
              >
                <span className="p-2.5 rounded-[10px] bg-white border border-[#E2E8F0] text-[#047857]">
                  <ImagePlus className="w-5 h-5" aria-hidden="true" />
                </span>
                <p className="text-xs font-semibold text-[#0F172A]">
                  Click to upload payment receipt image (PNG, JPG, WEBP)
                </p>
                <p className="text-[11px] text-[#64748B]">
                  Upload screenshot of UPI confirmation, NEFT slip, or cheque deposit slip
                </p>
              </button>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-[10px] bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 text-xs font-medium text-[#991B1B]"
            >
              {error}
            </div>
          )}

          <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-end gap-2.5">
            <Button variant="secondary" size="md" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="md" disabled={submitting} leftIcon={<Upload className="w-4 h-4" />}>
              {submitting ? 'Uploading Receipt…' : 'Submit for Verification'}
            </Button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
