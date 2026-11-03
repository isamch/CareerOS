"use client";
import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { EmptyState } from '@/components/ui/EmptyState';
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal';
import { Checkbox } from '@/components/ui/Checkbox';
import { BulkActionBar } from '@/components/ui/BulkActionBar';
import { Pagination } from '@/components/ui/Pagination';
import { FloatingMenu } from '@/components/ui/FloatingMenu';
import { TableSkeleton, CardsSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { Company, CustomField } from '@/lib/types';
import {
  bulkDelete,
  bulkUpdate,
  createCompany,
  deleteCompany,
  listApplications,
  listCompanies,
  listCustomFields,
  saveCustomFields,
  updateCompany
} from '@/lib/data';
import { useAsyncData } from '@/lib/hooks/useAsyncData';
import { useSelection } from '@/lib/hooks/useSelection';
import { generateId, getInitials } from '@/lib/utils';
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
  Linkedin,
  MapPin,
  Eye,
  Briefcase
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const PAGE_SIZE = 10;

function CompaniesPageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const pageParam = searchParams.get('page');
  const parsedPage = pageParam ? Number.parseInt(pageParam, 10) : 1;
  const requestedPage = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const toast = useToast();
  const { data: companiesData, setData: setCompanies, loading: companiesLoading } = useAsyncData(
    () => listCompanies(),
    []
  );
  const { data: applicationsData } = useAsyncData(() => listApplications(), []);
  const companies = companiesData ?? [];
  const applications = applicationsData ?? [];
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | undefined>(
    undefined
  );
  const [openActionDropdownId, setOpenActionDropdownId] = useState<
    string | null>(
      null);
  const actionMenuTriggerRef = useRef<HTMLElement | null>(null);
  const listScrollRef = useRef<HTMLDivElement>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [companyToDelete, setCompanyToDelete] = useState<Company | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const selection = useSelection();
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [bulkEditOpen, setBulkEditOpen] = useState(false);
  const [bulkIndustry, setBulkIndustry] = useState('');
  const [bulkLocation, setBulkLocation] = useState('');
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

  const totalPages = Math.max(1, Math.ceil(filteredCompanies.length / PAGE_SIZE));
  const currentPage = Math.min(requestedPage, totalPages);
  const pagedCompanies = useMemo(
    () => filteredCompanies.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [filteredCompanies, currentPage]
  );
  const pagedIds = useMemo(() => pagedCompanies.map((company) => company.id), [pagedCompanies]);
  const actionMenuCompany = openActionDropdownId
    ? companies.find((company) => company.id === openActionDropdownId)
    : undefined;

  useEffect(() => {
    listScrollRef.current?.scrollTo({ top: 0 });
  }, [currentPage, viewMode]);

  const goToPage = (nextPage: number) => {
    const safePage = Math.min(Math.max(1, nextPage), totalPages);
    if (safePage === currentPage) return;
    const params = new URLSearchParams(searchParams.toString());
    if (safePage === 1) {
      params.delete('page');
    } else {
      params.set('page', String(safePage));
    }
    const query = params.toString();
    setOpenActionDropdownId(null);
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if (!searchParams.has('page')) return;
    const params = new URLSearchParams(searchParams.toString());
    params.delete('page');
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  useEffect(() => {
    if (companiesLoading || requestedPage <= totalPages) return;
    const params = new URLSearchParams(searchParams.toString());
    if (totalPages === 1) {
      params.delete('page');
    } else {
      params.set('page', String(totalPages));
    }
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [companiesLoading, requestedPage, totalPages, pathname, router, searchParams]);

  const handleAdd = () => {
    setOpenActionDropdownId(null);
    setEditingCompany(undefined);
    setFormData({});
    setCustomFields([]);
    setIsModalOpen(true);
  };
  const handleEdit = async (company: Company) => {
    setOpenActionDropdownId(null);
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
    setCustomFields([]);
    setIsModalOpen(true);
    try {
      const fields = await listCustomFields('company', company.id);
      setCustomFields(fields);
    } catch (error) {
      console.error('Could not load the custom fields', error);
    }
  };
  const handleDeleteRequest = (company: Company) => {
    setOpenActionDropdownId(null);
    setCompanyToDelete(company);
    setIsDeleteModalOpen(true);
  };
  const handleConfirmDelete = async () => {
    if (!companyToDelete || isDeleting) return;
    setIsDeleting(true);
    try {
      await deleteCompany(companyToDelete.id);
      setCompanies((prev) => (prev ?? []).filter((c) => c.id !== companyToDelete.id));
      setCompanyToDelete(null);
      setIsDeleteModalOpen(false);
      toast.success('Company deleted.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete the company');
    } finally {
      setIsDeleting(false);
    }
  };
  const handleBulkDelete = async () => {
    if (bulkBusy) return;
    setBulkBusy(true);
    const ids = selection.selectedList;
    try {
      await bulkDelete('companies', ids);
      setCompanies((prev) => (prev ?? []).filter((company) => !ids.includes(company.id)));
      selection.clear();
      setBulkDeleteOpen(false);
      toast.success(`Deleted ${ids.length} company(ies).`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete the selected companies');
    } finally {
      setBulkBusy(false);
    }
  };
  const handleBulkEdit = async () => {
    if (bulkBusy) return;
    const patch: { industry?: string; location?: string } = {};
    if (bulkIndustry.trim()) patch.industry = bulkIndustry.trim();
    if (bulkLocation.trim()) patch.location = bulkLocation.trim();
    if (Object.keys(patch).length === 0) {
      toast.error('Enter at least one field to update.');
      return;
    }
    setBulkBusy(true);
    const ids = selection.selectedList;
    try {
      await bulkUpdate('companies', ids, patch);
      setCompanies((prev) =>
        (prev ?? []).map((company) => (ids.includes(company.id) ? { ...company, ...patch } : company))
      );
      selection.clear();
      setBulkEditOpen(false);
      setBulkIndustry('');
      setBulkLocation('');
      toast.success(`Updated ${ids.length} company(ies).`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update the selected companies');
    } finally {
      setBulkBusy(false);
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!formData.name) {
      toast.error('Please enter a company name.');
      return;
    }
    setIsSubmitting(true);
    try {
      const payload = {
        name: formData.name,
        description: formData.description ?? null,
        location: formData.location ?? null,
        website: formData.website ?? null,
        hr_email: formData.hr_email ?? null,
        linkedin: formData.linkedin ?? null,
        notes: formData.notes ?? null
      };

      if (editingCompany) {
        const updated = await updateCompany(editingCompany.id, payload);
        await saveCustomFields('company', editingCompany.id, customFields);
        setCompanies((prev) =>
          (prev ?? []).map((c) =>
            c.id === editingCompany.id ? { ...updated, custom_fields: customFields } : c
          )
        );
      } else {
        const newCompany = await createCompany(payload);
        if (customFields.length > 0) {
          await saveCustomFields('company', newCompany.id, customFields);
        }
        setCompanies((prev) => [{ ...newCompany, custom_fields: customFields }, ...(prev ?? [])]);
      }
      setIsModalOpen(false);
      toast.success(editingCompany ? 'Company updated.' : 'Company added.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save the company');
    } finally {
      setIsSubmitting(false);
    }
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
    val: string) => {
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
    return applications.filter((app) => app.company_id === companyId).length;
  };

  // Company-specific Analytics Data
  const companiesWithApps = companies.filter((c) => getApplicationCount(c.id) > 0).length;
  const companiesToApply = companies.length - companiesWithApps;
  const uniqueLocations = new Set(companies.map(c => c.location).filter(Boolean)).size;

  const companyStats = [
    {
      title: "Target Companies",
      value: companies.length,
      icon: Building2,
      color: "text-blue-500",
      bgColor: "bg-blue-500/10",
      borderColor: "border-blue-500/20"
    },
    {
      title: "Active Pipeline",
      value: companiesWithApps,
      icon: Briefcase,
      color: "text-emerald-500",
      bgColor: "bg-emerald-500/10",
      borderColor: "border-emerald-500/20"
    },
    {
      title: "To Apply",
      value: companiesToApply,
      icon: Mail,
      color: "text-amber-500",
      bgColor: "bg-amber-500/10",
      borderColor: "border-amber-500/20"
    },
    {
      title: "Targeted Hubs",
      value: uniqueLocations,
      icon: MapPin,
      color: "text-purple-500",
      bgColor: "bg-purple-500/10",
      borderColor: "border-purple-500/20"
    }
  ];

  return (
    <DashboardLayout
      fillHeight
      title="Companies"
      subtitle="Manage your target companies and contacts">
      <div className="flex min-h-0 flex-1 flex-col gap-5">
        <div className="shrink-0 space-y-5">
      {/* Companies Analytics Banner */}
      <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
        <h3 className="text-base font-bold text-foreground mb-4 flex items-center gap-2">
          <Building2 className="w-4 h-4 text-primary" /> Companies Overview
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {companyStats.map((stat, i) => (
            <div key={i} className={`flex items-center gap-3 p-3 rounded-xl border ${stat.borderColor} bg-background/50 hover:bg-muted/50 transition-colors`}>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${stat.bgColor} ${stat.color}`}>
                <stat.icon className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-extrabold text-foreground leading-none mb-1">{stat.value}</span>
                <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">{stat.title}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div className="flex items-center gap-2.5">
          <Checkbox
            size="sm"
            checked={selection.allSelected(pagedIds)}
            indeterminate={selection.someSelected(pagedIds)}
            onChange={() => selection.toggleAll(pagedIds)}
            label="Select all companies on this page"
          />
          <h2 className="text-lg font-bold text-foreground">Directory</h2>
          <span className="bg-muted text-muted-foreground text-xs font-bold px-2 py-0.5 rounded-full">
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
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full h-10 pl-9 pr-4 rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary transition-all" />

          </div>

          <div className="flex items-center bg-background border border-input rounded-md h-10 p-1 shadow-sm shrink-0">
            <button
              onClick={() => { setViewMode('table'); setOpenActionDropdownId(null); }}
              className={`w-8 h-8 rounded flex items-center justify-center transition-all ${viewMode === 'table' ? 'bg-muted text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'}`}>

              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => { setViewMode('grid'); setOpenActionDropdownId(null); }}
              className={`w-8 h-8 rounded flex items-center justify-center transition-all ${viewMode === 'grid' ? 'bg-muted text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'}`}>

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
        </div>

      <div className="flex min-h-0 flex-1 flex-col">
      {companiesLoading ? (
        viewMode === 'table' ? <TableSkeleton rows={6} columns={4} /> : <CardsSkeleton count={6} />
      ) : filteredCompanies.length > 0 ?
        viewMode === 'table' ?
          <div className="bg-card border border-border rounded-xl shadow-sm flex min-h-0 flex-1 flex-col overflow-hidden">
            <div ref={listScrollRef} className="min-h-0 flex-1 overflow-auto">
              <table className="w-full min-w-[720px] text-sm text-left">
                <thead className="sticky top-0 z-20 text-xs text-muted-foreground uppercase bg-muted border-b border-border shadow-sm">
                  <tr>
                    <th className="px-4 py-3 w-10">
                      <Checkbox
                        size="sm"
                        checked={selection.allSelected(pagedIds)}
                        indeterminate={selection.someSelected(pagedIds)}
                        onChange={() => selection.toggleAll(pagedIds)}
                        label="Select all companies on this page"
                      />
                    </th>
                    <th className="px-4 py-3 font-bold">Company</th>
                    <th className="px-4 py-3 font-bold hidden lg:table-cell w-1/3">
                      Description
                    </th>
                    <th className="px-4 py-3 font-bold hidden sm:table-cell">
                      Location
                    </th>
                    <th className="px-4 py-3 font-bold hidden md:table-cell">
                      Contact
                    </th>
                    <th className="px-4 py-3 font-bold text-center">Apps</th>
                    <th className="px-4 py-3 font-bold text-right w-12"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  <AnimatePresence initial={false}>
                    {pagedCompanies.map((company) =>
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
                        className="hover:bg-muted/50 transition-colors group cursor-pointer"
                        onClick={() => router.push(`/companies/${company.id}`)}>

                        <td className="px-4 py-3 w-10">
                          <Checkbox
                            size="sm"
                            checked={selection.isSelected(company.id)}
                            onChange={() => selection.toggle(company.id)}
                            label={`Select ${company.name}`}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                              {getInitials(company.name)}
                            </div>
                            <div className="font-bold text-foreground truncate text-sm">
                              {company.name}
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3 hidden lg:table-cell text-muted-foreground text-sm">
                          <div
                            className="truncate max-w-xs"
                            title={company.description}>

                            {company.description || '-'}
                          </div>
                        </td>

                        <td className="px-4 py-3 hidden sm:table-cell text-muted-foreground truncate text-sm">
                          {company.location || '-'}
                        </td>

                        <td className="px-4 py-3 hidden md:table-cell">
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

                              <span className="w-4 h-4 opacity-30 cursor-not-allowed">
                                <Globe className="w-4 h-4 text-muted-foreground" />
                              </span>
                            }
                            {company.linkedin ?
                              <a
                                href={company.linkedin}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-muted-foreground hover:text-primary transition-colors"
                                title="LinkedIn">

                                <Linkedin className="w-4 h-4" />
                              </a> :

                              <span className="w-4 h-4 opacity-30 cursor-not-allowed">
                                <Linkedin className="w-4 h-4 text-muted-foreground" />
                              </span>
                            }
                          </div>
                        </td>

                        <td className="px-4 py-3 text-center">
                          <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-full text-xs font-medium bg-muted text-foreground border border-border">
                            {getApplicationCount(company.id)}
                          </span>
                        </td>

                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              const willOpen = openActionDropdownId !== company.id;
                              actionMenuTriggerRef.current = willOpen ? e.currentTarget : null;
                              setOpenActionDropdownId(willOpen ? company.id : null);
                            }}
                            className="p-1.5 rounded-md text-muted-foreground hover:bg-primary/10 hover:text-foreground transition-colors focus:outline-none">

                            <MoreVertical className="w-4 h-4" />
                          </button>
                        </td>
                      </motion.tr>
                    )}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
            <Pagination
              page={currentPage}
              totalPages={totalPages}
              totalItems={filteredCompanies.length}
              pageSize={PAGE_SIZE}
              onPageChange={goToPage}
            />
          </div> :

          <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            <div ref={listScrollRef} className="min-h-0 flex-1 overflow-y-auto p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            <AnimatePresence>
              {pagedCompanies.map((company, index) =>
                <motion.div
                  key={company.id}
                  initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.3, delay: index * 0.05 }}
                  className="group relative bg-card border border-border rounded-xl p-4 shadow-sm hover:shadow-md hover:-translate-y-0.5 hover:border-primary/30 transition-all duration-300 flex flex-col h-full overflow-hidden">

                  {/* Soft decorative background glow */}
                  <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-primary/5 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>

                  <div className="flex justify-between items-start mb-3 relative z-10">
                    <div className="flex items-center gap-2">
                      <Checkbox
                        size="sm"
                        checked={selection.isSelected(company.id)}
                        onChange={() => selection.toggle(company.id)}
                        label={`Select ${company.name}`}
                      />
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 text-primary flex items-center justify-center text-base font-bold border border-primary/20 shadow-inner group-hover:scale-105 transition-transform duration-300">
                        {getInitials(company.name)}
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 opacity-60 group-hover:opacity-100 transition-opacity">
                      <button onClick={(e) => { e.stopPropagation(); router.push(`/companies/${company.id}`); }} className="p-1.5 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-md transition-colors" title="View Details">
                        <Eye className="w-4 h-4" />
                      </button>
                      <button onClick={(e) => { e.stopPropagation(); handleEdit(company); }} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted/80 rounded-md transition-colors" title="Edit">
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button onClick={(e) => { e.stopPropagation(); handleDeleteRequest(company); }} className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/15 rounded-md transition-colors" title="Delete">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 relative z-10 cursor-pointer" onClick={() => router.push(`/companies/${company.id}`)}>
                    <h3 className="font-bold text-foreground text-sm mb-1 truncate group-hover:text-primary transition-colors">
                      {company.name}
                    </h3>
                    <p className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {company.location || 'Location unspecified'}
                    </p>
                    {company.description ?
                      <p className="text-xs text-foreground/70 leading-relaxed line-clamp-2 mb-3">
                        {company.description}
                      </p> :
                      <p className="text-xs italic text-muted-foreground/50 line-clamp-2 mb-3">
                        No description provided.
                      </p>
                    }
                  </div>

                  <div className="pt-3 border-t border-border/50 mt-2 flex items-center justify-between relative z-10">
                    <div className="flex items-center gap-1">
                      {company.website ?
                        <a href={company.website} target="_blank" rel="noopener noreferrer" className="p-1.5 -ml-1.5 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-md transition-all flex items-center gap-1 text-xs font-medium" title="Website" onClick={(e) => e.stopPropagation()}>
                          <Globe className="w-4 h-4" />
                        </a>
                        : <span title="No Website" className="p-1.5 -ml-1.5 cursor-not-allowed"><Globe className="w-4 h-4 text-muted-foreground opacity-30" /></span>
                      }

                      {company.linkedin ?
                        <a href={company.linkedin} target="_blank" rel="noopener noreferrer" className="p-1.5 text-muted-foreground hover:text-[#0A66C2] hover:bg-[#0A66C2]/20 rounded-md transition-all flex items-center gap-1 text-xs font-medium" title="LinkedIn" onClick={(e) => e.stopPropagation()}>
                          <Linkedin className="w-4 h-4" />
                        </a>
                        : <span title="No LinkedIn" className="p-1.5 cursor-not-allowed"><Linkedin className="w-4 h-4 text-muted-foreground opacity-30" /></span>
                      }
                    </div>

                    <div className="bg-primary/10 text-primary px-2.5 py-1 rounded-full text-xs font-bold border border-primary/20 shadow-sm flex items-center gap-1.5 shrink-0">
                      <Briefcase className="w-3.5 h-3.5" />
                      {getApplicationCount(company.id)} Apps
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            </div>
            </div>
            <Pagination
              page={currentPage}
              totalPages={totalPages}
              totalItems={filteredCompanies.length}
              pageSize={PAGE_SIZE}
              onPageChange={goToPage}
            />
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
          className="h-full bg-card border border-border rounded-xl" />

      }
      </div>
      </div>

      <FloatingMenu
        open={Boolean(actionMenuCompany)}
        onClose={() => setOpenActionDropdownId(null)}
        triggerRef={actionMenuTriggerRef}
        width={160}
        align="right">
        {actionMenuCompany && (
          <>
            <button
              onClick={() => {
                router.push(`/companies/${actionMenuCompany.id}`);
                setOpenActionDropdownId(null);
              }}
              className="w-full text-left px-4 py-2.5 text-sm text-foreground hover:bg-primary/10 flex items-center gap-2.5">
              <Eye className="w-4 h-4" /> View Details
            </button>
            <button
              onClick={() => handleEdit(actionMenuCompany)}
              className="w-full text-left px-4 py-2.5 text-sm text-foreground hover:bg-primary/10 flex items-center gap-2.5">
              <Pencil className="w-4 h-4" /> Edit
            </button>
            <button
              onClick={() => handleDeleteRequest(actionMenuCompany)}
              className="w-full text-left px-4 py-2.5 text-sm text-destructive hover:bg-destructive/15 flex items-center gap-2.5">
              <Trash2 className="w-4 h-4" /> Delete
            </button>
          </>
        )}
      </FloatingMenu>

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
              placeholder="e.g. Google"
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
              placeholder="e.g. San Francisco, CA"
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
              placeholder="https://example.com"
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
              placeholder="https://linkedin.com/company/..."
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
              placeholder="hr@company.com"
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
            placeholder="Brief description about the company..."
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
            placeholder="Any private notes about this company..."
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
              <label className="block text-sm font-medium leading-5 text-foreground">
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
                    className="flex items-center gap-2">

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
                      className="px-2 text-destructive hover:bg-destructive/15 mt-1"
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
              onClick={() => setIsModalOpen(false)}
              disabled={isSubmitting}>

              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting} disabled={isSubmitting}>
              {isSubmitting ? 'Saving…' : editingCompany ? 'Save Changes' : 'Add Company'}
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
        loading={isDeleting}
        title="Delete Company"
        description={`Are you sure you want to delete ${companyToDelete?.name}? This will remove all associated contacts and notes. Linked applications will remain but lose their company association.`} />

      <BulkActionBar count={selection.count} onClear={selection.clear}>
        <Button
          variant="ghost"
          size="sm"
          className="shrink-0"
          disabled={bulkBusy}
          onClick={() => setBulkEditOpen(true)}
          icon={<Pencil className="w-4 h-4" />}>
          Bulk Edit
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="shrink-0 text-destructive hover:bg-destructive/15"
          disabled={bulkBusy}
          onClick={() => setBulkDeleteOpen(true)}
          icon={<Trash2 className="w-4 h-4" />}>
          Delete
        </Button>
      </BulkActionBar>

      <DeleteConfirmModal
        isOpen={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={handleBulkDelete}
        loading={bulkBusy}
        title={`Delete ${selection.count} company(ies)`}
        description="Are you sure you want to delete the selected companies? This will remove their contacts and notes. Linked applications will remain but lose their company association." />

      <Modal
        isOpen={bulkEditOpen}
        onClose={() => {
          if (bulkBusy) return;
          setBulkEditOpen(false);
        }}
        title={`Edit ${selection.count} company(ies)`}
        description="Only the fields you fill in will be applied to the selected companies.">
        <div className="space-y-4 py-4">
          <Input
            label="Industry"
            placeholder="e.g. Fintech"
            value={bulkIndustry}
            onChange={(event) => setBulkIndustry(event.target.value)}
          />
          <Input
            label="Location"
            placeholder="e.g. Casablanca, Morocco"
            value={bulkLocation}
            onChange={(event) => setBulkLocation(event.target.value)}
          />
          <div className="flex justify-end gap-3 pt-4 border-t border-border">
            <Button
              variant="ghost"
              onClick={() => setBulkEditOpen(false)}
              disabled={bulkBusy}>
              Cancel
            </Button>
            <Button onClick={handleBulkEdit} loading={bulkBusy} disabled={bulkBusy}>
              Apply to {selection.count}
            </Button>
          </div>
        </div>
      </Modal>

    </DashboardLayout>);

}

export default function CompaniesPage() {
  return (
    <Suspense fallback={null}>
      <CompaniesPageContent />
    </Suspense>
  );
}
