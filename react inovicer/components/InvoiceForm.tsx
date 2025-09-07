
import React, { useState, useContext, useEffect, useMemo, useRef } from 'react';
import type { Client, Invoice, InvoiceItem } from '../types';
import { InvoiceType } from '../types';
import { AppContext } from '../App';
import type { View } from '../App';
import Card from './common/Card';
import Input from './common/Input';
import Button from './common/Button';
import InvoicePreview, { InvoiceTemplate } from './InvoicePreview';
import { useTheme } from '../contexts/ThemeContext';

declare const html2pdf: any;

interface InvoiceFormProps {
    setView: (view: View) => void;
    invoiceToEdit?: Invoice | null;
}

const InvoiceForm: React.FC<InvoiceFormProps> = ({ setView, invoiceToEdit }) => {
    const { clients, setClients, companyInfo, nextInvoiceNumber, incrementInvoiceNumber, setInvoices, invoices } = useContext(AppContext);
    
    const initialInvoiceState = useMemo((): Invoice => {
        if (invoiceToEdit) return invoiceToEdit;

        const defaultClient = clients.length > 0 ? clients[0] : { id: '', name: '', address: '', email: '', phone: '' };
        
        const prefix = companyInfo.invoicePrefix ?? 'INV-';
        const numberStr = String(nextInvoiceNumber).padStart(4, '0');

        return {
            id: '',
            invoiceNumber: `${prefix}${numberStr}`,
            type: InvoiceType.NORMAL,
            client: defaultClient,
            issueDate: new Date().toISOString().split('T')[0],
            dueDate: new Date(new Date().setDate(new Date().getDate() + 14)).toISOString().split('T')[0],
            items: [{ id: crypto.randomUUID(), name: '', quantity: 1, unitPrice: 0 }],
            status: 'Draft',
            // Utility
            previousReading: defaultClient.previousReading || 0,
            currentReading: 0,
            fixedCharges: 0,
            utilityUnitPrice: 0,
            // Totals
            discountAmount: 0,
            taxRate: 0,
            notes: 'Thank you for your business.',
            companyInfo: companyInfo,
            reference: '',
            paymentTerms: 'Payment due within 14 days.',
        };
    }, [invoiceToEdit, clients, nextInvoiceNumber, companyInfo]);

    const [invoice, setInvoice] = useState<Invoice>(initialInvoiceState);
    const [showPreview, setShowPreview] = useState(false);
    const [generatingPdfInvoice, setGeneratingPdfInvoice] = useState<(Invoice & { total: number }) | null>(null);
    const pdfRef = useRef<HTMLDivElement>(null);
    const { theme } = useTheme();
    const [readingError, setReadingError] = useState<string | null>(null);

    // Update form if client list changes and no client is selected
    useEffect(() => {
        if (!invoiceToEdit && clients.length > 0 && !invoice.client.id) {
            const defaultClient = clients[0];
            setInvoice(prev => ({
                ...prev,
                client: defaultClient,
                previousReading: defaultClient.previousReading || 0,
            }));
        }
    }, [clients, invoice.client.id, invoiceToEdit]);


    const handleClientChange = (clientId: string) => {
        const selectedClient = clients.find(c => c.id === clientId);
        if (selectedClient) {
            setInvoice({
                ...invoice,
                client: selectedClient,
                previousReading: selectedClient.previousReading || 0,
            });
        }
    };

    const handleItemChange = (itemId: string, field: keyof InvoiceItem, value: string | number) => {
        const updatedItems = invoice.items.map(item =>
            item.id === itemId ? { ...item, [field]: value } : item
        );
        setInvoice({ ...invoice, items: updatedItems });
    };

    const addItem = () => {
        const newItem: InvoiceItem = { id: crypto.randomUUID(), name: '', quantity: 1, unitPrice: 0 };
        setInvoice({ ...invoice, items: [...invoice.items, newItem] });
    };

    const removeItem = (itemId: string) => {
        const updatedItems = invoice.items.filter(item => item.id !== itemId);
        setInvoice({ ...invoice, items: updatedItems });
    };

    const subtotal = useMemo(() => {
        if (invoice.type === InvoiceType.NORMAL) {
            return invoice.items.reduce((acc, item) => acc + item.quantity * item.unitPrice, 0);
        }
        const usage = (invoice.currentReading || 0) - (invoice.previousReading || 0);
        const usageCost = usage > 0 ? usage * (invoice.utilityUnitPrice || 0) : 0;
        return usageCost + (invoice.fixedCharges || 0);
    }, [invoice]);

    const taxAmount = useMemo(() => (subtotal - invoice.discountAmount) * (invoice.taxRate / 100), [subtotal, invoice.discountAmount, invoice.taxRate]);
    const total = useMemo(() => subtotal - invoice.discountAmount + taxAmount, [subtotal, invoice.discountAmount, taxAmount]);

    const handleSaveInvoice = () => {
        // Validation
        if (!invoice.client.id) {
            alert('Please select a client.');
            return;
        }
        if (invoice.type === InvoiceType.UTILITY) {
             const usage = (invoice.currentReading || 0) - (invoice.previousReading || 0);
             if (usage < 0) {
                 setReadingError('Current reading cannot be less than the previous reading.');
                 return;
             }
        }
        setReadingError(null);
        
        const finalInvoice: Invoice = { ...invoice, id: invoiceToEdit?.id || crypto.randomUUID(), companyInfo: companyInfo };

        if (invoiceToEdit) {
            // Update existing invoice
            setInvoices(invoices.map(inv => inv.id === invoiceToEdit.id ? finalInvoice : inv));
        } else {
            // Add new invoice
            setInvoices([...invoices, finalInvoice]);
            incrementInvoiceNumber();
        }

        // Update client's previous reading for utility invoices
        if (finalInvoice.type === InvoiceType.UTILITY) {
            setClients(clients.map(c => 
                c.id === finalInvoice.client.id 
                ? { ...c, previousReading: finalInvoice.currentReading } 
                : c
            ));
        }

        setView('invoices');
    };
    
    const handleDownloadPdf = () => {
        if (!invoice.client.id) {
            alert('Please select a client.');
            return;
        }
        if (invoice.type === InvoiceType.UTILITY) {
             const usage = (invoice.currentReading || 0) - (invoice.previousReading || 0);
             if (usage < 0) {
                 setReadingError('Current reading cannot be less than the previous reading.');
                 return;
             }
        }
        setReadingError(null);

        const invoiceWithTotal = { ...invoice, total, companyInfo };
        setGeneratingPdfInvoice(invoiceWithTotal);
    };

    useEffect(() => {
        if (generatingPdfInvoice && pdfRef.current) {
            const element = pdfRef.current;
            const originalClasses = element.className;
             if (theme === 'dark') {
                element.className = `${originalClasses} dark`;
            }

            const options = {
                margin: 0.5,
                filename: `invoice-${generatingPdfInvoice.invoiceNumber}.pdf`,
                image: { type: 'jpeg', quality: 0.98 },
                html2canvas: { scale: 2, useCORS: true },
                jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' }
            };

            // Use a short timeout to allow the hidden component to render fully before capturing.
            setTimeout(() => {
                 html2pdf().from(element).set(options).save().finally(() => {
                    element.className = originalClasses;
                    setGeneratingPdfInvoice(null);
                });
            }, 100);
        }
    }, [generatingPdfInvoice, theme]);

    if (showPreview) {
        return <InvoicePreview invoice={{...invoice, total, companyInfo}} onClose={() => setShowPreview(false)} onSave={handleSaveInvoice} />;
    }

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white">{invoiceToEdit ? 'Edit Invoice' : 'Create Invoice'}</h1>
            
            {/* Invoice Type Toggle */}
            <Card>
                <div className="flex items-center space-x-4">
                    <label className="text-lg font-medium">Invoice Type:</label>
                    <div className="flex rounded-md shadow-sm">
                        <button onClick={() => setInvoice({...invoice, type: InvoiceType.NORMAL})} className={`px-4 py-2 rounded-l-md ${invoice.type === InvoiceType.NORMAL ? 'bg-primary-600 text-white' : 'bg-slate-200 dark:bg-slate-700'}`}>Normal</button>
                        <button onClick={() => setInvoice({...invoice, type: InvoiceType.UTILITY})} className={`px-4 py-2 rounded-r-md ${invoice.type === InvoiceType.UTILITY ? 'bg-primary-600 text-white' : 'bg-slate-200 dark:bg-slate-700'}`}>Utility</button>
                    </div>
                </div>
            </Card>

            {/* Invoice Details */}
            <Card>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div>
                        <label htmlFor="client" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Client</label>
                        <select id="client" value={invoice.client.id} onChange={e => handleClientChange(e.target.value)} className="w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm">
                            <option value="" disabled>Select a client</option>
                            {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                    </div>
                    <Input label="Invoice Number" id="invoiceNumber" type="text" value={invoice.invoiceNumber} readOnly />
                    <Input label="Issue Date" id="issueDate" type="date" value={invoice.issueDate} onChange={e => setInvoice({...invoice, issueDate: e.target.value})} />
                    <Input label="Due Date" id="dueDate" type="date" value={invoice.dueDate} onChange={e => setInvoice({...invoice, dueDate: e.target.value})} />
                </div>
            </Card>

            {/* Items or Reading */}
            {invoice.type === InvoiceType.NORMAL ? (
                <Card>
                    <h2 className="text-xl font-semibold mb-4">Items</h2>
                    <div className="space-y-4">
                        {invoice.items.map((item, index) => (
                            <div key={item.id} className="grid grid-cols-12 gap-4 items-end">
                                <div className="col-span-5"><Input label={`Item ${index+1}`} id={`item-name-${item.id}`} type="text" value={item.name} onChange={e => handleItemChange(item.id, 'name', e.target.value)} placeholder="Item name" /></div>
                                <div className="col-span-2"><Input label="Qty" id={`item-qty-${item.id}`} type="number" value={item.quantity} onChange={e => handleItemChange(item.id, 'quantity', parseFloat(e.target.value) || 0)} /></div>
                                <div className="col-span-2"><Input label="Price" id={`item-price-${item.id}`} type="number" value={item.unitPrice} onChange={e => handleItemChange(item.id, 'unitPrice', parseFloat(e.target.value) || 0)} /></div>
                                <div className="col-span-2"><Input label="Total" id={`item-total-${item.id}`} type="text" value={(item.quantity * item.unitPrice).toFixed(2)} readOnly /></div>
                                <div className="col-span-1"><Button variant="danger" onClick={() => removeItem(item.id)} className="w-full h-10">X</Button></div>
                            </div>
                        ))}
                    </div>
                    <Button onClick={addItem} className="mt-4">+ Add Item</Button>
                </Card>
            ) : (
                <Card>
                    <h2 className="text-xl font-semibold mb-4">Utility Reading</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <Input label="Previous Reading" id="prevReading" type="number" value={invoice.previousReading} readOnly />
                        <div>
                           <Input 
                                label="Current Reading" 
                                id="currentReading" 
                                type="number" 
                                value={invoice.currentReading} 
                                onChange={e => {
                                    const newReading = parseFloat(e.target.value) || 0;
                                    setInvoice({...invoice, currentReading: newReading});
                                    if (newReading >= (invoice.previousReading || 0)) {
                                        setReadingError(null);
                                    }
                                }}
                            />
                            {readingError && <p className="text-red-500 text-sm mt-1">{readingError}</p>}
                        </div>
                        <Input label="Unit Price" id="utilityUnitPrice" type="number" value={invoice.utilityUnitPrice} onChange={e => setInvoice({...invoice, utilityUnitPrice: parseFloat(e.target.value) || 0})} />
                        <Input label="Fixed Charges" id="fixedCharges" type="number" value={invoice.fixedCharges} onChange={e => setInvoice({...invoice, fixedCharges: parseFloat(e.target.value) || 0})} />
                    </div>
                </Card>
            )}

            {/* Totals & Notes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                    <div className="space-y-4">
                       <Input label="Reference" id="reference" type="text" value={invoice.reference || ''} onChange={e => setInvoice({...invoice, reference: e.target.value})} placeholder="e.g., PO #12345" />
                       <div>
                           <label htmlFor="paymentTerms" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Payment Terms</label>
                           <textarea id="paymentTerms" value={invoice.paymentTerms || ''} onChange={e => setInvoice({...invoice, paymentTerms: e.target.value})} rows={3} className="w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm" placeholder="e.g., Payment due upon receipt"></textarea>
                       </div>
                       <div>
                           <label htmlFor="notes" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Notes</label>
                           <textarea id="notes" value={invoice.notes} onChange={e => setInvoice({...invoice, notes: e.target.value})} rows={3} className="w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm" placeholder="Any additional notes..."></textarea>
                       </div>
                    </div>
                </Card>
                <Card>
                     <div className="space-y-3">
                        <div className="flex justify-between items-center"><span className="font-medium">Subtotal:</span><span>${subtotal.toFixed(2)}</span></div>
                        <div className="flex justify-between items-center">
                             <label htmlFor="discount" className="font-medium">Discount ($):</label>
                             <input type="number" id="discount" value={invoice.discountAmount} onChange={e => setInvoice({...invoice, discountAmount: parseFloat(e.target.value) || 0})} className="w-24 text-right bg-transparent dark:bg-slate-800 rounded focus:outline-none focus:ring-1 focus:ring-primary-500"/>
                        </div>
                         <div className="flex justify-between items-center">
                             <label htmlFor="tax" className="font-medium">Tax Rate (%):</label>
                             <input type="number" id="tax" value={invoice.taxRate} onChange={e => setInvoice({...invoice, taxRate: parseFloat(e.target.value) || 0})} className="w-24 text-right bg-transparent dark:bg-slate-800 rounded focus:outline-none focus:ring-1 focus:ring-primary-500"/>
                        </div>
                        <div className="flex justify-between items-center text-slate-500 dark:text-slate-400 text-sm"><span >Tax Amount:</span><span>${taxAmount.toFixed(2)}</span></div>
                        <hr className="dark:border-slate-700"/>
                        <div className="flex justify-between items-center text-xl font-bold"><span >Total:</span><span>${total.toFixed(2)}</span></div>
                    </div>
                </Card>
            </div>
            
             {/* Actions */}
            <div className="flex justify-end space-x-4">
                <Button variant="secondary" onClick={() => setView('dashboard')}>Cancel</Button>
                <Button variant="secondary" onClick={() => setShowPreview(true)}>Preview Invoice</Button>
                <Button variant="secondary" onClick={handleDownloadPdf} disabled={!!generatingPdfInvoice}>
                    {generatingPdfInvoice ? 'Downloading...' : 'Download PDF'}
                </Button>
                <Button onClick={handleSaveInvoice}>{invoiceToEdit ? 'Update Invoice' : 'Save Invoice'}</Button>
            </div>
            
            {generatingPdfInvoice && (
                <div className="absolute -left-[9999px] top-0">
                    <InvoiceTemplate ref={pdfRef} invoice={generatingPdfInvoice} />
                </div>
            )}
        </div>
    );
};

export default InvoiceForm;