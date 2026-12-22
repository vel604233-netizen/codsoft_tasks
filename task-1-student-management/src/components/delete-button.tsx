"use client";

export function DeleteButton({ action, label = "Delete" }: { action: () => void | Promise<void>; label?: string }) {
  return (
    <button
      type="button"
      onClick={() => {
        if (window.confirm(`Are you sure you want to ${label.toLowerCase()} this record?`)) void action();
      }}
      className="text-sm font-medium text-red-600 hover:text-red-800"
    >
      {label}
    </button>
  );
}
