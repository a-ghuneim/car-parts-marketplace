/** Loading mark: a hex nut that turns one flat at a time, like a ratchet. */
export default function NutSpinner({ size = 18 }: { size?: number }) {
  return (
    <svg className="nut-spinner" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path fillRule="evenodd" fill="currentColor" d="M12 1.5 21.1 6.75v10.5L12 22.5 2.9 17.25V6.75zM12 7.8a4.2 4.2 0 1 0 0 8.4 4.2 4.2 0 0 0 0-8.4z" />
    </svg>
  );
}
