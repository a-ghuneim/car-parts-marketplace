import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, DataState, Select } from '@/components/ui';
import { useAsync } from '@/hooks/useAsync';
import { getVehicles } from '@/services/catalog';

const OLDEST_YEAR = 1990;
const newestYear = new Date().getFullYear() + 1;
const years = Array.from({ length: newestYear - OLDEST_YEAR + 1 }, (_, i) => String(newestYear - i));

/** Choose a car, land on the shop filtered to parts that fit it. */
export default function VehiclePicker() {
  const navigate = useNavigate();
  const vehicles = useAsync(getVehicles);
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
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
  const models = makes.find((item) => item.name === make)?.models ?? [];
  const ready = makes.length > 0;
  const makePlaceholder = vehicles.status === 'loading' ? 'Loading' : ready ? 'Any make' : 'No cars yet';

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!make) {
      setMissingMake(true);
      return;
    }
    const query = new URLSearchParams({ make });
    if (model) query.set('model', model);
    if (year) query.set('year', year);
    navigate(`/shop?${query}`);
  };

  return (
    <form className="picker on-surface" onSubmit={onSubmit} noValidate>
      <Select
        label="Make"
        placeholder={makePlaceholder}
        options={makes.map((item) => item.name)}
        value={make}
        disabled={!ready}
        error={missingMake ? 'Choose a make first.' : undefined}
        onChange={(event) => {
          setMake(event.target.value);
          setModel('');
          setMissingMake(false);
        }}
      />
      <Select
        label="Model"
        placeholder="Any model"
        options={models.map((item) => item.name)}
        value={model}
        disabled={models.length === 0}
        onChange={(event) => setModel(event.target.value)}
      />
      <Select
        label="Year"
        placeholder="Any year"
        options={years}
        value={year}
        onChange={(event) => setYear(event.target.value)}
      />
      <Button type="submit" variant="dark" className="picker__submit" disabled={!ready}>Show parts that fit</Button>
    </form>
  );
}
