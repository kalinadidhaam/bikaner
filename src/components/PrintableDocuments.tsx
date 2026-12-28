import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import type { RegistrationRecord, SiteSettings } from '../types';
import { BrandMark } from './BrandMark';

interface DocProps {
  record: RegistrationRecord;
  settings: SiteSettings;
}

function getStatusLabelHi(status: RegistrationRecord['status']): string {
  switch (status) {
    case 'confirmed':
      return 'पंजीकरण कन्फर्म (Confirmed)';
    case 'payment_verified':
      return 'भुगतान सत्यापित (Payment Verified)';
    case 'rejected':
      return 'आवेदन / भुगतान अस्वीकृत (Rejected)';
    default:
      return 'भुगतान सत्यापन लंबित (Payment Verification Pending)';
  }
}

function formatDateReadable(input?: unknown): string {
  if (!input) return new Date().toLocaleDateString('hi-IN');
  if (typeof input === 'string') {
    const d = new Date(input);
    return Number.isNaN(d.getTime()) ? input : d.toLocaleDateString('hi-IN');
  }
  if (
    typeof input === 'object' &&
    input !== null &&
    'toDate' in input &&
    typeof (input as { toDate: () => Date }).toDate === 'function'
  ) {
    return (input as { toDate: () => Date }).toDate().toLocaleDateString('hi-IN');
  }
  return new Date().toLocaleDateString('hi-IN');
}

