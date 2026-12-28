import { useState } from 'react';
import Button from './Button';

interface ConfirmActionProps {
  label: string;
  subject: string;
  onConfirm: () => Promise<void>;
}

export default function ConfirmAction({ label, subject, onConfirm }: ConfirmActionProps) {
  const [isUpdating, setIsUpdating] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const action = `${label} ${subject}`;

  async function confirmUpdate() {
    if (!window.confirm(action + '?')) {
      return;
    }

    setIsUpdating(true);
    setErrorMessage('');
    try {
      await onConfirm();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Update failed.');
    } finally {
      setIsUpdating(false);
    }
  }

  return (
    <>
      <Button size="sm" variant="ghost" aria-label={action} loading={isUpdating} onClick={confirmUpdate}>{label}</Button>
      {errorMessage && <span className="form-message" role="alert">{errorMessage}</span>}
    </>
  );
}
