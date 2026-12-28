import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import { Button, DataState, Input, Select, Skeleton, Textarea } from '@/components/ui';
import ReferenceSelect from '@/components/ui/ReferenceSelect';
import { useAsync } from '@/hooks/useAsync';
import { usePageTitle } from '@/hooks/usePageTitle';
import { api, ApiError } from '@/lib/api';
import { money } from '@/lib/format';
import './create-product.css';

const maxPhotoBytes = 5 * 1024 * 1024;
const allowedPhotoTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

interface ProductDetails {
  id: number;
  name: string;
  description: string;
  part_number: string | null;
  condition: string;
  condition_notes: string | null;
  status: string;
  category: { id: number; name: string };
  price: string;
  stock: number;
  image_url: string;
  compatibilities: SavedCompatibility[];
}

interface SavedCompatibility {
  car_model_id: number;
  car_make_id: number;
  car_make: string;
  car_model: string;
  year_from: number;
  year_to: number;
  /** False when an admin has archived the model or its manufacturer since it was saved */
  is_active: boolean;
}

interface CompatibilityInput {
  car_model_id: number;
  year_from: number;
  year_to: number;
}

interface VehicleCompatibilityProps {
  position: number;
  onRemove: () => void;
  initialValue?: SavedCompatibility;
}

function VehicleCompatibility({ position, onRemove, initialValue }: VehicleCompatibilityProps) {
  if (initialValue && !initialValue.is_active) {
    return <ArchivedVehicle position={position} onRemove={onRemove} vehicle={initialValue} />;
  }
  return <EditableVehicle position={position} onRemove={onRemove} initialValue={initialValue} />;
}

function ArchivedVehicle({ position, onRemove, vehicle }: VehicleCompatibilityProps & { vehicle: SavedCompatibility }) {
  return (
    <fieldset className="compatibility-fieldset">
      <legend>Vehicle {position}</legend>
      <p>
        <strong>{vehicle.car_make} {vehicle.car_model}</strong>, {vehicle.year_from}–{vehicle.year_to}
      </p>
      <p className="compatibility-fieldset__note">
        This vehicle is no longer offered in the catalog. You can keep this saved range or remove it.
      </p>
      {/* An archived vehicle cannot be chosen in the selects, so submit the saved values unchanged. */}
      <input type="hidden" name="model" value={vehicle.car_model_id} />
      <input type="hidden" name="from" value={vehicle.year_from} />
      <input type="hidden" name="to" value={vehicle.year_to} />
      <div className="row">
        <Button size="sm" variant="ghost" onClick={onRemove}>Remove vehicle {position}</Button>
      </div>
    </fieldset>
  );
}

function EditableVehicle({ position, onRemove, initialValue }: VehicleCompatibilityProps) {
  const [makeId, setMakeId] = useState(initialValue ? String(initialValue.car_make_id) : '');
  const [modelId, setModelId] = useState(initialValue ? String(initialValue.car_model_id) : '');
  const modelsPath = makeId ? `/car-makes/${makeId}/models` : '';
  const latestYear = new Date().getFullYear() + 1;

  return (
    <fieldset className="compatibility-fieldset">
      <legend>Vehicle {position}</legend>
      <div className="form-grid">
        <ReferenceSelect
          label="Make"
          path="/car-makes"
          name="make"
          value={makeId}
          onChange={(value) => {
            setMakeId(value);
            setModelId('');
          }}
          required
        />
        <ReferenceSelect
          key={makeId}
          label="Model"
          name="model"
          path={modelsPath}
          value={modelId}
          onChange={setModelId}
          required
        />
        <Input label="Year from" type="number" name="from" min={1900} max={latestYear} defaultValue={initialValue?.year_from} required />
        <Input label="Year to" type="number" name="to" min={1900} max={latestYear} defaultValue={initialValue?.year_to} required />
        <div className="form-grid__wide row">
          <Button size="sm" variant="ghost" onClick={onRemove}>Remove vehicle {position}</Button>
        </div>
      </div>
    </fieldset>
  );
}

/** Returns a message for the first invalid vehicle row, or an empty string when all rows are valid. */
function findCompatibilityError(compatibilities: CompatibilityInput[]) {
  const seenRanges = new Set<string>();
  for (const [index, vehicle] of compatibilities.entries()) {
    const position = index + 1;
    if (vehicle.year_from > vehicle.year_to) {
      return `Vehicle ${position}: the starting year cannot be later than the ending year.`;
    }

    const range = `${vehicle.car_model_id}/${vehicle.year_from}/${vehicle.year_to}`;
    if (seenRanges.has(range)) {
      return `Vehicle ${position} repeats another vehicle with the same model and years. Remove one of them.`;
    }
    seenRanges.add(range);
  }
  return '';
}

function describeSaveError(error: unknown) {
  if (!(error instanceof Error)) {
    return 'The product could not be saved.';
  }
  if (error instanceof ApiError) {
    const fieldMessages = Object.values(error.fields);
    if (fieldMessages.length > 0) {
      return `${error.message}: ${fieldMessages.join('; ')}.`;
    }
  }
  return error.message;
}

