
import React, { useContext, useState, useRef } from 'react';
import { AppContext } from '../App';
import Card from './common/Card';
import Input from './common/Input';
import Button from './common/Button';

const Settings: React.FC = () => {
    const { companyInfo, setCompanyInfo, setInvoiceCounter } = useContext(AppContext);
    const [localCompanyInfo, setLocalCompanyInfo] = useState(companyInfo);
    const [isSaved, setIsSaved] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type } = e.target;
        if (type === 'number') {
            const numValue = parseInt(value, 10);
            setLocalCompanyInfo({ ...localCompanyInfo, [name]: isNaN(numValue) ? 1 : numValue });
        } else {
            setLocalCompanyInfo({ ...localCompanyInfo, [name]: value });
        }
    };
    
    const handleTemplateChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setLocalCompanyInfo({ ...localCompanyInfo, template: e.target.value });
    };

    const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setLocalCompanyInfo({ ...localCompanyInfo, logo: reader.result as string });
            };
            reader.readAsDataURL(file);
        }
    };
    
    const handleRemoveLogo = () => {
         setLocalCompanyInfo({ ...localCompanyInfo, logo: '' });
    };

    const handleSaveChanges = () => {
        setCompanyInfo(localCompanyInfo);
        if (typeof localCompanyInfo.invoiceStartNumber === 'number' && localCompanyInfo.invoiceStartNumber !== companyInfo.invoiceStartNumber) {
            setInvoiceCounter(localCompanyInfo.invoiceStartNumber);
        }
        setIsSaved(true);
        setTimeout(() => setIsSaved(false), 3000);
    };

    return (
        <div className="max-w-3xl mx-auto space-y-6">
            <header>
                <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Settings</h1>
                <p className="mt-1 text-slate-600 dark:text-slate-400">Manage your company information and invoice appearance.</p>
            </header>

            <Card>
                <h2 className="text-xl font-semibold mb-4">Company Details</h2>
                <div className="space-y-4">
                    <Input label="Company Name" id="name" name="name" type="text" value={localCompanyInfo.name} onChange={handleInputChange} />
                    <Input label="Address" id="address" name="address" type="text" value={localCompanyInfo.address} onChange={handleInputChange} />
                    <Input label="Email" id="email" name="email" type="email" value={localCompanyInfo.email} onChange={handleInputChange} />
                    <Input label="Phone" id="phone" name="phone" type="tel" value={localCompanyInfo.phone} onChange={handleInputChange} />
                </div>
            </Card>

            <Card>
                 <h2 className="text-xl font-semibold mb-4">Branding & Appearance</h2>
                 <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Company Logo</label>
                        <div className="flex items-center space-x-4">
                            {localCompanyInfo.logo ? (
                                <img src={localCompanyInfo.logo} alt="Company Logo" className="h-16 w-16 rounded-md bg-slate-100 dark:bg-slate-700 object-contain" />
                            ) : (
                                <div className="h-16 w-16 rounded-md bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-400">
                                    <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14" /></svg>
                                </div>
                            )}
                            <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" ref={fileInputRef}/>
                            <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>Upload Logo</Button>
                            {localCompanyInfo.logo && <Button variant="danger" onClick={handleRemoveLogo}>Remove</Button>}
                        </div>
                    </div>
                     <div>
                        <label htmlFor="template" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Invoice Template</label>
                         <select id="template" name="template" value={localCompanyInfo.template || 'default'} onChange={handleTemplateChange} className="w-full max-w-xs px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm">
                            <option value="default">Default</option>
                            <option value="modern">Modern</option>
                        </select>
                     </div>
                 </div>
            </Card>
            
            <Card>
                <h2 className="text-xl font-semibold mb-4">Invoice Numbering</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input 
                        label="Invoice Prefix" 
                        id="invoicePrefix" 
                        name="invoicePrefix" 
                        type="text" 
                        value={localCompanyInfo.invoicePrefix || ''} 
                        onChange={handleInputChange} 
                    />
                    <Input 
                        label="Next Invoice Number" 
                        id="invoiceStartNumber" 
                        name="invoiceStartNumber" 
                        type="number" 
                        value={localCompanyInfo.invoiceStartNumber || ''} 
                        onChange={handleInputChange}
                    />
                </div>
            </Card>

            <div className="flex justify-end items-center space-x-4">
                {isSaved && <span className="text-green-600 dark:text-green-400">Settings saved successfully!</span>}
                <Button onClick={handleSaveChanges}>Save Changes</Button>
            </div>
        </div>
    );
};

export default Settings;