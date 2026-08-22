import React, { useState } from 'react';
import { jsPDF } from 'jspdf';
import { X, Download, Printer, FileText, CheckCircle2 } from 'lucide-react';
import { PayrollRecord, Employee } from '../types.ts';
import { formatINR } from '../utils/formatters.ts';

interface SalarySlipModalProps {
  isOpen: boolean;
  onClose: () => void;
  record: PayrollRecord | null;
  employee?: Employee | null;
}

export const SalarySlipModal: React.FC<SalarySlipModalProps> = ({
  isOpen,
  onClose,
  record,
  employee,
}) => {
  const [downloading, setDownloading] = useState(false);

  if (!isOpen || !record) return null;

  const basic = record.basicSalary || (employee?.salaryDetails?.basicSalary ?? 0);
  const hra = record.hra || (employee?.salaryDetails?.hra ?? 0);
  const allowances = record.allowances || (employee?.salaryDetails?.allowances ?? 0);
  const gross = record.grossSalary || (basic + hra + allowances);
  const deductions = record.deductions || (employee?.salaryDetails?.deductions ?? 0);
  const net = record.netSalary || (gross - deductions);

  const monthlyBasic = Math.round(basic / 12);
  const monthlyHra = Math.round(hra / 12);
  const monthlyAllowances = Math.round(allowances / 12);
  const monthlyGross = Math.round(gross / 12);
  const monthlyDeductions = Math.round(deductions / 12);
  const standardMonthlyNet = Math.round(net / 12);

  const leaveDeductions = record.leaveDeductions || 0;
  const monthlyNet = record.expectedNetSalary ?? Math.max(0, standardMonthlyNet - leaveDeductions);

  const handleDownloadPDF = () => {
    setDownloading(true);
    try {
      const doc = new jsPDF({
        unit: 'pt',
        format: 'a4',
      });

      // Background styling
      doc.setFillColor(15, 23, 42); // slate-900
      doc.rect(0, 0, 595, 842, 'F');

      // Card container
      doc.setFillColor(24, 33, 53); // slate-850
      doc.roundedRect(30, 30, 535, 780, 8, 8, 'F');
      doc.setDrawColor(51, 65, 85);
      doc.setLineWidth(1);
      doc.roundedRect(30, 30, 535, 780, 8, 8, 'D');

      // Header
      doc.setTextColor(168, 85, 247); // purple-500
      doc.setFontSize(20);
      doc.setFont('helvetica', 'bold');
      doc.text('DAYFLOW HRMS', 50, 70);

      doc.setTextColor(148, 163, 184); // slate-400
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text('Corporate Human Resource & Payroll Services', 50, 86);
      doc.text(`Official Payslip for Pay Period: ${record.payPeriod} (INR / Rs.)`, 50, 100);

      // Status Stamp
      doc.setFillColor(6, 78, 59); // emerald-900
      doc.roundedRect(420, 55, 120, 26, 4, 4, 'F');
      doc.setTextColor(52, 211, 153);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.text(`STATUS: ${record.status.toUpperCase()}`, 432, 72);

      // Divider line
      doc.setDrawColor(51, 65, 85);
      doc.line(50, 115, 535, 115);

      // Employee Info Grid
      doc.setTextColor(203, 213, 225);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('EMPLOYEE PARTICULARS', 50, 140);

      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(148, 163, 184);

      doc.text('Employee Name:', 50, 160);
      doc.setTextColor(248, 250, 252);
      doc.text(`${record.employeeName}`, 145, 160);

      doc.setTextColor(148, 163, 184);
      doc.text('Employee ID:', 50, 178);
      doc.setTextColor(248, 250, 252);
      doc.text(`${record.employeeId}`, 145, 178);

      doc.setTextColor(148, 163, 184);
      doc.text('Department:', 50, 196);
      doc.setTextColor(248, 250, 252);
      doc.text(`${record.department}`, 145, 196);

      doc.setTextColor(148, 163, 184);
      doc.text('Designation:', 320, 160);
      doc.setTextColor(248, 250, 252);
      doc.text(`${record.designation}`, 410, 160);

      doc.setTextColor(148, 163, 184);
      doc.text('Bank Account:', 320, 178);
      doc.setTextColor(248, 250, 252);
      doc.text(`${employee?.salaryDetails?.bankAccountNumber || '•••• •••• •••• 1000'}`, 410, 178);

      doc.setTextColor(148, 163, 184);
      doc.text('Payment Mode:', 320, 196);
      doc.setTextColor(248, 250, 252);
      doc.text('Direct Bank Transfer (NEFT/RTGS)', 410, 196);

      // Earnings Table Header
      doc.setFillColor(30, 41, 59);
      doc.rect(50, 220, 230, 24, 'F');
      doc.setTextColor(192, 132, 252);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.text('EARNINGS (MONTHLY IN INR)', 60, 236);

      // Deductions Table Header
      doc.setFillColor(30, 41, 59);
      doc.rect(305, 220, 230, 24, 'F');
      doc.setTextColor(251, 146, 60);
      doc.text('DEDUCTIONS (MONTHLY IN INR)', 315, 236);

      // Earnings rows
      const earnings = [
        ['Basic Salary', `Rs. ${monthlyBasic.toLocaleString('en-IN')}`],
        ['House Rent Allowance (HRA)', `Rs. ${monthlyHra.toLocaleString('en-IN')}`],
        ['Special & Flex Allowances', `Rs. ${monthlyAllowances.toLocaleString('en-IN')}`],
      ];

      let yPos = 260;
      earnings.forEach(([label, amount]) => {
        doc.setTextColor(203, 213, 225);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.text(label, 60, yPos);
        doc.setFont('helvetica', 'bold');
        doc.text(amount, 240, yPos, { align: 'right' });
        yPos += 22;
      });

      // Deductions rows
      const deductionsList: [string, string][] = [
        ['Income Tax Withholding (TDS)', `Rs. ${Math.round((deductions * 0.6) / 12).toLocaleString('en-IN')}`],
        ['Provident Fund (EPF)', `Rs. ${Math.round((deductions * 0.3) / 12).toLocaleString('en-IN')}`],
        ['Medical & Group Insurance (ESI)', `Rs. ${Math.round((deductions * 0.1) / 12).toLocaleString('en-IN')}`],
      ];

      if (leaveDeductions > 0) {
        deductionsList.push(['Approved Leave Deductions', `Rs. ${leaveDeductions.toLocaleString('en-IN')}`]);
      }

      yPos = 260;
      deductionsList.forEach(([label, amount]) => {
        doc.setTextColor(203, 213, 225);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.text(label, 315, yPos);
        doc.setFont('helvetica', 'bold');
        doc.text(amount, 495, yPos, { align: 'right' });
        yPos += 22;
      });

      // Totals Box
      doc.setDrawColor(71, 85, 105);
      doc.line(50, 345, 535, 345);

      doc.setTextColor(148, 163, 184);
      doc.setFont('helvetica', 'normal');
      doc.text('Total Monthly Gross:', 60, 365);
      doc.setTextColor(248, 250, 252);
      doc.setFont('helvetica', 'bold');
      doc.text(`Rs. ${monthlyGross.toLocaleString('en-IN')}`, 240, 365, { align: 'right' });

      doc.setTextColor(148, 163, 184);
      doc.setFont('helvetica', 'normal');
      doc.text('Total Deductions (incl. Leaves):', 315, 365);
      doc.setTextColor(248, 250, 252);
      doc.setFont('helvetica', 'bold');
      doc.text(`Rs. ${(monthlyDeductions + leaveDeductions).toLocaleString('en-IN')}`, 495, 365, { align: 'right' });

      // Net Salary Banner
      doc.setFillColor(30, 27, 75); // indigo-950
      doc.roundedRect(50, 385, 485, 55, 6, 6, 'F');
      doc.setDrawColor(129, 140, 248);
      doc.roundedRect(50, 385, 485, 55, 6, 6, 'D');

      doc.setTextColor(199, 210, 254);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'normal');
      doc.text('NET TAKE-HOME PAY (MONTHLY):', 70, 417);

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.text(`Rs. ${monthlyNet.toLocaleString('en-IN')} INR`, 480, 419, { align: 'right' });

      // Annualized Projection
      doc.setTextColor(148, 163, 184);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text(`Annualized CTC Gross: Rs. ${gross.toLocaleString('en-IN')} INR  |  Annual Net: Rs. ${net.toLocaleString('en-IN')} INR`, 50, 460);

      // Footer Notes & Signature lines
      doc.line(50, 520, 200, 520);
      doc.text('Authorized HR / Finance Officer', 50, 535);

      doc.line(385, 520, 535, 520);
      doc.text('Employee Signature & Date', 385, 535);

      doc.setTextColor(100, 116, 139);
      doc.setFontSize(8);
      doc.text('This is an official computer-generated payroll document from Dayflow HRMS in Indian Rupees (INR).', 50, 760);
      doc.text(`Generated on ${new Date().toUTCString()} | System Reference: ${record.id}`, 50, 775);

      doc.save(`Dayflow_SalarySlip_${record.employeeId}_${record.payPeriod}.pdf`);
    } catch (err) {
      console.error('PDF Generation error:', err);
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      id="salary-slip-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs overflow-y-auto"
    >
      <div
        id="salary-slip-modal-content"
        className="w-full max-w-2xl bg-[#0f172a] border border-divider-strong/80 rounded-lg shadow-2xl text-primary overflow-hidden my-8"
      >
        {/* Header toolbar */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#141e33] border-b border-divider">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-purple-400" />
            <h3 className="text-sm font-semibold tracking-wide text-secondary">
              Official Salary Slip – <span className="font-mono text-purple-300">{record.payPeriod}</span>
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              id="btn-print-slip"
              onClick={handlePrint}
              className="px-2.5 py-1 text-xs font-medium text-muted bg-surface-raised hover:bg-surface-elevated border border-divider-strong rounded inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>
            <button
              id="btn-download-pdf-slip"
              onClick={handleDownloadPDF}
              disabled={downloading}
              className="px-3 py-1 text-xs font-medium text-primary-strong bg-purple-600 hover:bg-purple-500 border border-purple-500 rounded inline-flex items-center gap-1.5 transition shadow-xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {downloading ? 'Generating...' : 'Download PDF'}
            </button>
            <button
              id="btn-close-slip-modal"
              onClick={onClose}
              className="p-1 text-subtle hover:text-primary-strong rounded hover:bg-surface-raised transition ml-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable slip canvas */}
        <div className="p-6 space-y-5 text-xs print:p-0 print:bg-white print:text-black">
          {/* Company branding */}
          <div className="flex justify-between items-start pb-4 border-b border-divider">
            <div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded bg-purple-600 flex items-center justify-center font-bold text-primary-strong text-xs">
                  D
                </div>
                <span className="text-base font-bold tracking-tight text-primary-strong">DAYFLOW HRMS</span>
              </div>
              <p className="text-[11px] text-subtle mt-1">Corporate Human Resources & Payroll Services</p>
              <p className="text-[10px] text-slate-500">Corporate HQ: Bengaluru Tech Park, India &bull; Currency: INR (₹)</p>
            </div>
            <div className="text-right">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-950/70 border border-emerald-800 text-emerald-400">
                <CheckCircle2 className="w-3 h-3" />
                {record.status}
              </span>
              <p className="text-[11px] text-subtle mt-1 font-mono">Ref: {record.id}</p>
              <p className="text-[10px] text-slate-500">Pay Period: {record.payPeriod}</p>
            </div>
          </div>

          {/* Employee metadata table */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-background/80 border border-slate-300/80 dark:border-divider/80 rounded">
            <div>
              <span className="text-[10px] text-subtle block uppercase">Employee Name</span>
              <span className="text-xs font-semibold text-secondary">{record.employeeName}</span>
            </div>
            <div>
              <span className="text-[10px] text-subtle block uppercase">Employee ID</span>
              <span className="text-xs font-mono font-medium text-secondary">{record.employeeId}</span>
            </div>
            <div>
              <span className="text-[10px] text-subtle block uppercase">Department</span>
              <span className="text-xs font-medium text-secondary">{record.department}</span>
            </div>
            <div>
              <span className="text-[10px] text-subtle block uppercase">Designation</span>
              <span className="text-xs font-medium text-secondary">{record.designation}</span>
            </div>
          </div>

          {/* Earnings vs Deductions Split Table */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Earnings */}
            <div className="border border-divider rounded overflow-hidden">
              <div className="px-3 py-1.5 bg-surface-raised/60 font-semibold text-purple-300 border-b border-divider flex justify-between">
                <span>EARNINGS (MONTHLY)</span>
                <span>AMOUNT (INR)</span>
              </div>
              <div className="divide-y divide-slate-800/50 p-2 space-y-1">
                <div className="flex justify-between py-1 px-1">
                  <span className="text-muted">Basic Salary</span>
                  <span className="font-mono text-secondary">{formatINR(monthlyBasic)}</span>
                </div>
                <div className="flex justify-between py-1 px-1">
                  <span className="text-muted">House Rent Allowance (HRA)</span>
                  <span className="font-mono text-secondary">{formatINR(monthlyHra)}</span>
                </div>
                <div className="flex justify-between py-1 px-1">
                  <span className="text-muted">Special & Flex Allowances</span>
                  <span className="font-mono text-secondary">{formatINR(monthlyAllowances)}</span>
                </div>
              </div>
              <div className="px-3 py-2 bg-background/60 border-t border-divider flex justify-between font-semibold">
                <span className="text-muted">Gross Earnings (Monthly)</span>
                <span className="font-mono text-purple-300">{formatINR(monthlyGross)}</span>
              </div>
            </div>

            {/* Deductions */}
            <div className="border border-divider rounded overflow-hidden">
              <div className="px-3 py-1.5 bg-surface-raised/60 font-semibold text-amber-300 border-b border-divider flex justify-between">
                <span>DEDUCTIONS (MONTHLY)</span>
                <span>AMOUNT (INR)</span>
              </div>
              <div className="divide-y divide-slate-800/50 p-2 space-y-1">
                <div className="flex justify-between py-1 px-1">
                  <span className="text-muted">Income Tax (TDS)</span>
                  <span className="font-mono text-secondary">{formatINR(Math.round((deductions * 0.6) / 12))}</span>
                </div>
                <div className="flex justify-between py-1 px-1">
                  <span className="text-muted">Provident Fund (EPF)</span>
                  <span className="font-mono text-secondary">{formatINR(Math.round((deductions * 0.3) / 12))}</span>
                </div>
                <div className="flex justify-between py-1 px-1">
                  <span className="text-muted">Health Insurance (ESI)</span>
                  <span className="font-mono text-secondary">{formatINR(Math.round((deductions * 0.1) / 12))}</span>
                </div>
                {leaveDeductions > 0 && (
                  <div className="flex justify-between py-1 px-1 bg-rose-950/30 rounded">
                    <span className="text-rose-300 font-medium">Approved Leave Salary Deductions</span>
                    <span className="font-mono font-bold text-rose-400">-{formatINR(leaveDeductions)}</span>
                  </div>
                )}
              </div>
              <div className="px-3 py-2 bg-background/60 border-t border-divider flex justify-between font-semibold">
                <span className="text-muted">Total Deductions (Monthly)</span>
                <span className="font-mono text-amber-300">{formatINR(monthlyDeductions + leaveDeductions)}</span>
              </div>
            </div>
          </div>

          {/* Net Salary Highlight Banner */}
          <div className="p-4 bg-gradient-to-r from-purple-950/40 via-indigo-950/40 to-slate-900 border border-purple-800/60 rounded flex flex-col sm:flex-row items-center justify-between gap-2">
            <div>
              <span className="text-[11px] text-purple-300 uppercase tracking-wider font-semibold">Net Disbursed Take-Home</span>
              <p className="text-[11px] text-subtle">Credited directly to employee bank account</p>
            </div>
            <div className="text-right">
              <span className="text-2xl font-bold font-mono text-primary-strong tracking-tight">{formatINR(monthlyNet)}</span>
              <span className="text-xs text-purple-300 font-medium ml-1">INR / Month</span>
            </div>
          </div>

          {/* Annualized Summary */}
          <div className="flex justify-between text-[11px] text-subtle pt-2 border-t border-divider">
            <span>Annual CTC Gross: <strong className="text-secondary font-mono">{formatINR(gross)}</strong></span>
            <span>Annual CTC Net: <strong className="text-secondary font-mono">{formatINR(net)}</strong></span>
            <span>Authorized by: <strong className="text-secondary">{record.updatedBy || 'HR & Admin Payroll System'}</strong></span>
          </div>
        </div>
      </div>
    </div>
  );
};
