import React, { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "./Button";
import { Modal } from "./Modal";

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  /** Onaylanınca çalışır; true dönerse pencere kapanır */
  onConfirm: () => Promise<boolean> | boolean;
  title: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
}

/**
 * Geri alınamayan işlemler (silme) için ortak onay penceresi.
 * İşlem sürerken düğmeler kilitlenir; çift tıklama ikinci isteği göndermez.
 */
export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  children,
  confirmLabel = "Sil",
  cancelLabel = "Vazgeç",
}) => {
  const [busy, setBusy] = useState(false);

  const confirm = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const ok = await onConfirm();
      if (ok) onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={busy ? () => {} : onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button variant="destructive" leftIcon={<Trash2 />} onClick={confirm} isLoading={busy}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children ?? <p className="text-sm text-muted-foreground">Bu işlem geri alınamaz.</p>}
    </Modal>
  );
};
