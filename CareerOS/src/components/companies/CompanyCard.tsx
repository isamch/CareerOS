import React, { useState } from 'react';
import { Card } from '../ui/Card';
import { Company } from '@/lib/types';
import { getInitials } from '@/lib/utils';
import {
  Building2,
  Globe,
  Mail,
  MapPin,
  MoreVertical,
  Pencil,
  Trash2,
  Linkedin } from
'lucide-react';
interface CompanyCardProps {
  company: Company;
  onEdit: (company: Company) => void;
  onDelete: (id: string) => void;
}
export function CompanyCard({ company, onEdit, onDelete }: CompanyCardProps) {
  const [showMenu, setShowMenu] = useState(false);
  return (
    <Card
      hover
      className="relative overflow-hidden group transition-all duration-200">
      
      <div className="p-5 flex flex-col h-full">
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-xl shrink-0">
              {getInitials(company.name)}
            </div>
            <div>
              <h3 className="font-semibold text-foreground text-lg leading-tight">
                {company.name}
              </h3>
              {company.location &&
              <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{company.location}</span>
                </div>
              }
            </div>
          </div>
          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="p-1.5 rounded-md text-muted-foreground hover:bg-primary/10 hover:text-foreground transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100">
              
              <MoreVertical className="w-4 h-4" />
            </button>

            {showMenu &&
            <>
                <div
                className="fixed inset-0 z-10"
                onClick={() => setShowMenu(false)} />
              
                <div className="absolute right-0 mt-1 w-36 bg-card border border-border rounded-md shadow-lg z-20 overflow-hidden animate-fadeIn">
                  <button
                  onClick={() => {
                    onEdit(company);
                    setShowMenu(false);
                  }}
                  className="w-full text-left px-4 py-2 text-sm text-foreground hover:bg-primary/10 flex items-center gap-2">
                  
                    <Pencil className="w-4 h-4" /> Edit
                  </button>
                  <button
                  onClick={() => {
                    onDelete(company.id);
                    setShowMenu(false);
                  }}
                  className="w-full text-left px-4 py-2 text-sm text-destructive hover:bg-destructive/15 flex items-center gap-2">
                  
                    <Trash2 className="w-4 h-4" /> Delete
                  </button>
                </div>
              </>
            }
          </div>
        </div>

        <div className="mt-auto space-y-2.5 text-sm text-muted-foreground border-t border-border/50 pt-4">
          {company.website &&
          <a
            href={company.website}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 hover:text-primary transition-colors w-fit">
            
              <Globe className="w-4 h-4 shrink-0" />
              <span className="truncate">
                {company.website.replace(/^https?:\/\//, '')}
              </span>
            </a>
          }

          {company.hr_email &&
          <a
            href={`mailto:${company.hr_email}`}
            className="flex items-center gap-2 hover:text-primary transition-colors w-fit">
            
              <Mail className="w-4 h-4 shrink-0" />
              <span className="truncate">{company.hr_email}</span>
            </a>
          }

          {company.linkedin &&
          <a
            href={company.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 hover:text-primary transition-colors w-fit">
            
              <Linkedin className="w-4 h-4 shrink-0" />
              <span className="truncate">LinkedIn Profile</span>
            </a>
          }

          {!company.website && !company.hr_email && !company.linkedin &&
          <div className="text-muted-foreground/50 italic">
              No contact details added
            </div>
          }
        </div>
      </div>
    </Card>);

}