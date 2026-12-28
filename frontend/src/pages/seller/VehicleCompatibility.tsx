import { useState } from 'react';
import { Button, Input } from '@/components/ui';
import ReferenceSelect from '@/components/ui/ReferenceSelect';

export interface SavedCompatibility {
  car_model_id: number;
  car_make_id: number;
  car_make: string;
  car_model: string;
  year_from: number;
  year_to: number;
  /** False when an admin has archived the model or its manufacturer since it was saved */
  is_active: boolean;
}

interface VehicleCompatibilityProps {
  position: number;
  onRemove: () => void;
  initialValue?: SavedCompatibility;
}

export default function VehicleCompatibility({ position, onRemove, initialValue }: VehicleCompatibilityProps) {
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
