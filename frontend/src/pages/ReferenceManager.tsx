import { useMemo, useState, type FormEvent } from 'react';
import { Button, Input, StatusBadge, Textarea, type Column } from '@/components/ui';
import ReferenceSelect from '@/components/ui/ReferenceSelect';
import { api } from '@/lib/api';
import ManagementList, { ConfirmAction } from './ManagementList';

interface ReferenceEntry {
  id: number;
  name: string;
  description?: string | null;
  is_active: boolean;
}

interface ReferenceManagerProps {
  title?: string;
  path?: string;
  description?: boolean;
}

export default function ReferenceManager({
  title = 'Categories',
  path = '/admin/categories',
  description: hasDescription = true,
}: ReferenceManagerProps) {
  const [editingEntry, setEditingEntry] = useState<ReferenceEntry | null>(null);
  const [listVersion, setListVersion] = useState(0);
  const [message, setMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [manufacturerId, setManufacturerId] = useState('');

  const managesModels = path.endsWith('/car-models');
  const manufacturerFilter = useMemo<Record<string, string> | undefined>(() => {
    return manufacturerId ? { make_id: manufacturerId } : undefined;
  }, [manufacturerId]);
  const columns: Column<ReferenceEntry>[] = [
    { label: 'Name', className: 'table-primary', cell: (entry) => entry.name },
  ];
  if (hasDescription) {
    columns.push({ label: 'Description', cell: (entry) => entry.description });
  }
  columns.push({ label: 'Status', cell: (entry) => <StatusBadge status={entry.is_active ? 'ACTIVE' : 'ARCHIVED'} /> });

  function entryActions(entry: ReferenceEntry, reload: () => void) {
    const actionLabel = entry.is_active ? 'Archive' : 'Restore';

    async function changeActiveStatus() {
      await api.patch(`${path}/${entry.id}`, { is_active: !entry.is_active });
      reload();
    }

    return (
      <>
        <Button size="sm" variant="ghost" onClick={() => setEditingEntry(entry)}>Edit</Button>
        <ConfirmAction label={actionLabel} subject={entry.name} onConfirm={changeActiveStatus} />
      </>
    );
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const payload: {
      name: FormDataEntryValue | null;
      description?: FormDataEntryValue | null;
      make_id?: number;
    } = {
      name: formData.get('name'),
    };

    if (hasDescription) {
      payload.description = formData.get('description') || null;
    }
    if (managesModels && !editingEntry) {
      payload.make_id = Number(formData.get('make_id'));
    }

    setIsSaving(true);
    try {
      if (editingEntry) {
        await api.patch(`${path}/${editingEntry.id}`, payload);
      } else {
        await api.post(path, payload);
      }
      setEditingEntry(null);
      setListVersion((version) => version + 1);
      setMessage('Saved.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Save failed.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="stack stack--lg">
      <ManagementList<ReferenceEntry>
        title={title}
        path={path}
        version={listVersion}
        extraParams={manufacturerFilter}
        extraFilters={managesModels ? (resetFilters) => (
          <ReferenceSelect
            path="/car-makes"
            label="Filter by manufacturer"
            placeholder="All"
            value={manufacturerId}
            onChange={(value) => {
              setManufacturerId(value);
              resetFilters();
            }}
          />
        ) : undefined}
        filters={[{
          name: 'is_active',
          label: 'Status',
          options: [{ value: 'true', label: 'Active' }, { value: 'false', label: 'Archived' }],
        }]}
        columns={columns}
        actions={entryActions}
      />

      <form key={`${editingEntry?.id ?? 'new'}-${listVersion}`} className="panel form-panel stack" onSubmit={handleSave}>
        <h2>{editingEntry ? 'Edit' : 'Create'}</h2>
        <Input label="Name" name="name" defaultValue={editingEntry?.name} maxLength={100} autoFocus={Boolean(editingEntry)} required />
        {hasDescription && (
          <Textarea label="Description" name="description" defaultValue={editingEntry?.description ?? ''} />
        )}
        {managesModels && !editingEntry && (
          <ReferenceSelect label="Manufacturer" name="make_id" path="/car-makes" required />
        )}
        <div className="row">
          <Button type="submit" loading={isSaving}>Save</Button>
          {editingEntry && <Button variant="ghost" onClick={() => setEditingEntry(null)}>Cancel</Button>}
        </div>
        <p className="form-message" role="status">{message}</p>
      </form>
    </div>
  );
}
