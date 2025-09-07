
import React, { useContext, useState, useMemo, useRef, useEffect } from 'react';
import type { Invoice, InvoiceStatus } from '../types';
import { AppContext } from '../App';
import Card from './common/Card';
import Input from './common/Input';
import Button from './common/Button';
import InvoicePreview, { InvoiceTemplate } from './InvoicePreview';
import { useTheme } from '../contexts/ThemeContext';

declare const html2pdf: any;

interface InvoiceListProps {
    onEditInvoice: (invoice: Invoice) => void;
}

const InvoiceList: React.FC<InvoiceListProps> = ({ onEditInvoice }) => {
    const { invoices, setInvoices } = useContext(AppContext);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
    const [filterStatus, setFilterStatus] = useState<InvoiceStatus | 'All'>('All');
    const [sortConfig, setSortConfig] = useState<{ key: keyof Invoice | 'total' | 'clientName' ; direction: 'asc' | 'desc' }>({ key: 'invoiceNumber', direction: 'desc' });
    const [generatingPdfInvoice, setGeneratingPdfInvoice] = useState<(Invoice & { total: number }) | null>(null);
    const pdfRef = useRef<HTMLDivElement>(null);
    const { theme } = useTheme();

    const getInvoiceTotal = (invoice: Invoice) => {
        const subtotal = invoice.type === 'NORMAL' 
            ? invoice.items.reduce((acc, item) => acc + item.quantity * item.unitPrice, 0)
            : (((invoice.currentReading || 0) - (invoice.previousReading || 0)) * (invoice.utilityUnitPrice || 0)) + (invoice.fixedCharges || 0);
        const taxAmount = (subtotal - invoice.discountAmount) * (invoice.taxRate / 100);
        return subtotal - invoice.discountAmount + taxAmount;
    };

    const sortedAndFilteredInvoices = useMemo(() => {
        let filtered = invoices.filter(invoice =>
            (invoice.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
            invoice.client.name.toLowerCase().includes(searchTerm.toLowerCase())) &&
            (filterStatus === 'All' || invoice.status === filterStatus)
        );

        return filtered.sort((a, b) => {
            let aValue: any;
            let bValue: any;

            if (sortConfig.key === 'total') {
                aValue = getInvoiceTotal(a);
                bValue = getInvoiceTotal(b);
            } else if (sortConfig.key === 'clientName') {
                aValue = a.client.name;
                bValue = b.client.name;
            } else {
                aValue = a[sortConfig.key];
                bValue = b[sortConfig.key];
            }

            if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
            if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
            return 0;
        });
    }, [invoices, searchTerm, filterStatus, sortConfig]);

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

    const requestSort = (key: keyof Invoice | 'total' | 'clientName') => {
        let direction: 'asc' | 'desc' = 'asc';
        if (sortConfig.key === key && sortConfig.direction === 'asc') {
            direction = 'desc';
        }
        setSortConfig({ key, direction });
    };

    const handleDeleteInvoice = (invoiceId: string) => {
        if(window.confirm('Are you sure you want to delete this invoice?')){
            setInvoices(invoices.filter(inv => inv.id !== invoiceId));
        }
    };
    
    const handleStatusChange = (invoiceId: string, newStatus: InvoiceStatus) => {
        setInvoices(invoices.map(inv => inv.id === invoiceId ? {...inv, status: newStatus} : inv));
    };

    if (selectedInvoice) {
        return <InvoicePreview invoice={{...selectedInvoice, total: getInvoiceTotal(selectedInvoice)}} onClose={() => setSelectedInvoice(null)} readOnly />;
    }

    const StatusBadge: React.FC<{status: InvoiceStatus}> = ({ status }) => {
        const colors = {
            Draft: 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-300',
            Sent: 'bg-blue-200 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
            Paid: 'bg-green-200 text-green-800 dark:bg-green-900 dark:text-green-300',
            Overdue: 'bg-red-200 text-red-800 dark:bg-red-900 dark:text-red-300',
        };
        return <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${colors[status]}`}>{status}</span>;
    };
    
    const SortableHeader: React.FC<{ columnKey: keyof Invoice | 'total' | 'clientName'; children: React.ReactNode }> = ({ columnKey, children }) => (
        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider cursor-pointer" onClick={() => requestSort(columnKey)}>
            <div className="flex items-center">
                {children}
                {sortConfig.key === columnKey && (
                    <span className="ml-1">{sortConfig.direction === 'asc' ? '▲' : '▼'}</span>
                )}
            </div>
        </th>
    );

    return (
        <div className="space-y-6">
            <header>
                <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Invoices</h1>
            </header>

            <Card>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                        label="Search Invoices"
                        id="search"
                        type="text"
                        placeholder="Search by invoice number or client name..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    <div>
                        <label htmlFor="status-filter" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Filter by Status</label>
                        <select
                            id="status-filter"
                            value={filterStatus}
                            onChange={(e) => setFilterStatus(e.target.value as InvoiceStatus | 'All')}
                            className="w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                        >
                            <option value="All">All Statuses</option>
                            <option value="Draft">Draft</option>
                            <option value="Sent">Sent</option>
                            <option value="Paid">Paid</option>
                            <option value="Overdue">Overdue</option>
                        </select>
                    </div>
                </div>
            </Card>

            <Card>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                        <thead className="bg-slate-50 dark:bg-slate-700">
                            <tr>
                                <SortableHeader columnKey="invoiceNumber">Number</SortableHeader>
                                <SortableHeader columnKey="clientName">Client</SortableHeader>
                                <SortableHeader columnKey="issueDate">Dates</SortableHeader>
                                <SortableHeader columnKey="total">Total</SortableHeader>
                                <SortableHeader columnKey="status">Status</SortableHeader>
                                <th scope="col" className="relative px-6 py-3"><span className="sr-only">Actions</span></th>
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
                            {sortedAndFilteredInvoices.map((invoice) => (
                                <tr key={invoice.id}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-primary-600 dark:text-primary-400">{invoice.invoiceNumber}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 dark:text-white">{invoice.client.name}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 dark:text-slate-400">
                                        <div>Issued: {invoice.issueDate}</div>
                                        <div>Due: {invoice.dueDate}</div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-slate-900 dark:text-white">${getInvoiceTotal(invoice).toFixed(2)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                                        <select 
                                            value={invoice.status} 
                                            onChange={(e) => handleStatusChange(invoice.id, e.target.value as InvoiceStatus)}
                                            className="w-full px-2 py-1 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                                        >
                                            <option value="Draft">Draft</option>
                                            <option value="Sent">Sent</option>
                                            <option value="Paid">Paid</option>
                                            <option value="Overdue">Overdue</option>
                                        </select>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                        <Button variant="secondary" size="sm" onClick={() => setSelectedInvoice(invoice)}>View</Button>
                                        <Button variant="secondary" size="sm" onClick={() => setGeneratingPdfInvoice({ ...invoice, total: getInvoiceTotal(invoice) })}>Download</Button>
                                        <Button variant="secondary" size="sm" onClick={() => onEditInvoice(invoice)}>Edit</Button>
                                        <Button variant="danger" size="sm" onClick={() => handleDeleteInvoice(invoice.id)}>Delete</Button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                     {sortedAndFilteredInvoices.length === 0 && (
                        <p className="text-center py-8 text-slate-500 dark:text-slate-400">No invoices found.</p>
                    )}
                </div>
            </Card>
            {generatingPdfInvoice && (
                <div className="absolute -left-[9999px] top-0">
                    <InvoiceTemplate ref={pdfRef} invoice={generatingPdfInvoice} />
                </div>
            )}
        </div>
    );
};

export default InvoiceList;