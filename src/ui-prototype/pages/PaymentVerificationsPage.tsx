import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Building2,
  CheckCircle2,
  Eye,
  QrCode,
  Receipt,
  Search,
  ShieldAlert,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { formatShortId } from '../../i18n';
import {
  PaymentProofRecord,
  PaymentVerificationStatus,
  UserRecord,
} from '../../mock/types';
import { uploadPropertyImage } from '../../services/backendApi';
import { PaymentSettings, useJasujaStore } from '../../state/JasujaStore';
import { Badge } from '../primitives/Badge';
import { Button } from '../primitives/Button';
import { Card } from '../primitives/Card';
import { InlineFeedback } from '../primitives/InlineFeedback';
import { Input } from '../primitives/Input';

export interface PaymentVerificationsPageProps {
  activeUser: UserRecord;
  visiblePropertyIds: string[];
  onToast: (tone: 'success' | 'warning' | 'error' | 'info', title: string, detail?: string) => void;
}

export function PaymentVerificationsPage({
  activeUser,
  visiblePropertyIds,
  onToast,
}: PaymentVerificationsPageProps) {
  const { properties, subProperties, services, reviewPaymentProof, paymentSettings, savePaymentSettings } = useJasujaStore();

  const [statusFilter, setStatusFilter] = useState<'all' | PaymentVerificationStatus>(
    'Pending Verification'
  );
  const [propertyFilter, setPropertyFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [lightboxProof, setLightboxProof] = useState<PaymentProofRecord | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsDraft, setSettingsDraft] = useState<PaymentSettings>(paymentSettings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [uploadingQr, setUploadingQr] = useState(false);
  const [settingsFeedback, setSettingsFeedback] = useState<{
    tone: 'info' | 'success' | 'error';
    message: string;
  } | null>(null);

  const isSuperAdmin = activeUser.role === 'builder';

  const visibleProperties = useMemo(
    () => properties.filter((p) => visiblePropertyIds.includes(p.id)),
    [properties, visiblePropertyIds]
  );

  const allScopedProofs = useMemo(
    () => services.paymentProofs.filter((p) => visiblePropertyIds.includes(p.propertyId)),
    [services.paymentProofs, visiblePropertyIds]
  );

  const filteredProofs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allScopedProofs.filter((proof) => {
      if (statusFilter !== 'all' && proof.status !== statusFilter) return false;
      if (propertyFilter !== 'all' && proof.propertyId !== propertyFilter) return false;
      if (q) {
        const prop = properties.find((p) => p.id === proof.propertyId);
        const unit = subProperties.find((u) => u.id === proof.subPropertyId);
        const hay = `${proof.id} ${formatShortId('PAY', proof.id)} ${proof.submittedByName} ${proof.transactionId} ${proof.billLabel} ${prop?.name ?? ''} ${unit?.unitNumber ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allScopedProofs, statusFilter, propertyFilter, searchQuery, properties, subProperties]);

  const metrics = useMemo(() => {
    const pending = allScopedProofs.filter((p) => p.status === 'Pending Verification');
    const approved = allScopedProofs.filter((p) => p.status === 'Approved');
    const rejected = allScopedProofs.filter((p) => p.status === 'Rejected');
    return {
      pendingCount: pending.length,
      pendingAmount: pending.reduce((sum, p) => sum + p.amount, 0),
      approvedCount: approved.length,
      approvedAmount: approved.reduce((sum, p) => sum + p.amount, 0),
      rejectedCount: rejected.length,
    };
  }, [allScopedProofs]);

  const handleApprove = (proof: PaymentProofRecord, isOverride = false) => {
    const reviewerLabel = isOverride
      ? `${activeUser.displayName} (Super Admin Override)`
      : activeUser.displayName;
    const res = reviewPaymentProof(proof.id, 'Approved', reviewerLabel);
    if (!res.ok) {
      onToast('error', 'Verification failed', res.error);
      return;
    }
    setRejectingId(null);
    setRejectionReason('');
    onToast(
      'success',
      isOverride ? 'Super Admin override applied' : 'Payment proof approved',
      `${proof.billLabel} (₹${proof.amount.toLocaleString('en-IN')}) marked Paid and synced to ledger.`
    );
  };

  const handleConfirmReject = (proof: PaymentProofRecord, isOverride = false) => {
    const reviewerLabel = isOverride
      ? `${activeUser.displayName} (Super Admin Override)`
      : activeUser.displayName;
    const res = reviewPaymentProof(proof.id, 'Rejected', reviewerLabel, rejectionReason);
    if (!res.ok) {
      onToast('error', 'Rejection reason required', res.error);
      return;
    }
    setRejectingId(null);
    setRejectionReason('');
    onToast(
      'warning',
      isOverride ? 'Super Admin rejected payment proof' : 'Payment proof rejected',
      `${proof.submittedByName} can now see your reason and re-upload a corrected receipt.`
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium text-[#047857]">
            {isSuperAdmin
              ? 'Organization-Wide Verification & Override Desk'
              : 'Assigned Properties Verification Desk'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A] mt-1">
            Payment Verifications
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            Inspect tenant &amp; shopkeeper receipt uploads and UTR references before marking
            electricity, property tax, or rent records Paid.
            {isSuperAdmin && ' As Super Admin, Vijay Jasuja can also override prior decisions.'}
          </p>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card padding="sm">
          <p className="text-xs font-medium text-[#64748B]">Awaiting Verification</p>
          <div className="flex items-baseline justify-between gap-2 mt-1">
            <p className="font-mono text-2xl font-semibold text-[#B45309] tabular-nums">
              {metrics.pendingCount}
            </p>
            <p className="font-mono text-sm font-semibold text-[#0F172A] tabular-nums">
              ₹{metrics.pendingAmount.toLocaleString('en-IN')}
            </p>
          </div>
          <p className="text-xs text-[#64748B] mt-1">Requires receipt &amp; UTR check</p>
        </Card>

        <Card padding="sm">
          <p className="text-xs font-medium text-[#64748B]">Approved &amp; Reconciled</p>
          <div className="flex items-baseline justify-between gap-2 mt-1">
            <p className="font-mono text-2xl font-semibold text-[#047857] tabular-nums">
              {metrics.approvedCount}
            </p>
            <p className="font-mono text-sm font-semibold text-[#0F172A] tabular-nums">
              ₹{metrics.approvedAmount.toLocaleString('en-IN')}
            </p>
          </div>
          <p className="text-xs text-[#64748B] mt-1">Synced to property bills &amp; income</p>
        </Card>

        <Card padding="sm">
          <p className="text-xs font-medium text-[#64748B]">Rejected Submissions</p>
          <p className="font-mono text-2xl font-semibold text-[#B91C1C] tabular-nums mt-1">
            {metrics.rejectedCount}
          </p>
          <p className="text-xs text-[#64748B] mt-1">Returned with reason for re-upload</p>
        </Card>
      </div>

      {/* Builder: Payment QR & Bank Account Details Configuration */}
      {isSuperAdmin && (
        <Card padding="md" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="p-2.5 rounded-[10px] bg-[#ECFDF5] text-[#047857] shrink-0">
                <QrCode className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-base font-semibold text-[#0F172A]">
                  Payment QR &amp; Bank Account Details
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Configure the UPI QR code and bank account details shown to tenants and shopkeepers when they pay rent or utility bills.
                </p>
              </div>
            </div>
            <Button
              variant={settingsOpen ? 'secondary' : 'primary'}
              size="sm"
              onClick={() => {
                setSettingsDraft(paymentSettings);
                setSettingsFeedback(null);
                setSettingsOpen((prev) => !prev);
              }}
            >
              {settingsOpen ? 'Close' : paymentSettings.upiId || paymentSettings.accountNumber || paymentSettings.qrImageUrl ? 'Edit Payment Details' : 'Add QR & Bank Details'}
            </Button>
          </div>

          {settingsFeedback && (
            <InlineFeedback
              tone={settingsFeedback.tone}
              message={settingsFeedback.message}
              onDismiss={() => setSettingsFeedback(null)}
            />
          )}

          {settingsOpen && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingSettings(true);
                setSettingsFeedback({ tone: 'info', message: 'Saving payment QR & bank details…' });
                try {
                  await savePaymentSettings(settingsDraft);
                  setSettingsFeedback({ tone: 'success', message: 'Payment QR & bank details saved for tenants and shopkeepers.' });
                  onToast('success', 'Payment details saved', 'Tenants & shopkeepers can now view the updated QR and bank details.');
                  setSettingsOpen(false);
                } catch (error) {
                  const msg = error instanceof Error ? error.message : 'Unable to save payment details';
                  setSettingsFeedback({ tone: 'error', message: `Save failed: ${msg}` });
                } finally {
                  setSavingSettings(false);
                }
              }}
              className="space-y-4 pt-3 border-t border-[#E2E8F0]"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <Input
                  label="Beneficiary / Account Holder Name"
                  value={settingsDraft.beneficiaryName}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, beneficiaryName: e.target.value })}
                  placeholder="e.g. Jasuja Group"
                />
                <Input
                  label="Bank Name"
                  value={settingsDraft.bankName}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, bankName: e.target.value })}
                  placeholder="e.g. HDFC Bank"
                />
                <Input
                  label="Account Number"
                  value={settingsDraft.accountNumber}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, accountNumber: e.target.value })}
                  placeholder="e.g. 50200012345678"
                />
                <Input
                  label="IFSC Code"
                  value={settingsDraft.ifscCode}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, ifscCode: e.target.value.toUpperCase() })}
                  placeholder="e.g. HDFC0001234"
                />
                <Input
                  label="UPI ID"
                  value={settingsDraft.upiId}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, upiId: e.target.value })}
                  placeholder="e.g. jasujagroup@okhdfcbank"
                />
                <Input
                  label="Payment Instructions (Optional)"
                  value={settingsDraft.instructions}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, instructions: e.target.value })}
                  placeholder="e.g. Mention Flat/Shop number in remarks"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-3.5 rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0]">
                {settingsDraft.qrImageUrl ? (
                  <img
                    src={settingsDraft.qrImageUrl}
                    alt="Payment QR Code"
                    className="w-24 h-24 rounded-[10px] object-contain bg-white border border-[#E2E8F0] p-1 shrink-0"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-[10px] bg-white border border-dashed border-[#CBD5E1] flex items-center justify-center text-[#94A3B8] shrink-0">
                    <QrCode className="w-8 h-8" aria-hidden="true" />
                  </div>
                )}
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-[#0F172A]">UPI / Payment QR Code Image</p>
                  <p className="text-[11px] text-[#64748B]">
                    Upload a JPG, PNG, or WebP QR code image (max 2 MB) for instant scan-and-pay.
                  </p>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-white border border-[#CBD5E1] text-xs font-medium text-[#0F172A] hover:border-[#047857] cursor-pointer">
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{uploadingQr ? 'Uploading…' : settingsDraft.qrImageUrl ? 'Change QR Image' : 'Upload QR Image'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        disabled={uploadingQr}
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (!file) return;
                          setUploadingQr(true);
                          try {
                            const url = await uploadPropertyImage(file);
                            setSettingsDraft((prev) => ({ ...prev, qrImageUrl: url }));
                          } catch (error) {
                            setSettingsFeedback({
                              tone: 'error',
                              message: error instanceof Error ? error.message : 'Unable to upload QR image',
                            });
                          } finally {
                            setUploadingQr(false);
                          }
                        }}
                      />
                    </label>
                    {settingsDraft.qrImageUrl && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSettingsDraft((prev) => ({ ...prev, qrImageUrl: '' }))}
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2">
                <Button variant="secondary" onClick={() => setSettingsOpen(false)} disabled={savingSettings}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={savingSettings || uploadingQr}>
                  {savingSettings ? 'Saving…' : 'Save Payment Details'}
                </Button>
              </div>
            </form>
          )}
        </Card>
      )}

      {/* Filter Bar */}
      <Card padding="none" className="overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#E2E8F0] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="inline-flex flex-wrap rounded-[10px] bg-[#E9EEF7]/85 p-1 border border-[#DCE3F0] self-start">
            {(
              [
                { id: 'Pending Verification', label: `Pending (${metrics.pendingCount})` },
                { id: 'Approved', label: `Approved (${metrics.approvedCount})` },
                { id: 'Rejected', label: `Rejected (${metrics.rejectedCount})` },
                { id: 'all', label: `All (${allScopedProofs.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-[8px] text-xs font-medium transition-colors cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-white text-[#047857] shadow-xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {visibleProperties.length > 1 && (
              <select
                value={propertyFilter}
                onChange={(e) => setPropertyFilter(e.target.value)}
                aria-label="Filter by property"
                className="min-h-[40px] rounded-[10px] border border-[#CBD5E1] bg-white px-3 text-xs font-medium text-[#0F172A] focus:border-[#047857] focus:outline-none"
              >
                <option value="all">All Visible Properties</option>
                {visibleProperties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            )}
            <div className="relative min-w-[220px] flex-1 sm:flex-initial">
              <Search
                className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search UTR, payer, bill..."
                className="min-h-[40px] w-full rounded-[10px] border border-[#CBD5E1] bg-white pl-9 pr-3 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#047857] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Queue List */}
        {filteredProofs.length === 0 ? (
          <div className="p-10 text-center">
            <Receipt className="w-8 h-8 text-[#94A3B8] mx-auto mb-2" aria-hidden="true" />
            <p className="text-sm font-medium text-[#0F172A]">
              No payment proofs in this view.
            </p>
            <p className="text-xs text-[#64748B] mt-1">
              When tenants or shopkeepers upload payment screenshots for electricity, property tax,
              or rent, they appear here for verification.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {filteredProofs.map((proof) => {
              const prop = properties.find((p) => p.id === proof.propertyId);
              const unit = subProperties.find((u) => u.id === proof.subPropertyId);
              const isRejectingThis = rejectingId === proof.id;
              const isAlreadyReviewed = proof.status !== 'Pending Verification';

              const billCategory =
                proof.billType === 'electricity'
                  ? 'Electricity Bill'
                  : proof.billType === 'property-tax'
                    ? 'Property Tax'
                    : 'Monthly Rent';

              return (
                <div
                  key={proof.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row gap-4 lg:items-start justify-between hover:bg-[#F8FAFC]/60 transition-colors"
                >
                  {/* Left: Receipt Thumbnail + Core Details */}
                  <div className="flex flex-col sm:flex-row gap-4 flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => proof.proofImageUrl && setLightboxProof(proof)}
                      className="group relative w-full sm:w-44 h-28 rounded-[10px] border border-[#CBD5E1] bg-[#F8FAFC] overflow-hidden shrink-0 cursor-pointer"
                    >
                      {proof.proofImageUrl ? (
                        <img
                          src={proof.proofImageUrl}
                          alt={`Receipt uploaded by ${proof.submittedByName}`}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="flex h-full items-center justify-center px-3 text-center text-xs text-[#64748B]">
                          Receipt not stored — ask occupant to re-upload
                        </span>
                      )}
                      <span className="absolute inset-0 bg-[#0F172A]/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-xs font-medium text-white">
                        <Eye className="w-4 h-4" aria-hidden="true" />
                        <span>Inspect Receipt</span>
                      </span>
                    </button>

                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#64748B]">
                          {formatShortId('PAY', proof.id)}
                        </span>
                        <span className="text-[#CBD5E1]">·</span>
                        <span className="text-xs font-semibold text-[#047857]">
                          {billCategory}
                        </span>
                        <Badge
                          label={proof.status}
                          tone={
                            proof.status === 'Approved'
                              ? 'success'
                              : proof.status === 'Rejected'
                                ? 'error'
                                : 'warning'
                          }
                          icon={
                            proof.status === 'Approved'
                              ? 'verified'
                              : proof.status === 'Rejected'
                                ? 'error'
                                : 'pending'
                          }
                        />
                      </div>

                      <div>
                        <h3 className="text-sm sm:text-base font-semibold text-[#0F172A]">
                          {proof.billLabel}
                        </h3>
                        <p className="text-xs text-[#475569] mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="font-medium text-[#0F172A]">
                            {proof.submittedByName}
                          </span>
                          <span>
                            ({proof.occupantType === 'shopkeeper' ? 'Shopkeeper' : 'Tenant'})
                          </span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            <Building2 className="w-3 h-3 text-[#64748B]" aria-hidden="true" />
                            {prop?.name ?? proof.propertyId}
                            {unit
                              ? ` · ${unit.type === 'flat' ? 'Flat' : 'Shop'} ${unit.unitNumber}`
                              : ''}
                          </span>
                        </p>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs">
                        <div>
                          <p className="text-[#64748B]">Amount</p>
                          <p className="font-mono font-semibold text-[#0F172A] tabular-nums">
                            ₹{proof.amount.toLocaleString('en-IN')}
                          </p>
                        </div>
                        <div>
                          <p className="text-[#64748B]">Mode</p>
                          <p className="font-medium text-[#0F172A]">{proof.paymentMode}</p>
                        </div>
                        <div>
                          <p className="text-[#64748B]">UTR / Transaction ID</p>
                          <p className="font-mono font-semibold text-[#047857] break-all">
                            {proof.transactionId}
                          </p>
                        </div>
                        <div>
                          <p className="text-[#64748B]">Payment Date</p>
                          <p className="font-mono text-[#0F172A] tabular-nums">
                            {proof.paymentDate}
                          </p>
                        </div>
                      </div>

                      {proof.notes && (
                        <p className="text-xs text-[#475569]">
                          <span className="font-medium text-[#334155]">Payer note:</span>{' '}
                          {proof.notes}
                        </p>
                      )}

                      {proof.reviewedBy && (
                        <p className="text-[11px] text-[#64748B] font-mono">
                          Reviewed by {proof.reviewedBy} · {proof.reviewedAt}
                        </p>
                      )}

                      {proof.rejectionReason && (
                        <p className="text-xs font-medium text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-[8px] px-3 py-2">
                          Rejection reason: {proof.rejectionReason}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right: Verification Controls */}
                  <div className="flex flex-col gap-2 lg:w-64 shrink-0">
                    {proof.status === 'Pending Verification' && !isRejectingThis && (
                      <>
                        <Button
                          variant="primary"
                          size="sm"
                          className="w-full"
                          leftIcon={<CheckCircle2 className="w-4 h-4" />}
                          onClick={() => handleApprove(proof, false)}
                        >
                          Approve &amp; Mark Paid
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          className="w-full"
                          leftIcon={<XCircle className="w-4 h-4" />}
                          onClick={() => {
                            setRejectingId(proof.id);
                            setRejectionReason('');
                          }}
                        >
                          Reject with Reason
                        </Button>
                      </>
                    )}

                    {/* Super Admin Override controls on already reviewed proofs */}
                    {isAlreadyReviewed && isSuperAdmin && !isRejectingThis && (
                      <div className="rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2">
                        <p className="text-[11px] font-semibold text-[#334155] flex items-center gap-1.5">
                          <ShieldAlert className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                          <span>Super Admin Override</span>
                        </p>
                        {proof.status === 'Rejected' ? (
                          <Button
                            variant="primary"
                            size="sm"
                            className="w-full"
                            leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                            onClick={() => handleApprove(proof, true)}
                          >
                            Override → Approve
                          </Button>
                        ) : (
                          <Button
                            variant="danger"
                            size="sm"
                            className="w-full"
                            leftIcon={<XCircle className="w-3.5 h-3.5" />}
                            onClick={() => {
                              setRejectingId(proof.id);
                              setRejectionReason('');
                            }}
                          >
                            Override → Reject
                          </Button>
                        )}
                      </div>
                    )}

                    {/* Inline Rejection Reason Form */}
                    {isRejectingThis && (
                      <div className="rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] p-3 space-y-2">
                        <label
                          htmlFor={`reject-reason-${proof.id}`}
                          className="block text-xs font-semibold text-[#991B1B]"
                        >
                          Reason for Rejection
                        </label>
                        <textarea
                          id={`reject-reason-${proof.id}`}
                          rows={2}
                          value={rejectionReason}
                          onChange={(e) => setRejectionReason(e.target.value)}
                          placeholder="e.g. UTR not found in bank statement, or receipt image unclear"
                          className="w-full rounded-[8px] border border-[#FCA5A5] bg-white px-2.5 py-2 text-xs text-[#0F172A] focus:border-[#B91C1C] focus:outline-none"
                        />
                        <div className="flex items-center gap-2">
                          <Button
                            variant="danger"
                            size="sm"
                            className="flex-1"
                            onClick={() => handleConfirmReject(proof, isAlreadyReviewed && isSuperAdmin)}
                          >
                            Confirm Reject
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setRejectingId(null);
                              setRejectionReason('');
                            }}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Full-Size Receipt Inspection Lightbox */}
      {lightboxProof &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-[#0F172A]/75 backdrop-blur-[2px] flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="receipt-lightbox-title"
          >
            <div className="w-full max-w-2xl rounded-[16px] bg-white border border-[#E2E8F0] shadow-2xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between gap-3 bg-[#F8FAFC]">
                <div className="min-w-0">
                  <h3
                    id="receipt-lightbox-title"
                    className="font-display text-base font-semibold text-[#0F172A] truncate"
                  >
                    Payment Receipt · {lightboxProof.submittedByName}
                  </h3>
                  <p className="text-xs text-[#64748B] font-mono">
                    {lightboxProof.paymentMode} · {lightboxProof.transactionId} · ₹
                    {lightboxProof.amount.toLocaleString('en-IN')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setLightboxProof(null)}
                  aria-label="Close receipt lightbox"
                  className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#E2E8F0]/60 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 bg-[#F1F5F9] flex items-center justify-center">
                <img
                  src={lightboxProof.proofImageUrl}
                  alt={`Full receipt for ${lightboxProof.transactionId}`}
                  className="max-h-[70vh] w-auto object-contain rounded-[10px] border border-[#CBD5E1] bg-white shadow-sm"
                />
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