export const RegistrationReceiptSheet: React.FC<DocProps> = ({ record, settings }) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(
      `KND|ID:${record.registrationId}|MOB:${record.mobile}|UTR:${record.utrNumber}|STATUS:${record.status}`,
      { width: 160, margin: 1, color: { dark: '#351017', light: '#FFFFFF' } }
    )
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [record.registrationId, record.mobile, record.utrNumber, record.status]);

  const isPending = record.status === 'payment_verification_pending';
  const isRejected = record.status === 'rejected';

  return (
    <div className="print-sheet bg-white border-2 border-[#D6B36A] p-6 sm:p-10 text-[#261316] max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-5 border-b-2 border-[#581C24]">
        <div className="flex items-center gap-4 text-center sm:text-left">
          <BrandMark logoUrl={settings.logoUrl} size={60} variant="dark" />
          <div>
            <p className="text-xs text-[#B89346] font-semibold tracking-widest">
              ॥ जय माँ काली ॥
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#351017]">
              {settings.siteNameHi}
            </h2>
            <p className="text-xs text-[#6A5255]">{settings.siteNameEn}</p>
            <p className="text-xs text-[#6A5255] mt-0.5">{settings.addressHi}</p>
          </div>
        </div>
        <div className="text-center sm:text-right shrink-0">
          <p className="text-xs font-semibold text-[#581C24]">सामूहिक कन्या विवाह महोत्सव</p>
          <p className="text-sm font-bold text-[#351017] mt-0.5">पंजीकरण रसीद</p>
          <p className="text-xs text-[#6A5255]">Registration Receipt</p>
        </div>
      </div>

      {/* Registration ID & Status Strip */}
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#FFFDF7] border border-[#E3D6C3] p-4">
        <div>
          <p className="text-xs text-[#6A5255]">पंजीकरण संख्या / Unique Registration ID</p>
          <p className="text-lg font-bold text-[#581C24] tabular-nums tracking-wide mt-0.5">
            {record.registrationId}
          </p>
        </div>
        <div className="sm:text-right">
          <p className="text-xs text-[#6A5255]">भुगतान सत्यापन स्थिति / Verification Status</p>
          <p
            className={`text-sm font-bold mt-0.5 ${
              isRejected
                ? 'text-[#9B1C24]'
                : isPending
                ? 'text-[#92620A]'
                : 'text-[#174A2B]'
            }`}
          >
            {getStatusLabelHi(record.status)}
          </p>
        </div>
      </div>

      {/* Body Table + QR Code */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-12 gap-6 items-start">
        <div className="sm:col-span-8">
          <table className="w-full text-sm border-collapse">
            <tbody>
              {[
                ['पंजीकरण श्रेणी / Category', record.role === 'groom' ? 'वर (Groom)' : 'वधू (Bride)'],
                ['आवेदक का नाम / Applicant Name', record.fullName],
                ['पिता का नाम / Father\'s Name', record.fatherName],
                ['लिंग / Gender', record.gender === 'male' ? 'पुरुष (Male)' : 'महिला (Female)'],
                ['जन्म तिथि / Date of Birth', `${record.dob} (${record.age} वर्ष)`],
                [
                  'पूरा पता / Address',
                  `${record.address}, ${record.villageCity}, ${record.tehsil}, ${record.district}, ${record.state}`,
                ],
                ['मोबाइल नंबर / Mobile Number', record.mobile],
                ['ईमेल / Email', record.email],
                ['पंजीकरण शुल्क / Registration Fee', `₹${record.amount}`],
                ['UTR / संदर्भ संख्या', record.utrNumber],
                ['भुगतान तिथि / Payment Date', record.paymentDate],
                ['पंजीकरण तिथि / Registration Date', formatDateReadable(record.createdAtIso || record.createdAt)],
              ].map(([label, value]) => (
                <tr key={label} className="border-b border-[#EFE6D9]">
                  <th className="py-2 pr-3 text-left text-xs font-medium text-[#6A5255] w-[42%] align-top">
                    {label}
                  </th>
                  <td className="py-2 text-left text-sm font-medium text-[#261316] break-words tabular-nums">
                    {value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="sm:col-span-4 flex flex-col items-center gap-4 pt-1">
          <div className="p-2.5 border border-[#E3D6C3] bg-[#FFFDF7]">
            {record.photoUrl ? (
              <img
                src={record.photoUrl}
                alt={record.fullName}
                referrerPolicy="no-referrer"
                className="w-28 h-32 object-cover border border-[#E3D6C3]"
              />
            ) : (
              <div className="w-28 h-32 bg-[#F4EBDD] flex items-center justify-center text-xs text-[#6A5255]">
                फोटो
              </div>
            )}
          </div>
          {qrDataUrl && (
            <div className="text-center">
              <img
                src={qrDataUrl}
                alt={`QR ${record.registrationId}`}
                className="w-28 h-28 mx-auto border border-[#E3D6C3] p-1 bg-white"
              />
              <p className="text-[11px] text-[#6A5255] mt-1 tabular-nums">
                {record.registrationId}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Explicit pending / disclaimer notice */}
      {isPending && (
        <div className="mt-6 p-3.5 bg-[#F4EBDD]/70 border border-[#D6B36A] text-xs text-[#351017] leading-relaxed">
          <strong>महत्वपूर्ण सूचना:</strong> यह रसीद केवल आवेदन और UTR विवरण प्राप्ति की पुष्टि करती है।
          भुगतान अभी <strong>सत्यापन लंबित (Payment Verification Pending)</strong> है। ट्रस्ट प्रशासन द्वारा
          बैंक/UPI से वास्तविक भुगतान सत्यापित होने के पश्चात ही पंजीकरण कन्फर्म माना जाएगा।
        </div>
      )}

      <div className="mt-5 pt-4 border-t border-[#E3D6C3] flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 text-xs text-[#6A5255]">
        <p className="max-w-md leading-relaxed">
          <strong>अस्वीकरण (Disclaimer):</strong> यह पंजीकरण रसीद सामूहिक कन्या विवाह महोत्सव में अंतिम
          चयन या विवाह स्वीकृति की गारंटी नहीं देती है। सभी दस्तावेज़ एवं भुगतान ट्रस्ट कार्यालय द्वारा सत्यापन
          के अधीन हैं।
        </p>
        <div className="text-right shrink-0">
          <p className="font-semibold text-[#581C24]">प्रशासनिक कार्यालय</p>
          <p className="tabular-nums">{settings.contactPhone}</p>
        </div>
      </div>
    </div>
  );
};

export const FullRegistrationFormSheet: React.FC<DocProps> = ({ record, settings }) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(`KND-FORM:${record.registrationId}`, {
      width: 120,
      margin: 1,
      color: { dark: '#351017', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [record.registrationId]);

  return (
    <div className="print-sheet bg-white border-2 border-[#581C24] p-6 sm:p-10 text-[#261316] max-w-3xl mx-auto">
      {/* Official Heading */}
      <div className="text-center pb-4 border-b-2 border-[#D6B36A]">
        <div className="flex items-center justify-center gap-4">
          <BrandMark logoUrl={settings.logoUrl} size={56} variant="dark" />
          <div>
            <p className="text-xs font-semibold text-[#B89346] tracking-wider">॥ श्री गणेशाय नमः · जय माँ काली ॥</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#351017]">
              {settings.siteNameHi}
            </h2>
            <p className="text-xs text-[#6A5255]">{settings.addressHi}</p>
          </div>
        </div>
        <h3 className="mt-3 text-base font-bold text-[#581C24] tracking-wide">
          सामूहिक कन्या विवाह महोत्सव — पूर्ण आवेदन पत्र (Official Application Form)
        </h3>
      </div>

      {/* Top row: Reg ID + Photo */}
      <div className="mt-5 flex flex-col sm:flex-row justify-between gap-4 items-start border-b border-[#E3D6C3] pb-4">
        <div className="space-y-1 text-sm">
          <p>
            <span className="text-[#6A5255]">पंजीकरण संख्या (Registration ID): </span>
            <strong className="text-[#581C24] tabular-nums">{record.registrationId}</strong>
          </p>
          <p>
            <span className="text-[#6A5255]">आवेदन श्रेणी (Category): </span>
            <strong>{record.role === 'groom' ? 'वर पंजीकरण (Groom)' : 'वधू पंजीकरण (Bride)'}</strong>
          </p>
          <p>
            <span className="text-[#6A5255]">आवेदन तिथि (Submission Date): </span>
            <span className="tabular-nums">{formatDateReadable(record.createdAtIso || record.createdAt)}</span>
          </p>
          <p>
            <span className="text-[#6A5255]">वर्तमान स्थिति (Status): </span>
            <strong className="text-[#581C24]">{getStatusLabelHi(record.status)}</strong>
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {record.photoUrl && (
            <img
              src={record.photoUrl}
              alt={record.fullName}
              referrerPolicy="no-referrer"
              className="w-24 h-28 object-cover border border-[#581C24]/40 p-0.5 bg-white"
            />
          )}
          {qrDataUrl && (
            <img
              src={qrDataUrl}
              alt={`QR ${record.registrationId}`}
              className="w-24 h-24 border border-[#E3D6C3] p-1 bg-white"
            />
          )}
        </div>
      </div>

      {/* Section 1: Applicant Details */}
      <div className="mt-4">
        <h4 className="text-sm font-bold text-[#581C24] pb-1 border-b border-[#D6B36A]/60">
          1. आवेदक का व्यक्तिगत विवरण (Applicant Details)
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 mt-3 text-sm">
          <div><span className="text-[#6A5255]">पूरा नाम:</span> <strong>{record.fullName}</strong></div>
          <div><span className="text-[#6A5255]">पिता का नाम:</span> <strong>{record.fatherName}</strong></div>
          <div><span className="text-[#6A5255]">जन्म तिथि:</span> <span className="tabular-nums">{record.dob}</span></div>
          <div><span className="text-[#6A5255]">आयु / लिंग:</span> {record.age} वर्ष / {record.gender === 'male' ? 'पुरुष' : 'महिला'}</div>
          <div><span className="text-[#6A5255]">मोबाइल नंबर:</span> <span className="tabular-nums">{record.mobile}</span></div>
          <div><span className="text-[#6A5255]">व्हाट्सएप नंबर:</span> <span className="tabular-nums">{record.whatsapp}</span></div>
          <div className="sm:col-span-2"><span className="text-[#6A5255]">जीमेल पता:</span> {record.email}</div>
          {record.aadhaarRef && (
            <div className="sm:col-span-2">
              <span className="text-[#6A5255]">आधार/पहचान संदर्भ (अंतिम अंक):</span>{' '}
              <span className="tabular-nums">{record.aadhaarRef}</span>
            </div>
          )}
        </div>
      </div>

      {/* Section 2: Address */}
      <div className="mt-5">
        <h4 className="text-sm font-bold text-[#581C24] pb-1 border-b border-[#D6B36A]/60">
          2. आवासीय पता (Residential Address)
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 mt-3 text-sm">
          <div className="sm:col-span-2"><span className="text-[#6A5255]">पूरा पता:</span> {record.address}</div>
          <div><span className="text-[#6A5255]">गांव / शहर:</span> {record.villageCity}</div>
          <div><span className="text-[#6A5255]">तहसील:</span> {record.tehsil}</div>
          <div><span className="text-[#6A5255]">जिला:</span> {record.district}</div>
          <div><span className="text-[#6A5255]">राज्य:</span> {record.state}</div>
        </div>
      </div>

      {/* Section 3: Payment */}
      <div className="mt-5">
        <h4 className="text-sm font-bold text-[#581C24] pb-1 border-b border-[#D6B36A]/60">
          3. शुल्क एवं भुगतान विवरण (Payment Details)
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 mt-3 text-sm">
          <div><span className="text-[#6A5255]">पंजीकरण शुल्क:</span> <strong className="tabular-nums">₹{record.amount}</strong></div>
          <div><span className="text-[#6A5255]">भुगतान तिथि:</span> <span className="tabular-nums">{record.paymentDate}</span></div>
          <div><span className="text-[#6A5255]">UTR / ट्रांजेक्शन आईडी:</span> <strong className="tabular-nums">{record.utrNumber}</strong></div>
          <div><span className="text-[#6A5255]">सत्यापन स्थिति:</span> {getStatusLabelHi(record.status)}</div>
        </div>
      </div>

      {/* Declaration */}
      <div className="mt-5 p-3 bg-[#FFFDF7] border border-[#E3D6C3] text-xs leading-relaxed text-[#351017]">
        <strong>घोषणा (Declaration):</strong> मैं प्रमाणित करता/करती हूं कि मेरे द्वारा दी गई सभी जानकारियां
        सत्य एवं सही हैं। यदि भविष्य में कोई भी जानकारी असत्य पाई जाती है तो ट्रस्ट को मेरा आवेदन निरस्त करने
        का पूर्ण अधिकार होगा।
      </div>

      {/* Date, Place & Signature Blocks */}
      <div className="mt-10 pt-4 grid grid-cols-2 gap-10 text-xs text-[#261316]">
        <div className="space-y-10">
          <div className="space-y-1">
            <p>दिनांक (Date): ___________________</p>
            <p>स्थान (Place): ___________________</p>
          </div>
          <div className="border-t border-[#351017]/60 pt-2">
            <p className="font-semibold">आवेदक के हस्ताक्षर / अंगूठे का निशान</p>
            <p className="text-[#6A5255]">Applicant Signature</p>
          </div>
        </div>
        <div className="flex flex-col justify-end text-right">
          <div className="border-t border-[#351017]/60 pt-2">
            <p className="font-semibold text-[#581C24]">कार्यालय सत्यापन एवं अधिकृत हस्ताक्षर</p>
            <p className="text-[#6A5255]">Office Verification &amp; Seal — {settings.siteNameEn}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
