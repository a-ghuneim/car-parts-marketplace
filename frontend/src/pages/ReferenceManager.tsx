import { useMemo, useState, type FormEvent } from 'react';
import { Button, Input } from '@/components/ui';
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
  const headings = hasDescription ? ['Name', 'Description', 'Status'] : ['Name', 'Status'];

  function entryCells(entry: ReferenceEntry) {
    const status = entry.is_active ? 'Active' : 'Archived';
    return hasDescription ? [entry.name, entry.description, status] : [entry.name, status];
  }

  function entryActions(entry: ReferenceEntry, reload: () => void) {
    const actionLabel = entry.is_active ? 'Archive' : 'Restore';

    async function changeActiveStatus() {
      await api.patch(`${path}/${entry.id}`, { is_active: !entry.is_active });
      reload();
    }

    return (
      <>
        <Button onClick={() => setEditingEntry(entry)}>Edit</Button>
        <ConfirmAction label={`${actionLabel} ${entry.name}`} onConfirm={changeActiveStatus} />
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
    <>
      {managesModels && (
        <ReferenceSelect
          path="/car-makes"
          label="Filter by manufacturer"
          value={manufacturerId}
          onChange={setManufacturerId}
        />
      )}
      <ManagementList<ReferenceEntry>
        key={manufacturerId}
        title={title}
        path={path}
        version={listVersion}
        extraParams={manufacturerFilter}
        filters={{ is_active: ['true', 'false'] }}
        headings={headings}
        cells={entryCells}
        actions={entryActions}
      />

      <form key={`${editingEntry?.id ?? 'new'}-${listVersion}`} className="stack" onSubmit={handleSave}>
        <h2>{editingEntry ? 'Edit' : 'Create'}</h2>
        <Input label="Name" name="name" defaultValue={editingEntry?.name} maxLength={100} required />
        {hasDescription && (
          <Input label="Description" name="description" defaultValue={editingEntry?.description ?? ''} />
        )}
        {managesModels && !editingEntry && (
          <ReferenceSelect label="Manufacturer" name="make_id" path="/car-makes" required />
        )}
        <Button type="submit" loading={isSaving}>Save</Button>
        {editingEntry && <button type="button" onClick={() => setEditingEntry(null)}>Cancel</button>}
      </form>
      <p role="status">{message}</p>
    </>
  );
}
