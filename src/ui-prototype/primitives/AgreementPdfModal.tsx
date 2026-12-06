import React, { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, FileText, Upload, X } from 'lucide-react';
import { RentAgreementRecord } from '../../mock/types';
import {
  buildSampleAgreementPdfDataUrl,
  readFileAsDataUrl,
} from '../../utils/documentHelpers';
import { Button } from './Button';

export interface AgreementPdfModalProps {
  agreement: RentAgreementRecord | null;
  propertyName: string;
  unitLabel: string;
  canReplacePdf?: boolean;
  onReplacePdf?: (
    agreementId: string,
    pdf: { name: string; sizeKb: number; url: string }
  ) => void;
  onClose: () => void;
}

export function AgreementPdfModal({
  agreement,
  propertyName,
  unitLabel,
  canReplacePdf = false,
  onReplacePdf,
  onClose,
}: AgreementPdfModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const pdfDataUrl = useMemo(() => {
    if (!agreement) return '';
    if (agreement.agreementPdfUrl) return agreement.agreementPdfUrl;
    return buildSampleAgreementPdfDataUrl({
      agreementId: agreement.id,
      propertyName,
      unitLabel,
      occupantName: agreement.occupantName,
      monthlyRent: agreement.monthlyRent,
      securityDeposit: agreement.securityDeposit,
      startDate: agreement.startDate,
      endDate: agreement.endDate,
    });
  }, [agreement, propertyName, unitLabel]);

  if (!agreement) return null;

  const fileName =
    agreement.agreementPdfName || `${agreement.id}_${unitLabel.replace(/\s+/g, '_')}.pdf`;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onReplacePdf) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setUploadError('Please select a valid PDF document (.pdf).');
      return;
    }
    setUploadError(null);
    setUploading(true);
    try {
      const url = await readFileAsDataUrl(file);
      const sizeKb = Math.max(1, Math.round(file.size / 1024));
      onReplacePdf(agreement.id, { name: file.name, sizeKb, url });
    } catch {
      setUploadError('Could not read the selected PDF file. Please try again.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="agreement-pdf-title"
    >
      <div className="w-full max-w-4xl max-h-[92vh] rounded-[16px] bg-white border border-[#E2E8F0] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 bg-[#F8FAFC]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="p-2.5 rounded-[10px] bg-[#ECFDF5] text-[#047857] shrink-0">
              <FileText className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="agreement-pdf-title"
                className="font-display text-base sm:text-lg font-semibold text-[#0F172A] truncate"
              >
                Rent Agreement · {agreement.occupantName}
              </h2>
              <p className="text-xs text-[#64748B] truncate font-mono tabular-nums">
                {agreement.id} · {propertyName} · {unitLabel} · {fileName}
                {agreement.agreementPdfSizeKb ? ` (${agreement.agreementPdfSizeKb} KB)` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {canReplacePdf && onReplacePdf && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={handleFileChange}
                />
                <Button
                  variant="secondary"
                  size="sm"
                  loading={uploading}
                  leftIcon={<Upload className="w-3.5 h-3.5" />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {agreement.agreementPdfUrl ? 'Replace PDF' : 'Upload PDF'}
                </Button>
              </>
            )}
            <a
              href={pdfDataUrl}
              download={fileName}
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-[12px] text-xs font-medium bg-[#047857] text-white border border-[#065F46] hover:bg-[#065F46] transition-colors"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download PDF</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close rent agreement viewer"
              className="p-2 rounded-[10px] text-[#64748B] hover:text-[#0F172A] hover:bg-[#E2E8F0]/60 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Lease summary bar */}
        <div className="px-5 py-3 border-b border-[#E2E8F0] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-white">
          <div>
            <p className="text-[#64748B]">Monthly Rent</p>
            <p className="font-mono font-semibold text-[#0F172A] tabular-nums mt-0.5">
              ₹{agreement.monthlyRent.toLocaleString('en-IN')}
            </p>
          </div>
          <div>
            <p className="text-[#64748B]">Security Deposit</p>
            <p className="font-mono font-semibold text-[#0F172A] tabular-nums mt-0.5">
              ₹{agreement.securityDeposit.toLocaleString('en-IN')}
            </p>
          </div>
          <div>
            <p className="text-[#64748B]">Lease Term</p>
            <p className="font-mono font-medium text-[#0F172A] tabular-nums mt-0.5">
              {agreement.startDate} → {agreement.endDate}
            </p>
          </div>
          <div>
            <p className="text-[#64748B]">Document Source</p>
            <p className="font-medium text-[#047857] mt-0.5">
              {agreement.agreementPdfUrl ? 'Uploaded Agreement PDF' : 'Registered Agreement Copy'}
            </p>
          </div>
        </div>

        {uploadError && (
          <div className="px-5 py-2.5 bg-[#FEF2F2] border-b border-[#FECACA] text-xs font-medium text-[#991B1B]">
            {uploadError}
          </div>
        )}

        {/* Embedded PDF Viewer */}
        <div className="flex-1 min-h-[420px] bg-[#F1F5F9] p-3 sm:p-4">
          <iframe
            title={`Rent Agreement PDF for ${agreement.occupantName}`}
            src={pdfDataUrl}
            className="w-full h-[58vh] min-h-[380px] rounded-[10px] border border-[#CBD5E1] bg-white"
          />
        </div>
      </div>
    </div>,
    document.body
  );
}
