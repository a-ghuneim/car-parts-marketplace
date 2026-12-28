import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Button, DataState, Input, Select, Skeleton, Textarea } from '@/components/ui';
import ReferenceSelect from '@/components/ui/ReferenceSelect';
import { useAsync } from '@/hooks/useAsync';
import { usePageTitle } from '@/hooks/usePageTitle';
import { api, ApiError, productImageUrl } from '@/lib/api';
import { money } from '@/lib/format';
import type { ListingDraft } from '@/types';
import VehicleCompatibility, { type SavedCompatibility } from './seller/VehicleCompatibility';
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

interface CompatibilityInput {
  car_model_id: number;
  year_from: number;
  year_to: number;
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

export default function CreateProduct() {
  const { id: productId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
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
    const draft = location.state?.listingDraft as ListingDraft | undefined;
    const clearDraft = draft ? () => navigate(location.pathname, { replace: true, state: null }) : undefined;
    return <ProductForm key="new" product={null} draft={draft} onCreated={clearDraft} />;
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

interface ProductFormProps {
  product: ProductDetails | null;
  draft?: ListingDraft;
  onCreated?: () => void;
}

function ProductForm({ product, draft, onCreated }: ProductFormProps) {
  const isEditing = product !== null;
  const [name, setName] = useState(product?.name ?? draft?.name ?? '');
  const [categoryId, setCategoryId] = useState(product ? String(product.category.id) : '');
  const [isUsed, setIsUsed] = useState((product?.condition ?? draft?.condition) === 'USED');
  const [price, setPrice] = useState(product?.price ?? draft?.price ?? '');
  const [vehicleRowIds, setVehicleRowIds] = useState<number[]>(
    product?.compatibilities.map((_, index) => index) ?? [],
  );
  const nextVehicleRowId = useRef(product?.compatibilities.length ?? 0);
  const [photo, setPhoto] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [notice, setNotice] = useState<{ text: string; role: 'status' | 'alert' } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const currentImageUrl = product ? productImageUrl(product.image_url) : '';

  useEffect(() => {
    // Release the browser's temporary URL when the preview changes or the page closes.
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function choosePhoto(file: File | null) {
    let photoError = '';
    if (file && !allowedPhotoTypes.has(file.type)) {
      photoError = 'Choose a JPEG, PNG or WebP photograph.';
    } else if (file && file.size > maxPhotoBytes) {
      photoError = 'Choose a photograph no larger than 5 MB.';
    }

    if (photoError) {
      setPhoto(null);
      setPreviewUrl('');
      setNotice({ text: photoError, role: 'alert' });
      if (photoInput.current) {
        photoInput.current.value = '';
      }
      return;
    }

    setPhoto(file);
    setPreviewUrl(file ? URL.createObjectURL(file) : '');
    setNotice(null);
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
    setNotice(null);
  }

  function addVehicleRow() {
    const rowId = nextVehicleRowId.current;
    nextVehicleRowId.current += 1;
    setVehicleRowIds((previousIds) => [...previousIds, rowId]);
    clearFieldError('compatibilities');
  }

  function removeVehicleRow(rowId: number) {
    setVehicleRowIds((previousIds) => previousIds.filter((id) => id !== rowId));
    clearFieldError('compatibilities');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;

    if (!isEditing && !photo) {
      setNotice({ text: 'Choose a JPEG, PNG or WebP photograph no larger than 5 MB.', role: 'alert' });
      return;
    }
    if (isUsed && product?.condition !== 'USED' && !photo) {
      setNotice({ text: 'Upload a photograph when listing a part as used.', role: 'alert' });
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
      setNotice({ text: compatibilityError, role: 'alert' });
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
    setNotice(null);
    try {
      if (product) {
        await api.patch(`/products/${product.id}`, upload);
        setNotice({ text: 'Product updated.', role: 'status' });
      } else {
        await api.post('/products', upload);
        form.reset();
        setName('');
        setPrice('');
        choosePhoto(null);
        setIsUsed(false);
        setVehicleRowIds([]);
        setNotice({ text: 'Product created.', role: 'status' });
        onCreated?.();
      }
    } catch (error) {
      if (error instanceof ApiError) {
        setFieldErrors(error.fields);
      }
      const fallbackMessage = isEditing ? 'Product update failed.' : 'Product creation failed.';
      const errorMessage = error instanceof Error ? error.message : fallbackMessage;
      setNotice({ text: errorMessage, role: 'alert' });
    } finally {
      setIsSaving(false);
    }
  }

  if (product?.status === 'REMOVED') {
    return <p role="alert">This listing was removed and cannot be edited.</p>;
  }

  let photoLabel = 'Product photograph';
  if (isEditing) {
    photoLabel = 'Replace product photograph (optional)';
  } else if (isUsed) {
    photoLabel = 'Photograph of this used part';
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
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              clearFieldError('name');
            }}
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
            label={photoLabel}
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

        <div className="product-form__vehicles stack" onChange={() => clearFieldError('compatibilities')}>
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
          {fieldErrors.compatibilities && <p className="form-message" role="alert">{fieldErrors.compatibilities}</p>}
          {vehicleRowIds.map((rowId, index) => (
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
          {notice && <p className="form-message" role={notice.role}>{notice.text}</p>}
        </div>
      </div>
    </form>
  );
}
