
import React, { useRef, useMemo, forwardRef } from 'react';
import type { Invoice } from '../types';
import { InvoiceType } from '../types';
import Button from './common/Button';
import { useTheme } from '../contexts/ThemeContext';

declare const html2pdf: any;

interface InvoicePreviewProps {
    invoice: Invoice & { total: number };
    onClose: () => void;
    onSave?: () => void;
    readOnly?: boolean;
}

// This component is exported so it can be reused for direct PDF generation from the invoice list.
export const InvoiceTemplate = forwardRef<HTMLDivElement, { invoice: Invoice & { total?: number } }>(({ invoice }, ref) => {
    const subtotal = useMemo(() => {
        if (invoice.type === InvoiceType.NORMAL) {
            return invoice.items.reduce((acc, item) => acc + item.quantity * item.unitPrice, 0);
        }
        const usage = (invoice.currentReading || 0) - (invoice.previousReading || 0);
        const usageCost = usage > 0 ? usage * (invoice.utilityUnitPrice || 0) : 0;
        return usageCost + (invoice.fixedCharges || 0);
    }, [invoice]);

    const taxAmount = (subtotal - invoice.discountAmount) * (invoice.taxRate / 100);
    const total = invoice.total ?? subtotal - invoice.discountAmount + taxAmount;

    const isModern = invoice.companyInfo.template === 'modern';

    return (
        <div ref={ref} className={`bg-white dark:bg-slate-800 p-8 shadow-lg rounded-lg text-slate-800 dark:text-slate-200 ${isModern ? 'template-modern' : 'template-default'}`}>
            {/* Header */}
            <header className={`flex justify-between items-start pb-6 border-b dark:border-slate-700 invoice-header ${isModern ? '' : 'mb-8'}`}>
                <div className="flex items-center">
                    {invoice.companyInfo.logo && (
                        <div className="w-16 h-16 mr-4 flex-shrink-0">
                            <img src={invoice.companyInfo.logo} alt="company logo" className="w-full h-full object-contain" />
                        </div>
                    )}
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">{invoice.companyInfo.name}</h1>
                        <p>{invoice.companyInfo.address}</p>
                        <p>{invoice.companyInfo.email} | {invoice.companyInfo.phone}</p>
                    </div>
                </div>
                <div className="text-right">
                    <h2 className="text-2xl font-semibold uppercase text-slate-500 dark:text-slate-400">Invoice</h2>
                    <p><strong>Number:</strong> {invoice.invoiceNumber}</p>
                    {invoice.reference && <p><strong>Reference:</strong> {invoice.reference}</p>}
                    <p><strong>Date:</strong> {invoice.issueDate}</p>
                    <p><strong>Due Date:</strong> {invoice.dueDate}</p>
                </div>
            </header>

            {/* Client Info */}
            <section className="my-8">
                <h3 className="font-semibold mb-2">Bill To:</h3>
                <p className="font-bold">{invoice.client.name}</p>
                <p>{invoice.client.address}</p>
                <p>{invoice.client.email}</p>
                <p>{invoice.client.phone}</p>
            </section>

            {/* Items Table */}
            <section>
                <table className="w-full text-left">
                    <thead className="bg-slate-100 dark:bg-slate-700">
                        <tr>
                            <th className="p-3 font-semibold">Description</th>
                            <th className="p-3 font-semibold text-right">Quantity</th>
                            <th className="p-3 font-semibold text-right">Unit Price</th>
                            <th className="p-3 font-semibold text-right">Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        {invoice.type === InvoiceType.NORMAL ? (
                            invoice.items.map(item => (
                                <tr key={item.id} className="border-b dark:border-slate-700">
                                    <td className="p-3">{item.name}</td>
                                    <td className="p-3 text-right">{item.quantity}</td>
                                    <td className="p-3 text-right">${item.unitPrice.toFixed(2)}</td>
                                    <td className="p-3 text-right">${(item.quantity * item.unitPrice).toFixed(2)}</td>
                                </tr>
                            ))
                        ) : (
                            <>
                                <tr className="border-b dark:border-slate-700">
                                    <td className="p-3">Energy Usage (Current: {invoice.currentReading} - Previous: {invoice.previousReading})</td>
                                    <td className="p-3 text-right">{((invoice.currentReading || 0) - (invoice.previousReading || 0)).toFixed(2)}</td>
                                    <td className="p-3 text-right">${(invoice.utilityUnitPrice || 0).toFixed(2)}</td>
                                    <td className="p-3 text-right">${(((invoice.currentReading || 0) - (invoice.previousReading || 0)) * (invoice.utilityUnitPrice || 0)).toFixed(2)}</td>
                                </tr>
                                <tr className="border-b dark:border-slate-700">
                                    <td className="p-3">Fixed Charges</td>
                                    <td className="p-3 text-right">1</td>
                                    <td className="p-3 text-right">${(invoice.fixedCharges || 0).toFixed(2)}</td>
                                    <td className="p-3 text-right">${(invoice.fixedCharges || 0).toFixed(2)}</td>
                                </tr>
                            </>
                        )}
                    </tbody>
                </table>
            </section>

            {/* Totals */}
            <section className="flex justify-end mt-8">
                <div className="w-full max-w-xs space-y-2">
                    <div className="flex justify-between"><span>Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
                    <div className="flex justify-between"><span>Discount</span><span>-${invoice.discountAmount.toFixed(2)}</span></div>
                    <div className="flex justify-between"><span>Tax ({invoice.taxRate}%)</span><span>+${taxAmount.toFixed(2)}</span></div>
                    <hr className="dark:border-slate-600"/>
                    <div className="flex justify-between font-bold text-lg"><span>Grand Total</span><span>${total.toFixed(2)}</span></div>
                </div>
            </section>
            
            {/* Footer */}
            <footer className="mt-12 pt-6 border-t dark:border-slate-700 text-center text-slate-500 dark:text-slate-400">
                {invoice.paymentTerms && <p className="mb-2 font-semibold">{invoice.paymentTerms}</p>}
                <p>{invoice.notes}</p>
            </footer>
        </div>
    );
});


