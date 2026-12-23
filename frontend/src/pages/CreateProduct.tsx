import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Button, Input, Select, Textarea } from '@/components/ui';
import ReferenceSelect from '@/components/ui/ReferenceSelect';
import { usePageTitle } from '@/hooks/usePageTitle';
import { api } from '@/lib/api';
import './create-product.css';

const maxPhotoBytes = 5 * 1024 * 1024;

function VehicleCompatibility({ onRemove }: { onRemove: () => void }) {
  const [makeId, setMakeId] = useState('');
  const modelsPath = makeId ? `/car-makes/${makeId}/models` : '';
  const latestYear = new Date().getFullYear() + 1;

  return (
    <fieldset className="compatibility-fieldset">
      <legend>Vehicle compatibility</legend>
      <div className="form-grid">
        <ReferenceSelect label="Make" path="/car-makes" value={makeId} onChange={setMakeId} required />
        <ReferenceSelect key={makeId} label="Model" name="model" path={modelsPath} required />
        <Input label="Year from" type="number" name="from" min={1900} max={latestYear} required />
        <Input label="Year to" type="number" name="to" min={1900} max={latestYear} required />
        <div className="form-grid__wide row">
          <Button size="sm" variant="ghost" onClick={onRemove}>Remove vehicle</Button>
        </div>
      </div>
    </fieldset>
  );
}

export default function CreateProduct() {
  usePageTitle('Create product');
  const [isUsed, setIsUsed] = useState(false);
  const [vehicleRowIds, setVehicleRowIds] = useState<number[]>([]);
  const nextVehicleRowId = useRef(0);
  const [photo, setPhoto] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [message, setMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    // Release the browser's temporary URL when the preview changes or the page closes.
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function choosePhoto(file: File | null) {
    setPhoto(file);
    setPreviewUrl(file ? URL.createObjectURL(file) : '');
  }

  function addVehicleRow() {
    const rowId = nextVehicleRowId.current;
    nextVehicleRowId.current += 1;
    setVehicleRowIds((previousIds) => [...previousIds, rowId]);
  }

  function removeVehicleRow(rowId: number) {
    setVehicleRowIds((previousIds) => previousIds.filter((id) => id !== rowId));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;

    if (!photo || photo.size > maxPhotoBytes) {
      setMessage('Choose a photograph under 5 MB.');
      return;
    }

    const formData = new FormData(form);
    const modelIds = formData.getAll('model');
    const startYears = formData.getAll('from');
    const endYears = formData.getAll('to');

    // Each vehicle row adds one value to each of these lists in the same order.
    const compatibilities = modelIds.map((modelId, index) => ({
      car_model_id: Number(modelId),
      year_from: Number(startYears[index]),
      year_to: Number(endYears[index]),
    }));
    if (compatibilities.some((vehicle) => vehicle.year_to < vehicle.year_from)) {
      setMessage('End year must follow start year.');
      return;
    }

    const product = {
      name: formData.get('name'),
      description: formData.get('description'),
      part_number: formData.get('part_number') || null,
      category_id: Number(formData.get('category')),
      condition: isUsed ? 'USED' : 'NEW',
      condition_notes: formData.get('notes') || null,
      stock: Number(formData.get('stock')),
      price: formData.get('price'),
      compatibilities,
    };

    // The API expects the listing details as JSON and the photo as a file.
    const upload = new FormData();
    upload.set('data', JSON.stringify(product));
    upload.set('image', photo);

    setIsSaving(true);
    try {
      await api.post('/products', upload);
      form.reset();
      choosePhoto(null);
      setIsUsed(false);
      setVehicleRowIds([]);
      setMessage('Product created.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Product creation failed.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form className="stack stack--lg product-form" onSubmit={handleSubmit}>
      <h1>Create product</h1>
      <div className="panel stack stack--lg">
        <div className="form-grid">
          <Input className="form-grid__wide" label="Name" name="name" required maxLength={200} />
          <Textarea className="form-grid__wide" label="Description" name="description" required />
          <ReferenceSelect label="Category" path="/categories" name="category" required />
          <Input label="Part number" name="part_number" maxLength={100} />
          <div className="form-grid__wide form-grid product-form__inventory">
            <Select
              label="Condition"
              options={[{ value: 'NEW', label: 'New' }, { value: 'USED', label: 'Used' }]}
              value={isUsed ? 'USED' : 'NEW'}
              onChange={(event) => setIsUsed(event.target.value === 'USED')}
            />
            <Input label="Price" name="price" type="number" unit="USD" step=".01" min=".01" max="99999999.99" required />
            <Input label="Stock" name="stock" type="number" step="1" min="0" required />
          </div>
          {isUsed && <Textarea className="form-grid__wide" label="Condition notes" name="notes" required />}
          <Input
            className="form-grid__wide"
            label={isUsed ? 'Photograph of this used part' : 'Product photograph'}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required
            onChange={(event) => choosePhoto(event.target.files?.[0] ?? null)}
          />
          {previewUrl && <img className="product-form__preview" src={previewUrl} width={160} alt="Product preview" />}
        </div>

        <div className="product-form__vehicles stack">
          {vehicleRowIds.map((rowId) => (
            <VehicleCompatibility key={rowId} onRemove={() => removeVehicleRow(rowId)} />
          ))}
          <div className="row"><Button variant="secondary" onClick={addVehicleRow}>Add compatible vehicle</Button></div>
        </div>

        <div className="product-form__footer row">
          <Button type="submit" loading={isSaving}>Create product</Button>
          <p className="form-message" role="status">{message}</p>
        </div>
      </div>
    </form>
  );
}
