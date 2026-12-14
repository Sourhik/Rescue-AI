import React, { useState, useEffect } from 'react';
import {
  Phone,
  Plus,
  Edit2,
  Trash2,
  Star,
  UserPlus,
  X,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { useEmergency } from '../context/EmergencyContext';
import { emergencyServicesApi } from '../services/api/emergencyServicesApi';

export const EmergencyContacts = () => {
  const { currentUser, setCurrentUser, addToast } = useEmergency();
  const [contacts, setContacts] = useState(() =>
    Array.isArray(currentUser?.emergencyContacts) ? currentUser.emergencyContacts : []
  );
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relationship, setRelationship] = useState('Family');
  const [isPrimary, setIsPrimary] = useState(false);

  const syncLocalContacts = (nextList) => {
    setContacts(nextList);
    const primary = nextList.find((c) => c.isPrimary) || nextList[0];
    setCurrentUser((prev) => ({
      ...prev,
      emergencyContacts: nextList,
      emergencyContact: primary ? `${primary.phone} (${primary.name})` : '',
    }));
  };

  // Fetch contacts from backend if user phone is available
  useEffect(() => {
    if (!currentUser?.phone) return;
    let active = true;
    setLoading(true);
    emergencyServicesApi
      .getContacts(currentUser.phone)
      .then((res) => {
        if (active && Array.isArray(res?.data) && res.data.length > 0) {
          syncLocalContacts(res.data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const openAddModal = () => {
    setEditingId(null);
    setName('');
    setPhone('');
    setRelationship('Family');
    setIsPrimary(contacts.length === 0);
    setModalOpen(true);
  };

  const openEditModal = (contact) => {
    setEditingId(contact.id);
    setName(contact.name);
    setPhone(contact.phone);
    setRelationship(contact.relationship || 'Family');
    setIsPrimary(Boolean(contact.isPrimary));
    setModalOpen(true);
  };

  const handleSaveContact = async (e) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;

    const identifier = currentUser?.phone || 'default-citizen';

    if (editingId) {
      let nextList = contacts.map((c) => {
        if (c.id === editingId) {
          return { ...c, name: name.trim(), phone: phone.trim(), relationship: relationship.trim(), isPrimary };
        }
        return isPrimary ? { ...c, isPrimary: false } : c;
      });
      syncLocalContacts(nextList);

      try {
        const res = await emergencyServicesApi.updateContact(identifier, editingId, {
          name: name.trim(),
          phone: phone.trim(),
          relationship: relationship.trim(),
          isPrimary,
        });
        if (Array.isArray(res?.data)) syncLocalContacts(res.data);
      } catch {
        // Local persistence already updated
      }

      addToast({ title: 'Contact Updated', message: `${name.trim()} updated.`, type: 'success' });
    } else {
      const tempContact = {
        id: `cnt-${Date.now()}`,
        name: name.trim(),
        phone: phone.trim(),
        relationship: relationship.trim() || 'Family',
        isPrimary,
      };
      const baseList = isPrimary ? contacts.map((c) => ({ ...c, isPrimary: false })) : [...contacts];
      syncLocalContacts([...baseList, tempContact]);

      try {
        const res = await emergencyServicesApi.addContact(identifier, tempContact);
        if (Array.isArray(res?.data)) syncLocalContacts(res.data);
      } catch {
        // Local persistence already updated
      }

      addToast({ title: 'Contact Added', message: `${name.trim()} added to ICE contacts.`, type: 'success' });
    }

    setModalOpen(false);
  };

  const handleDelete = async (contactId) => {
    const nextList = contacts.filter((c) => c.id !== contactId);
    syncLocalContacts(nextList);

    if (currentUser?.phone) {
      try {
        const res = await emergencyServicesApi.deleteContact(currentUser.phone, contactId);
        if (Array.isArray(res?.data)) syncLocalContacts(res.data);
      } catch {}
    }

    addToast({ title: 'Contact Removed', message: 'Emergency contact deleted.', type: 'info' });
  };

  const handleSetPrimary = async (contact) => {
    const nextList = contacts.map((c) => ({
      ...c,
      isPrimary: c.id === contact.id,
    }));
    syncLocalContacts(nextList);

    if (currentUser?.phone) {
      try {
        await emergencyServicesApi.updateContact(currentUser.phone, contact.id, { isPrimary: true });
      } catch {}
    }

    addToast({
      title: 'Primary ICE Updated',
      message: `${contact.name} designated as primary emergency contact.`,
      type: 'success',
    });
  };

  return (
    <div className="contacts-page min-h-screen bg-[#FFF8F8] py-6 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto space-y-5 animate-fade-in">
        {/* Header Card */}
        <div className="ios-card p-6 flex items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#FCEBEC] text-[#D94F59]">
              ICE Directory
            </span>
            <h1 className="text-2xl font-black text-[#292929] mt-1">Emergency Contacts</h1>
            <p className="text-xs text-[#929292] mt-0.5">
              Trusted people notified or dialed quickly during an SOS alert.
            </p>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#E96F75] to-[#D94F59] text-white text-xs font-black flex items-center gap-1.5 shadow-[0_6px_18px_rgba(217,79,89,0.28)] active:scale-95 transition-transform shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Contact</span>
          </button>
        </div>

        {/* Contacts List */}
        {loading && (
          <div className="ios-card p-6 flex items-center justify-center gap-2 text-xs font-bold text-[#929292]">
            <Loader2 className="w-4 h-4 animate-spin text-[#E96F75]" />
            <span>Syncing contacts...</span>
          </div>
        )}

        {contacts.length === 0 ? (
          <div className="ios-card p-10 text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-[#FCEBEC] text-[#D94F59] flex items-center justify-center mx-auto">
              <UserPlus className="w-6 h-6" />
            </div>
            <h2 className="text-base font-black text-[#292929]">No Emergency Contacts Added</h2>
            <p className="text-xs text-[#929292] max-w-xs mx-auto">
              Add family members or trusted friends so responders know who to reach in an emergency.
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="px-5 py-2.5 rounded-2xl bg-[#FCEBEC] text-[#D94F59] text-xs font-extrabold"
            >
              Add Your First Contact
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {contacts.map((c) => {
              const initials = (c.name || 'IC')
                .split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2)
                .toUpperCase();

              return (
                <div
                  key={c.id}
                  className={`ios-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
                    c.isPrimary ? 'border-2 border-[#E96F75]' : ''
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center font-black text-sm shrink-0 ${
                        c.isPrimary
                          ? 'bg-gradient-to-br from-[#E96F75] to-[#D94F59] text-white shadow-sm'
                          : 'bg-[#FCEBEC] text-[#D94F59]'
                      }`}
                    >
                      {initials}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-black text-[#292929]">{c.name}</h3>
                        {c.isPrimary && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-[#FCEBEC] text-[#D94F59]">
                            <ShieldCheck className="w-3 h-3" /> Primary ICE
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-semibold text-[#929292] mt-0.5">
                        {c.phone} • {c.relationship || 'ICE Contact'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <a
                      href={`tel:${c.phone}`}
                      className="px-3 py-2 rounded-2xl bg-[#FCEBEC] hover:bg-[#F7DADF] text-[#D94F59] text-xs font-extrabold flex items-center gap-1"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Call</span>
                    </a>

                    {!c.isPrimary && (
                      <button
                        type="button"
                        onClick={() => handleSetPrimary(c)}
                        className="p-2 rounded-2xl bg-[#FFF8F8] border border-[#F4DFE1] text-[#929292] hover:text-[#D94F59]"
                        title="Set as Primary Emergency Contact"
                      >
                        <Star className="w-4 h-4" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => openEditModal(c)}
                      className="p-2 rounded-2xl bg-[#FFF8F8] border border-[#F4DFE1] text-[#929292] hover:text-[#292929]"
                      title="Edit Contact"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(c.id)}
                      className="p-2 rounded-2xl bg-[#FFF8F8] border border-[#F4DFE1] text-[#929292] hover:text-[#D94F59]"
                      title="Delete Contact"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Contact Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[99999] bg-[#292929]/55 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveContact}
            className="w-full max-w-md bg-white rounded-3xl p-6 border border-[#F4DFE1] shadow-2xl space-y-4 animate-scale-up"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black text-[#292929]">
                {editingId ? 'Edit Emergency Contact' : 'Add Emergency Contact'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-full bg-[#FFF8F8] text-[#929292]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#292929] mb-1">Contact Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full Name"
                className="w-full px-4 py-2.5 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-semibold text-[#292929] focus:outline-none focus:border-[#E96F75]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#292929] mb-1">Phone Number</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98XXX XXXXX"
                className="w-full px-4 py-2.5 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-semibold text-[#292929] focus:outline-none focus:border-[#E96F75]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#292929] mb-1">Relationship</label>
              <input
                type="text"
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
                placeholder="Parent, Spouse, Friend, Doctor..."
                className="w-full px-4 py-2.5 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-semibold text-[#292929] focus:outline-none focus:border-[#E96F75]"
              />
            </div>

            <label className="flex items-center gap-2.5 p-3 rounded-2xl bg-[#FCEBEC]/60 border border-[#F4DFE1] cursor-pointer text-xs font-bold text-[#292929]">
              <input
                type="checkbox"
                checked={isPrimary}
                onChange={(e) => setIsPrimary(e.target.checked)}
                className="w-4 h-4 accent-[#D94F59]"
              />
              <span>Designate as Primary Emergency Contact (ICE)</span>
            </label>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="py-3 rounded-2xl border border-[#F4DFE1] text-xs font-bold text-[#292929]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="py-3 rounded-2xl bg-gradient-to-r from-[#E96F75] to-[#D94F59] text-white text-xs font-black shadow-md"
              >
                {editingId ? 'Update Contact' : 'Save Contact'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
