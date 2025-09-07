import React, { useState, useContext } from 'react';
import { AppContext } from '../App';
import type { Client } from '../types';
import Card from './common/Card';
import Input from './common/Input';
import Button from './common/Button';
import Modal from './common/Modal';

const ClientManager: React.FC = () => {
    const { clients, setClients } = useContext(AppContext);
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentClient, setCurrentClient] = useState<Partial<Client> | null>(null);

    const filteredClients = clients.filter(client =>
        client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        client.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleOpenModal = (client?: Client) => {
        setCurrentClient(client || {});
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setCurrentClient(null);
    };

    const handleSaveClient = () => {
        if (!currentClient?.name) {
            alert('Client name is required.');
            return;
        }

        if (currentClient.id) { // Editing existing client
            setClients(clients.map(c => c.id === currentClient.id ? currentClient as Client : c));
        } else { // Adding new client
            setClients([...clients, { ...currentClient, id: crypto.randomUUID() } as Client]);
        }
        handleCloseModal();
    };

    const handleDeleteClient = (clientId: string) => {
        if(window.confirm('Are you sure you want to delete this client? This action cannot be undone.')){
             setClients(clients.filter(c => c.id !== clientId));
        }
    };
    
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (currentClient) {
            const { name, value, type } = e.target;
            if (type === 'number') {
                const numValue = parseFloat(value);
                // Store number for calculation, or undefined if input is empty/invalid
                setCurrentClient({ ...currentClient, [name]: isNaN(numValue) ? undefined : numValue });
            } else {
                setCurrentClient({ ...currentClient, [name]: value });
            }
        }
    };

    return (
        <div className="space-y-6">
            <header className="flex justify-between items-center">
                <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Clients</h1>
                <Button onClick={() => handleOpenModal()}>
                    <IconPlus className="mr-2" /> Add Client
                </Button>
            </header>

            <Card>
                <Input
                    label="Search Clients"
                    id="search"
                    type="text"
                    placeholder="Search by name or email..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </Card>

            <Card>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                        <thead className="bg-slate-50 dark:bg-slate-700">
                            <tr>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">Name</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">Contact</th>
                                <th scope="col" className="relative px-6 py-3"><span className="sr-only">Actions</span></th>
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
                            {filteredClients.map((client) => (
                                <tr key={client.id}>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm font-medium text-slate-900 dark:text-white">{client.name}</div>
                                        <div className="text-sm text-slate-500 dark:text-slate-400">{client.address}</div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm text-slate-900 dark:text-white">{client.email}</div>
                                        <div className="text-sm text-slate-500 dark:text-slate-400">{client.phone}</div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                        <Button variant="secondary" onClick={() => handleOpenModal(client)}>Edit</Button>
                                        <Button variant="danger" onClick={() => handleDeleteClient(client.id)}>Delete</Button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                     {filteredClients.length === 0 && (
                        <p className="text-center py-8 text-slate-500 dark:text-slate-400">No clients found.</p>
                    )}
                </div>
            </Card>

            <Modal isOpen={isModalOpen} onClose={handleCloseModal} title={currentClient?.id ? 'Edit Client' : 'Add Client'}>
                <div className="space-y-4">
                    <Input label="Name" id="name" name="name" type="text" value={currentClient?.name || ''} onChange={handleInputChange} required />
                    <Input label="Address" id="address" name="address" type="text" value={currentClient?.address || ''} onChange={handleInputChange} />
                    <Input label="Email" id="email" name="email" type="email" value={currentClient?.email || ''} onChange={handleInputChange} />
                    <Input label="Phone" id="phone" name="phone" type="tel" value={currentClient?.phone || ''} onChange={handleInputChange} />
                    <Input label="Previous Reading (for Utility)" id="previousReading" name="previousReading" type="number" value={currentClient?.previousReading || ''} onChange={handleInputChange} />
                    <div className="flex justify-end space-x-2 pt-4">
                        <Button variant="secondary" onClick={handleCloseModal}>Cancel</Button>
                        <Button onClick={handleSaveClient}>Save Client</Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};
const IconPlus: React.FC<{className?: string}> = ({className}) => <svg className={`h-5 w-5 ${className}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>;
export default ClientManager;