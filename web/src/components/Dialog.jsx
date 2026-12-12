import React, { useEffect, useRef } from "react";
import Icon from "./Icon";

let openDialogs = 0;
let previousBodyOverflow = "";

export default function Dialog({
  children,
  onClose,
  label,
  className = "",
  closeDisabled = false,
}) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    const previousFocus = document.activeElement;
    if (openDialogs === 0) previousBodyOverflow = document.body.style.overflow;
    openDialogs += 1;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      openDialogs -= 1;
      if (openDialogs === 0)
        document.body.style.overflow = previousBodyOverflow;
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className={`dialog ${className}`}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        if (!closeDisabled) onClose();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget || closeDisabled) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom
        )
          onClose();
      }}
    >
      <button
        className="icon-button dialog-close"
        type="button"
        aria-label="Tutup dialog"
        onClick={onClose}
        disabled={closeDisabled}
      >
        <Icon name="close" />
      </button>
      {children}
    </dialog>
  );
}
