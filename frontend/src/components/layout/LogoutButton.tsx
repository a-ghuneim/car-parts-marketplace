import { Button, type ButtonSize, type ButtonVariant } from '@/components/ui';
import { useSession } from '@/context/Session';

interface LogoutButtonProps {
  size?: ButtonSize;
  variant?: ButtonVariant;
}

export default function LogoutButton({ size, variant }: LogoutButtonProps) {
  const { logout, isLoggingOut, logoutError } = useSession();

  return (
    <>
      <Button size={size} variant={variant} loading={isLoggingOut} onClick={logout}>Log out</Button>
      {logoutError && <span role="alert">{logoutError}</span>}
    </>
  );
}
