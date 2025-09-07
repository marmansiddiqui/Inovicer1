
export enum InvoiceType {
  NORMAL = 'NORMAL',
  UTILITY = 'UTILITY',
}

export type InvoiceStatus = 'Draft' | 'Sent' | 'Paid' | 'Overdue';

export interface Client {
  id: string;
  name: string;
  address: string;
  phone: string;
  email: string;
  previousReading?: number;
}

export interface InvoiceItem {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface CompanyInfo {
    name: string;
    address: string;
    phone: string;
    email: string;
    logo?: string;
    template?: 'default' | 'modern';
    invoicePrefix?: string;
    invoiceStartNumber?: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  type: InvoiceType;
  client: Client;
  issueDate: string;
  dueDate: string;
  items: InvoiceItem[];
  status: InvoiceStatus;
  // Utility specific
  previousReading?: number;
  currentReading?: number;
  fixedCharges?: number;
  utilityUnitPrice?: number;
  // Totals
  discountAmount: number;
  taxRate: number; // Percentage
  notes: string;
  companyInfo: CompanyInfo;
  // New optional fields
  reference?: string;
  paymentTerms?: string;
}