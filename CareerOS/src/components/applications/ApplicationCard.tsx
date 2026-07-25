import React, { useState } from 'react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Application } from '@/lib/types';
import { StatusBadge } from './StatusBadge';
import { formatRelativeDate, getInitials } from '@/lib/utils';
import {
  Building2,
  Calendar,
  DollarSign,
  ExternalLink,
  MoreVertical,
  Pencil,
  Trash2 } from
'lucide-react';
interface ApplicationCardProps {
  application: Application;
  onEdit: (app: Application) => void;
  onDelete: (id: string) => void;
}
export function ApplicationCard({
  application,
  onEdit,
  onDelete
}: ApplicationCardProps) {
  const [showMenu, setShowMenu] = useState(false);
  return (
    <Card
      hover
      className="relative overflow-hidden group transition-all duration-200">
      
      <div className="p-5 flex flex-col h-full">
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold text-lg shrink-0">
              {application.company ?
              getInitials(application.company.name) :

              <Building2 className="w-5 h-5" />
              }
            </div>
            <div>
              <h3 className="font-semibold text-foreground leading-tight">
                {application.position}
              </h3>
              <p className="text-sm text-muted-foreground">
                {application.company?.name || 'Unknown Company'}
              </p>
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
                    onEdit(application);
                    setShowMenu(false);
                  }}
                  className="w-full text-left px-4 py-2 text-sm text-foreground hover:bg-primary/10 flex items-center gap-2">
                  
                    <Pencil className="w-4 h-4" /> Edit
                  </button>
                  <button
                  onClick={() => {
                    onDelete(application.id);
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

        <div className="mb-4">
          <StatusBadge status={application.status} />
        </div>

        <div className="mt-auto space-y-2 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 shrink-0" />
            <span>Applied {formatRelativeDate(application.applied_at)}</span>
          </div>

          {application.salary_range &&
          <div className="flex items-center gap-2">
              <DollarSign className="w-4 h-4 shrink-0" />
              <span>{application.salary_range}</span>
            </div>
          }

          {application.source &&
          <div className="flex items-center gap-2">
              <ExternalLink className="w-4 h-4 shrink-0" />
              <span>Via {application.source}</span>
            </div>
          }
        </div>
      </div>
    </Card>);

}