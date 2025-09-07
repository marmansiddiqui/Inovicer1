
import React, { useContext } from 'react';
import type { View } from '../App';
import { AppContext } from '../App';
import { InvoiceType } from '../types';
import Card from './common/Card';
import Button from './common/Button';

interface DashboardProps {
    setView: (view: View) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ setView }) => {
    const { invoices, clients } = useContext(AppContext);

    const totalPaid = invoices
        .filter(inv => inv.status === 'Paid')
        .reduce((acc, inv) => {
            const subtotal = inv.type === InvoiceType.NORMAL 
                ? inv.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0)
                : (((inv.currentReading || 0) - (inv.previousReading || 0)) * (inv.utilityUnitPrice || 0)) + (inv.fixedCharges || 0);
            
            const taxAmount = (subtotal - inv.discountAmount) * (inv.taxRate / 100);
            const total = subtotal - inv.discountAmount + taxAmount;
            
            return acc + total;
    }, 0);

    return (
        <div className="space-y-8">
            <header>
                <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Dashboard</h1>
                <p className="mt-1 text-slate-600 dark:text-slate-400">Welcome back! Here's a summary of your business.</p>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <Card className="flex flex-col justify-between border-t-4 border-primary-500">
                    <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300">Total Revenue</h3>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white mt-2">
                        ${totalPaid.toFixed(2)}
                    </p>
                </Card>
                <Card className="flex flex-col justify-between border-t-4 border-secondary-500">
                    <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300">Total Invoices</h3>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white mt-2">
                        {invoices.length}
                    </p>
                </Card>
                <Card className="flex flex-col justify-between border-t-4 border-accent-500">
                    <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300">Total Clients</h3>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white mt-2">
                        {clients.length}
                    </p>
                </Card>
            </div>

            <Card>
                <h3 className="text-xl font-semibold mb-4">Quick Actions</h3>
                <div className="flex flex-wrap gap-4">
                    <Button onClick={() => setView('new-invoice')}>
                        <IconPlus className="mr-2" /> Create New Invoice
                    </Button>
                    <Button onClick={() => setView('clients')} variant="secondary">
                        <IconUserAdd className="mr-2" /> Add New Client
                    </Button>
                    <Button onClick={() => setView('invoices')} variant="secondary">
                       <IconDocumentSearch className="mr-2" /> View All Invoices
                    </Button>
                </div>
            </Card>
        </div>
    );
};

const IconPlus: React.FC<{className?: string}> = ({className}) => <svg className={`h-5 w-5 ${className}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>;
const IconUserAdd: React.FC<{className?: string}> = ({className}) => <svg className={`h-5 w-5 ${className}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" /></svg>;
const IconDocumentSearch: React.FC<{className?: string}> = ({className}) => <svg className={`h-5 w-5 ${className}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 21h7a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v11m0 5l4.879-4.879m0 0a3 3 0 10-4.243-4.242 3 3 0 004.243 4.242z" /></svg>;

export default Dashboard;