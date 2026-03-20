"use client";
import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { EmptyState } from '@/components/ui/EmptyState';
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal';
import { Company, CustomField } from '@/lib/types';
import { mockCompanies, mockApplications, currentUser } from '@/lib/mockData';
import { generateId, getInitials, formatDate } from '@/lib/utils';
import {
  Building2,
  Plus,
  Search,
  LayoutGrid,
  List,
  MoreVertical,
  Pencil,
  Trash2,
  Globe,
  Mail,
  Eye } from
'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
export default function CompaniesPage() {
  const router = useRouter();
  const [companies, setCompanies] = useState<Company[]>(mockCompanies);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | undefined>(
    undefined
  );
  const [openActionDropdownId, setOpenActionDropdownId] = useState<
    string | null>(
    null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [companyToDelete, setCompanyToDelete] = useState<Company | null>(null);
  // Form State
  const [formData, setFormData] = useState<Partial<Company>>({});
  const [customFields, setCustomFields] = useState<CustomField[]>([]);
  const filteredCompanies = useMemo(() => {
    return companies.
    filter(
      (company) =>
      company.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      company.location &&
      company.location.toLowerCase().includes(searchQuery.toLowerCase())
    ).
    sort((a, b) => a.name.localeCompare(b.name));
  }, [companies, searchQuery]);
  useEffect(() => {
    const handleClickOutside = () => setOpenActionDropdownId(null);
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);
  const handleAdd = () => {
    setEditingCompany(undefined);
    setFormData({});
    setCustomFields([]);
    setIsModalOpen(true);
  };
  const handleEdit = (company: Company) => {
    setEditingCompany(company);
    setFormData({
      name: company.name,
      description: company.description,
      location: company.location,
      website: company.website,
      hr_email: company.hr_email,
      linkedin: company.linkedin,
      notes: company.notes
    });
    setCustomFields(company.custom_fields || []);
    setIsModalOpen(true);
  };
  const handleDeleteRequest = (company: Company) => {
    setCompanyToDelete(company);
    setIsDeleteModalOpen(true);
  };
  const handleConfirmDelete = () => {
    if (companyToDelete) {
      setCompanies((prev) => prev.filter((c) => c.id !== companyToDelete.id));
      setCompanyToDelete(null);
      setIsDeleteModalOpen(false);
    }
  };
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;
    if (editingCompany) {
      setCompanies((prev) =>
      prev.map((c) =>
      c.id === editingCompany.id ?
      {
        ...c,
        ...formData,
        custom_fields: customFields,
        updated_at: new Date().toISOString()
      } as Company :
      c
      )
      );
    } else {
      const newCompany: Company = {
        id: generateId(),
        user_id: currentUser.id,
        name: formData.name,
        description: formData.description,
        location: formData.location,
        website: formData.website,
        hr_email: formData.hr_email,
        linkedin: formData.linkedin,
        notes: formData.notes,
        custom_fields: customFields,
        employees: [],
        comments: [],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      setCompanies((prev) => [newCompany, ...prev]);
    }
    setIsModalOpen(false);
  };
  const handleAddCustomField = () => {
    setCustomFields([
    ...customFields,
    {
      id: generateId(),
      key: '',
      value: ''
    }]
    );
  };
  const handleUpdateCustomField = (
  id: string,
  field: 'key' | 'value',
  val: string) =>
  {
    setCustomFields((prev) =>
    prev.map((f) =>
    f.id === id ?
    {
      ...f,
      [field]: val
    } :
    f
    )
    );
  };
  const handleRemoveCustomField = (id: string) => {
    setCustomFields((prev) => prev.filter((f) => f.id !== id));
  };
  const getApplicationCount = (companyId: string) => {
    return mockApplications.filter((app) => app.company_id === companyId).length;
  };
  return (
    <DashboardLayout
      title="Companies"
      subtitle="Manage your target companies and contacts">
      
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-semibold text-foreground">Directory</h2>
          <span className="bg-muted text-muted-foreground text-xs font-medium px-2 py-0.5 rounded-full">
            {companies.length}
          </span>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search companies..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-9 pl-9 pr-4 rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary transition-all" />
            
          </div>

          <div className="flex items-center bg-muted/50 p-1 rounded-md border border-border shrink-0">
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-sm transition-colors ${viewMode === 'table' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}>
              
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-sm transition-colors ${viewMode === 'grid' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}>
              
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>

          <Button
            onClick={handleAdd}
            icon={<Plus className="w-4 h-4" />}
            size="sm"
            className="shrink-0">
            
            Add
          </Button>
        </div>
      </div>

      {filteredCompanies.length > 0 ?
      viewMode === 'table' ?
      <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-muted-foreground uppercase bg-muted/30 border-b border-border">
                  <tr>
                    <th className="px-5 py-3 font-medium">Company</th>
                    <th className="px-5 py-3 font-medium hidden lg:table-cell w-1/3">
                      Description
                    </th>
                    <th className="px-5 py-3 font-medium hidden sm:table-cell">
                      Location
                    </th>
                    <th className="px-5 py-3 font-medium hidden md:table-cell">
                      Contact
                    </th>
                    <th className="px-5 py-3 font-medium text-center">Apps</th>
                    <th className="px-5 py-3 font-medium text-right w-16"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  <AnimatePresence initial={false}>
                    {filteredCompanies.map((company) =>
                <motion.tr
                  key={company.id}
                  initial={{
                    opacity: 0
                  }}
                  animate={{
                    opacity: 1
                  }}
                  exit={{
                    opacity: 0
                  }}
                  className="hover:bg-muted/20 transition-colors group cursor-pointer"
                  onClick={() => router.push(`/companies/${company.id}`)}>
                  
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-md bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                              {getInitials(company.name)}
                            </div>
                            <div className="font-medium text-foreground truncate">
                              {company.name}
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-3 hidden lg:table-cell text-muted-foreground">
                          <div
                      className="truncate max-w-xs"
                      title={company.description}>
                      
                            {company.description || '-'}
                          </div>
                        </td>

                        <td className="px-5 py-3 hidden sm:table-cell text-muted-foreground truncate">
                          {company.location || '-'}
                        </td>

                        <td className="px-5 py-3 hidden md:table-cell">
                          <div
                      className="flex items-center gap-3"
                      onClick={(e) => e.stopPropagation()}>
                      
                            {company.website ?
                      <a
                        href={company.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-muted-foreground hover:text-primary transition-colors"
                        title="Website">
                        
                                <Globe className="w-4 h-4" />
                              </a> :

                      <span className="w-4 h-4 opacity-20">
                                <Globe className="w-4 h-4" />
                              </span>
                      }
                            {company.hr_email ?
                      <a
                        href={`mailto:${company.hr_email}`}
                        className="text-muted-foreground hover:text-primary transition-colors"
                        title="Email HR">
                        
                                <Mail className="w-4 h-4" />
                              </a> :

                      <span className="w-4 h-4 opacity-20">
                                <Mail className="w-4 h-4" />
                              </span>
                      }
                          </div>
                        </td>

                        <td className="px-5 py-3 text-center">
                          <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full text-xs font-medium bg-muted text-foreground border border-border">
                            {getApplicationCount(company.id)}
                          </span>
                        </td>

                        <td className="px-5 py-3 text-right relative">
                          <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenActionDropdownId(
                          openActionDropdownId === company.id ?
                          null :
                          company.id
                        );
                      }}
                      className="p-1.5 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors focus:outline-none">
                      
                            <MoreVertical className="w-4 h-4" />
                          </button>

                          <AnimatePresence>
                            {openActionDropdownId === company.id &&
                      <motion.div
                        initial={{
                          opacity: 0,
                          scale: 0.95
                        }}
                        animate={{
                          opacity: 1,
                          scale: 1
                        }}
                        exit={{
                          opacity: 0,
                          scale: 0.95
                        }}
                        transition={{
                          duration: 0.1
                        }}
                        className="absolute right-8 top-1/2 -translate-y-1/2 w-36 bg-card border border-border rounded-md shadow-lg z-20 py-1"
                        onClick={(e) => e.stopPropagation()}>
                        
                                <button
                          onClick={() => {
                            router.push(`/companies/${company.id}`);
                            setOpenActionDropdownId(null);
                          }}
                          className="w-full text-left px-3 py-1.5 text-sm text-foreground hover:bg-muted flex items-center gap-2">
                          
                                  <Eye className="w-3.5 h-3.5" /> View Details
                                </button>
                                <button
                          onClick={() => {
                            handleEdit(company);
                            setOpenActionDropdownId(null);
                          }}
                          className="w-full text-left px-3 py-1.5 text-sm text-foreground hover:bg-muted flex items-center gap-2">
                          
                                  <Pencil className="w-3.5 h-3.5" /> Edit
                                </button>
                                <button
                          onClick={() => {
                            handleDeleteRequest(company);
                            setOpenActionDropdownId(null);
                          }}
                          className="w-full text-left px-3 py-1.5 text-sm text-destructive hover:bg-destructive/10 flex items-center gap-2">
                          
                                  <Trash2 className="w-3.5 h-3.5" /> Delete
                                </button>
                              </motion.div>
                      }
                          </AnimatePresence>
                        </td>
                      </motion.tr>
                )}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          </div> :

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            <AnimatePresence>
              {filteredCompanies.map((company, index) =>
          <motion.div
            key={company.id}
            initial={{
              opacity: 0,
              y: 10
            }}
            animate={{
              opacity: 1,
              y: 0
            }}
            exit={{
              opacity: 0,
              scale: 0.95
            }}
            transition={{
              duration: 0.2,
              delay: index * 0.05
            }}
            className="bg-card border border-border rounded-xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col h-full">
            
                  <div className="flex justify-between items-start mb-4">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center text-lg font-bold border border-primary/20">
                      {getInitials(company.name)}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                  onClick={() => router.push(`/companies/${company.id}`)}
                  className="p-1.5 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded transition-colors"
                  title="View Details">
                  
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                  onClick={() => handleEdit(company)}
                  className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-colors"
                  title="Edit">
                  
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                  onClick={() => handleDeleteRequest(company)}
                  className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded transition-colors"
                  title="Delete">
                  
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex-1">
                    <h3 className="font-semibold text-foreground text-lg mb-1 truncate">
                      {company.name}
                    </h3>
                    <p className="text-xs text-muted-foreground mb-3 flex items-center gap-1">
                      <MapPin className="w-3 h-3" />{' '}
                      {company.location || 'No location'}
                    </p>
                    {company.description &&
              <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                        {company.description}
                      </p>
              }
                  </div>

                  <div className="pt-4 border-t border-border mt-auto flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {company.website &&
                <a
                  href={company.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted-foreground hover:text-primary transition-colors">
                  
                          <Globe className="w-4 h-4" />
                        </a>
                }
                      {company.hr_email &&
                <a
                  href={`mailto:${company.hr_email}`}
                  className="text-muted-foreground hover:text-primary transition-colors">
                  
                          <Mail className="w-4 h-4" />
                        </a>
                }
                    </div>
                    <span className="text-xs font-medium bg-muted text-foreground px-2 py-1 rounded-md border border-border">
                      {getApplicationCount(company.id)} Apps
                    </span>
                  </div>
                </motion.div>
          )}
            </AnimatePresence>
          </div> :


      <EmptyState
        icon={Building2}
        title="No companies found"
        description={
        searchQuery ?
        "Try adjusting your search to find what you're looking for." :
        "You haven't added any companies yet. Start building your target list!"
        }
        action={
        !searchQuery ?
        {
          label: 'Add Company',
          onClick: handleAdd
        } :
        undefined
        }
        className="mt-12 bg-card border border-border rounded-xl" />

      }

      {/* Inline Create/Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingCompany ? 'Edit Company' : 'Add Company'}
        description={
        editingCompany ?
        'Update company details and custom fields.' :
        'Add a new company to your target list.'
        }
        size="lg">
        
        <form onSubmit={handleSubmit} className="space-y-6 py-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Company Name *"
              value={formData.name || ''}
              onChange={(e) =>
              setFormData({
                ...formData,
                name: e.target.value
              })
              }
              required />
            
            <Input
              label="Location"
              value={formData.location || ''}
              onChange={(e) =>
              setFormData({
                ...formData,
                location: e.target.value
              })
              } />
            
            <Input
              label="Website"
              type="url"
              value={formData.website || ''}
              onChange={(e) =>
              setFormData({
                ...formData,
                website: e.target.value
              })
              } />
            
            <Input
              label="LinkedIn URL"
              type="url"
              value={formData.linkedin || ''}
              onChange={(e) =>
              setFormData({
                ...formData,
                linkedin: e.target.value
              })
              } />
            
            <Input
              label="HR Email"
              type="email"
              value={formData.hr_email || ''}
              onChange={(e) =>
              setFormData({
                ...formData,
                hr_email: e.target.value
              })
              } />
            
          </div>

          <Textarea
            label="Description"
            value={formData.description || ''}
            onChange={(e) =>
            setFormData({
              ...formData,
              description: e.target.value
            })
            }
            rows={3} />
          
          <Textarea
            label="Private Notes"
            value={formData.notes || ''}
            onChange={(e) =>
            setFormData({
              ...formData,
              notes: e.target.value
            })
            }
            rows={2} />
          

          <div className="pt-4 border-t border-border">
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-medium text-foreground">
                Custom Fields
              </label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddCustomField}
                icon={<Plus className="w-3 h-3" />}>
                
                Add Field
              </Button>
            </div>

            <div className="space-y-3">
              <AnimatePresence>
                {customFields.map((field) =>
                <motion.div
                  key={field.id}
                  initial={{
                    opacity: 0,
                    height: 0
                  }}
                  animate={{
                    opacity: 1,
                    height: 'auto'
                  }}
                  exit={{
                    opacity: 0,
                    height: 0
                  }}
                  className="flex items-start gap-2">
                  
                    <div className="flex-1 grid grid-cols-2 gap-2">
                      <Input
                      placeholder="Field Name (e.g. Industry)"
                      value={field.key}
                      onChange={(e) =>
                      handleUpdateCustomField(
                        field.id,
                        'key',
                        e.target.value
                      )
                      } />
                    
                      <Input
                      placeholder="Value"
                      value={field.value}
                      onChange={(e) =>
                      handleUpdateCustomField(
                        field.id,
                        'value',
                        e.target.value
                      )
                      } />
                    
                    </div>
                    <Button
                    type="button"
                    variant="ghost"
                    className="px-2 text-destructive hover:bg-destructive/10 mt-1"
                    onClick={() => handleRemoveCustomField(field.id)}>
                    
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
              {customFields.length === 0 &&
              <p className="text-xs text-muted-foreground italic">
                  No custom fields added.
                </p>
              }
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-6 border-t border-border">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setIsModalOpen(false)}>
              
              Cancel
            </Button>
            <Button type="submit">
              {editingCompany ? 'Save Changes' : 'Add Company'}
            </Button>
          </div>
        </form>
      </Modal>

      <DeleteConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setCompanyToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        title="Delete Company"
        description={`Are you sure you want to delete ${companyToDelete?.name}? This will remove all associated contacts and notes. Linked applications will remain but lose their company association.`} />
      
    </DashboardLayout>);

}