const InvoicePreview: React.FC<InvoicePreviewProps> = ({ invoice, onClose, onSave, readOnly = false }) => {
    const previewRef = useRef<HTMLDivElement>(null);
    const { theme } = useTheme();

    const handlePrint = () => {
        window.print();
    };

    const handleDownloadPdf = () => {
        const element = previewRef.current;
        if (element) {
            const originalClasses = element.className;
            // Temporarily add dark class if in dark mode to ensure PDF styles are correct
            if (theme === 'dark') {
                element.className = `${originalClasses} dark`;
            }

            const options = {
                margin: 0.5,
                filename: `invoice-${invoice.invoiceNumber}.pdf`,
                image: { type: 'jpeg', quality: 0.98 },
                html2canvas: { scale: 2, useCORS: true },
                jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' }
            };

            html2pdf().from(element).set(options).save().finally(() => {
                // Restore original classes after PDF generation is complete
                element.className = originalClasses;
            });
        }
    };

    return (
        <div className="fixed inset-0 bg-slate-100 dark:bg-slate-900 z-50 overflow-y-auto">
            <style>{`
                @media print {
                    body * { visibility: hidden; }
                    #invoice-print-area-wrapper, #invoice-print-area-wrapper * { visibility: visible; }
                    #invoice-print-area-wrapper { position: absolute; left: 0; top: 0; width: 100%; }
                    .no-print { display: none; }
                }
                .template-modern .invoice-header {
                    background-image: linear-gradient(to right, #2dd4bf, #8b5cf6); /* primary-400 to secondary-500 */
                    color: white;
                    padding: 2rem;
                    margin: -2rem -2rem 1.5rem -2rem;
                    border-radius: 0.5rem 0.5rem 0 0;
                    border-bottom: none;
                }
                 .template-modern .invoice-header h1 {
                    color: white;
                 }
                .template-modern .invoice-header h2 {
                    color: #ddd6fe; /* secondary-200 */
                }
                 .template-modern .invoice-header p {
                    color: #ccfbf1; /* primary-100 */
                 }
                .template-modern thead {
                     background-color: #0d9488 !important; /* primary-600 */
                     color: white;
                }
                .dark .template-modern .invoice-header, .dark.template-modern .invoice-header {
                    background-image: linear-gradient(to right, #0f766e, #5b21b6); /* primary-700 to secondary-800 */
                }
                .dark .template-modern thead, .dark.template-modern thead {
                     background-color: #134e4a !important; /* primary-900 */
                }
            `}</style>
            <div className="max-w-4xl mx-auto my-8 p-4 sm:p-6 lg:p-8">
                <div className="flex justify-between items-center mb-6 no-print">
                    <h2 className="text-2xl font-bold">Invoice Preview</h2>
                    <div className="flex space-x-2">
                        <Button variant="secondary" onClick={onClose}>{readOnly ? 'Close' : 'Back to Form'}</Button>
                        <Button onClick={handlePrint}>Print</Button>
                        <Button onClick={handleDownloadPdf}>Download PDF</Button>
                        {onSave && !readOnly && <Button onClick={onSave}>Save Invoice</Button>}
                    </div>
                </div>

                <div id="invoice-print-area-wrapper">
                   <InvoiceTemplate ref={previewRef} invoice={invoice} />
                </div>
            </div>
        </div>
    );
};

export default InvoicePreview;