import { useCallback, useState, type FormEvent } from 'react';
import {
  Button, Checkbox, DataState, Icon, IconButton, Input, PasswordInput, SegmentedControl, Select, Switch, Textarea,
} from '@/components/ui';
import { useAsync } from '@/hooks/useAsync';
import { usePageTitle } from '@/hooks/usePageTitle';

const conditions = [
  { value: 'new', label: 'New' },
  { value: 'used', label: 'Used' },
  { value: 'refurbished', label: 'Refurbished' },
];

/** Live demo of the shared UI components. Visit /styleguide. */
export default function Styleguide() {
  usePageTitle('Styleguide');
  return (
    <div className="container page stack stack--lg">
      <div>
        <h1>Styleguide</h1>
        <p className="lead">Every shared component, working. Import them from @/components/ui.</p>
      </div>
      <Buttons />
      <ListingForm />
      <RequestStates />
    </div>
  );
}

function Buttons() {
  const [loading, setLoading] = useState(false);
  const save = () => {
    setLoading(true);
    setTimeout(() => setLoading(false), 2200);
  };

  return (
    <section className="panel stack">
      <h2>Buttons</h2>
      <div className="row">
        <Button leftIcon={<Icon name="cart" />}>Add to cart</Button>
        <Button variant="dark">Create account</Button>
        <Button variant="secondary">View details</Button>
        <Button variant="ghost">Cancel</Button>
        <Button variant="danger">Delete listing</Button>
        <Button disabled>Out of stock</Button>
      </div>
      <div className="row">
        <Button size="sm">Small</Button>
        <Button size="md">Medium</Button>
        <Button size="lg">Large</Button>
        <Button variant="dark" loading={loading} onClick={save}>{loading ? 'Saving' : 'Save changes'}</Button>
        <IconButton icon="search" label="Search" />
        <IconButton icon="settings" label="Settings" />
      </div>
    </section>
  );
}

/** Shows the form controls with real validation */
function ListingForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [condition, setCondition] = useState('used');
  const [saved, setSaved] = useState(false);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const next: Record<string, string> = {};
    if (!String(data.get('name')).trim()) next.name = 'Enter the part name.';
    if (!(Number(data.get('price')) > 0)) next.price = 'Enter a price greater than 0.';
    if (!data.get('category')) next.category = 'Choose a category.';
    setErrors(next);
    setSaved(Object.keys(next).length === 0);
  };

  return (
    <form className="panel stack stack--lg" onSubmit={onSubmit} noValidate>
      <div className="stack">
        <h2>Form inputs</h2>
        <p>Save the form while it is empty to see the error states.</p>
      </div>
      <div className="form-grid">
        <Input name="name" label="Part name" error={errors.name} required />
        <Input name="number" label="Part number" icon="tag" hint="Printed on the old part or in the car manual." />
        <Input name="price" label="Price" type="number" unit="USD" inputMode="decimal" error={errors.price} required />
        <Select name="category" label="Category" placeholder="Choose one" options={['Option 1', 'Option 2', 'Option 3']} error={errors.category} required />
        <PasswordInput autoComplete="new-password" hint="At least 8 characters." />
        <SegmentedControl label="Condition" options={conditions} value={condition} onChange={setCondition} />
      </div>
      <Textarea name="description" label="Description" hint="Mention which makes and models the part fits." />
      <div className="row" style={{ gap: '8px 32px' }}>
        <Checkbox label="I can ship this part" defaultChecked />
        <Switch label="Accept offers" defaultChecked />
        <Switch label="Hide my phone number" />
      </div>
      <div className="row">
        <Button type="submit">Save listing</Button>
        <p role="status">{saved && 'Listing saved.'}</p>
      </div>
    </form>
  );
}

const outcomes = [
  { value: 'works', label: 'Works' },
  { value: 'empty', label: 'Empty' },
  { value: 'fails', label: 'Fails' },
];

/** Shows useAsync and DataState with a pretend request */
function RequestStates() {
  const [outcome, setOutcome] = useState('works');

  const load = useCallback(
    () =>
      new Promise<string[]>((resolve, reject) => {
        setTimeout(() => {
          if (outcome === 'fails') reject(new Error('The server could not be reached. Check your connection and try again.'));
          else resolve(outcome === 'empty' ? [] : ['Row 1', 'Row 2', 'Row 3']);
        }, 1400);
      }),
    [outcome],
  );
  const rows = useAsync(load);

  return (
    <section className="panel stack">
      <h2>Loading, error and empty states</h2>
      <p>Choose how the request should end.</p>
      <SegmentedControl label="Request result" hideLabel options={outcomes} value={outcome} onChange={setOutcome} />
      <div style={{ minHeight: 120 }}>
        <DataState
          state={rows}
          onRetry={rows.reload}
          isEmpty={(list) => list.length === 0}
          empty="Nothing here yet."
        >
          {(list) => <ul className="stack">{list.map((row) => <li key={row}>{row}</li>)}</ul>}
        </DataState>
      </div>
    </section>
  );
}
