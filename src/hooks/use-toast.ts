import { toast as sonnerToast } from "sonner";

export function useToast() {
  return {
    toast: (props: { title?: string; description?: React.ReactNode; variant?: "destructive" | "default" }) => {
      if (props.variant === "destructive") {
        sonnerToast.error(props.title, { description: props.description });
      } else {
        sonnerToast.success(props.title, { description: props.description });
      }
    }
  };
}

export const toast = (props: { title?: string; description?: React.ReactNode; variant?: "destructive" | "default" }) => {
  if (props.variant === "destructive") {
    sonnerToast.error(props.title, { description: props.description });
  } else {
    sonnerToast.success(props.title, { description: props.description });
  }
};
