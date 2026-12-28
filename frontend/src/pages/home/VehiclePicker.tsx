import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, DataState, Select } from '@/components/ui';
import { useAsync } from '@/hooks/useAsync';
import { getVehicles, vehicleYears } from '@/services/catalog';

/** Choose a car, land on the shop filtered to parts that fit it. */
export default function VehiclePicker() {
  const navigate = useNavigate();
  const vehicles = useAsync(getVehicles);
  const [makeId, setMakeId] = useState('');
  const [modelId, setModelId] = useState('');
  const [year, setYear] = useState('');
  const [missingMake, setMissingMake] = useState(false);

  if (vehicles.status === 'error') {
    return (
      <div className="picker picker--error on-surface">
        <DataState state={vehicles} onRetry={vehicles.reload}>{() => null}</DataState>
      </div>
    );
  }

  const makes = vehicles.data ?? [];
  const models = makes.find((item) => String(item.id) === makeId)?.models ?? [];
  const ready = makes.length > 0;
  const makePlaceholder = vehicles.status === 'loading' ? 'Loading' : ready ? 'Any make' : 'No cars yet';

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!makeId) {
      setMissingMake(true);
      return;
    }
    const query = new URLSearchParams({ make_id: makeId });
    if (modelId) query.set('model_id', modelId);
    if (year) query.set('year', year);
    navigate(`/shop?${query}`);
  };

  return (
    <form className="picker on-surface" onSubmit={onSubmit} noValidate>
      <Select
        label="Make"
        placeholder={makePlaceholder}
        options={makes.map((item) => ({ value: String(item.id), label: item.name }))}
        value={makeId}
        disabled={!ready}
        error={missingMake ? 'Choose a make first.' : undefined}
        onChange={(event) => {
          setMakeId(event.target.value);
          setModelId('');
          setYear('');
          setMissingMake(false);
        }}
      />
      <Select
        label="Model"
        placeholder="Any model"
        options={models.map((item) => ({ value: String(item.id), label: item.name }))}
        value={modelId}
        disabled={models.length === 0}
        onChange={(event) => {
          setModelId(event.target.value);
          setYear('');
        }}
      />
      <Select
        label="Year"
        placeholder={modelId ? 'Any year' : 'Select a model first'}
        options={vehicleYears}
        value={year}
        disabled={!modelId}
        onChange={(event) => setYear(event.target.value)}
      />
      <Button type="submit" variant="dark" className="picker__submit" disabled={!ready}>Show parts that fit</Button>
    </form>
  );
}
