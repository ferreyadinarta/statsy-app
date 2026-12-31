// Label for a button whose request is running.
export default function Busy({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center justify-center gap-2">
      <span aria-hidden="true" className="spinner" />
      {children}
    </span>
  );
}
