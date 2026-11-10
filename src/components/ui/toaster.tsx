"use client"

import { useToast } from "@/hooks/use-toast"
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/components/ui/toast"
import { CircleCheck, Info, TriangleAlert } from "lucide-react"
import { cn } from "@/lib/utils"

export function Toaster() {
  const { toasts } = useToast()

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, variant, ...props }) {
        // أيقونة احترافية حسب نوع الإشعار: نجاح / خطأ / معلومة
        const Icon =
          variant === "destructive"
            ? TriangleAlert
            : variant === "success"
              ? CircleCheck
              : Info
        return (
          <Toast key={id} variant={variant} {...props}>
            <Icon
              className={cn(
                "mt-0.5 size-5 shrink-0",
                variant === "destructive"
                  ? "text-red-600"
                  : variant === "success"
                    ? "text-emerald-600"
                    : "text-teal-600"
              )}
              aria-hidden
            />
            <div className="grid min-w-0 flex-1 gap-1">
              {title && <ToastTitle>{title}</ToastTitle>}
              {description && (
                <ToastDescription>{description}</ToastDescription>
              )}
            </div>
            {action}
            <ToastClose />
          </Toast>
        )
      })}
      <ToastViewport />
    </ToastProvider>
  )
}
