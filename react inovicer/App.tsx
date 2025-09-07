
import React, { useState, createContext, useMemo, useEffect } from 'react';
import type { Client, Invoice } from './types';
import { useLocalStorage } from './hooks/useLocalStorage';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import ClientManager from './components/ClientManager';
import InvoiceForm from './components/InvoiceForm';
import InvoiceList from './components/InvoiceList';
import Settings from './components/Settings';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';

export type View = 'dashboard' | 'new-invoice' | 'invoices' | 'clients' | 'edit-invoice' | 'settings';

export const AppContext = createContext<{
  clients: Client[];
  setClients: React.Dispatch<React.SetStateAction<Client[]>>;
  invoices: Invoice[];
  setInvoices: React.Dispatch<React.SetStateAction<Invoice[]>>;
  companyInfo: any;
  setCompanyInfo: React.Dispatch<React.SetStateAction<any>>;
  nextInvoiceNumber: number;
  incrementInvoiceNumber: () => void;
  setInvoiceCounter: React.Dispatch<React.SetStateAction<number>>;
}>({
  clients: [],
  setClients: () => {},
  invoices: [],
  setInvoices: () => {},
  companyInfo: {},
  setCompanyInfo: () => {},
  nextInvoiceNumber: 1,
  incrementInvoiceNumber: () => {},
  setInvoiceCounter: () => {},
});

const AppContent: React.FC = () => {
    const [view, setView] = useState<View>('dashboard');
    const [clients, setClients] = useLocalStorage<Client[]>('clients', []);
    const [invoices, setInvoices] = useLocalStorage<Invoice[]>('invoices', []);
    const [companyInfo, setCompanyInfo] = useLocalStorage('companyInfo', {
        name: 'Your Company',
        address: '123 Business Rd, Suite 100',
        phone: '555-123-4567',
        email: 'contact@yourcompany.com',
        logo: '',
        template: 'default',
        invoicePrefix: 'INV-',
        invoiceStartNumber: 1,
    });
    const [invoiceCounter, setInvoiceCounter] = useLocalStorage<number>('invoiceCounter', 1);
    const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
    const { theme } = useTheme();

    useEffect(() => {
        if (theme === 'dark') {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }, [theme]);

    const nextInvoiceNumber = useMemo(() => companyInfo.invoiceStartNumber > invoiceCounter ? companyInfo.invoiceStartNumber : invoiceCounter, [invoiceCounter, companyInfo.invoiceStartNumber]);
    const incrementInvoiceNumber = () => setInvoiceCounter(prev => prev + 1);
    
    const appContextValue = {
        clients,
        setClients,
        invoices,
        setInvoices,
        companyInfo,
        setCompanyInfo,
        nextInvoiceNumber,
        incrementInvoiceNumber,
        setInvoiceCounter
    };

    const handleEditInvoice = (invoice: Invoice) => {
        setEditingInvoice(invoice);
        setView('edit-invoice');
    };

    const renderView = () => {
        switch (view) {
            case 'dashboard':
                return <Dashboard setView={setView} />;
            case 'new-invoice':
                return <InvoiceForm setView={setView} />;
            case 'edit-invoice':
                 return <InvoiceForm setView={setView} invoiceToEdit={editingInvoice} />;
            case 'invoices':
                return <InvoiceList onEditInvoice={handleEditInvoice} />;
            case 'clients':
                return <ClientManager />;
            case 'settings':
                return <Settings />;
            default:
                return <Dashboard setView={setView} />;
        }
    };

    return (
        <AppContext.Provider value={appContextValue}>
            <div className="flex h-screen bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-200">
                <Sidebar setView={setView} currentView={view} />
                <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
                    {renderView()}
                </main>
            </div>
        </AppContext.Provider>
    );
};


const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
};


export default App;