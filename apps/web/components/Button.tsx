import { ButtonHTMLAttributes } from "react";
import classes from "./Button.module.css";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "quiet";
};

export function Button({ variant = "primary", className = "", type = "button", ...props }: Props) {
  return (
    <button
      type={type}
      className={`${classes.button} ${classes[variant]} ${className}`}
      {...props}
    />
  );
}
