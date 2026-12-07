import React, { useMemo, useState } from 'react';
import {
  Building2,
  Edit3,
  Mail,
  Phone,
  Plus,
  Search,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { BRAND } from '../../config/brand';
import { formatShortId } from '../../i18n';
import { PendingUserRecord } from '../../services/backendApi';
import { PropertyManagerRecord } from '../../mock/types';
import { PropertyManagerFormInput, useJasujaStore } from '../../state/JasujaStore';
import { getPortfolio, saveManager } from '../../services/backendApi';
import { Button } from '../primitives/Button';
import { Card } from '../primitives/Card';
import { InlineFeedback } from '../primitives/InlineFeedback';
import { Input } from '../primitives/Input';

export interface PropertyManagersPageProps {
  onOpenProperty: (propertyId: string) => void;
  onToast: (title: string, detail?: string, tone?: 'info' | 'success' | 'warning' | 'error') => void;
}

const EMPTY_MANAGER_FORM: PropertyManagerFormInput = {
  name: '',
  email: '',
  contactNumber: '',
  assignedPropertyIds: [],
};

export function PropertyManagersPage({ onOpenProperty, onToast }: PropertyManagersPageProps) {
  const {
    propertyManagers,
    properties,
    pendingUsers,
    getAssignedPropertyIdsForManager,
    getAssignedManagerForProperty,
    hydratePortfolio,
  } = useJasujaStore();

  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingManager, setEditingManager] = useState<PropertyManagerRecord | null>(null);
  const [form, setForm] = useState<PropertyManagerFormInput>(EMPTY_MANAGER_FORM);
  const [temporaryPassword, setTemporaryPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: 'info' | 'success' | 'error';
    message: string;
  } | null>(null);

  const filteredManagers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return propertyManagers;
    return propertyManagers.filter((m) => {
      const assignedNames = getAssignedPropertyIdsForManager(m.id)
        .map((pid) => properties.find((p) => p.id === pid)?.name ?? '')
        .join(' ')
        .toLowerCase();
      return (
        m.id.toLowerCase().includes(q) ||
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.contactNumber.toLowerCase().includes(q) ||
        assignedNames.includes(q)
      );
    });
  }, [propertyManagers, search, getAssignedPropertyIdsForManager, properties]);

  const openAdd = () => {
    setEditingManager(null);
    setForm(EMPTY_MANAGER_FORM);
    setTemporaryPassword('');
    setFormError(null);
    setFormOpen(true);
  };

  const openAddForPendingUser = (pending: PendingUserRecord) => {
    setEditingManager(null);
    setForm({
      name: pending.name,
      email: pending.email,
      contactNumber: '',
      assignedPropertyIds: [],
    });
    setTemporaryPassword('');
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (mgr: PropertyManagerRecord) => {
    setEditingManager(mgr);
    setForm({
      name: mgr.name,
      email: mgr.email,
      contactNumber: mgr.contactNumber,
      assignedPropertyIds: getAssignedPropertyIdsForManager(mgr.id),
    });
    setTemporaryPassword('');
    setFormError(null);
    setFormOpen(true);
  };

  const togglePropertySelection = (propertyId: string) => {
    setForm((prev) => {
      const exists = prev.assignedPropertyIds.includes(propertyId);
      return {
        ...prev,
        assignedPropertyIds: exists
          ? prev.assignedPropertyIds.filter((id) => id !== propertyId)
          : [...prev.assignedPropertyIds, propertyId],
      };
    });
  };

  const visiblePendingUsers = useMemo(
    () => pendingUsers.filter((u) => u.email.trim().toLowerCase() !== BRAND.superAdminEmail),
    [pendingUsers]
  );

  const isExistingRegisteredEmail = useMemo(() => {
    const normalized = form.email.trim().toLowerCase();
    return Boolean(normalized) && visiblePendingUsers.some((u) => u.email.toLowerCase() === normalized);
  }, [form.email, visiblePendingUsers]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (form.email.trim().toLowerCase() === BRAND.superAdminEmail) {
      setFormError('The Builder — Super Admin account cannot be reassigned as a Property Manager.');
      return;
    }
    setSubmitting(true);
    setFeedback({
      tone: 'info',
      message: editingManager ? `Saving changes to ${form.name.trim()}…` : `Adding property manager ${form.name.trim()}…`,
    });
    try {
      await saveManager({
        name: form.name.trim(),
        email: form.email.trim(),
        contactNumber: form.contactNumber.trim(),
        propertyIds: form.assignedPropertyIds,
        ...(temporaryPassword.trim() ? { password: temporaryPassword.trim() } : {}),
      });
      hydratePortfolio(await getPortfolio());
      setFeedback({
        tone: 'success',
        message: editingManager
          ? `Saved changes for ${form.name.trim()}.`
          : `Added property manager ${form.name.trim()}.`,
      });
      onToast(
        editingManager ? 'Property manager updated' : 'Property manager added',
        `${form.name} now manages ${form.assignedPropertyIds.length} ${form.assignedPropertyIds.length === 1 ? 'property' : 'properties'}.`,
        'success'
      );
      setFormOpen(false);
      setEditingManager(null);
      setTemporaryPassword('');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to save property manager';
      setFormError(msg);
      setFeedback({ tone: 'error', message: `Save failed: ${msg}` });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F172A]">
            Property Managers
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            Add Property Managers under {BRAND.name} and assign one or multiple properties. Changes
            reflect immediately when switching to a Property Manager view.
          </p>
        </div>
        <Button variant="primary" leftIcon={<Plus className="w-4 h-4" />} onClick={openAdd}>
          Add Property Manager
        </Button>
      </div>

      {feedback && (
        <InlineFeedback
          tone={feedback.tone}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {/* Add / Edit Property Manager Form */}
      {formOpen && (
        <Card padding="lg" className="border-[#A7F3D0]">
          <div className="flex items-start justify-between gap-4 pb-4 mb-5 border-b border-[#E2E8F0]">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                {editingManager
                  ? `Edit Property Manager · ${formatShortId('MGR', editingManager.id)}`
                  : 'Add New Property Manager'}
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Assign or unassign any combination of registered {BRAND.name} properties.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="Close property manager form"
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F1F5F3] hover:text-[#0F172A] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {!editingManager && visiblePendingUsers.length > 0 && (
              <div className="rounded-[12px] bg-[#ECFDF5]/60 border border-[#A7F3D0] p-3.5 space-y-2">
                <p className="text-xs font-semibold text-[#065F46]">
                  Link a Registered Account (optional)
                </p>
                <div className="flex flex-wrap gap-2">
                  {visiblePendingUsers.map((pending) => {
                    const selected = form.email.trim().toLowerCase() === pending.email.toLowerCase();
                    return (
                      <button
                        key={pending.userId}
                        type="button"
                        onClick={() => {
                          setForm((prev) => ({
                            ...prev,
                            name: pending.name,
                            email: pending.email,
                          }));
                          setTemporaryPassword('');
                        }}
                        className={`rounded-[10px] border px-3 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#047857] border-[#047857] text-white'
                            : 'bg-white border-[#CBD5E1] text-[#0F172A] hover:border-[#047857]'
                        }`}
                      >
                        <span className="font-semibold">{pending.name}</span>
                        <span className={`ml-1.5 ${selected ? 'text-white/90' : 'text-[#64748B]'}`}>
                          ({pending.email})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input
                label="Manager Name *"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Amitabh Joshi"
                required
              />
              <Input
                label="Email Address *"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="manager@jasujagroup.example"
                required
                disabled={Boolean(editingManager)}
              />
              <Input
                label="Contact Number *"
                type="tel"
                value={form.contactNumber}
                onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
                placeholder="+91 98220 XXXXX"
                required
              />
            </div>

            {!editingManager && (
              <div className="max-w-md space-y-1">
                <Input
                  label={
                    isExistingRegisteredEmail
                      ? 'Temporary Password (Optional — account already registered)'
                      : 'Temporary Password * (min 8 chars)'
                  }
                  type="password"
                  value={temporaryPassword}
                  onChange={(e) => setTemporaryPassword(e.target.value)}
                  minLength={8}
                  required={!isExistingRegisteredEmail}
                  placeholder={
                    isExistingRegisteredEmail
                      ? 'Leave blank to link existing account'
                      : 'Set initial password for manager login'
                  }
                />
                <p className="text-[11px] text-[#64748B]">
                  {isExistingRegisteredEmail
                    ? 'This email already has a registered account; leave password blank to link it directly.'
                    : 'Creates the manager login account immediately so they can sign in without registering separately.'}
                </p>
              </div>
            )}

            {/* Multi-Property Assignment Selector */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-sm font-medium text-[#0F172A]">
                  Assigned Properties ({form.assignedPropertyIds.length} selected)
                </label>
                {form.assignedPropertyIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, assignedPropertyIds: [] }))}
                    className="text-xs font-medium text-[#64748B] hover:text-[#B91C1C] cursor-pointer"
                  >
                    Clear all assignments
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {properties.map((prop) => {
                  const checked = form.assignedPropertyIds.includes(prop.id);
                  const currentOwner = getAssignedManagerForProperty(prop.id);
                  const ownedByOther =
                    currentOwner && currentOwner.id !== editingManager?.id;

                  return (
                    <label
                      key={prop.id}
                      className={`rounded-[12px] border p-3.5 flex items-start gap-3 cursor-pointer transition-colors ${
                        checked
                          ? 'bg-[#ECFDF5]/60 border-[#047857]'
                          : 'bg-[#F8FAFC] border-[#E2E8F0] hover:border-[#94A3B8]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => togglePropertySelection(prop.id)}
                        className="mt-0.5 w-4 h-4 accent-[#047857]"
                      />
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-[#0F172A]">
                          {prop.name}
                        </span>
                        <span className="block text-xs text-[#64748B] font-mono-num">
                          {formatShortId('PROP', prop.id)} · {prop.type}
                        </span>
                        {ownedByOther && !checked && (
                          <span className="block text-[11px] text-[#B45309] mt-1">
                            Currently assigned to {currentOwner.name}
                          </span>
                        )}
                        {ownedByOther && checked && (
                          <span className="block text-[11px] text-[#047857] mt-1">
                            Will reassign from {currentOwner.name}
                          </span>
                        )}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            {submitting && (
              <InlineFeedback
                tone="info"
                message={editingManager ? 'Saving manager changes…' : 'Adding property manager…'}
              />
            )}

            {formError && (
              <InlineFeedback
                tone="error"
                message={`Save failed: ${formError}`}
                onDismiss={() => setFormError(null)}
              />
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#E2E8F0]">
              <Button variant="secondary" onClick={() => setFormOpen(false)} disabled={submitting}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={submitting}>
                {submitting
                  ? 'Saving…'
                  : editingManager
                    ? 'Save Manager & Assignments'
                    : 'Add Property Manager'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Newly Registered Accounts Waiting for Role Assignment */}
      {visiblePendingUsers.length > 0 && (
        <Card padding="md" className="border-[#FDE68A] bg-[#FFFBEB]/60 space-y-3">
          <div>
            <h2 className="font-display text-sm font-semibold text-[#0F172A]">
              Registered Accounts Waiting to Be Linked ({visiblePendingUsers.length})
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              These users created an account on the login screen and are not linked to any role or unit yet.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {visiblePendingUsers.map((pending) => (
              <div
                key={pending.userId}
                className="rounded-[12px] bg-white border border-[#E2E8F0] px-3.5 py-2.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0F172A] truncate">{pending.name}</p>
                  <p className="text-xs text-[#64748B] font-mono truncate">{pending.email}</p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => openAddForPendingUser(pending)}>
                  Assign as Manager
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Search */}
      <div className="relative max-w-md">
        <Search
          className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search managers by ID, name, email, or assigned property..."
          aria-label="Search property managers"
          className="min-h-[44px] w-full rounded-[12px] bg-white pl-10 pr-4 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] border border-[#CBD5E1] focus:border-[#047857] focus:outline-none"
        />
      </div>

      {/* Managers Grid */}
      {filteredManagers.length === 0 ? (
        <Card padding="lg" className="text-center space-y-2">
          <Users className="w-8 h-8 text-[#94A3B8] mx-auto" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-[#0F172A]">
            No matching property managers
          </h2>
          <p className="text-sm text-[#64748B]">
            Add a new Property Manager or clear your search filter.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredManagers.map((mgr) => {
            const assignedIds = getAssignedPropertyIdsForManager(mgr.id);
            const assignedProps = properties.filter((p) => assignedIds.includes(p.id));
            return (
              <Card key={mgr.id} padding="md" className="flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-mono-num text-xs font-medium text-[#047857]">{formatShortId('MGR', mgr.id)}</p>
                      <h2 className="font-display text-lg font-semibold text-[#0F172A] mt-0.5 inline-flex items-center gap-2">
                        <UserCheck className="w-4 h-4 text-[#047857]" aria-hidden="true" />
                        {mgr.name}
                      </h2>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<Edit3 className="w-3.5 h-3.5" />}
                      onClick={() => openEdit(mgr)}
                    >
                      Edit & Assign
                    </Button>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[#475569]">
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-[#94A3B8]" aria-hidden="true" />
                      <span>{mgr.email}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono-num">
                      <Phone className="w-3.5 h-3.5 text-[#94A3B8]" aria-hidden="true" />
                      <span>{mgr.contactNumber}</span>
                    </span>
                  </div>

                  <div className="pt-3 border-t border-[#E2E8F0] space-y-2">
                    <p className="text-xs font-medium text-[#475569]">
                      Assigned Properties ({assignedProps.length})
                    </p>
                    {assignedProps.length === 0 ? (
                      <p className="text-xs text-[#64748B]">
                        No properties currently assigned to this manager.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {assignedProps.map((prop) => (
                          <button
                            key={prop.id}
                            type="button"
                            onClick={() => onOpenProperty(prop.id)}
                            className="w-full rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#047857] hover:bg-[#ECFDF5]/40 px-3 py-2 flex items-center justify-between gap-2 text-left text-xs transition-colors cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-2 font-medium text-[#0F172A]">
                              <Building2 className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                              <span>{prop.name}</span>
                            </span>
                            <span className="font-mono-num text-[#64748B]">
                              {formatShortId('PROP', prop.id)} · {prop.type}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

