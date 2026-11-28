import React, { useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";
import { Button, Input, type InputProps } from "@/components/ui";

/** Göster / gizle düğmeli şifre alanı */
export const PasswordField: React.FC<Omit<InputProps, "type" | "rightIcon" | "leftIcon">> = (props) => {
  const [visible, setVisible] = useState(false);
  const label = visible ? "Şifreyi gizle" : "Şifreyi göster";
  return (
    <Input
      isGlass
      {...props}
      type={visible ? "text" : "password"}
      leftIcon={<Lock className="size-4" />}
      rightIcon={
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => setVisible((v) => !v)}
          aria-label={label}
          aria-pressed={visible}
          title={label}
        >
          {visible ? <EyeOff /> : <Eye />}
        </Button>
      }
    />
  );
};