export default function CreateProduct() {
  const { id: productId } = useParams();
  const loadProduct = useCallback(async (signal: AbortSignal) => {
    if (!productId) {
      return null;
    }
    const response = await api.get<{ data: ProductDetails }>(`/seller/products/${productId}`, { signal });
    return response.data;
  }, [productId]);
  const productRequest = useAsync(loadProduct);
  usePageTitle(productId ? 'Edit product' : 'Create product');

  if (!productId) {
    return <ProductForm key="new" product={null} />;
  }

  return (
    <section className="container page">
      <DataState
        state={productRequest}
        onRetry={productRequest.reload}
        skeleton={<Skeleton height={360} />}
      >
        {(product) => product
          ? <ProductForm key={product.id} product={product} />
          : <p role="alert">Product not found.</p>}
      </DataState>
    </section>
  );
}

function ProductForm({ product }: { product: ProductDetails | null }) {
  const isEditing = product !== null;
  const [categoryId, setCategoryId] = useState(product ? String(product.category.id) : '');
  const [isUsed, setIsUsed] = useState(product?.condition === 'USED');
  const [price, setPrice] = useState(product?.price ?? '');
  const [vehicleRowIds, setVehicleRowIds] = useState<number[]>(
    product?.compatibilities.map((_, index) => index) ?? [],
  );
  const nextVehicleRowId = useRef(product?.compatibilities.length ?? 0);
  const [photo, setPhoto] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [message, setMessage] = useState('');
  const [messageRole, setMessageRole] = useState<'status' | 'alert'>('alert');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const apiOrigin = new URL(import.meta.env.VITE_API_URL ?? '/api', window.location.origin).origin;
  const currentImageUrl = product ? new URL(product.image_url, apiOrigin).href : '';

  useEffect(() => {
    // Release the browser's temporary URL when the preview changes or the page closes.
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function choosePhoto(file: File | null) {
    if (file && !allowedPhotoTypes.has(file.type)) {
      setPhoto(null);
      setPreviewUrl('');
      setMessage('Choose a JPEG, PNG or WebP photograph.');
      setMessageRole('alert');
      if (photoInput.current) photoInput.current.value = '';
      return;
    }
    if (file && file.size > maxPhotoBytes) {
      setPhoto(null);
      setPreviewUrl('');
      setMessage('Choose a photograph no larger than 5 MB.');
      setMessageRole('alert');
      if (photoInput.current) photoInput.current.value = '';
      return;
    }
    setPhoto(file);
    setPreviewUrl(file ? URL.createObjectURL(file) : '');
    setMessage('');
  }

  function clearFieldError(field: string) {
    setFieldErrors((errors) => {
      if (!(field in errors)) {
        return errors;
      }
      const nextErrors = { ...errors };
      delete nextErrors[field];
      return nextErrors;
    });
    setMessage('');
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

    if (!isEditing && !photo) {
      setMessage('Choose a JPEG, PNG or WebP photograph no larger than 5 MB.');
      setMessageRole('alert');
      return;
    }
    if (isUsed && (!product || product.condition !== 'USED') && !photo) {
      setMessage('Upload a photograph when listing a part as used.');
      setMessageRole('alert');
      return;
    }

    const formData = new FormData(form);
    const modelIds = formData.getAll('model');
    const startYears = formData.getAll('from');
    const endYears = formData.getAll('to');

    // Each vehicle row adds one value to each of these lists in the same order.
    const compatibilities: CompatibilityInput[] = modelIds.map((modelId, index) => ({
      car_model_id: Number(modelId),
      year_from: Number(startYears[index]),
      year_to: Number(endYears[index]),
    }));
    const compatibilityError = findCompatibilityError(compatibilities);
    if (compatibilityError) {
      setMessage(compatibilityError);
      setMessageRole('alert');
      return;
    }

    const productData = {
      name: formData.get('name'),
      description: formData.get('description'),
      part_number: formData.get('part_number') || null,
      category_id: Number(formData.get('category')),
      condition: isUsed ? 'USED' : 'NEW',
      condition_notes: isUsed ? String(formData.get('notes') ?? '').trim() || null : null,
      stock: Number(formData.get('stock')),
      price: formData.get('price'),
      compatibilities,
    };

    // The API expects the listing details as JSON and an optional replacement photo.
    const upload = new FormData();
    upload.set('data', JSON.stringify(productData));
    if (photo) upload.set('image', photo);

    setIsSaving(true);
    setFieldErrors({});
    setMessage('');
    try {
      if (product) {
        await api.patch(`/products/${product.id}`, upload);
        setMessage('Product updated.');
        setMessageRole('status');
      } else {
        await api.post('/products', upload);
        form.reset();
        setPrice('');
        choosePhoto(null);
        setIsUsed(false);
        setVehicleRowIds([]);
        setMessage('Product created.');
        setMessageRole('status');
      }
    } catch (error) {
      setMessage(describeSaveError(error));
      if (error instanceof ApiError) {
        setFieldErrors(error.fields);
      }
      setMessage(error instanceof Error ? error.message : isEditing ? 'Product update failed.' : 'Product creation failed.');
      setMessageRole('alert');
    } finally {
      setIsSaving(false);
    }
  }

  if (product?.status === 'REMOVED') {
    return <p role="alert">This listing was removed and cannot be edited.</p>;
  }

  return (
    <form className="stack stack--lg product-form" onSubmit={handleSubmit}>
      <h1>{isEditing ? 'Edit product' : 'Create product'}</h1>
      <div className="panel stack stack--lg">
        <div className="form-grid">
          <Input
            className="form-grid__wide"
            label="Name"
            name="name"
            defaultValue={product?.name}
            onChange={() => clearFieldError('name')}
            error={fieldErrors.name}
            required
            maxLength={200}
          />
          <Textarea
            className="form-grid__wide"
            label="Description"
            name="description"
            defaultValue={product?.description}
            onChange={() => clearFieldError('description')}
            error={fieldErrors.description}
            required
          />
          <ReferenceSelect
            label="Category"
            path="/categories"
            name="category"
            value={categoryId}
            onChange={(value) => {
              setCategoryId(value);
              clearFieldError('category_id');
            }}
            error={fieldErrors.category_id}
            required
          />
          <Input
            label="Part number"
            name="part_number"
            defaultValue={product?.part_number ?? ''}
            onChange={() => clearFieldError('part_number')}
            error={fieldErrors.part_number}
            maxLength={100}
          />
          <div className="form-grid__wide form-grid product-form__inventory">
            <Select
              label="Condition"
              options={[{ value: 'NEW', label: 'New' }, { value: 'USED', label: 'Used' }]}
              value={isUsed ? 'USED' : 'NEW'}
              onChange={(event) => {
                setIsUsed(event.target.value === 'USED');
                clearFieldError('condition');
              }}
              error={fieldErrors.condition}
            />
            <Input
              label="Price"
              name="price"
              type="number"
              unit="USD"
              value={price}
              onChange={(event) => {
                setPrice(event.target.value);
                clearFieldError('price');
              }}
              error={fieldErrors.price}
              step=".01"
              min=".01"
              max="99999999.99"
              required
            />
            <Input
              label="Stock"
              name="stock"
              type="number"
              defaultValue={product?.stock}
              onChange={() => clearFieldError('stock')}
              error={fieldErrors.stock}
              step="1"
              min="0"
              max="2147483647"
              required
            />
          </div>
          {Number(price) > 0 && Number.isFinite(Number(price)) && (
            <p className="form-grid__wide product-form__price-estimate" aria-live="polite">
              Estimated price: <strong>{money(Number(price))}</strong>
            </p>
          )}
          {isUsed && (
            <Textarea
              className="form-grid__wide"
              label="Condition notes and known defects"
              name="notes"
              defaultValue={product?.condition_notes ?? ''}
              onChange={() => clearFieldError('condition_notes')}
              error={fieldErrors.condition_notes}
              required
            />
          )}
          <Input
            className="form-grid__wide"
            ref={photoInput}
            label={isEditing ? 'Replace product photograph (optional)' : isUsed ? 'Photograph of this used part' : 'Product photograph'}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required={!isEditing}
            onChange={(event) => choosePhoto(event.target.files?.[0] ?? null)}
          />
          {(previewUrl || product?.image_url) && (
            <div className="product-form__photo">
              <img
                className="product-form__preview"
                src={previewUrl || currentImageUrl}
                width={160}
                alt={previewUrl ? 'Selected product photo preview' : 'Current product photo'}
              />
              {photo && (
                <Button type="button" size="sm" variant="ghost" onClick={() => {
                  choosePhoto(null);
                  if (photoInput.current) photoInput.current.value = '';
                }}>
                  {isEditing ? 'Keep current photograph' : 'Remove selected photograph'}
                </Button>
              )}
            </div>
          )}
        </div>

        <div className="product-form__vehicles stack">
          <div className="product-form__section-heading">
            <h2>Compatible vehicles</h2>
            <p className="product-form__hint">
              Add each manufacturer, model and production year range this part fits. Customers see these
              vehicles on the product page and use them to search, so you are responsible for their accuracy.
            </p>
          </div>
          {vehicleRowIds.length === 0 && (
            <p className="product-form__hint">No compatible vehicles added yet.</p>
          )}
          {vehicleRowIds.map((rowId, index) => (
          {fieldErrors.compatibilities && <p className="form-message" role="alert">{fieldErrors.compatibilities}</p>}
          {vehicleRowIds.map((rowId) => (
            <VehicleCompatibility
              key={rowId}
              position={index + 1}
              initialValue={product?.compatibilities[rowId]}
              onRemove={() => removeVehicleRow(rowId)}
            />
          ))}
          <div className="row"><Button variant="secondary" onClick={addVehicleRow}>Add compatible vehicle</Button></div>
        </div>

        <div className="product-form__footer row">
          <Button type="submit" loading={isSaving}>{isEditing ? 'Save changes' : 'Create product'}</Button>
          {message && <p className="form-message" role={messageRole}>{message}</p>}
        </div>
      </div>
    </form>
  );
}
