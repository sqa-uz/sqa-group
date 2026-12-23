"use client";

/** Delete button that asks first: for records that cannot be brought back. */
export default function ConfirmDelete({
  action,
  id,
  label,
  question,
}: {
  action: (formData: FormData) => Promise<void>;
  id: string;
  label: string;
  question: string;
}) {
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm(question)) event.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button className="rounded-card border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50">{label}</button>
    </form>
  );
}
